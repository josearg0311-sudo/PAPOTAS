-- PEDIDOS: los crea la clienta desde el catálogo. Al confirmar se apartan las unidades, al entregar se vuelven ventas, al cancelar se devuelven.
alter table public.nana_prendas add column apartado int not null default 0 check (apartado >= 0);
grant select (apartado) on public.nana_prendas to anon, authenticated;
create table public.nana_pedidos (
  id uuid primary key, codigo text generated always as (upper(left(id::text, 5))) stored,
  nombre text not null check (length(nombre) between 1 and 80), telefono text not null default '' check (length(telefono) <= 20),
  distrito text not null default '' check (length(distrito) <= 80), nota text not null default '' check (length(nota) <= 300),
  items jsonb not null check (jsonb_typeof(items) = 'array'), total numeric(12,2) not null,
  estado text not null default 'nuevo' check (estado in ('nuevo', 'confirmado', 'entregado', 'cancelado')),
  quien text not null default '', origen text not null default '', creado timestamptz not null default now(), cambio timestamptz not null default now()
);
create index nana_pedidos_creado on public.nana_pedidos (creado desc);
create index nana_pedidos_origen on public.nana_pedidos (origen, creado);
alter table public.nana_pedidos enable row level security;
revoke all on public.nana_pedidos from public, anon, authenticated;
grant select, insert, update, delete on public.nana_pedidos to service_role;
create trigger nana_cambio after insert or update or delete on public.nana_pedidos for each statement execute function nana_privado.marca_cambio();

-- Los precios salen de la base, nunca de lo que manda el celular. Repetir el mismo pedido no lo duplica.
create function public.nana_pide(p_id uuid, p_nombre text, p_telefono text, p_distrito text, p_nota text, p_items jsonb, p_origen text) returns text language plpgsql security definer set search_path to '' as $$
declare L jsonb; t numeric;
begin
  if exists (select 1 from public.nana_pedidos where id = p_id) then return 'ok'; end if;
  if (select count(*) from public.nana_pedidos where origen = p_origen and creado > now() - interval '1 hour') >= 30
    or (select count(*) from public.nana_pedidos where creado > now() - interval '1 day') >= 500 then return 'espera'; end if;
  select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(p.color, ''), 'talla ' || nullif(p.talla, ''))), 'precio', p.precio, 'unidades', x.n) order by p.id), sum(p.precio * x.n)
  into L, t from (select (e->>'id')::uuid id, least(sum((e->>'n')::int), 999) n from jsonb_array_elements(p_items) e group by 1) x
  join public.nana_prendas p on p.id = x.id where p.borrado is null and not p.oculto and p.precio is not null and (p.marca <> '' or p.prenda <> '');
  if L is null then return 'no existe'; end if;
  insert into public.nana_pedidos (id, nombre, telefono, distrito, nota, items, total, origen) values (p_id, p_nombre, p_telefono, p_distrito, p_nota, L, t, p_origen) on conflict (id) do nothing;
  return 'ok';
end $$;

-- Una venta suelta no puede llevarse lo apartado para un pedido
create or replace function public.nana_vende(p_id uuid, p_unidades int, p_precio numeric, p_clienta text, p_telefono text, p_pago text, p_nota text, p_quien text, p_anotado numeric default 0) returns text language plpgsql security definer set search_path to '' as $$
declare p public.nana_prendas;
begin
  select * into p from public.nana_prendas where id = p_id and borrado is null for update;
  if not found then return 'no existe'; end if;
  if p.estado = 'vendido' or p.cantidad < p_unidades or p_unidades < 1 then return 'stock'; end if;
  if p.cantidad - p.apartado < p_unidades then return 'apartado'; end if;
  if p_anotado > p_precio * p_unidades then return 'adelanto'; end if;
  insert into public.nana_ventas (prenda, nombre, foto, unidades, precio, costo, clienta, telefono, pago, nota, quien, anotado)
  values (p.id, trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(p.color, ''), 'talla ' || nullif(p.talla, ''))), p.foto, p_unidades, p_precio, p.costo, p_clienta, p_telefono, p_pago, p_nota, p_quien, p_anotado);
  update public.nana_prendas set cantidad = cantidad - p_unidades, separado = null, estado = case when cantidad = p_unidades then 'vendido' else 'disponible' end where id = p_id;
  return 'ok';
end $$;

