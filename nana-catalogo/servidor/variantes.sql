-- TALLAS Y COLORES: un producto puede tener varias, cada una con su stock.
-- variantes = [{"t": talla, "c": color, "n": unidades, "a": apartadas en pedidos}]. Vacío = producto de una sola talla, como siempre.
alter table public.nana_prendas add column variantes jsonb not null default '[]' check (jsonb_typeof(variantes) = 'array' and jsonb_array_length(variantes) <= 60);
alter table public.nana_prendas drop constraint nana_prendas_talla_check, drop constraint nana_prendas_color_check,
  add constraint nana_prendas_talla_check check (length(talla) <= 400), add constraint nana_prendas_color_check check (length(color) <= 400);
grant select (variantes) on public.nana_prendas to anon, authenticated;
alter table public.nana_ventas add column variante jsonb;

-- Con variantes, las unidades, lo apartado, la talla y el color del producto salen siempre de ellas
create function nana_privado.suma_variantes() returns trigger language plpgsql set search_path to '' as $$
begin
  select sum((e->>'n')::int), sum((e->>'a')::int) into new.cantidad, new.apartado from jsonb_array_elements(new.variantes) e;
  select coalesce(left(string_agg(x, ', ' order by i), 400), '') into new.talla from (select e->>'t' x, min(i) i from jsonb_array_elements(new.variantes) with ordinality q(e, i) where e->>'t' <> '' group by 1) s;
  select coalesce(left(string_agg(x, ', ' order by i), 400), '') into new.color from (select e->>'c' x, min(i) i from jsonb_array_elements(new.variantes) with ordinality q(e, i) where e->>'c' <> '' group by 1) s;
  return new;
end $$;
create trigger nana_variantes before insert or update on public.nana_prendas for each row when (jsonb_array_length(new.variantes) > 0) execute function nana_privado.suma_variantes();

-- La variante pedida, o nada si no existe. Un producto sin tallas (o sin colores) no compara ese dato.
create function nana_privado.variante(v jsonb, p_t text, p_c text) returns jsonb language sql immutable set search_path to '' as $$
  select e || jsonb_build_object('i', i - 1) from jsonb_array_elements(v) with ordinality q(e, i) where e->>'t' in ('', p_t) and e->>'c' in ('', p_c) order by i limit 1 $$;
-- Suma o resta unidades y apartadas a una variante
create function nana_privado.ajusta(v jsonb, x jsonb, dn int, da int) returns jsonb language sql immutable set search_path to '' as $$
  select case when x is null then v else jsonb_set(v, array[x->>'i'], (x - 'i') || jsonb_build_object('n', least(greatest((x->>'n')::int + dn, 0), 9999), 'a', greatest((x->>'a')::int + da, 0))) end $$;

-- Guarda tallas y colores. «de» es la cantidad que veía quien edita: si mientras tanto se vendió una, no se pierde ese descuento.
create function public.nana_variantes(p_id uuid, p jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare d public.nana_prendas; r jsonb; a int;
begin
  select * into d from public.nana_prendas where id = p_id and borrado is null for update; if not found then return 'no existe'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('t', e->>'t', 'c', e->>'c', 'n', case when o is null or e->>'de' is null then (e->>'n')::int else least(greatest((o->>'n')::int + (e->>'n')::int - (e->>'de')::int, 0), 9999) end, 'a', coalesce((o->>'a')::int, 0)) order by i), '[]'), coalesce(sum((o->>'a')::int), 0)
  into r, a from jsonb_array_elements(p) with ordinality q(e, i) left join jsonb_array_elements(d.variantes) o on o->>'t' = e->>'t' and o->>'c' = e->>'c';
  -- No se quita ni se deja sin unidades algo que ya está apartado para una clienta
  if a <> d.apartado or exists (select 1 from jsonb_array_elements(r) e where (e->>'n')::int < (e->>'a')::int) then return 'apartado'; end if;
  update public.nana_prendas set variantes = r where id = p_id;
  return 'ok';
end $$;

