import assert from "node:assert/strict";
import test from "node:test";
import { getPayPeriod, periodDates, containsDate } from "../lib/period.ts";

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9);

test("pagos 14 y 28: antes del 14 la quincena empezó el 28 del mes anterior", () => {
  assert.deepEqual(getPayPeriod(at(2026, 11, 10), [14, 28]), { start: "2026-10-28", end: "2026-11-13" });
});

test("pagos 14 y 28: el mismo día de pago empieza la quincena nueva", () => {
  assert.deepEqual(getPayPeriod(at(2026, 11, 14), [14, 28]), { start: "2026-11-14", end: "2026-11-27" });
  assert.deepEqual(getPayPeriod(at(2026, 11, 28), [14, 28]), { start: "2026-11-28", end: "2026-12-13" });
});

test("cruza el cambio de año", () => {
  assert.deepEqual(getPayPeriod(at(2027, 1, 5), [14, 28]), { start: "2026-12-28", end: "2027-01-13" });
});

test("el orden de los días de pago no importa", () => {
  assert.deepEqual(getPayPeriod(at(2026, 11, 20), [28, 14]), getPayPeriod(at(2026, 11, 20), [14, 28]));
});

test("pagos 15 y 30: en febrero se usa el último día del mes", () => {
  assert.deepEqual(getPayPeriod(at(2027, 2, 28), [15, 30]), { start: "2027-02-28", end: "2027-03-14" });
  assert.deepEqual(getPayPeriod(at(2027, 2, 20), [15, 30]), { start: "2027-02-15", end: "2027-02-27" });
});

test("pago 1 y 15", () => {
  assert.deepEqual(getPayPeriod(at(2026, 11, 1), [1, 15]), { start: "2026-11-01", end: "2026-11-14" });
  assert.deepEqual(getPayPeriod(at(2026, 11, 30), [1, 15]), { start: "2026-11-15", end: "2026-11-30" });
});

test("periodDates incluye inicio y fin", () => {
  const days = periodDates("2026-10-28", "2026-11-13");
  assert.equal(days.length, 17);
  assert.equal(days[0], "2026-10-28");
  assert.equal(days.at(-1), "2026-11-13");
});

test("containsDate", () => {
  assert.ok(containsDate("2026-10-28", "2026-11-13", "2026-11-01"));
  assert.ok(!containsDate("2026-10-28", "2026-11-13", "2026-11-14"));
});
