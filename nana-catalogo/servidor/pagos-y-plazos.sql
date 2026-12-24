-- PAGOS Y PLAZOS: la captura del cliente separa su pedido; lo separado sin pagar se libera solo al vencer.
-- cobro: '' sin pago, 'captura' la mandó y falta revisarla, 'ok' el equipo vio el dinero. vence: solo corre mientras no hay pago.
alter table public.nana_pedidos add column vence timestamptz, add column cobro text not null default '' check (cobro in ('', 'captura', 'ok'));
-- La captura es privada: nunca sale en la lectura general, se pide una por una con sesión
create table nana_privado.capturas (pedido uuid primary key references public.nana_pedidos on delete cascade, img text not null check (length(img) <= 400000), veces int not null default 1, creado timestamptz not null default now());
alter table nana_privado.capturas enable row level security;
revoke all on nana_privado.capturas from public, anon, authenticated;

-- «plazo» en ajustes: horas para pagar. Sin ajustar son 24; 0 es sin plazo
create function nana_privado.plazo() returns timestamptz language sql stable set search_path to '' as $$
  select case when h > 0 then now() + h * interval '1 hour' end from (select coalesce((select (datos->>'plazo')::int from public.nana_ajustes where id and datos->>'plazo' ~ '^[0-9]{1,3}$'), 24) h) x
$$;
revoke all on function nana_privado.plazo() from public, anon, authenticated;

-- Libera lo vencido. No hay reloj en el servidor: corre cada vez que alguien abre el catálogo o la administración
create function public.nana_vence() returns void language plpgsql security definer set search_path to '' as $$
declare d record; h text := ((now() at time zone 'America/Lima')::date)::text;
begin
  if not exists (select 1 from public.nana_pedidos where estado = 'confirmado' and cobro = '' and vence < now())
    and not exists (select 1 from public.nana_prendas where estado = 'separado' and borrado is null and separado->>'hasta' ~ '^\d{4}-\d\d-\d\d$' and separado->>'hasta' < h and coalesce(separado->>'adelanto', '0') in ('0', '')) then return; end if;
  if not pg_try_advisory_xact_lock(hashtext('nana_vence')) then return; end if;
  for d in select id, codigo, nombre from public.nana_pedidos where estado = 'confirmado' and cobro = '' and vence < now() order by id for update skip locked loop
    if public.nana_pedido(d.id, 'cancela', 'Plazo vencido') = 'ok' then insert into public.nana_actividad (quien, que) values ('Plazo vencido', 'se liberó el pedido ' || d.codigo || ' de ' || d.nombre); end if;
  end loop;
  -- Con adelanto no se libera solo: hay dinero de por medio
  with x as (update public.nana_prendas set estado = 'disponible', separado = null where estado = 'separado' and borrado is null and separado->>'hasta' ~ '^\d{4}-\d\d-\d\d$' and separado->>'hasta' < h and coalesce(separado->>'adelanto', '0') in ('0', '') returning marca, prenda)
  insert into public.nana_actividad (quien, que) select 'Plazo vencido', left('volvió a estar disponible ' || concat_ws(' ', nullif(marca, ''), nullif(prenda, '')), 200) from x;
end $$;
revoke all on function public.nana_vence() from public, authenticated; grant execute on function public.nana_vence() to anon, service_role;

