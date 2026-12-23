alter table public.nana_prendas
  add column antes numeric(10,2) check (antes >= 0),
  add column cantidad int not null default 1 check (cantidad between 0 and 9999),
  add column fotos uuid[] not null default '{}' check (cardinality(fotos) <= 5),
  add column categoria text not null default '' check (length(categoria) <= 40),
  add column oculto boolean not null default false,
  add column destacado boolean not null default false,
  add column separado jsonb;
revoke select on public.nana_prendas from anon, authenticated;
grant select (id, foto, fotos, marca, prenda, categoria, color, talla, precio, antes, cantidad, destacado, descripcion, estado, creado) on public.nana_prendas to anon, authenticated;
alter policy "nana: el publico ve lo que se ofrece" on public.nana_prendas
  using (estado <> 'vendido' and not oculto and cantidad > 0 and precio is not null and (marca <> '' or prenda <> ''));

create table public.nana_ventas (
  id uuid primary key default gen_random_uuid(),
  prenda uuid references public.nana_prendas on delete set null,
  nombre text not null, foto uuid, unidades int not null check (unidades > 0),
  precio numeric(10,2) not null check (precio >= 0), costo numeric(10,2),
  clienta text not null default '', telefono text not null default '', pago text not null default '', nota text not null default '',
  quien text not null default '', fecha timestamptz not null default now()
);
create index on public.nana_ventas (fecha desc);
create index on public.nana_ventas (prenda);
create table public.nana_actividad (id bigint generated always as identity primary key, quien text not null, que text not null, cuando timestamptz not null default now());
alter table public.nana_ventas enable row level security;
alter table public.nana_actividad enable row level security;
revoke all on public.nana_ventas, public.nana_actividad from anon, authenticated;
grant select, insert, update, delete on public.nana_ventas, public.nana_actividad to service_role;

alter table nana_privado.editores
  add column nombre text not null default '', add column rol text not null default 'ayudante' check (rol in ('principal','ayudante')),
  add column permisos jsonb not null default '{}'::jsonb, add column activo boolean not null default true, add column ultima timestamptz;
update nana_privado.editores set rol = 'principal' where usuario = 'nanita1997';
create unique index una_principal on nana_privado.editores (rol) where rol = 'principal';
alter table nana_privado.codigos add column nombre text not null default '', add column permisos jsonb not null default '{}'::jsonb,
  add column editor uuid references nana_privado.editores on delete cascade;

create or replace function public.nana_registra(p_codigo text, p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare c nana_privado.codigos; e uuid; u text := lower(trim(p_usuario));
begin
  select * into c from nana_privado.codigos where huella = nana_privado.huella(p_codigo) and usado is null and vence > now() for update;
  if not found then return null; end if;
  if c.editor is not null then
    update nana_privado.editores set clave = extensions.crypt(p_clave, extensions.gen_salt('bf', 10)) where id = c.editor and activo returning id, usuario into e, u;
    if e is null then return null; end if;
  else
    if exists (select 1 from nana_privado.editores where usuario = u) then return 'ocupado'; end if;
    insert into nana_privado.editores (usuario, clave, nombre, permisos) values (u, extensions.crypt(p_clave, extensions.gen_salt('bf', 10)), c.nombre, c.permisos) returning id into e;
  end if;
  update nana_privado.codigos set usado = now() where huella = c.huella;
  delete from nana_privado.sesiones where editor = e;
  delete from nana_privado.intentos where usuario = u;
  return nana_privado.abre_sesion(e);
end $$;
create or replace function public.nana_entra(p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := left(lower(trim(p_usuario)), 60); e nana_privado.editores;
begin
  delete from nana_privado.intentos where cuando < now() - interval '15 minutes';
  if (select count(*) from nana_privado.intentos where usuario = u) >= 8 then return 'espera'; end if;
  select * into e from nana_privado.editores where usuario = u and activo;
  if e.id is null or e.clave <> extensions.crypt(p_clave, e.clave) then insert into nana_privado.intentos (usuario) values (u); return null; end if;
  delete from nana_privado.intentos where usuario = u;
  return nana_privado.abre_sesion(e.id);
end $$;
create or replace function public.nana_sesion(p_token text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from nana_privado.sesiones s join nana_privado.editores e on e.id = s.editor where s.huella = nana_privado.huella(p_token) and s.vence > now() and e.activo) $$;
create function public.nana_quien(p_token text) returns jsonb language sql volatile security definer set search_path to '' as $$
  update nana_privado.editores e set ultima = now() from nana_privado.sesiones s
  where s.huella = nana_privado.huella(p_token) and s.vence > now() and e.id = s.editor and e.activo
  returning jsonb_build_object('id', e.id, 'usuario', e.usuario, 'nombre', case when e.nombre = '' then e.usuario else e.nombre end, 'rol', e.rol, 'permisos', e.permisos) $$;
create function public.nana_equipo() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'personas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'usuario', usuario, 'nombre', nombre, 'rol', rol, 'permisos', permisos, 'activo', activo, 'ultima', ultima) order by rol desc, usuario) from nana_privado.editores), '[]'::jsonb),
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('id', huella, 'nombre', nombre, 'permisos', permisos, 'vence', vence) order by vence) from nana_privado.codigos where usado is null and vence > now() and editor is null), '[]'::jsonb)) $$;
create function public.nana_invita(p_nombre text, p_permisos jsonb, p_editor uuid) returns text language plpgsql security definer set search_path to '' as $$
declare t text := encode(extensions.gen_random_bytes(12), 'hex');
begin
  if p_editor is null and (select count(*) from nana_privado.editores) + (select count(*) from nana_privado.codigos where usado is null and vence > now() and editor is null) >= 10 then return 'lleno'; end if;
  if p_editor is not null then delete from nana_privado.codigos where editor = p_editor and usado is null; end if;
  insert into nana_privado.codigos (huella, vence, nombre, permisos, editor) values (nana_privado.huella(t), now() + interval '7 days', left(p_nombre, 60), p_permisos, p_editor);
  return t;
