-- Consejero financiero · la base de la nube (Supabase).
-- Una libreta por cuenta. Cada quien lee y escribe solo la suya: lo impide la
-- propia base (RLS), no la app. Sin sesión no se ve nada.

create table public.libretas (
  user_id     uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  datos       jsonb       not null,
  version     bigint      not null default 1,
  actualizado timestamptz not null default now(),
  constraint libretas_objeto check (jsonb_typeof(datos) = 'object'),
  constraint libretas_tamano check (octet_length(datos::text) < 3000000)
);

alter table public.libretas enable row level security;
revoke all on public.libretas from anon, authenticated;
grant select on public.libretas to authenticated;
grant insert (datos), update (datos) on public.libretas to authenticated;

create policy "ver la mia"     on public.libretas for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear la mia"   on public.libretas for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cambiar la mia" on public.libretas for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- La versión la pone la base: así dos equipos no se pisan sin darse cuenta.
create function public.libretas_version() returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.actualizado := now();
  return new;
end $$;
revoke execute on function public.libretas_version() from public, anon, authenticated;
create trigger libretas_version before update on public.libretas for each row execute function public.libretas_version();

-- Borrar lo propio de CrediCero (necesita las tablas de avisos.sql). La cuenta
-- no se toca: CAJA y FOCO usan la misma. Queda una marca vacía para que los
-- otros equipos también se limpien y no vuelvan a subir lo borrado.
create function public.borrar_mi_credicero() returns void language sql security definer set search_path = '' as $$
  delete from public.equipos_aviso where user_id = (select auth.uid());
  delete from public.recordatorios where user_id = (select auth.uid());
  update public.libretas set datos = '{"borrado":true}'::jsonb where user_id = (select auth.uid());
$$;
revoke execute on function public.borrar_mi_credicero() from public, anon;
grant execute on function public.borrar_mi_credicero() to authenticated;
