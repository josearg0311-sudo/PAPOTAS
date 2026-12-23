-- CAJA y FOCO: aplicado al proyecto "consejero-financiero" (no toca public.libretas).
-- Una fila por usuario con los documentos de cada app; cada usuario solo ve y cambia la suya.
create table if not exists public.caja_datos (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  version bigint not null default 1,
  actualizado timestamptz not null default now()
);
create table if not exists public.foco_datos (like public.caja_datos including all);
alter table public.caja_datos enable row level security;
alter table public.foco_datos enable row level security;
revoke all on public.caja_datos, public.foco_datos from anon;
grant select, insert, update on public.caja_datos, public.foco_datos to authenticated;
create policy "caja ver la mia" on public.caja_datos for select to authenticated using ((select auth.uid()) = user_id);
create policy "caja crear la mia" on public.caja_datos for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "caja cambiar la mia" on public.caja_datos for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "foco ver la mia" on public.foco_datos for select to authenticated using ((select auth.uid()) = user_id);
create policy "foco crear la mia" on public.foco_datos for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "foco cambiar la mia" on public.foco_datos for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- cada guardado debe ser exactamente la versión siguiente: un equipo con copia vieja nunca pisa una más nueva
create or replace function public.app_datos_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.version <> old.version + 1 then raise exception 'version conflict' using errcode = '40001'; end if;
  new.actualizado := now(); return new;
end $$;
revoke execute on function public.app_datos_guard() from public, anon, authenticated;
create trigger caja_datos_guard before update on public.caja_datos for each row execute function public.app_datos_guard();
create trigger foco_datos_guard before update on public.foco_datos for each row execute function public.app_datos_guard();
-- fotos de vouchers: bucket privado, cada usuario solo en su carpeta "<id de usuario>/..."
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('caja-fotos', 'caja-fotos', false, 8388608, array['application/json']) on conflict (id) do nothing;
create policy "caja fotos ver" on storage.objects for select to authenticated using (bucket_id = 'caja-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "caja fotos subir" on storage.objects for insert to authenticated with check (bucket_id = 'caja-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "caja fotos cambiar" on storage.objects for update to authenticated using (bucket_id = 'caja-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "caja fotos borrar" on storage.objects for delete to authenticated using (bucket_id = 'caja-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
