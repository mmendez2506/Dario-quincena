// Cálculo de quincenas. Sin dependencias para poder probarlo con `node --test`.

export type Cycle = { start: string; end: string };

export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

function payDate(year: number, month: number, day: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDay), 12);
}

/** Quincena que contiene `now`: desde el último día de pago hasta el día antes del siguiente. */
export function getPayPeriod(now: Date, payDays: [number, number]): Cycle {
  const days = Array.from(new Set(payDays.map((d) => Math.max(1, Math.min(31, Math.round(d)))))).sort((a, b) => a - b);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const candidates: Date[] = [];
  for (let offset = -2; offset <= 2; offset++) {
    for (const d of days) candidates.push(payDate(now.getFullYear(), now.getMonth() + offset, d));
  }
  candidates.sort((a, b) => a.getTime() - b.getTime());
  let startIndex = 0;
  for (let i = 0; i < candidates.length; i++) if (candidates[i] <= today) startIndex = i;
  const start = candidates[startIndex];
  const next = candidates[startIndex + 1];
  const end = new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1, 12);
  return { start: isoDate(start), end: isoDate(end) };
}

/** Fechas ISO de cada día del período (incluye inicio y fin). */
export function periodDates(startsOn: string, endsOn: string): string[] {
  const out: string[] = [];
  const end = parseIso(endsOn);
  for (const cursor = parseIso(startsOn); cursor <= end; cursor.setDate(cursor.getDate() + 1)) out.push(isoDate(cursor));
  return out;
}

export function containsDate(startsOn: string, endsOn: string, iso: string): boolean {
  return iso >= startsOn && iso <= endsOn;
}
