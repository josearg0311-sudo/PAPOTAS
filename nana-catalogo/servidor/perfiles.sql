-- Perfiles: cualquiera puede pedir uno, pero no entra hasta que la persona principal lo aprueba
alter table nana_privado.editores add column pendiente boolean not null default false, add column foto uuid, add column creado timestamptz not null default now();

create function public.nana_solicita(p_nombre text, p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := lower(trim(p_usuario));
begin
  perform pg_advisory_xact_lock(hashtext('nana_solicita'));
  delete from nana_privado.editores where pendiente and creado < now() - interval '14 days';
  if (select count(*) from nana_privado.editores where pendiente) >= 10 then return 'solicitudes'; end if;
  if exists (select 1 from nana_privado.editores where usuario = u) then return 'ocupado'; end if;
  insert into nana_privado.editores (usuario, clave, nombre, activo, pendiente) values (u, extensions.crypt(p_clave, extensions.gen_salt('bf', 10)), left(p_nombre, 60), false, true);
  return 'ok';
end $$;
create or replace function public.nana_entra(p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := left(lower(trim(p_usuario)), 60); e nana_privado.editores;
begin
  delete from nana_privado.intentos where cuando < now() - interval '15 minutes';
  if (select count(*) from nana_privado.intentos where usuario = u) >= 8 then return 'espera'; end if;
  select * into e from nana_privado.editores where usuario = u and (activo or pendiente);
  if e.id is null or e.clave <> extensions.crypt(p_clave, e.clave) then insert into nana_privado.intentos (usuario) values (u); return null; end if;
  delete from nana_privado.intentos where usuario = u;
  if e.pendiente then return 'pendiente'; end if;
  return nana_privado.abre_sesion(e.id);
end $$;
-- «ultima» se anota cada 10 minutos: si cambiara en cada consulta, la app volvería a bajar todo
create or replace function public.nana_quien(p_token text) returns jsonb language sql volatile security definer set search_path to '' as $$
  update nana_privado.editores e set ultima = case when e.ultima > now() - interval '10 minutes' then e.ultima else now() end from nana_privado.sesiones s
  where s.huella = nana_privado.huella(p_token) and s.vence > now() and e.id = s.editor and e.activo
  returning jsonb_build_object('id', e.id, 'usuario', e.usuario, 'nombre', case when e.nombre = '' then e.usuario else e.nombre end, 'rol', e.rol, 'permisos', e.permisos, 'foto', e.foto) $$;
create or replace function public.nana_equipo() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'personas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'usuario', usuario, 'nombre', nombre, 'rol', rol, 'permisos', permisos, 'activo', activo, 'ultima', ultima, 'foto', foto) order by rol desc, usuario) from nana_privado.editores where not pendiente), '[]'::jsonb),
    'solicitudes', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'usuario', usuario, 'nombre', nombre, 'creado', creado) order by creado) from nana_privado.editores where pendiente), '[]'::jsonb),
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('id', huella, 'nombre', nombre, 'permisos', permisos, 'vence', vence) order by vence) from nana_privado.codigos where usado is null and vence > now() and editor is null), '[]'::jsonb)) $$;
create or replace function public.nana_invita(p_nombre text, p_permisos jsonb, p_editor uuid) returns text language plpgsql security definer set search_path to '' as $$
declare t text := encode(extensions.gen_random_bytes(12), 'hex');
begin
  if p_editor is null and (select count(*) from nana_privado.editores where not pendiente) + (select count(*) from nana_privado.codigos where usado is null and vence > now() and editor is null) >= 10 then return 'lleno'; end if;
  if p_editor is not null then delete from nana_privado.codigos where editor = p_editor and usado is null; end if;
  insert into nana_privado.codigos (huella, vence, nombre, permisos, editor) values (nana_privado.huella(t), now() + interval '7 days', left(p_nombre, 60), p_permisos, p_editor);
  return t;
end $$;
-- «sí» a una solicitud: 'ok', 'lleno' o null si ya no existe
create function public.nana_aprueba(p_id uuid, p_permisos jsonb) returns text language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from nana_privado.editores where not pendiente) + (select count(*) from nana_privado.codigos where usado is null and vence > now() and editor is null) >= 10 then return 'lleno'; end if;
  update nana_privado.editores set pendiente = false, activo = true, permisos = p_permisos where id = p_id and pendiente;
  return case when found then 'ok' end;
end $$;
-- una solicitud no se «reactiva»: solo entra con nana_aprueba
create or replace function public.nana_miembro(p_id text, p_que text, p_permisos jsonb) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if p_que = 'anula' then delete from nana_privado.codigos where huella = p_id and usado is null and editor is null; return found; end if;
  if p_que = 'permisos' then update nana_privado.editores set permisos = p_permisos where id = p_id::uuid and rol = 'ayudante';
  elsif p_que = 'pausa' then
    update nana_privado.editores set activo = false where id = p_id::uuid and rol = 'ayudante';
    if found then delete from nana_privado.sesiones where editor = p_id::uuid; return true; end if;
  elsif p_que = 'activa' then update nana_privado.editores set activo = true where id = p_id::uuid and rol = 'ayudante' and not pendiente;
  elsif p_que = 'quita' then delete from nana_privado.editores where id = p_id::uuid and rol = 'ayudante';
  else return false; end if;
  return found;
end $$;
-- cada quien cambia su nombre y su foto; devuelve la foto anterior
create function public.nana_perfil(p_id uuid, p_nombre text, p_foto uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare v uuid;
begin
  select foto into v from nana_privado.editores where id = p_id for update;
  update nana_privado.editores set nombre = left(p_nombre, 60), foto = p_foto where id = p_id;
  return case when v is distinct from p_foto then v end;
end $$;
create function public.nana_mi_clave(p_id uuid, p_actual text, p_nueva text, p_token text) returns text language plpgsql security definer set search_path to '' as $$
declare e nana_privado.editores;
begin
  select * into e from nana_privado.editores where id = p_id and activo for update;
  if (select count(*) from nana_privado.intentos where usuario = e.usuario and cuando > now() - interval '15 minutes') >= 8 then return 'espera'; end if;
  if e.id is null or e.clave <> extensions.crypt(p_actual, e.clave) then insert into nana_privado.intentos (usuario) values (e.usuario); return 'actual'; end if;
  update nana_privado.editores set clave = extensions.crypt(p_nueva, extensions.gen_salt('bf', 10)) where id = p_id;
  delete from nana_privado.sesiones where editor = p_id and huella <> nana_privado.huella(p_token);
  return 'ok';
end $$;
create function public.nana_foto_libre(p_foto uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select not (exists (select 1 from public.nana_prendas where foto = p_foto or p_foto = any(fotos)) or exists (select 1 from public.nana_ventas where foto = p_foto) or exists (select 1 from nana_privado.editores where foto = p_foto)) $$;
revoke all on function public.nana_solicita(text, text, text), public.nana_aprueba(uuid, jsonb), public.nana_perfil(uuid, text, uuid), public.nana_mi_clave(uuid, text, text, text), public.nana_foto_libre(uuid) from public, anon, authenticated;
grant execute on function public.nana_solicita(text, text, text), public.nana_aprueba(uuid, jsonb), public.nana_perfil(uuid, text, uuid), public.nana_mi_clave(uuid, text, text, text), public.nana_foto_libre(uuid) to service_role;
