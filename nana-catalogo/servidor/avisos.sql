-- AVISOS AL CELULAR: a qué teléfonos se avisa cuando llega un pedido. Van atados a la sesión: al salir o perder el acceso dejan de llegar.
create table nana_privado.avisos (
  destino text primary key check (length(destino) <= 1000), p256dh text not null check (length(p256dh) <= 200), auth text not null check (length(auth) <= 60),
  sesion text not null references nana_privado.sesiones (huella) on delete cascade, creado timestamptz not null default now()
);
create index avisos_sesion on nana_privado.avisos (sesion);
create table nana_privado.llaves (id boolean primary key default true check (id), datos jsonb not null);
alter table nana_privado.avisos enable row level security; alter table nana_privado.llaves enable row level security;
revoke all on nana_privado.avisos, nana_privado.llaves from public, anon, authenticated;
-- La primera vez guarda las llaves que creó el servidor; después devuelve siempre las mismas
create function public.nana_llave(p jsonb default null) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if p is not null then insert into nana_privado.llaves (datos) values (p) on conflict do nothing; end if;
  return (select datos from nana_privado.llaves);
end $$;
create function public.nana_aviso(p_token text, p_destino text, p_p256dh text, p_auth text) returns boolean language plpgsql security definer set search_path to '' as $$
declare h text := nana_privado.huella(p_token);
begin
  if not exists (select 1 from nana_privado.sesiones where huella = h) then return false; end if;
  if p_p256dh is null then delete from nana_privado.avisos where destino = p_destino and sesion = h; return true; end if;
  insert into nana_privado.avisos (destino, p256dh, auth, sesion) values (p_destino, p_p256dh, p_auth, h) on conflict (destino) do update set p256dh = excluded.p256dh, auth = excluded.auth, sesion = excluded.sesion;
  return true;
end $$;
-- Solo a quienes hoy pueden ver los pedidos
create function public.nana_avisados() returns table (destino text, p256dh text, auth text) language sql stable security definer set search_path to '' as $$
  select a.destino, a.p256dh, a.auth from nana_privado.avisos a join nana_privado.sesiones s on s.huella = a.sesion and s.vence > now() join nana_privado.editores e on e.id = s.editor
  where e.activo and (e.rol = 'principal' or coalesce((e.permisos ->> 'ventas')::boolean, false)) limit 60 $$;
create function public.nana_aviso_muere(p_destino text) returns void language sql security definer set search_path to '' as $$ delete from nana_privado.avisos where destino = p_destino $$;
revoke all on function public.nana_llave(jsonb), public.nana_aviso(text, text, text, text), public.nana_avisados(), public.nana_aviso_muere(text) from public, anon, authenticated;
grant execute on function public.nana_llave(jsonb), public.nana_aviso(text, text, text, text), public.nana_avisados(), public.nana_aviso_muere(text) to service_role;
-- «nuevo» solo la primera vez, para no avisar dos veces del mismo pedido
create or replace function public.nana_pide(p_id uuid, p_nombre text, p_telefono text, p_distrito text, p_nota text, p_items jsonb, p_origen text) returns text language plpgsql security definer set search_path to '' as $$
declare L jsonb; t numeric;
begin
  if exists (select 1 from public.nana_pedidos where id = p_id) then return 'ok'; end if;
  if (select count(*) from public.nana_pedidos where origen = p_origen and creado > now() - interval '1 hour') >= 30
    or (select count(*) from public.nana_pedidos where creado > now() - interval '1 day') >= 500 then return 'espera'; end if;
  select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', trim(both ', ' from concat_ws(', ', nullif(p.marca, ''), nullif(p.prenda, ''), nullif(p.color, ''), 'talla ' || nullif(p.talla, ''))), 'precio', p.precio, 'unidades', x.n) order by p.id), sum(p.precio * x.n)
  into L, t from (select (e->>'id')::uuid id, least(sum((e->>'n')::int), 999) n from jsonb_array_elements(p_items) e group by 1) x
  join public.nana_prendas p on p.id = x.id where p.borrado is null and not p.oculto and p.precio is not null and (p.marca <> '' or p.prenda <> '');
  if L is null then return 'no existe'; end if;
  insert into public.nana_pedidos (id, nombre, telefono, distrito, nota, items, total, origen) values (p_id, p_nombre, p_telefono, p_distrito, p_nota, L, t, p_origen) on conflict (id) do nothing;
  return case when found then 'nuevo' else 'ok' end;
end $$;