-- El cliente manda su captura, sin sesión: {p: pedido, i: imagen}. Sin «i» solo dice cómo va. No devuelve datos personales
create function public.nana_captura(text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare q jsonb; d public.nana_pedidos; r text := '';
begin
  if length($1) > 410000 then return '{"e": "datos"}'; end if;
  begin q := $1::jsonb; exception when others then return '{"e": "datos"}'; end;
  if coalesce(q->>'p', '') !~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$' then return '{"e": "datos"}'; end if;
  perform public.nana_vence();
  select * into d from public.nana_pedidos where id = (q->>'p')::uuid for update; if not found then return '{"e": "no existe"}'; end if;
  if q ? 'i' and d.cobro <> 'ok' then
    if coalesce(q->>'i', '') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]{100,}=*$' then return '{"e": "datos"}'; end if;
    -- Quien pagó justo después de vencer no pierde su pedido: se reabre si todavía hay stock
    if d.estado = 'entregado' or (d.estado = 'cancelado' and d.quien <> 'Plazo vencido') then return '{"e": "cerrado"}'; end if;
    if (select count(*) from nana_privado.capturas where creado > now() - interval '1 day') >= 200 or (select count(*) from nana_privado.capturas) >= 800
      or coalesce((select veces from nana_privado.capturas where pedido = d.id), 0) >= 5 then return '{"e": "espera"}'; end if;
    insert into nana_privado.capturas (pedido, img) values (d.id, q->>'i') on conflict (pedido) do update set img = excluded.img, veces = nana_privado.capturas.veces + 1, creado = now();
    update public.nana_pedidos set cobro = 'captura', vence = null, cambio = now(), estado = case when estado = 'cancelado' then 'nuevo' else estado end where id = d.id returning * into d;
    if d.estado = 'nuevo' then
      r := 'falta';
      -- Se separa solo si todo está libre, y con un tope por persona para que nadie bloquee la tienda con capturas falsas
      if not exists (select 1 from jsonb_array_elements(d.items) e left join public.nana_prendas p on p.id = (e->>'id')::uuid where p.id is null or p.borrado is not null or p.oculto or p.estado <> 'disponible')
        and (select count(*) from public.nana_pedidos where origen = d.origen and id <> d.id and cobro = 'captura' and estado = 'confirmado') < 4
        and public.nana_pedido(d.id, 'confirma', 'Catálogo') = 'ok' then r := 'ok'; end if;
    end if;
    insert into public.nana_actividad (quien, que) values ('Catálogo', 'llegó la captura del pedido ' || d.codigo);
    select * into d from public.nana_pedidos where id = d.id;
  end if;
  return jsonb_build_object('codigo', d.codigo, 'total', d.total, 'estado', d.estado, 'cobro', d.cobro, 'vence', d.vence, 'r', r, 'vencido', d.estado = 'cancelado' and d.quien = 'Plazo vencido', 'hay', d.estado = 'confirmado' or not exists (
    select 1 from jsonb_array_elements(d.items) e left join public.nana_prendas p on p.id = (e->>'id')::uuid left join lateral (select nana_privado.variante(p.variantes, e->>'t', e->>'c') v) w on true
    where p.id is null or p.borrado is not null or p.oculto or p.estado <> 'disponible' or p.cantidad - p.apartado < (e->>'unidades')::int
      or (jsonb_array_length(p.variantes) > 0 and (w.v is null or (w.v->>'n')::int - (w.v->>'a')::int < (e->>'unidades')::int))));
end $$;
revoke all on function public.nana_captura(text) from public, authenticated; grant execute on function public.nana_captura(text) to anon, service_role;

-- El equipo, con permiso de ventas: ver la captura, marcar pagado, dar más tiempo y elegir el plazo
create function public.nana_cobro(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; d public.nana_pedidos; r text; a text;
begin
  if length($1) > 500 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' is distinct from 'principal' and not coalesce((yo->'permisos'->>'ventas')::boolean, false) then return 'permiso'; end if;
  a := q->>'a';
  if a = 'plazo' then
    if coalesce(q->>'h', '') !~ '^[0-9]{1,3}$' then return 'datos'; end if;
    update public.nana_ajustes set datos = datos || jsonb_build_object('plazo', (q->>'h')::int) where id;
    insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'cambió el plazo para pagar'); return 'ok';
  end if;
  if coalesce(q->>'id', '') !~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$' then return 'datos'; end if;
  if a = 'ver' then return coalesce((select img from nana_privado.capturas where pedido = (q->>'id')::uuid), 'no existe'); end if;
  select * into d from public.nana_pedidos where id = (q->>'id')::uuid for update; if not found then return 'no existe'; end if;
  if a = 'pago' then
    if d.estado not in ('nuevo', 'confirmado') then return 'cambio'; end if;
    if d.estado = 'nuevo' then r := public.nana_pedido(d.id, 'confirma', yo->>'nombre'); if r <> 'ok' then return r; end if; end if;
    update public.nana_pedidos set cobro = 'ok', vence = null, cambio = now(), quien = yo->>'nombre' where id = d.id;
    insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'marcó pagado el pedido ' || d.codigo); return 'ok';
  elsif a = 'mas' then
    if d.estado <> 'confirmado' or d.cobro <> '' then return 'cambio'; end if;
    update public.nana_pedidos set vence = greatest(vence, now()) + (coalesce(nana_privado.plazo(), now() + interval '24 hours') - now()) where id = d.id;
    insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'dio más tiempo al pedido ' || d.codigo); return 'ok';
  end if;
  return 'datos';
end $$;
revoke all on function public.nana_cobro(text) from public, authenticated; grant execute on function public.nana_cobro(text) to anon, service_role;

