-- CLAVE DEL EQUIPO: quien la tenga crea su perfil y entra de inmediato, como ayudante sin permisos extra. Sin ella nadie puede crear perfil.
-- La clave se guarda cifrada; la primera se puso a mano en la base y la principal la cambia en Perfil > Equipo.
create table nana_privado.equipo (id boolean primary key default true check (id), clave text not null, cambio timestamptz not null default now());
alter table nana_privado.equipo enable row level security;
revoke all on nana_privado.equipo from public, anon, authenticated;
-- da igual mayúsculas o espacios: se dicta por WhatsApp y se escribe en el celular
create function nana_privado.llana(t text) returns text language sql immutable set search_path to '' as $$ select lower(regexp_replace(coalesce(t, ''), '\s', '', 'g')) $$;
revoke all on function nana_privado.llana(text) from public, anon, authenticated;

-- Recibe {"equipo","nombre","usuario","clave"}. Devuelve {"token"} o {"error"}. La llama la pantalla de entrar, sin sesión.
create function public.nana_une(text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare q jsonb; u text; n text; c text; k text; e nana_privado.editores; quien uuid; cuenta text := repeat('#', 61); -- más larga que cualquier usuario: nadie más puede gastar estos intentos
begin
  if length($1) > 1500 then return '{"error": "datos"}'; end if;
  begin q := $1::jsonb; exception when others then return '{"error": "datos"}'; end;
  u := lower(trim(coalesce(q->>'usuario', ''))); n := left(trim(coalesce(q->>'nombre', '')), 60); c := coalesce(q->>'clave', ''); k := nana_privado.llana(q->>'equipo');
  if u = '' or length(u) > 60 or octet_length(c) > 72 or octet_length(k) > 72 then return '{"error": "datos"}'; end if;
  if length(c) < 8 then return '{"error": "corta"}'; end if;
  perform pg_advisory_xact_lock(hashtext('nana_solicita'));
  delete from nana_privado.intentos where cuando < now() - interval '15 minutes';
  if (select count(*) from nana_privado.intentos where usuario = cuenta) >= 20 then return '{"error": "espera"}'; end if;
  if not exists (select 1 from nana_privado.equipo x where x.clave = extensions.crypt(k, x.clave)) then insert into nana_privado.intentos (usuario) values (cuenta); return '{"error": "equipo"}'; end if;
  select * into e from nana_privado.editores where usuario = u;
  if e.id is not null and not e.pendiente then return '{"error": "ocupado"}'; end if;
  if e.id is null and n = '' then return '{"error": "datos"}'; end if;
  if (select count(*) from nana_privado.editores where not pendiente) + (select count(*) from nana_privado.codigos where usado is null and vence > now() and editor is null) >= 10 then return '{"error": "lleno"}'; end if;
  if e.id is null then insert into nana_privado.editores (usuario, clave, nombre) values (u, extensions.crypt(c, extensions.gen_salt('bf', 10)), n) returning id into quien;
  else -- el perfil que esperaba aprobación entra con la clave que escriba ahora
    update nana_privado.editores set pendiente = false, activo = true, permisos = '{}', clave = extensions.crypt(c, extensions.gen_salt('bf', 10)), nombre = case when n = '' then nombre else n end where id = e.id returning id, nombre into quien, n;
  end if;
  delete from nana_privado.intentos where usuario = u;
  insert into public.nana_actividad (quien, que) values (n, 'creó su perfil con la clave del equipo');
  return jsonb_build_object('token', nana_privado.abre_sesion(quien));
end $$;
-- Solo la principal la cambia. Recibe {"t": sesión, "clave"}
create function public.nana_pon_equipo(text) returns text language plpgsql security definer set search_path to '' as $$
declare q jsonb; yo jsonb; k text;
begin
  if length($1) > 700 then return 'datos'; end if;
  begin q := $1::jsonb; exception when others then return 'datos'; end;
  if coalesce(q->>'t', '') !~ '^[0-9a-f]{64}$' then return 'sesion'; end if;
  yo := public.nana_quien(q->>'t'); if yo is null then return 'sesion'; end if;
  if yo->>'rol' <> 'principal' then return 'permiso'; end if;
  k := nana_privado.llana(q->>'clave'); if length(k) < 8 then return 'corta'; end if; if octet_length(k) > 72 then return 'datos'; end if;
  insert into nana_privado.equipo (clave) values (extensions.crypt(k, extensions.gen_salt('bf', 10))) on conflict (id) do update set clave = excluded.clave, cambio = now();
  delete from nana_privado.intentos where usuario = repeat('#', 61);
  insert into public.nana_actividad (quien, que) values (yo->>'nombre', 'cambió la clave del equipo');
  return 'ok';
end $$;
revoke all on function public.nana_une(text), public.nana_pon_equipo(text) from public, authenticated;
grant execute on function public.nana_une(text), public.nana_pon_equipo(text) to anon, service_role;
-- La puerta antigua, sin clave del equipo, queda cerrada
create or replace function public.nana_solicita(p_nombre text, p_usuario text, p_clave text) returns text language sql security definer set search_path to '' as $$ select 'equipo'::text $$;
