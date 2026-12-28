-- CrediCero · avisos al celular (Supabase).
-- La app de cada persona deja aquí su lista de avisos ya escrita. Una tarea
-- mira cada hora a quién le toca y la función «avisar» los envía cifrados.

-- Llaves del envío. Nadie las lee desde la app: sin permisos y sin reglas.
create table public.avisos_config (
  id      boolean primary key default true check (id),
  clave   text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  publica text,
  privada jsonb
);
alter table public.avisos_config enable row level security;
revoke all on public.avisos_config from anon, authenticated;
grant select, update on public.avisos_config to service_role;
insert into public.avisos_config default values;

-- Los equipos que aceptaron avisos. Solo se llega a ellos por las funciones de abajo.
create table public.equipos_aviso (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (length(endpoint) < 1000 and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
  p256dh   text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth     text not null check (auth ~ '^[A-Za-z0-9_-]{20,30}$'),
  creado   timestamptz not null default now()
);
create index equipos_aviso_user on public.equipos_aviso (user_id);
alter table public.equipos_aviso enable row level security;
revoke all on public.equipos_aviso from anon, authenticated;
grant select, delete on public.equipos_aviso to service_role;

-- La lista de cada persona: [{f: fecha, t: título, c: texto}].
create table public.recordatorios (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  lista   jsonb not null check (jsonb_typeof(lista) = 'array' and octet_length(lista::text) < 80000),
  zona    text not null,
  hora    smallint not null default 9 check (hora between 6 and 20),
  enviado date,
  prueba  timestamptz
);
alter table public.recordatorios enable row level security;
revoke all on public.recordatorios from anon, authenticated;
grant select on public.recordatorios to authenticated;
grant insert (lista, zona, hora), update (lista, zona, hora) on public.recordatorios to authenticated;
grant select, update on public.recordatorios to service_role;
create policy "ver los mios"     on public.recordatorios for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear los mios"   on public.recordatorios for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cambiar los mios" on public.recordatorios for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Una zona horaria mala de una persona no puede frenar los avisos de las demás.
create function public.recordatorios_zona() returns trigger language plpgsql set search_path = '' as $$
begin perform now() at time zone new.zona; return new; end $$;
revoke execute on function public.recordatorios_zona() from public, anon, authenticated;
create trigger recordatorios_zona before insert or update of zona on public.recordatorios for each row execute function public.recordatorios_zona();

-- Este equipo pasa a ser de quien llama: si antes era de otra persona, deja de recibir lo suyo.
create function public.pon_equipo(e text, p text, a text) returns void language plpgsql security definer set search_path = '' as $$
declare yo uuid := (select auth.uid());
begin
  if yo is null then raise exception 'sin sesion' using errcode = '42501'; end if;
  delete from public.equipos_aviso where endpoint = e;
  delete from public.equipos_aviso where id in (select id from public.equipos_aviso where user_id = yo order by creado desc offset 9);
  insert into public.equipos_aviso (user_id, endpoint, p256dh, auth) values (yo, e, p, a);
end $$;

-- Quita un equipo propio y dice cuántos quedan. Sin equipos, la lista se borra.
create function public.quita_equipo(e text) returns integer language plpgsql security definer set search_path = '' as $$
declare yo uuid := (select auth.uid()); n integer;
begin
  if yo is null then raise exception 'sin sesion' using errcode = '42501'; end if;
  delete from public.equipos_aviso where user_id = yo and endpoint = e;
  select count(*) into n from public.equipos_aviso where user_id = yo;
  if n = 0 then delete from public.recordatorios where user_id = yo; end if;
  return n;
end $$;
revoke execute on function public.pon_equipo(text, text, text), public.quita_equipo(text) from public, anon;
grant execute on function public.pon_equipo(text, text, text), public.quita_equipo(text) to authenticated;

-- A quién le toca ahora. Lo marca al leerlo: nadie recibe dos veces el mismo día.
create function public.avisos_pendientes() returns table (de uuid, titulo text, cuerpo text) language sql set search_path = '' as $$
  with toca as (
    select r.user_id, (now() at time zone r.zona)::date as dia, x.v
    from public.recordatorios r
    cross join lateral (select v from jsonb_array_elements(r.lista) v where v->>'f' = to_char(now() at time zone r.zona, 'YYYY-MM-DD') limit 1) x
    where extract(hour from now() at time zone r.zona) between r.hora and 21
      and (r.enviado is null or r.enviado < (now() at time zone r.zona)::date)
      and exists (select 1 from public.equipos_aviso e where e.user_id = r.user_id)
    limit 500
  )
  update public.recordatorios r set enviado = t.dia from toca t where r.user_id = t.user_id
  returning r.user_id, left(t.v->>'t', 120), left(t.v->>'c', 400);
$$;
revoke execute on function public.avisos_pendientes() from public, anon, authenticated;
grant execute on function public.avisos_pendientes() to service_role;

-- Cada hora, al minuto 7.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.schedule('avisos', '7 * * * *', $$
  select net.http_post(url := 'https://cuwrdlynglhyoidmawcb.supabase.co/functions/v1/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select clave from public.avisos_config)), body := '{"que":"envia"}'::jsonb)
$$);
