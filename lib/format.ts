import { isoDate, parseIso } from "./period";

export const colones = (value: number) => `₡${Math.abs(Math.round(value)).toLocaleString("es-CR")}`;
export const signedColones = (value: number) => `${value < 0 ? "−" : ""}${colones(value)}`;

export const shortDate = (iso: string) => parseIso(iso).toLocaleDateString("es-CR", { day: "numeric", month: "short" }).replace(".", "");
export const periodLabel = (startsOn: string, endsOn: string) => `${shortDate(startsOn)} – ${shortDate(endsOn)}`;
export const todayIso = () => isoDate(new Date());
export const localDateOf = (occurredAt: string) => isoDate(new Date(occurredAt));

export function dayLabel(iso: string): string {
  const today = todayIso();
  const yesterday = isoDate(new Date(Date.now() - 86400000));
  if (iso === today) return "Hoy";
  if (iso === yesterday) return "Ayer";
  const label = parseIso(iso).toLocaleDateString("es-CR", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export const timeLabel = (occurredAt: string) => new Date(occurredAt).toLocaleTimeString("es-CR", { hour: "numeric", minute: "2-digit" });

export const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
export const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

/** Momento a guardar para una fecha elegida: ahora si es hoy, mediodía si es otro día. */
export function occurredAtFor(date: string): string {
  if (date === todayIso()) return new Date().toISOString();
  return parseIso(date).toISOString();
}
