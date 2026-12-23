-- Catálogo de Nana Import. Vive aparte de lo demás del proyecto: tablas nana_*, bucket «nana»
-- y su propio acceso (no crea usuarios en auth ni toca los permisos del estudio).
create table public.nana_prendas (
  id uuid primary key default gen_random_uuid(),
  foto uuid not null,
  marca text not null default '' check (length(marca) <= 80),
  prenda text not null default '' check (length(prenda) <= 120),
  color text not null default '' check (length(color) <= 80),
  talla text not null default '' check (length(talla) <= 60),
  precio numeric(10,2) check (precio >= 0),
  costo numeric(10,2) check (costo >= 0),
  descripcion text not null default '' check (length(descripcion) <= 1000),
  estado text not null default 'disponible' check (estado in ('disponible','separado','vendido')),
  creado bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create table public.nana_ajustes (id boolean primary key default true check (id), datos jsonb not null default '{}'::jsonb);
insert into public.nana_ajustes default values;
alter table public.nana_prendas enable row level security;
alter table public.nana_ajustes enable row level security;
revoke all on public.nana_prendas, public.nana_ajustes from anon, authenticated;
-- El público lee todo menos el costo, y solo lo que ya tiene nombre y precio y no se vendió
grant select (id, foto, marca, prenda, color, talla, precio, descripcion, estado, creado) on public.nana_prendas to anon, authenticated;
grant select on public.nana_ajustes to anon, authenticated;
grant select, insert, update, delete on public.nana_prendas, public.nana_ajustes to service_role;
create policy "nana: el publico ve lo que se ofrece" on public.nana_prendas for select to anon, authenticated
  using (estado <> 'vendido' and precio is not null and (marca <> '' or prenda <> ''));
create policy "nana: el publico ve los ajustes" on public.nana_ajustes for select to anon, authenticated using (true);

create schema nana_privado;
revoke all on schema nana_privado from public;
create table nana_privado.editores (id uuid primary key default gen_random_uuid(), usuario text not null unique, clave text not null);
create table nana_privado.codigos (huella text primary key, vence timestamptz not null, usado timestamptz);
create table nana_privado.sesiones (huella text primary key, editor uuid not null references nana_privado.editores on delete cascade, vence timestamptz not null);
create index on nana_privado.sesiones (editor);
create table nana_privado.intentos (usuario text not null, cuando timestamptz not null default now());
create index on nana_privado.intentos (usuario, cuando);
alter table nana_privado.editores enable row level security;
alter table nana_privado.codigos enable row level security;
alter table nana_privado.sesiones enable row level security;
alter table nana_privado.intentos enable row level security;

create function nana_privado.huella(t text) returns text language sql immutable set search_path to '' as $$
  select encode(extensions.digest(t, 'sha256'), 'hex') $$;
create function nana_privado.abre_sesion(p_editor uuid) returns text language plpgsql security definer set search_path to '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from nana_privado.sesiones where vence < now();
  insert into nana_privado.sesiones values (nana_privado.huella(t), p_editor, now() + interval '60 days');
  return t;
end $$;
-- Con un código de un solo uso se crea el acceso, o se cambia la clave si el usuario ya existe
create function public.nana_registra(p_codigo text, p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare e uuid;
begin
  update nana_privado.codigos set usado = now() where huella = nana_privado.huella(p_codigo) and usado is null and vence > now();
  if not found then return null; end if;
  insert into nana_privado.editores as d (usuario, clave) values (lower(trim(p_usuario)), extensions.crypt(p_clave, extensions.gen_salt('bf', 10)))
  on conflict (usuario) do update set clave = excluded.clave returning d.id into e;
  delete from nana_privado.sesiones where editor = e;
  delete from nana_privado.intentos where usuario = lower(trim(p_usuario));
  return nana_privado.abre_sesion(e);
end $$;
create function public.nana_entra(p_usuario text, p_clave text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := left(lower(trim(p_usuario)), 60); e nana_privado.editores;
begin
  delete from nana_privado.intentos where cuando < now() - interval '15 minutes';
  if (select count(*) from nana_privado.intentos where usuario = u) >= 8 then return 'espera'; end if;
  select * into e from nana_privado.editores where usuario = u;
  if e.id is null or e.clave <> extensions.crypt(p_clave, e.clave) then insert into nana_privado.intentos (usuario) values (u); return null; end if;
  delete from nana_privado.intentos where usuario = u;
  return nana_privado.abre_sesion(e.id);
end $$;
create function public.nana_sesion(p_token text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from nana_privado.sesiones where huella = nana_privado.huella(p_token) and vence > now()) $$;
create function public.nana_sale(p_token text) returns void language sql security definer set search_path to '' as $$
  delete from nana_privado.sesiones where huella = nana_privado.huella(p_token) $$;
revoke all on function public.nana_registra(text, text, text), public.nana_entra(text, text), public.nana_sesion(text), public.nana_sale(text) from public, anon, authenticated;
grant execute on function public.nana_registra(text, text, text), public.nana_entra(text, text), public.nana_sesion(text), public.nana_sale(text) to service_role;
revoke all on all functions in schema nana_privado from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('nana', 'nana', true, 3145728, array['image/jpeg']);
