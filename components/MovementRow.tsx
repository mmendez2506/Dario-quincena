"use client";

import { Icon } from "./icons";
import { colones, dayLabel, localDateOf, timeLabel } from "@/lib/format";
import type { Category, Movement } from "@/lib/types";

export default function MovementRow({ movement: m, category, onOpen, showDate = true }: { movement: Movement; category?: Category; onOpen: (m: Movement) => void; showDate?: boolean }) {
  const detail = category?.details.find((d) => d.id === m.subcategoryId)?.name;
  return (
    <button type="button" className="movement-row" onClick={() => onOpen(m)} aria-label={`Editar ${m.title}, ${colones(m.amount)}`}>
      <span className="emoji" style={{ background: `${category?.color ?? "#6850df"}1a` }}>{category?.icon ?? "💳"}</span>
      <span className="movement-name">
        <b>{m.title}</b>
        <small>{category?.name ?? "Sin categoría"}{detail && detail !== m.title ? ` · ${detail}` : ""}{showDate ? ` · ${dayLabel(localDateOf(m.occurredAt))}` : ` · ${timeLabel(m.occurredAt)}`}</small>
      </span>
      <strong>−{colones(m.amount)}</strong>
      <Icon name="chevron" size={16} className="row-chev" />
    </button>
  );
}
