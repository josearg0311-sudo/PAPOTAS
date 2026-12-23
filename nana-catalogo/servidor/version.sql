-- Marca de cambio: el catálogo público solo vuelve a bajar los productos cuando esta fecha cambia
alter table public.nana_ajustes add column version timestamptz not null default now();
grant select (version) on public.nana_ajustes to anon, authenticated;
create function nana_privado.marca_cambio() returns trigger language plpgsql security definer set search_path = '' as $$
begin update public.nana_ajustes set version = clock_timestamp() where id; return null; end $$;
revoke all on function nana_privado.marca_cambio() from public;
create trigger nana_cambio after insert or update or delete on public.nana_prendas for each statement execute function nana_privado.marca_cambio();
create index nana_prendas_creado on public.nana_prendas (creado desc, id);
