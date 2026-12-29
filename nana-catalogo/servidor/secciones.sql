-- Secciones del catálogo: las crea el equipo, en el orden que quiera. Cada producto sigue guardando la suya en «categoria».
-- q: {t, l: [{s: nombre, de: nombre anterior}], q: [secciones que se quitan]}
create function public.nana_pon_secciones(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; x jsonb; n text; ya text[] := '{}'; mapa jsonb := '{}';
begin
  if length($1) > 8000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if jsonb_typeof(q->'l') is distinct from 'array' or jsonb_typeof(coalesce(q->'q', '[]')) <> 'array' then return 'datos'; end if;
  if jsonb_array_length(q->'l') > 30 or jsonb_array_length(coalesce(q->'q', '[]')) > 30 then return 'datos'; end if;
  for x in select e from jsonb_array_elements(q->'l') e loop
    n := left(btrim(regexp_replace(coalesce(x->>'s', ''), '\s+', ' ', 'g')), 40);
    if n = '' or lower(n) = any(select lower(u) from unnest(ya) u) then return 'datos'; end if; ya := ya || n;
    if coalesce(x->>'de', '') <> '' and x->>'de' <> n then mapa := mapa || jsonb_build_object(x->>'de', n); end if;
  end loop;
  for n in select e from jsonb_array_elements_text(coalesce(q->'q', '[]')) e loop
    if n <> '' and not n = any(ya) then mapa := mapa || jsonb_build_object(n, ''); end if;
  end loop;
  if mapa <> '{}' then update public.nana_prendas set categoria = mapa->>categoria where mapa ? categoria; end if;
  update public.nana_ajustes set datos = datos || jsonb_build_object('secciones', to_jsonb(ya)), version = clock_timestamp() where id;
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'cambió las secciones del catálogo');
  return 'ok';
end $$;
revoke all on function public.nana_pon_secciones(text) from public, authenticated;
grant execute on function public.nana_pon_secciones(text) to anon, service_role;

-- Guardar los ajustes de la tienda no borra las secciones
do $x$ declare f text := pg_get_functiondef('nana_privado.guarda_whatsapps()'::regprocedure); n text; begin
  n := regexp_replace(f, '  return new;', $a$  if old.datos ? 'secciones' and not new.datos ? 'secciones' then new.datos := new.datos || jsonb_build_object('secciones', old.datos->'secciones'); end if;
  return new;$a$); if n = f then raise exception 'no se encontró'; end if; execute n; end $x$;
