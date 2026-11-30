"use client";

import { useMemo, useState } from "react";
import { Icon } from "./icons";
import { Empty, Page } from "./ui";
import MovementRow from "./MovementRow";
import { colones, dayLabel, localDateOf } from "@/lib/format";
import type { Category, Movement } from "@/lib/types";

export default function MovementsView({ movements, categories, onOpenMovement }: { movements: Movement[]; categories: Category[]; onOpenMovement: (m: Movement) => void }) {
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movements.filter((m) => (filter === "all" || m.categoryId === filter) && (!q || m.title.toLowerCase().includes(q) || categoryById[m.categoryId]?.name.toLowerCase().includes(q)));
  }, [movements, filter, query, categoryById]);

  const groups = useMemo(() => {
    const map = new Map<string, Movement[]>();
    for (const m of filtered) { const d = localDateOf(m.occurredAt); map.set(d, [...(map.get(d) ?? []), m]); }
    return [...map.entries()];
  }, [filtered]);

  const total = filtered.reduce((s, m) => s + m.amount, 0);

  return (
    <Page title="Movimientos" subtitle="Toca cualquier movimiento para editarlo o borrarlo.">
      <div className="search">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Buscar por descripción o categoría" value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search" />
      </div>
      <div className="filter-row" role="tablist" aria-label="Filtrar por categoría">
        <button role="tab" aria-selected={filter === "all"} className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>Todas</button>
        {categories.map((c) => <button role="tab" aria-selected={filter === c.id} key={c.id} className={filter === c.id ? "selected" : ""} onClick={() => setFilter(c.id)}>{c.icon} {c.name}</button>)}
      </div>
      <div className="list-summary"><span>{filtered.length} {filtered.length === 1 ? "movimiento" : "movimientos"}</span><b>−{colones(total)}</b></div>
      {groups.length ? groups.map(([date, items]) => (
        <section className="card day-group" key={date}>
          <header><span>{dayLabel(date)}</span><small>−{colones(items.reduce((s, m) => s + m.amount, 0))}</small></header>
          {items.map((m) => <MovementRow key={m.id} movement={m} category={categoryById[m.categoryId]} onOpen={onOpenMovement} showDate={false} />)}
        </section>
      )) : <section className="card"><Empty text={movements.length ? "No hay movimientos con ese filtro." : "Todavía no hay movimientos en esta quincena."} icon="list" /></section>}
    </Page>
  );
}
