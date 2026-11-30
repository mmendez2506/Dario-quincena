-- =====================================================================
-- PRESUPUESTO DE DARÍO · ₡237.325 por quincena
-- Carga nombre, ingreso, categorías y detalles. Se puede correr más de
-- una vez: actualiza los montos sin duplicar nada.
-- =====================================================================

begin;

-- Nombre e ingreso por quincena
update public.settings set display_name = 'Darío', income_per_period = 237325 where id = 1;
update public.periods set income = 237325;

-- Categorías (nombre, ícono, color, monto, tipo, orden)
insert into public.categories (name, icon, color, budget, kind, sort_order) values
  ('Casa',             '🏠', '#f5a524', 43500, 'expense', 1),
  ('Carro',            '🚗', '#4c9aee', 40000, 'expense', 2),
  ('Salud y personal', '🏋️', '#f55f91', 44000, 'expense', 3),
  ('Suplementos',      '🥤', '#14b8a6', 11000, 'expense', 4),
  ('Suscripciones',    '📺', '#8a79d6', 10000, 'expense', 5),
  ('Ahorros',          '💰', '#32b874', 55000, 'saving',  6),
  ('Imprevistos',      '🛟', '#d99438',  3825, 'fund',    7),
  ('Fun Money',        '🎮', '#df74ba', 30000, 'expense', 8)
on conflict (name) do update
  set icon = excluded.icon, color = excluded.color, budget = excluded.budget,
      kind = excluded.kind, sort_order = excluded.sort_order;

-- Detalles dentro de cada categoría
insert into public.subcategories (category_id, name, planned_amount)
select c.id, d.detalle, d.monto
from (values
  ('Casa',             'Aporte casa',             30000),
  ('Casa',             'Máquina casa',            13500),
  ('Carro',            'Gasolina',                30000),
  ('Carro',            'Fondo mantenimiento',     10000),
  ('Salud y personal', 'Gym',                     12000),
  ('Salud y personal', 'Lentes',                  18000),
  ('Salud y personal', 'Partidos',                 8000),
  ('Salud y personal', 'Pelo',                     6000),
  ('Suplementos',      'Proteína + creatina',     11000),
  ('Suscripciones',    'Suscripciones',           10000),
  ('Ahorros',          '🇦🇷 Argentina',            35000),
  ('Ahorros',          '💕 Ahorro conjunto',       20000),
  ('Imprevistos',      'Fondo para imprevistos',   3825),
  ('Fun Money',        'Dinero libre',            30000)
) as d(categoria, detalle, monto)
join public.categories c on c.name = d.categoria
on conflict (category_id, name) do update set planned_amount = excluded.planned_amount;

commit;

-- Comprobación: debe dar 8 categorías y total ₡237.325
select c.icon || ' ' || c.name as categoria, c.budget as monto,
       string_agg(s.name || ' ₡' || s.planned_amount, ' · ' order by s.planned_amount desc) as detalles
from public.categories c left join public.subcategories s on s.category_id = c.id
group by c.id order by c.sort_order;
select sum(budget) as total_quincena from public.categories;
