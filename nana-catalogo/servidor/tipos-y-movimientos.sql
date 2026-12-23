alter table public.nana_prendas
  add column tipo text not null default '' check (length(tipo) <= 20),
  add column specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array');
grant select (tipo, specs) on public.nana_prendas to anon, authenticated;
create table public.nana_movimientos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('ingreso','gasto')),
  monto numeric(10,2) not null check (monto > 0),
  concepto text not null default '' check (length(concepto) <= 120),
  categoria text not null default '' check (length(categoria) <= 40),
  pago text not null default '' check (length(pago) <= 30),
  fecha date not null default (now() at time zone 'America/Lima')::date,
  quien text not null default '', creado timestamptz not null default now()
);
create index on public.nana_movimientos (fecha desc);
alter table public.nana_movimientos enable row level security;
revoke all on public.nana_movimientos from anon, authenticated;
grant select, insert, update, delete on public.nana_movimientos to service_role;