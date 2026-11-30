"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Donut, Empty } from "./ui";
import { colones, percent } from "@/lib/format";
import type { Category, Period } from "@/lib/types";

const isSaving = (c: Category) => c.kind === "saving" || c.name.toLowerCase().includes("ahorro");

type Props = { period: Period; periods: Period[]; categories: Category[]; periodTotals: (id: string) => Promise<Record<string, number>> };

/** "¿En qué se fue tu dinero?": gastos de la quincena (sin ahorro) y comparación con la anterior. */
export default function SpendingCard({ period, periods, categories, periodTotals }: Props) {
  const index = periods.findIndex((p) => p.id === period.id);
  const previous = index >= 0 ? periods[index + 1] : undefined;
  const [prev, setPrev] = useState<{ id: string; totals: Record<string, number> } | null>(null);

  useEffect(() => {
    let alive = true;
    if (previous) periodTotals(previous.id).then((totals) => { if (alive) setPrev({ id: previous.id, totals }); });
    return () => { alive = false; };
  }, [previous, periodTotals]);

  const expenses = categories.filter((c) => !isSaving(c));
  const spent = expenses.reduce((s, c) => s + c.spent, 0);
  const sorted = expenses.filter((c) => c.spent > 0).sort((a, b) => b.spent - a.spent);
  const prevTotals = prev && previous && prev.id === previous.id ? prev.totals : null;
  const prevSpent = prevTotals ? expenses.reduce((s, c) => s + (prevTotals[c.id] || 0), 0) : null;
  const diff = prevSpent ? Math.round(((spent - prevSpent) / prevSpent) * 100) : null;

  return (
    <section className="card spending-card">
      <div className="card-title"><h3>¿En qué se fue tu dinero?</h3></div>
      {sorted.length ? (
        <div className="spending-body">
          <Donut categories={expenses} size={170} label="en gastos" />
          <div className="spending-side">
            {diff !== null && (
              <p className={`spending-compare ${diff <= 0 ? "good" : "danger"}`}>
                <Icon name={diff <= 0 ? "arrowDown" : "arrowUp"} size={15} />
                {diff === 0 ? "Igual que la quincena anterior" : `${Math.abs(diff)}% ${diff < 0 ? "menos" : "más"} que la quincena anterior`}
              </p>
            )}
            <div className="legend">
              {sorted.map((c) => (
                <div key={c.id}>
                  <i style={{ background: c.color }} />
                  <span>{c.icon} {c.name}</span>
                  <b>{colones(c.spent)}</b>
                  <em>{percent(c.spent, spent)}%</em>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <Empty text="Cuando registres gastos, aquí verás en qué se va tu dinero." icon="cloud" />}
    </section>
  );
}
