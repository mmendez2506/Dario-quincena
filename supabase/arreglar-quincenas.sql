-- =====================================================================
-- ARREGLAR QUINCENAS TRASLAPADAS
-- Puede pasar si cambias los días de pago en Ajustes: queda una
-- quincena vieja encima de la nueva. Este script:
--   1. Liga cada movimiento a la quincena que corresponde a los días
--      de pago actuales (según su fecha).
--   2. Borra las quincenas viejas que quedaron sin movimientos.
-- No borra ningún movimiento. Se puede correr más de una vez.
-- =====================================================================

begin;

with pagos as (select pay_day_1, pay_day_2 from public.settings where id = 1)
update public.movements m
set period_id = p.id
from public.periods p, pagos
where extract(day from p.starts_on) in (pagos.pay_day_1, pagos.pay_day_2)
  and (m.occurred_at at time zone 'America/Costa_Rica')::date between p.starts_on and p.ends_on
  and m.period_id is distinct from p.id;

with pagos as (select pay_day_1, pay_day_2 from public.settings where id = 1)
delete from public.periods p
using pagos
where extract(day from p.starts_on) not in (pagos.pay_day_1, pagos.pay_day_2)
  and not exists (select 1 from public.movements m where m.period_id = p.id);

commit;

-- Comprobación: cada quincena con cuántos movimientos tiene
select p.starts_on, p.ends_on, p.income, count(m.id) as movimientos
from public.periods p left join public.movements m on m.period_id = p.id
group by p.id order by p.starts_on;
