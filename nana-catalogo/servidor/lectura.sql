-- LECTURA RÁPIDA: todo lo de la administración en un solo viaje, directo a la base y sin esperar a que despierte la función.
-- Recibe el texto {"t": sesión, "v": huella de lo último visto}. Sin una sesión válida devuelve null. Es lo único de administración que puede llamar «anon»: la sesión (64 letras al azar) se revisa aquí adentro.
create function public.nana_lee(text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; jefa boolean; caja boolean; costos boolean; d jsonb; ve text;
begin
  if length($1) > 500 then return null; end if;
  begin q := $1::jsonb; exception when others then return null; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return null; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return null; end if;
  jefa := yo->>'rol' = 'principal'; caja := jefa or coalesce((yo->'permisos'->>'ventas')::boolean, false); costos := jefa or coalesce((yo->'permisos'->>'costos')::boolean, false);
  d := jsonb_build_object('yo', yo, 'ajustes', (select datos from public.nana_ajustes where id),
    'prendas', (select coalesce(jsonb_agg(case when costos then to_jsonb(p) else to_jsonb(p) - 'costo' end order by p.creado desc, p.id), '[]') from (select * from public.nana_prendas where borrado is null order by creado desc, id limit 5000) p),
    'ventas', case when caja then (select coalesce(jsonb_agg(case when costos then to_jsonb(v) else to_jsonb(v) - 'costo' end order by v.fecha desc, v.id), '[]') from (select * from public.nana_ventas order by fecha desc, id limit 5000) v) end,
    'movimientos', case when caja then (select coalesce(jsonb_agg(to_jsonb(m) order by m.fecha desc, m.creado desc, m.id), '[]') from (select * from public.nana_movimientos order by fecha desc, creado desc, id limit 5000) m) end,
    'equipo', case when jefa then public.nana_equipo() end,
    'actividad', case when jefa then (select coalesce(jsonb_agg(to_jsonb(a) order by a.id desc), '[]') from (select * from public.nana_actividad order by id desc limit 60) a) end,
    'papelera', case when jefa or coalesce((yo->'permisos'->>'borrar')::boolean, false) then (select coalesce(jsonb_agg(to_jsonb(b) order by b.borrado desc), '[]') from (select id, foto, marca, prenda, color, talla, precio, borrado, borrado_por from public.nana_prendas where borrado is not null order by borrado desc limit 1000) b) end,
    'pedidos', case when caja then (select coalesce(jsonb_agg(to_jsonb(o) order by o.creado desc), '[]') from (select id, codigo, nombre, telefono, distrito, nota, items, total, estado, quien, creado, cambio from public.nana_pedidos order by creado desc limit 500) o) end);
  ve := md5(d::text);
  return case when q->>'v' = ve then '{"igual": true}' else d || jsonb_build_object('v', ve) end;
end $$;
revoke all on function public.nana_lee(text) from public, authenticated;
grant execute on function public.nana_lee(text) to anon, service_role;
