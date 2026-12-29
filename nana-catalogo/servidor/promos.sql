-- Promos por sección, las arma el equipo. En datos.promos: {"Sección": {k, n, m, x}}
--  nxm: lleva n y paga m (gratis los más baratos)   fijo: n por x soles   seg: el segundo con x% menos
--  pct: x% menos en todo                            todo: todo a x soles
create function nana_privado.promo(p jsonb) returns jsonb language plpgsql immutable set search_path to '' as $$
declare k text := p->>'k'; n int; m int; x numeric;
begin
  if jsonb_typeof(p) is distinct from 'object' or k is null then return null; end if;
  if coalesce(p->>'n', '0') !~ '^[0-9]{1,2}$' or coalesce(p->>'m', '0') !~ '^[0-9]{1,2}$' or coalesce(p->>'x', '0') !~ '^[0-9]{1,6}([.][0-9]{1,2})?$' then return null; end if;
  n := coalesce(p->>'n', '0'); m := coalesce(p->>'m', '0'); x := coalesce(p->>'x', '0');
  return case
    when k = 'nxm' and n between 2 and 10 and m between 1 and n - 1 then jsonb_build_object('k', k, 'n', n, 'm', m)
    when k = 'fijo' and n between 2 and 10 and x > 0 then jsonb_build_object('k', k, 'n', n, 'x', x)
    when k = 'seg' and x between 1 and 100 and x = trunc(x) then jsonb_build_object('k', k, 'x', x)
    when k = 'pct' and x between 1 and 90 and x = trunc(x) then jsonb_build_object('k', k, 'x', x)
    when k = 'todo' and x > 0 then jsonb_build_object('k', k, 'x', x) end;
end $$;

