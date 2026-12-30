-- Grupo de WhatsApp de la tienda: «grupo» en ajustes guarda el enlace de invitación, o vacío. Sale en el catálogo.
-- Lo cambia la principal o quien tiene permiso de ventas. Recibe {"t": sesión, "g": enlace}
create function public.nana_pon_grupo(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; g text;
begin
  if length($1) > 1000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' is distinct from 'principal' and not coalesce((yo->'permisos'->>'ventas')::boolean, false) then return 'permiso'; end if;
  g := q->>'g'; if g is null or g <> '' and g !~ '^https://chat[.]whatsapp[.]com/[A-Za-z0-9]{10,40}$' then return 'datos'; end if;
  update public.nana_ajustes set datos = datos || jsonb_build_object('grupo', g), version = clock_timestamp() where id;
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', case when g = '' then 'quitó el grupo de WhatsApp del catálogo' else 'cambió el grupo de WhatsApp del catálogo' end);
  return 'ok';
end $$;
revoke all on function public.nana_pon_grupo(text) from public, authenticated;
grant execute on function public.nana_pon_grupo(text) to anon, service_role;
-- Se conserva cuando se guardan los demás ajustes
do $x$ declare f text := pg_get_functiondef('nana_privado.guarda_whatsapps()'::regprocedure); n text; begin
  n := regexp_replace(f, '  return new;', $a$  if old.datos ? 'grupo' and not new.datos ? 'grupo' then new.datos := new.datos || jsonb_build_object('grupo', old.datos->'grupo'); end if;
  return new;$a$); if n = f then raise exception 'no se encontró'; end if; execute n; end $x$;
