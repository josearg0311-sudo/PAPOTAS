-- Lo que se leyó de cada foto: evita pagar dos veces por la misma y permite poner un tope diario
create table public.nana_lecturas (foto uuid primary key, datos jsonb, creado timestamptz not null default now());
alter table public.nana_lecturas enable row level security;
revoke all on public.nana_lecturas from anon, authenticated;
grant all on public.nana_lecturas to service_role;
create index nana_lecturas_creado on public.nana_lecturas (creado);