-- Cambia el estado de un pedido. O se hace todo o no se hace nada; si falta un producto devuelve «falta:nombre».
create function public.nana_pedido(p_id uuid, p_que text, p_quien text, p_pago text default '', p_anotado numeric default 0) returns text language plpgsql security definer set search_path to '' as $$
declare d public.nana_pedidos; x record; p public.nana_prendas; r text; a numeric := p_anotado; b numeric;
begin
  select * into d from public.nana_pedidos where id = p_id for update;
  if not found then return 'no existe'; end if;
  if p_que not in ('confirma', 'entrega', 'cancela') or d.estado not in ('nuevo', 'confirmado') or (p_que = 'confirma' and d.estado <> 'nuevo') then return 'cambio'; end if;
  if p_que = 'entrega' and p_anotado > d.total then return 'adelanto'; end if;
  begin
    for x in select (e->>'id')::uuid id, e->>'nombre' nombre, (e->>'precio')::numeric precio, (e->>'unidades')::int n from jsonb_array_elements(d.items) e order by 1 loop
      if d.estado = 'confirmado' then update public.nana_prendas set apartado = greatest(apartado - x.n, 0) where id = x.id; end if;
      if p_que = 'confirma' then
        select * into p from public.nana_prendas where id = x.id and borrado is null for update;
        if not found or p.estado not in ('disponible', 'separado') or p.cantidad - p.apartado < x.n then raise exception using errcode = 'NA001', message = x.nombre; end if;
        update public.nana_prendas set apartado = apartado + x.n where id = x.id;
      elsif p_que = 'entrega' then
        b := least(a, x.precio * x.n); a := a - b;
        r := public.nana_vende(x.id, x.n, x.precio, d.nombre, d.telefono, p_pago, 'Pedido ' || d.codigo, p_quien, b);
        if r <> 'ok' then raise exception using errcode = 'NA001', message = x.nombre; end if;
      end if;
    end loop;
    update public.nana_pedidos set estado = case p_que when 'confirma' then 'confirmado' when 'entrega' then 'entregado' else 'cancelado' end, quien = p_quien, cambio = now() where id = p_id;
  exception when sqlstate 'NA001' then return 'falta:' || sqlerrm; end;
  return 'ok';
end $$;

-- La copia diaria también guarda los pedidos
create or replace function public.nana_mantiene() returns uuid[] language plpgsql security definer set search_path to '' as $$
declare h date := (now() at time zone 'America/Lima')::date; f uuid[];
begin
  if not pg_try_advisory_xact_lock(hashtext('nana_mantiene')) then return '{}'; end if;
  if not exists (select 1 from nana_privado.copias where dia = h) then
    insert into nana_privado.copias (dia, datos) select h, jsonb_build_object(
      'prendas', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_prendas x), '[]'::jsonb),
      'ventas', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_ventas x), '[]'::jsonb),
      'movimientos', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_movimientos x), '[]'::jsonb),
      'pedidos', coalesce((select jsonb_agg(to_jsonb(x)) from public.nana_pedidos x), '[]'::jsonb),
      'ajustes', (select datos from public.nana_ajustes where id)) on conflict do nothing;
    delete from nana_privado.copias where dia not in (select dia from nana_privado.copias order by dia desc limit 14);
  end if;
  with b as (delete from public.nana_prendas where borrado < now() - interval '30 days' returning foto, fotos)
  select array_agg(distinct x) into f from b, unnest(array_append(b.fotos, b.foto)) x where x is not null;
  return coalesce(f, '{}');
end $$;
-- Las copias de antes de una columna nueva no la traen: se restauran solo las columnas que la copia tiene
create or replace function nana_privado.restaura(p_dia date) returns text language plpgsql set search_path to '' as $$
declare d jsonb; t text; c text; s text; n int; r text := '';
begin
  select datos into d from nana_privado.copias where dia = p_dia; if d is null then return 'no hay copia de ese día'; end if;
  foreach t in array array['prendas', 'ventas', 'movimientos', 'pedidos'] loop
    if coalesce(jsonb_array_length(d -> t), 0) = 0 then r := r || t || ': 0. '; continue; end if;
    select string_agg(quote_ident(column_name), ', '), string_agg(format('%1$I = excluded.%1$I', column_name), ', ') into c, s from information_schema.columns where table_schema = 'public' and table_name = 'nana_' || t and is_generated = 'NEVER' and d -> t -> 0 ? column_name;
    execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict (id) do update set %s', 'nana_' || t, c, c, 'nana_' || t, s) using d -> t;
    get diagnostics n = row_count; r := r || t || ': ' || n || '. ';
  end loop;
  return r;
end $$;
revoke all on function public.nana_pide(uuid, text, text, text, text, jsonb, text), public.nana_pedido(uuid, text, text, text, numeric) from public, anon, authenticated;
grant execute on function public.nana_pide(uuid, text, text, text, text, jsonb, text), public.nana_pedido(uuid, text, text, text, numeric) to service_role;