-- Lo que ya existía aprende lo nuevo
do $$
declare f text; g text; x record;
begin
  for x in select * from (values
    ('public.nana_pedido(uuid,text,text,text,numeric)', 'quien = p_quien, cambio = now() where id = p_id;', 'quien = p_quien, cambio = now(), vence = case when p_que = ''confirma'' and cobro = '''' then nana_privado.plazo() end where id = p_id;'),
    ('public.nana_lee(text)', 'estado, quien, creado, cambio from public.nana_pedidos', 'estado, quien, creado, cambio, vence, cobro from public.nana_pedidos'),
    ('public.nana_lee(text)', '  jefa := yo->>''rol'' = ''principal'';', '  perform public.nana_vence();' || chr(10) || '  jefa := yo->>''rol'' = ''principal'';'),
    ('nana_privado.guarda_whatsapps()', '  return new;', '  if old.datos ? ''plazo'' and not new.datos ? ''plazo'' then new.datos := new.datos || jsonb_build_object(''plazo'', old.datos->''plazo''); end if;' || chr(10) || '  return new;'),
    ('public.nana_mantiene()', '  with b as (delete from public.nana_prendas', '  delete from nana_privado.capturas c using public.nana_pedidos p where p.id = c.pedido and p.estado in (''entregado'', ''cancelado'') and p.cambio < now() - interval ''30 days'';' || chr(10) || '  with b as (delete from public.nana_prendas')
  ) v(fn, a, b) loop
    f := pg_get_functiondef(x.fn::regprocedure); g := replace(f, x.a, x.b); if (length(f) - length(replace(f, x.a, ''))) / length(x.a) <> 1 then raise exception 'no calza %', x.fn; end if; execute g;
  end loop;
end $$;

-- PAGO EN PARTES (migración nana_pago_en_partes). pagado: lo recibido; cobro 'parte' = pagó algo, no se libera solo
alter table public.nana_pedidos add column pagado numeric not null default 0 check (pagado >= 0);
alter table public.nana_pedidos drop constraint nana_pedidos_cobro_check;
alter table public.nana_pedidos add constraint nana_pedidos_cobro_check check (cobro in ('', 'captura', 'parte', 'ok'));
do $$
declare f text; g text; x record;
begin
  for x in select * from (values
    ('public.nana_lee(text)', 'cambio, vence, cobro from public.nana_pedidos', 'cambio, vence, cobro, pagado from public.nana_pedidos'),
    ('public.nana_captura(text)', '''cobro'', d.cobro,', '''cobro'', d.cobro, ''pagado'', d.pagado,'),
    ('public.nana_cobro(text)', 'declare q jsonb; yo jsonb; d public.nana_pedidos; r text; a text;', 'declare q jsonb; yo jsonb; d public.nana_pedidos; r text; a text; m numeric;'),
    ('public.nana_cobro(text)', '    if d.estado not in (''nuevo'', ''confirmado'') then return ''cambio''; end if;', '    if d.estado not in (''nuevo'', ''confirmado'') or d.cobro = ''ok'' then return ''cambio''; end if;
    -- Sin monto es todo lo que falta; con monto, una parte
    if q ? ''m'' then if q->>''m'' !~ ''^[0-9]{1,7}([.][0-9]{1,2})?$'' then return ''datos''; end if; m := (q->>''m'')::numeric; if m <= 0 then return ''datos''; end if; else m := d.total - d.pagado; end if;
    if d.pagado + m > d.total then return ''demas''; end if;'),
    ('public.nana_cobro(text)', 'set cobro = ''ok'', vence = null,', 'set pagado = pagado + m, cobro = case when pagado + m >= total then ''ok'' else ''parte'' end, vence = null,'),
    ('public.nana_cobro(text)', '''marcó pagado el pedido '' || d.codigo); return ''ok'';', '''anotó un pago de '' || m || '' en el pedido '' || d.codigo); return ''ok'';
  elsif a = ''no'' then
    -- La captura no era válida: lo separado vuelve a tener plazo, salvo que ya hubiera pagado una parte
    if d.cobro <> ''captura'' or d.estado not in (''nuevo'', ''confirmado'') then return ''cambio''; end if;
    update public.nana_pedidos set cobro = case when pagado > 0 then ''parte'' else '''' end, vence = case when estado = ''confirmado'' and pagado = 0 then nana_privado.plazo() end, cambio = now() where id = d.id;
    insert into public.nana_actividad (quien, que) values (yo->>''nombre'', ''no encontró el pago del pedido '' || d.codigo); return ''ok'';')
  ) v(fn, a, b) loop
    f := pg_get_functiondef(x.fn::regprocedure); g := replace(f, x.a, x.b); if (length(f) - length(replace(f, x.a, ''))) / length(x.a) <> 1 then raise exception 'no calza % %', x.fn, x.a; end if; execute g;
  end loop;
end $$;
