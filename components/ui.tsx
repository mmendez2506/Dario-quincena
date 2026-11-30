"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "./icons";
import { clamp, colones } from "@/lib/format";
import type { Category } from "@/lib/types";

export function Page({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="page">
      <div className="page-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function Empty({ text, icon = "cloud" }: { text: string; icon?: "cloud" | "list" | "piggy" }) {
  return <div className="empty"><span><Icon name={icon} size={26} /></span><p>{text}</p></div>;
}

export function Bar({ value, color, tone }: { value: number; color?: string; tone?: "good" | "warning" | "danger" }) {
  return <div className={`bar ${tone ?? ""}`}><i style={{ width: `${clamp(value)}%`, background: color }} /></div>;
}

export function Donut({ categories, size = 180, label = "gastado" }: { categories: Category[]; size?: number; label?: string }) {
  const total = categories.reduce((s, c) => s + c.spent, 0);
  let pos = 0;
  const stops = categories.filter((c) => c.spent > 0).map((c) => { const start = pos; pos += (c.spent / total) * 100; return `${c.color} ${start}% ${pos}%`; });
  const background = total ? `conic-gradient(${stops.join(",")})` : "conic-gradient(#ecebf5 0 100%)";
  return (
    <div className="donut" style={{ width: size, height: size, background }} role="img" aria-label={`${colones(total)} ${label}`}>
      <div><strong>{colones(total)}</strong><span>{label}</span></div>
    </div>
  );
}

/** Hoja inferior en celular / ventana centrada en computadora. */
export function Sheet({ open, onClose, title, subtitle, children, labelledBy = "sheet-title" }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; labelledBy?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onClick={(e) => e.stopPropagation()}>
        <span className="sheet-grip" aria-hidden="true" />
        <header className="sheet-header">
          <div><h3 id={labelledBy}>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function MoneyField({ label, value, onChange, autoFocus, big }: { label: string; value: number | ""; onChange: (v: number | "") => void; autoFocus?: boolean; big?: boolean }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className={`money-field ${big ? "big" : ""}`}>
        <b>₡</b>
        <input type="number" inputMode="numeric" min={0} placeholder="0" value={value} autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} />
      </div>
    </label>
  );
}

/** Ahorro: llegar o pasar el monto es bueno. Gastos: pasarse es malo. */
export function toneFor(c: Category): "good" | "warning" | "danger" {
  if (c.kind === "saving" || c.name.toLowerCase().includes("ahorro")) return "good";
  return statusOf(c.spent, c.budget);
}

export function statusOf(spent: number, budget: number): "good" | "warning" | "danger" {
  if (spent > budget) return "danger";
  if (budget > 0 && spent / budget >= 0.8) return "warning";
  return "good";
}