create or replace function public.nana_pide(p_id uuid, p_nombre text, p_telefono text, p_distrito text, p_nota text, p_items jsonb, p_origen text) returns text language plpgsql security definer set search_path to '' as $$
declare L jsonb; t numeric;
begin
  if exists (select 1 from public.nana_pedidos where id = p_id) then return 'ok'; end if;
  if (select count(*) from public.nana_pedidos where origen = p_origen and creado > now() - interval '1 hour') >= 30
    or (select count(*) from public.nana_pedidos where creado > now() - interval '1 day') >= 500 then return 'espera'; end if;
  select jsonb_agg(jsonb_build_object('id', p.id, 't', w.v->>'t', 'c', w.v->>'c', 'nombre', trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(w.v->>'c', ''), 'talla ' || nullif(w.v->>'t', ''))), 'precio', p.precio, 'unidades', x.n) order by p.id, w.v->>'i'), sum(p.precio * x.n)
  into L, t from (select (e->>'id')::uuid id, e->>'t' t, e->>'c' c, least(sum((e->>'n')::int), 999) n from jsonb_array_elements(p_items) e group by 1, 2, 3) x
  join public.nana_prendas p on p.id = x.id
  cross join lateral (select case when jsonb_array_length(p.variantes) = 0 then jsonb_build_object('t', p.talla, 'c', p.color) else nana_privado.variante(p.variantes, x.t, x.c) end v) w
  where w.v is not null and p.borrado is null and not p.oculto and p.precio is not null and (p.marca <> '' or p.prenda <> '');
  if L is null then return 'no existe'; end if;
  insert into public.nana_pedidos (id, nombre, telefono, distrito, nota, items, total, origen) values (p_id, p_nombre, p_telefono, p_distrito, p_nota, L, t, p_origen) on conflict (id) do nothing;
  return case when found then 'nuevo' else 'ok' end;
end $$;

drop function public.nana_vende(uuid, int, numeric, text, text, text, text, text, numeric);
create function public.nana_vende(p_id uuid, p_unidades int, p_precio numeric, p_clienta text, p_telefono text, p_pago text, p_nota text, p_quien text, p_anotado numeric default 0, p_talla text default null, p_color text default null) returns text language plpgsql security definer set search_path to '' as $$
declare p public.nana_prendas; v jsonb; q jsonb;
begin
  select * into p from public.nana_prendas where id = p_id and borrado is null for update;
  if not found then return 'no existe'; end if;
  if jsonb_array_length(p.variantes) > 0 then
    v := nana_privado.variante(p.variantes, p_talla, p_color); if v is null then return 'variante'; end if; q := v;
  else q := jsonb_build_object('t', p.talla, 'c', p.color, 'n', p.cantidad, 'a', p.apartado); end if;
  if p.estado = 'vendido' or (q->>'n')::int < p_unidades or p_unidades < 1 then return 'stock'; end if;
  if (q->>'n')::int - (q->>'a')::int < p_unidades then return 'apartado'; end if;
  if p_anotado > p_precio * p_unidades then return 'adelanto'; end if;
  insert into public.nana_ventas (prenda, nombre, foto, unidades, precio, costo, clienta, telefono, pago, nota, quien, anotado, variante)
  values (p.id, trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(q->>'c', ''), 'talla ' || nullif(q->>'t', ''))), p.foto, p_unidades, p_precio, p.costo, p_clienta, p_telefono, p_pago, p_nota, p_quien, p_anotado, jsonb_build_object('t', q->>'t', 'c', q->>'c'));
  update public.nana_prendas set cantidad = cantidad - p_unidades, variantes = nana_privado.ajusta(variantes, v, -p_unidades, 0), separado = null, estado = case when cantidad = p_unidades then 'vendido' else 'disponible' end where id = p_id;
  return 'ok';
end $$;