end $$;
create function public.nana_miembro(p_id text, p_que text, p_permisos jsonb) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  if p_que = 'anula' then delete from nana_privado.codigos where huella = p_id and usado is null and editor is null; return found; end if;
  if p_que = 'permisos' then update nana_privado.editores set permisos = p_permisos where id = p_id::uuid and rol = 'ayudante';
  elsif p_que = 'pausa' then
    update nana_privado.editores set activo = false where id = p_id::uuid and rol = 'ayudante';
    if found then delete from nana_privado.sesiones where editor = p_id::uuid; return true; end if;
  elsif p_que = 'activa' then update nana_privado.editores set activo = true where id = p_id::uuid and rol = 'ayudante';
  elsif p_que = 'quita' then delete from nana_privado.editores where id = p_id::uuid and rol = 'ayudante';
  else return false; end if;
  return found;
end $$;
create function public.nana_vende(p_id uuid, p_unidades int, p_precio numeric, p_clienta text, p_telefono text, p_pago text, p_nota text, p_quien text) returns text language plpgsql security definer set search_path to '' as $$
declare p public.nana_prendas;
begin
  select * into p from public.nana_prendas where id = p_id for update;
  if not found then return 'no existe'; end if;
  if p.estado = 'vendido' or p.cantidad < p_unidades or p_unidades < 1 then return 'stock'; end if;
  insert into public.nana_ventas (prenda, nombre, foto, unidades, precio, costo, clienta, telefono, pago, nota, quien)
  values (p.id, trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(p.color, ''), 'talla ' || nullif(p.talla, ''))), p.foto, p_unidades, p_precio, p.costo, p_clienta, p_telefono, p_pago, p_nota, p_quien);
  update public.nana_prendas set cantidad = cantidad - p_unidades, separado = null, estado = case when cantidad = p_unidades then 'vendido' else 'disponible' end where id = p_id;
  return 'ok';
end $$;
create function public.nana_anula_venta(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $$
declare v public.nana_ventas;
begin
  delete from public.nana_ventas where id = p_id returning * into v;
  if not found then return false; end if;
  update public.nana_prendas set cantidad = least(cantidad + v.unidades, 9999), estado = case when estado = 'vendido' then 'disponible' else estado end where id = v.prenda;
  return true;
end $$;
revoke all on function public.nana_quien(text), public.nana_equipo(), public.nana_invita(text, jsonb, uuid), public.nana_miembro(text, text, jsonb), public.nana_vende(uuid, int, numeric, text, text, text, text, text), public.nana_anula_venta(uuid) from public, anon, authenticated;
grant execute on function public.nana_quien(text), public.nana_equipo(), public.nana_invita(text, jsonb, uuid), public.nana_miembro(text, text, jsonb), public.nana_vende(uuid, int, numeric, text, text, text, text, text), public.nana_anula_venta(uuid) to service_role;
