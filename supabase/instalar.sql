-- =====================================================================
-- MI QUINCENA · INSTALACIÓN DESDE CERO
-- =====================================================================
-- Crea todas las tablas VACÍAS. Ejecútalo UNA sola vez en un proyecto
-- nuevo de Supabase: SQL Editor > New query > pegar todo > Run.
-- No lo vuelvas a correr después de empezar a usar la app: crea las
-- tablas solo si no existen, pero es mejor no tocarlo.
-- =====================================================================

create extension if not exists "pgcrypto";

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  display_name text not null default '',
  currency text not null default 'CRC',
  income_per_period integer not null default 0,
  savings_goal integer not null default 0 check (savings_goal >= 0),
  savings_goal_label text not null default 'Mi meta de ahorro',
  savings_goal_date date,
  savings_balance integer not null default 0 check (savings_balance >= 0),
  pay_day_1 integer not null default 15 check (pay_day_1 between 1 and 31),
  pay_day_2 integer not null default 30 check (pay_day_2 between 1 and 31),
  created_at timestamptz not null default now()
);

create table if not exists public.periods (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on date not null,
  income integer not null default 0 check (income >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text not null default '💰',
  color text not null default '#6850df',
  budget integer not null default 0 check (budget >= 0),
  kind text not null default 'expense' check (kind in ('expense','saving','fund')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  planned_amount integer not null default 0 check (planned_amount >= 0),
  unique (category_id, name)
);

create table if not exists public.movements (
  id uuid primary key default gen_random_uuid(),
  period_id uuid references public.periods(id) on delete set null,
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  amount integer not null check (amount > 0),
  description text not null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists movements_period_date_idx on public.movements(period_id, occurred_at desc);
create index if not exists categories_sort_idx on public.categories(sort_order);

-- Sin login: la app lee y escribe con la clave pública (anon).
alter table public.settings disable row level security;
alter table public.periods disable row level security;
alter table public.categories disable row level security;
alter table public.subcategories disable row level security;
alter table public.movements disable row level security;

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Única fila de ajustes. Todo vacío: el nombre, el ingreso y la meta se ponen desde la app.
insert into public.settings (id) values (1) on conflict (id) do nothing;

select 'Listo: base creada' as estado, (select count(*) from public.categories) as categorias;