-- Anular devuelve las unidades a su misma talla y color; si esa variante ya no está, se vuelve a crear
create or replace function public.nana_anula_venta(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $$
declare v public.nana_ventas; p public.nana_prendas; x jsonb; n jsonb := '[]';
begin
  delete from public.nana_ventas where id = p_id returning * into v; if not found then return false; end if;
  select * into p from public.nana_prendas where id = v.prenda for update; if not found then return true; end if;
  if jsonb_array_length(p.variantes) > 0 then
    x := nana_privado.variante(p.variantes, v.variante->>'t', v.variante->>'c');
    n := case when x is not null then nana_privado.ajusta(p.variantes, x, v.unidades, 0) else p.variantes || jsonb_build_object('t', coalesce(v.variante->>'t', ''), 'c', coalesce(v.variante->>'c', ''), 'n', v.unidades, 'a', 0) end;
  end if;
  update public.nana_prendas set variantes = n, cantidad = least(cantidad + v.unidades, 9999), estado = case when estado = 'vendido' then 'disponible' else estado end where id = p.id;
  return true;
end $$;

create or replace function public.nana_pedido(p_id uuid, p_que text, p_quien text, p_pago text default '', p_anotado numeric default 0) returns text language plpgsql security definer set search_path to '' as $$
declare d public.nana_pedidos; x record; p public.nana_prendas; v jsonb; r text; a numeric := p_anotado; b numeric;
begin
  select * into d from public.nana_pedidos where id = p_id for update;
  if not found then return 'no existe'; end if;
  if p_que not in ('confirma', 'entrega', 'cancela') or d.estado not in ('nuevo', 'confirmado') or (p_que = 'confirma' and d.estado <> 'nuevo') then return 'cambio'; end if;
  if p_que = 'entrega' and p_anotado > d.total then return 'adelanto'; end if;
  begin
    for x in select (e->>'id')::uuid id, e->>'t' t, e->>'c' c, e->>'nombre' nombre, (e->>'precio')::numeric precio, (e->>'unidades')::int n from jsonb_array_elements(d.items) e order by 1, 2, 3 loop
      if d.estado = 'confirmado' then update public.nana_prendas set apartado = greatest(apartado - x.n, 0), variantes = nana_privado.ajusta(variantes, nana_privado.variante(variantes, x.t, x.c), 0, -x.n) where id = x.id; end if;
      if p_que = 'confirma' then
        select * into p from public.nana_prendas where id = x.id and borrado is null for update;
        if not found or p.estado not in ('disponible', 'separado') or p.cantidad - p.apartado < x.n then raise exception using errcode = 'NA001', message = x.nombre; end if;
        v := nana_privado.variante(p.variantes, x.t, x.c);
        if jsonb_array_length(p.variantes) > 0 and (v is null or (v->>'n')::int - (v->>'a')::int < x.n) then raise exception using errcode = 'NA001', message = x.nombre; end if;
        update public.nana_prendas set apartado = apartado + x.n, variantes = nana_privado.ajusta(variantes, v, 0, x.n) where id = x.id;
      elsif p_que = 'entrega' then
        b := least(a, x.precio * x.n); a := a - b;
        r := public.nana_vende(x.id, x.n, x.precio, d.nombre, d.telefono, p_pago, 'Pedido ' || d.codigo, p_quien, b, x.t, x.c);
        if r <> 'ok' then raise exception using errcode = 'NA001', message = x.nombre; end if;
      end if;
    end loop;
    update public.nana_pedidos set estado = case p_que when 'confirma' then 'confirmado' when 'entrega' then 'entregado' else 'cancelado' end, quien = p_quien, cambio = now() where id = p_id;
  exception when sqlstate 'NA001' then return 'falta:' || sqlerrm; end;
  return 'ok';
end $$;
revoke all on function nana_privado.suma_variantes(), nana_privado.variante(jsonb, text, text), nana_privado.ajusta(jsonb, jsonb, int, int), public.nana_variantes(uuid, jsonb), public.nana_vende(uuid, int, numeric, text, text, text, text, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.nana_variantes(uuid, jsonb), public.nana_vende(uuid, int, numeric, text, text, text, text, text, numeric, text, text) to service_role;
-- Lo agotado se sigue viendo aunque todas sus tallas estén en 0
alter policy "nana: el publico ve lo que se ofrece" on public.nana_prendas using (borrado is null and estado <> 'vendido' and not oculto and (cantidad > 0 or estado = 'agotado') and precio is not null and (marca <> '' or prenda <> ''));
