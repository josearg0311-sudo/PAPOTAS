-- CLIENTAS Y DEUDAS: lo que falta cobrar. La venta ya cuenta completa en Dinero; un abono aquí no suma otro ingreso.
create table public.nana_deudas (
  id uuid primary key, nombre text not null check (nombre <> ''), telefono text not null default '', concepto text not null default '',
  total numeric(10,2) not null check (total > 0), pagado numeric(10,2) not null default 0 check (pagado >= 0 and pagado <= total),
  pagos jsonb not null default '[]', quien text not null default '', creado timestamptz not null default now());
alter table public.nana_deudas enable row level security;
revoke all on public.nana_deudas from anon, authenticated;
-- Recibe {"t": sesión, "a": nueva, paga o borra, "d": {id, nombre, telefono, concepto, total | m, p}}
create function public.nana_deuda(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; d jsonb; yo jsonb; x public.nana_deudas; i uuid; m numeric;
begin
  if length($1) > 3000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' is distinct from 'principal' and not coalesce((yo->'permisos'->>'ventas')::boolean, false) then return 'permiso'; end if;
  d := q->'d'; if coalesce(d->>'id', '') !~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$' then return 'datos'; end if; i := (d->>'id')::uuid;
  if q->>'a' in ('nueva', 'paga') then
    if coalesce(d->>'m', '') !~ '^[0-9]{1,7}([.][0-9]{1,2})?$' then return 'datos'; end if; m := (d->>'m')::numeric; if m <= 0 then return 'datos'; end if;
  end if;
  if q->>'a' = 'nueva' then
    if btrim(coalesce(d->>'nombre', '')) = '' then return 'datos'; end if;
    insert into public.nana_deudas (id, nombre, telefono, concepto, total, quien) values (i, left(btrim(d->>'nombre'), 80), left(btrim(coalesce(d->>'telefono', '')), 20), left(btrim(coalesce(d->>'concepto', '')), 200), m, yo->>'nombre') on conflict do nothing;
    if found then insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'anotó una deuda de ' || left(btrim(d->>'nombre'), 80)); end if;
    return 'ok';
  end if;
  select * into x from public.nana_deudas where id = i for update; if not found then return 'no existe'; end if;
  if q->>'a' = 'paga' then
    if x.pagado + m > x.total then return 'demas'; end if;
    update public.nana_deudas set pagado = pagado + m, pagos = pagos || jsonb_build_object('m', m, 'f', now(), 'p', left(coalesce(d->>'p', ''), 30), 'q', yo->>'nombre') where id = i;
    insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'anotó un pago de ' || x.nombre); return 'ok';
  elsif q->>'a' = 'borra' then
    delete from public.nana_deudas where id = i; insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'borró una deuda de ' || x.nombre); return 'ok';
  end if;
  return 'datos';
end $$;

-- MEDIOS DE PAGO: «pagos» en ajustes, [{t: Yape, n: número o cuenta, q: titular}]. Son públicos: la clienta los ve al terminar su pedido.
create function public.nana_pon_pagos(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; x jsonb; l jsonb := '[]';
begin
  if length($1) > 4000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' is distinct from 'principal' and not coalesce((yo->'permisos'->>'ventas')::boolean, false) then return 'permiso'; end if;
  if jsonb_typeof(q->'l') is distinct from 'array' then return 'datos'; end if;
  if jsonb_array_length(q->'l') > 8 then return 'datos'; end if;
  for x in select e from jsonb_array_elements(q->'l') e loop
    if btrim(coalesce(x->>'t', '')) = '' or coalesce(x->>'n', '') !~ '^[0-9][0-9 -]{5,38}[0-9]$' then return 'datos'; end if;
    l := l || jsonb_build_object('t', left(btrim(x->>'t'), 30), 'n', x->>'n', 'q', left(btrim(coalesce(x->>'q', '')), 60));
  end loop;
  update public.nana_ajustes set datos = datos || jsonb_build_object('pagos', l) where id;
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'cambió los medios de pago');
  return 'ok';
end $$;
create or replace function nana_privado.guarda_whatsapps() returns trigger language plpgsql set search_path to '' as $$
begin
  if old.datos ? 'whatsapps' and not new.datos ? 'whatsapps' then new.datos := new.datos || jsonb_build_object('whatsapps', old.datos->'whatsapps', 'whatsapp', old.datos->'whatsapp'); end if;
  if old.datos ? 'pagos' and not new.datos ? 'pagos' then new.datos := new.datos || jsonb_build_object('pagos', old.datos->'pagos'); end if;
  return new;
end $$;

-- LO MÁS VISTO: solo cuántas veces se abrió cada producto por día. No se guarda quién.
create table public.nana_vistas (prenda uuid not null references public.nana_prendas on delete cascade, dia date not null, n int not null default 1, primary key (prenda, dia));
alter table public.nana_vistas enable row level security;
revoke all on public.nana_vistas from anon, authenticated;
create function public.nana_mira(text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if $1 !~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$' then return; end if;
  insert into public.nana_vistas (prenda, dia) select id, (now() at time zone 'America/Lima')::date from public.nana_prendas where id = $1::uuid and borrado is null and not oculto and estado <> 'vendido'
    on conflict (prenda, dia) do update set n = least(public.nana_vistas.n + 1, 5000);
end $$;
create function public.nana_vistas(text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare h date := (now() at time zone 'America/Lima')::date;
begin
  if $1 !~ '^[0-9a-f]{64}$' then return null; end if; if public.nana_quien($1) is null then return null; end if;
  delete from public.nana_vistas where dia < h - 60;
  return (select coalesce(jsonb_object_agg(prenda, n), '{}') from (select prenda, sum(n) n from public.nana_vistas where dia > h - 30 group by prenda) v);
end $$;
revoke all on function public.nana_deuda(text), public.nana_pon_pagos(text), public.nana_mira(text), public.nana_vistas(text) from public, authenticated;
grant execute on function public.nana_deuda(text), public.nana_pon_pagos(text), public.nana_mira(text), public.nana_vistas(text) to anon, service_role;

-- Las deudas entran en la lectura rápida, en la copia del día y en la restauración
do $x$ declare r record; f text; n text; begin
  for r in select * from (values
    ('public.nana_lee(text)', $a$    'pedidos', case when caja$a$, $a$    'deudas', case when caja then (select coalesce(jsonb_agg(to_jsonb(u) order by u.creado desc), '[]') from (select * from public.nana_deudas order by creado desc limit 2000) u) end,
    'pedidos', case when caja$a$),
    ('public.nana_mantiene()', $a$      'ajustes', (select$a$, $a$      'deudas', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_deudas x), '[]'::jsonb),
      'ajustes', (select$a$),
    ('nana_privado.restaura(date)', $a$array['prendas', 'ventas', 'movimientos', 'pedidos']$a$, $a$array['prendas', 'ventas', 'movimientos', 'pedidos', 'deudas']$a$)) v(q, viejo, nuevo) loop
    f := pg_get_functiondef(r.q::regprocedure); n := replace(f, r.viejo, r.nuevo); if n = f then raise exception 'no se encontró en %', r.q; end if; execute n;
  end loop; end $x$;
