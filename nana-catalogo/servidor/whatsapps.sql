-- Varios WhatsApp en la tienda. Se guardan en ajustes: «whatsapps» es la lista [{n: número, q: quién atiende}] y «whatsapp» el primero.
-- Los cambia la principal o quien tiene permiso de ventas. Recibe {"t": sesión, "l": [{"n", "q"}]}
create function public.nana_pon_whatsapp(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; x jsonb; l jsonb := '[]'; n text; ya text[] := '{}';
begin
  if length($1) > 2000 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' is distinct from 'principal' and not coalesce((yo->'permisos'->>'ventas')::boolean, false) then return 'permiso'; end if;
  if jsonb_typeof(q->'l') is distinct from 'array' then return 'datos'; end if;
  if jsonb_array_length(q->'l') > 5 then return 'datos'; end if;
  for x in select e from jsonb_array_elements(q->'l') e loop
    n := x->>'n'; if coalesce(n, '') !~ '^[1-9][0-9]{9,14}$' or n = any(ya) then return 'datos'; end if;
    ya := ya || n; l := l || jsonb_build_object('n', n, 'q', left(btrim(coalesce(x->>'q', '')), 30));
  end loop;
  update public.nana_ajustes set datos = datos || jsonb_build_object('whatsapps', l, 'whatsapp', coalesce(ya[1], '')) where id;
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'cambió los WhatsApp de la tienda');
  return 'ok';
end $$;
revoke all on function public.nana_pon_whatsapp(text) from public, authenticated;
grant execute on function public.nana_pon_whatsapp(text) to anon, service_role;
-- La función «nana» reescribe los ajustes sin conocer la lista: aquí se conserva
create function nana_privado.guarda_whatsapps() returns trigger language plpgsql set search_path to '' as $$
begin
  if old.datos ? 'whatsapps' and not new.datos ? 'whatsapps' then new.datos := new.datos || jsonb_build_object('whatsapps', old.datos->'whatsapps', 'whatsapp', old.datos->'whatsapp'); end if;
  return new;
end $$;
revoke all on function nana_privado.guarda_whatsapps() from public;
create trigger nana_whatsapps before update of datos on public.nana_ajustes for each row execute function nana_privado.guarda_whatsapps();
