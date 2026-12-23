-- PAPELERA: lo eliminado queda 30 días y nadie de fuera lo ve
alter table public.nana_prendas add column borrado timestamptz, add column borrado_por text not null default '';
create index nana_prendas_borrado on public.nana_prendas (borrado) where borrado is not null;
alter policy "nana: el publico ve lo que se ofrece" on public.nana_prendas
  using (borrado is null and estado <> 'vendido' and not oculto and cantidad > 0 and precio is not null and (marca <> '' or prenda <> ''));

-- COPIA DIARIA: la primera vez que se usa la app cada día se guarda cómo estaba todo; quedan las últimas 14
create table nana_privado.copias (dia date primary key, datos jsonb not null, creado timestamptz not null default now());
alter table nana_privado.copias enable row level security;
revoke all on nana_privado.copias from public, anon, authenticated;
-- Hace la copia del día y borra de verdad lo que lleva 30 días en la papelera; devuelve las fotos que quedaron sueltas
create function public.nana_mantiene() returns uuid[] language plpgsql security definer set search_path to '' as $$
declare h date := (now() at time zone 'America/Lima')::date; f uuid[];
begin
  if not pg_try_advisory_xact_lock(hashtext('nana_mantiene')) then return '{}'; end if;
  if not exists (select 1 from nana_privado.copias where dia = h) then
    insert into nana_privado.copias (dia, datos) select h, jsonb_build_object(
      'prendas', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_prendas x), '[]'::jsonb),
      'ventas', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_ventas x), '[]'::jsonb),
      'movimientos', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_movimientos x), '[]'::jsonb),
      'ajustes', (select datos from public.nana_ajustes where id)) on conflict do nothing;
    delete from nana_privado.copias where dia not in (select dia from nana_privado.copias order by dia desc limit 14);
  end if;
  with b as (delete from public.nana_prendas where borrado < now() - interval '30 days' returning foto, fotos)
  select array_agg(distinct x) into f from b, unnest(array_append(b.fotos, b.foto)) x where x is not null;
  return coalesce(f, '{}');
end $$;
-- Devuelve productos, ventas y movimientos a como estaban ese día. No borra lo creado después. Solo se corre a mano.
create function nana_privado.restaura(p_dia date) returns text language plpgsql set search_path to '' as $$
declare d jsonb; t text; c text; s text; n int; r text := '';
begin
  select datos into d from nana_privado.copias where dia = p_dia; if d is null then return 'no hay copia de ese día'; end if;
  foreach t in array array['prendas', 'ventas', 'movimientos'] loop
    select string_agg(quote_ident(column_name), ', '), string_agg(format('%1$I = excluded.%1$I', column_name), ', ') into c, s from information_schema.columns where table_schema = 'public' and table_name = 'nana_' || t;
    execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict (id) do update set %s', 'nana_' || t, c, c, 'nana_' || t, s) using d -> t;
    get diagnostics n = row_count; r := r || t || ': ' || n || '. ';
  end loop;
  return r;
end $$;
revoke all on function nana_privado.restaura(date) from public, anon, authenticated;

-- ADELANTO: la parte de una venta que ya se había anotado como ingreso
alter table public.nana_ventas add column anotado numeric(10,2) not null default 0 check (anotado >= 0);
drop function public.nana_vende(uuid, int, numeric, text, text, text, text, text);
create function public.nana_vende(p_id uuid, p_unidades int, p_precio numeric, p_clienta text, p_telefono text, p_pago text, p_nota text, p_quien text, p_anotado numeric default 0) returns text language plpgsql security definer set search_path to '' as $$
declare p public.nana_prendas;
begin
  select * into p from public.nana_prendas where id = p_id and borrado is null for update;
  if not found then return 'no existe'; end if;
  if p.estado = 'vendido' or p.cantidad < p_unidades or p_unidades < 1 then return 'stock'; end if;
  if p_anotado > p_precio * p_unidades then return 'adelanto'; end if;
  insert into public.nana_ventas (prenda, nombre, foto, unidades, precio, costo, clienta, telefono, pago, nota, quien, anotado)
  values (p.id, trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(p.color, ''), 'talla ' || nullif(p.talla, ''))), p.foto, p_unidades, p_precio, p.costo, p_clienta, p_telefono, p_pago, p_nota, p_quien, p_anotado);
  update public.nana_prendas set cantidad = cantidad - p_unidades, separado = null, estado = case when cantidad = p_unidades then 'vendido' else 'disponible' end where id = p_id;
  return 'ok';
end $$;

-- RECUPERAR LA CLAVE: un código de un solo uso que cada quien guarda
alter table nana_privado.editores add column rescate text;
create or replace function public.nana_quien(p_token text) returns jsonb language sql volatile security definer set search_path to '' as $$
  update nana_privado.editores e set ultima = case when e.ultima > now() - interval '10 minutes' then e.ultima else now() end from nana_privado.sesiones s
  where s.huella = nana_privado.huella(p_token) and s.vence > now() and e.id = s.editor and e.activo
  returning jsonb_build_object('id', e.id, 'usuario', e.usuario, 'nombre', case when e.nombre = '' then e.usuario else e.nombre end, 'rol', e.rol, 'permisos', e.permisos, 'foto', e.foto, 'rescate', e.rescate is not null) $$;
create function public.nana_rescate(p_id uuid, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare e nana_privado.editores; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(16); c text := '';
begin
  select * into e from nana_privado.editores where id = p_id and activo for update;
  if (select count(*) from nana_privado.intentos where usuario = e.usuario and cuando > now() - interval '15 minutes') >= 8 then return 'espera'; end if;
  if e.id is null or e.clave <> extensions.crypt(p_clave, e.clave) then insert into nana_privado.intentos (usuario) values (e.usuario); return 'actual'; end if;
  for n in 0..15 loop c := c || substr(a, get_byte(b, n) % 31 + 1, 1); end loop;
  update nana_privado.editores set rescate = nana_privado.huella(c) where id = p_id;
  return regexp_replace(c, '(.{4})(?=.)', '\1-', 'g');
end $$;
create function public.nana_rescata(p_usuario text, p_codigo text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := left(lower(trim(p_usuario)), 60); e nana_privado.editores;
begin
  delete from nana_privado.intentos where cuando < now() - interval '15 minutes';
  if (select count(*) from nana_privado.intentos where usuario = u) >= 8 then return 'espera'; end if;
  select * into e from nana_privado.editores where usuario = u and activo for update;
  if e.id is null or e.rescate is null or e.rescate <> nana_privado.huella(regexp_replace(upper(p_codigo), '[^A-Z0-9]', '', 'g')) then insert into nana_privado.intentos (usuario) values (u); return null; end if;
  update nana_privado.editores set clave = extensions.crypt(p_clave, extensions.gen_salt('bf', 10)), rescate = null where id = e.id;
  delete from nana_privado.sesiones where editor = e.id; delete from nana_privado.intentos where usuario = u;
  return nana_privado.abre_sesion(e.id);
end $$;
revoke all on function public.nana_mantiene(), public.nana_vende(uuid, int, numeric, text, text, text, text, text, numeric), public.nana_rescate(uuid, text), public.nana_rescata(text, text, text) from public, anon, authenticated;
grant execute on function public.nana_mantiene(), public.nana_vende(uuid, int, numeric, text, text, text, text, text, numeric), public.nana_rescate(uuid, text), public.nana_rescata(text, text, text) to service_role;