-- q: {t, l: [{s: nombre, de: nombre anterior, p: promo o null}], q: [secciones que se quitan]}. Sin «p» la promo queda como estaba.
create or replace function public.nana_pon_secciones(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; x jsonb; n text; ya text[] := '{}'; mapa jsonb := '{}'; antes jsonb; promos jsonb := '{}'; r jsonb;
begin
  if length($1) > 12000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if jsonb_typeof(q->'l') is distinct from 'array' or jsonb_typeof(coalesce(q->'q', '[]')) <> 'array' then return 'datos'; end if;
  if jsonb_array_length(q->'l') > 30 or jsonb_array_length(coalesce(q->'q', '[]')) > 30 then return 'datos'; end if;
  select coalesce(datos->'promos', '{}') into antes from public.nana_ajustes where id for update;
  for x in select e from jsonb_array_elements(q->'l') e loop
    n := left(btrim(regexp_replace(coalesce(x->>'s', ''), '\s+', ' ', 'g')), 40);
    if n = '' or lower(n) = any(select lower(u) from unnest(ya) u) then return 'datos'; end if; ya := ya || n;
    if coalesce(x->>'de', '') <> '' and x->>'de' <> n then mapa := mapa || jsonb_build_object(x->>'de', n); end if;
    if not x ? 'p' then r := antes->coalesce(nullif(x->>'de', ''), n);
    elsif x->'p' = 'null' then r := null;
    else r := nana_privado.promo(x->'p'); if r is null then return 'datos'; end if; end if;
    if r is not null then promos := promos || jsonb_build_object(n, r); end if;
  end loop;
  for n in select e from jsonb_array_elements_text(coalesce(q->'q', '[]')) e loop
    if n <> '' and not n = any(ya) then mapa := mapa || jsonb_build_object(n, ''); end if;
  end loop;
  if mapa <> '{}' then update public.nana_prendas set categoria = mapa->>categoria where mapa ? categoria; end if;
  update public.nana_ajustes set datos = datos || jsonb_build_object('secciones', to_jsonb(ya), 'promos', promos), version = clock_timestamp() where id;
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', case when promos <> antes and mapa = '{}' then 'cambió las promos del catálogo' else 'cambió las secciones del catálogo' end);
  return 'ok';
end $$;

-- El pedido nace con la promo ya puesta: cada unidad queda con lo que de verdad se cobra, y «lista» guarda su precio normal.
-- Así el total, los pagos, la entrega y el dinero cuadran sin tocar nada más. Es la misma cuenta que Promo.cuenta en tipos.js.
create or replace function public.nana_pide(p_id uuid, p_nombre text, p_telefono text, p_distrito text, p_nota text, p_items jsonb, p_origen text)
 returns text language plpgsql security definer set search_path to '' as $function$
declare L jsonb; t numeric; promos jsonb;
begin
  if exists (select 1 from public.nana_pedidos where id = p_id) then return 'ok'; end if;
  if (select count(*) from public.nana_pedidos where origen = p_origen and creado > now() - interval '1 hour') >= 30
    or (select count(*) from public.nana_pedidos where creado > now() - interval '1 day') >= 500 then return 'espera'; end if;
  select coalesce(datos->'promos', '{}') into promos from public.nana_ajustes where id;
  with base as (
    select p.id, w.v, trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(w.v->>'c', ''), 'talla ' || nullif(w.v->>'t', ''))) nombre, p.precio, x.n, p.categoria cat, promos->p.categoria pr
    from (select (e->>'id')::uuid id, e->>'t' t, e->>'c' c, least(sum((e->>'n')::int), 999) n from jsonb_array_elements(p_items) e group by 1, 2, 3) x
    join public.nana_prendas p on p.id = x.id
    cross join lateral (select case when jsonb_array_length(p.variantes) = 0 then jsonb_build_object('t', p.talla, 'c', p.color) else nana_privado.variante(p.variantes, x.t, x.c) end v) w
    where w.v is not null and p.borrado is null and not p.oculto and p.precio is not null and (p.marca <> '' or p.prenda <> '')
  ), u as (
    select b.*, round(b.precio * 100) ce, b.pr->>'k' k, round((b.pr->>'x')::numeric * 100) x, (b.pr->>'m')::int m,
      case b.pr->>'k' when 'nxm' then (b.pr->>'n')::int when 'fijo' then (b.pr->>'n')::int when 'seg' then 2 else 1 end tam,
      row_number() over (partition by b.cat order by b.precio desc, b.id, b.v->>'i', g) - 1 rn, count(*) over (partition by b.cat) tot
    from base b cross join lateral generate_series(1, b.n) g
  ), h as (
    select u.*, rn % tam pos, rn < tot - tot % tam lleno, sum(ce) over (partition by cat, rn / tam) suma, sum(ce) over (partition by cat, rn / tam order by rn) va from u
  ), f as (
    select h.*, case
      when k = 'nxm' and lleno and pos >= m then 0
      when k = 'fijo' and lleno and suma > x then floor(x * va / suma) - floor(x * (va - ce) / suma)
      when k = 'seg' and lleno and pos = 1 then round(ce * (10000 - x) / 10000)
      when k = 'pct' then round(ce * (10000 - x) / 10000)
      when k = 'todo' then least(ce, x) else ce end cobra from h
  ), j as (select id, v, nombre, precio, cobra, count(*) n from f group by 1, 2, 3, 4, 5)
  select jsonb_agg(jsonb_build_object('id', id, 't', v->>'t', 'c', v->>'c', 'nombre', nombre, 'precio', round(cobra / 100, 2)::float8, 'unidades', n) || case when cobra < round(precio * 100) then jsonb_build_object('lista', precio) else '{}' end order by id, v->>'i', cobra desc), sum(cobra * n) / 100
  into L, t from j;
  if L is null then return 'no existe'; end if;
  insert into public.nana_pedidos (id, nombre, telefono, distrito, nota, items, total, origen) values (p_id, p_nombre, p_telefono, p_distrito, p_nota, L, t, p_origen) on conflict (id) do nothing;
  return case when found then 'nuevo' else 'ok' end;
end $function$;

-- Guardar los ajustes de la tienda no borra las promos
do $x$ declare f text := pg_get_functiondef('nana_privado.guarda_whatsapps()'::regprocedure); n text; begin
  n := regexp_replace(f, '  return new;', $a$  if old.datos ? 'promos' and not new.datos ? 'promos' then new.datos := new.datos || jsonb_build_object('promos', old.datos->'promos'); end if;
  return new;$a$); if n = f then raise exception 'no se encontró'; end if; execute n; end $x$;
