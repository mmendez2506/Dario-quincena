"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Icon } from "./icons";
import { Bar, Empty, MoneyField, Sheet, toneFor } from "./ui";
import MovementRow from "./MovementRow";
import SpendingCard from "./SpendingCard";
import { clamp, colones, localDateOf, percent, shortDate, signedColones, todayIso } from "@/lib/format";
import { periodDates, parseIso } from "@/lib/period";
import type { Category, Movement, Period, Settings } from "@/lib/types";

type Props = {
  settings: Settings;
  period: Period;
  categories: Category[];
  movements: Movement[];
  periods: Period[];
  periodTotals: (id: string) => Promise<Record<string, number>>;
  onSetSavings: (value: number) => Promise<string | null>;
  notify: (message: string) => void;
  onOpenMovement: (m: Movement) => void;
  onNavigate: (section: string) => void;
};

export default function Dashboard({ settings, period, categories, movements, periods, periodTotals, onSetSavings, notify, onOpenMovement, onNavigate }: Props) {
  const income = period.income;
  const spent = categories.reduce((s, c) => s + c.spent, 0);
  const available = income - spent;
  const today = todayIso();
  const isCurrent = today >= period.startsOn && today <= period.endsOn;
  const daysLeft = isCurrent ? Math.round((parseIso(period.endsOn).getTime() - parseIso(today).getTime()) / 86400000) + 1 : 0;
  const perDay = daysLeft > 0 && available > 0 ? Math.floor(available / daysLeft) : 0;
  const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));

  const over = categories.filter((c) => toneFor(c) === "danger");
  const near = categories.filter((c) => toneFor(c) === "warning");
  const name = settings.displayName || "";
  const status = over.length
    ? { tone: "danger", icon: "alert" as const, title: over.length === 1 ? "Una categoría se pasó" : `${over.length} categorías se pasaron`, text: over.map((c) => `${c.icon} ${c.name} (−${colones(c.spent - c.budget)})`).join(" · ") }
    : near.length
      ? { tone: "warning", icon: "alert" as const, title: "Vas bien, pero con cuidado", text: `Casi al límite: ${near.map((c) => `${c.icon} ${c.name}`).join(" · ")}` }
      : { tone: "good", icon: "check" as const, title: name ? `Vas bien, ${name}` : "Vas bien", text: "Ninguna categoría se ha pasado de su presupuesto." };

  const steps = [
    { done: Boolean(settings.displayName.trim()), title: "Ponte tu nombre y tus días de pago", text: "En Ajustes también pones tu meta de ahorro.", go: "ajustes", cta: "Ir a Ajustes" },
    { done: income > 0, title: "Escribe tu ingreso de la quincena", text: "Lo que te cae cada quincena.", go: "presupuesto", cta: "Poner ingreso" },
    { done: categories.length > 0, title: "Crea tus categorías", text: "Ej. Casa, Comida, Carro, Ahorro, Salidas… con cuánto le das a cada una.", go: "presupuesto", cta: "Crear categorías" },
  ];
  const setupDone = steps.every((s) => s.done);

  return (
    <div className="dashboard">
      <figure className="cover cover-top">
        <Image src="/portada-perrito.jpg" alt="" fill priority sizes="100vw" />
      </figure>

      {!setupDone && (
        <section className="card welcome">
          <h3>¡Bienvenido! 👋</h3>
          <p>Tu app está vacía para que la llenes a tu manera. Son tres pasos:</p>
          <ol>
            {steps.map((s, i) => (
              <li key={s.title} className={s.done ? "done" : ""}>
                <span className="welcome-num">{s.done ? <Icon name="check" size={16} /> : i + 1}</span>
                <div><b>{s.title}</b><small>{s.text}</small></div>
                {!s.done && <button className="btn primary small" onClick={() => onNavigate(s.go)}>{s.cta}</button>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="hero">
        <div className="hero-top">
          <div>
            <span className="hero-label">Disponible</span>
            <strong className="hero-amount">{signedColones(available)}</strong>
          </div>
          {isCurrent && <span className="hero-pill"><Icon name="calendar" size={15} />{daysLeft === 1 ? "Último día" : `${daysLeft} días restantes`}</span>}
        </div>
        <Bar value={percent(Math.max(available, 0), income)} />
        <div className="hero-stats">
          <div><span>Ingreso</span><b>{colones(income)}</b></div>
          <div><span>Usado · {percent(spent, income)}%</span><b>{colones(spent)}</b></div>
          <div><span>{isCurrent ? "Por día" : "Te sobró"}</span><b>{isCurrent ? colones(perDay) : signedColones(available)}</b></div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card categories-card">
          <div className="card-title"><h3>Mis categorías</h3><button className="link-btn" onClick={() => onNavigate("presupuesto")}>Editar</button></div>
          <div className="category-list">
            {categories.length
              ? categories.map((c) => <CategoryRow key={c.id} category={c} />)
              : <Empty text="Todavía no tienes categorías. Créalas en Presupuesto." icon="list" />}
          </div>
        </section>

        <div className="dash-side">
          <figure className="cover cover-side">
            <Image src="/portada-perrito.jpg" alt="" fill sizes="440px" />
          </figure>
          <SavingsCard settings={settings} categories={categories} onSetSavings={onSetSavings} notify={notify} />
          <DailyCard period={period} movements={movements} categoryById={categoryById} onOpenMovement={onOpenMovement} />
          <section className="card recent">
            <div className="card-title"><h3>Movimientos recientes</h3>{movements.length > 0 && <button className="link-btn" onClick={() => onNavigate("movimientos")}>Ver todos</button>}</div>
            {movements.length
              ? movements.slice(0, 5).map((m) => <MovementRow key={m.id} movement={m} category={categoryById[m.categoryId]} onOpen={onOpenMovement} />)
              : <Empty text="Todavía no hay movimientos en esta quincena. Toca ＋ para registrar el primero." icon="list" />}
          </section>
        </div>
      </div>

      <SpendingCard period={period} periods={periods} categories={categories} periodTotals={periodTotals} />

      {categories.length > 0 && <section className={`card status-card ${status.tone}`}>
        <span className="status-icon"><Icon name={status.icon} size={22} /></span>
        <div><h3>{status.title}</h3><p>{status.text}</p></div>
        <strong>{categories.length - over.length}<small>de {categories.length}<br />en orden</small></strong>
      </section>}
    </div>
  );
}

function CategoryRow({ category: c }: { category: Category }) {
  const pct = percent(c.spent, c.budget);
  const tone = toneFor(c);
  const saving = c.kind === "saving" || c.name.toLowerCase().includes("ahorro");
  const left = c.budget - c.spent;
  return (
    <details className="category">
      <summary>
        <span className="emoji" style={{ background: `${c.color}1f` }}>{c.icon}</span>
        <span className="category-main">
          <span className="category-line"><b>{c.name}</b><strong className={tone}>{saving && left <= 0 ? "✓ Completo" : left < 0 ? `−${colones(left)}` : colones(left)}</strong></span>
          <Bar value={pct} color={tone === "good" ? c.color : undefined} tone={tone} />
          <span className="category-line small"><small>{colones(c.spent)} de {colones(c.budget)}</small><small>{saving ? (left <= 0 ? "ahorrado" : "por ahorrar") : left < 0 ? "te pasaste" : "queda"} · {pct}%</small></span>
        </span>
        <Icon name="chevron" size={18} className="category-chev" />
      </summary>
      {c.details.length > 0 && (
        <div className="detail-list">
          {c.details.map((d) => <div key={d.id ?? d.name}><span>{d.name}</span><b>{colones(d.amount)}</b></div>)}
        </div>
      )}
    </details>
  );
}

function SavingsCard({ settings, categories, onSetSavings, notify }: { settings: Settings; categories: Category[]; onSetSavings: (v: number) => Promise<string | null>; notify: (m: string) => void }) {
  const goal = settings.savingsGoal;
  const saved = settings.savingsBalance;
  const pct = clamp(percent(saved, goal));
  const done = goal > 0 && saved >= goal;
  const dateText = settings.savingsGoalDate ? parseIso(settings.savingsGoalDate).toLocaleDateString("es-CR", { month: "long", year: "numeric" }) : null;
  const savingCats = categories.filter((c) => c.kind === "saving" || c.name.toLowerCase().includes("ahorro"));
  const periodGoal = savingCats.reduce((s, c) => s + c.budget, 0);
  const periodSaved = savingCats.reduce((s, c) => s + c.spent, 0);
  const periodDone = periodGoal > 0 && periodSaved >= periodGoal;
  const [editing, setEditing] = useState(false);

  return (
    <section className="card savings-card">
      {periodGoal > 0 && (
        <div className={`period-goal ${periodDone ? "done" : ""}`}>
          <div className="period-goal-head">
            <span>Meta de esta quincena</span>
            <b>{periodDone ? "✓ Cumplida" : `${percent(periodSaved, periodGoal)}%`}</b>
          </div>
          <strong>{colones(periodSaved)} <small>de {colones(periodGoal)}</small></strong>
          <Bar value={percent(periodSaved, periodGoal)} color="var(--green)" />
          <p>{periodDone ? "Ya apartaste lo de esta quincena." : `Te falta apartar ${colones(periodGoal - periodSaved)} esta quincena.`}</p>
        </div>
      )}

      <div className="savings-total">
        <div className="savings-head">
          <span className="savings-icon"><Icon name="target" size={20} /></span>
          <div><span>Total ahorrado</span><b>{settings.savingsGoalLabel}</b></div>
          <em>{pct}%</em>
        </div>
        <strong className="savings-amount">{colones(saved)} {goal > 0 && <small>de {colones(goal)}</small>}</strong>
        <Bar value={pct} color="var(--green)" />
        <div className="savings-foot">
          <p>{goal <= 0 ? "Define tu meta de ahorro en Ajustes." : done ? "¡Meta cumplida! 🎉" : `Te faltan ${colones(goal - saved)}${dateText ? ` para ${dateText}` : ""}.`}</p>
          <button className="btn ghost small" onClick={() => setEditing(true)}><Icon name="edit" size={16} />Actualizar</button>
        </div>
      </div>

      {editing && <SavingsSheet current={saved} label={settings.savingsGoalLabel} onClose={() => setEditing(false)} onSave={async (v, message) => { const r = await onSetSavings(v); if (!r) { setEditing(false); notify(message); } return r; }} />}
    </section>
  );
}

function SavingsSheet({ current, label, onClose, onSave }: { current: number; label: string; onClose: () => void; onSave: (value: number, message: string) => Promise<string | null> }) {
  const [mode, setMode] = useState<"add" | "subtract" | "set">("add");
  const [amount, setAmount] = useState<number | "">(mode === "set" ? current : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const value = Number(amount) || 0;
  const result = mode === "add" ? current + value : mode === "subtract" ? Math.max(0, current - value) : value;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (amount === "") return;
    setBusy(true);
    const message = mode === "add" ? `Sumaste ${colones(value)} al ahorro.` : mode === "subtract" ? `Restaste ${colones(value)} del ahorro.` : `Ahorro actualizado a ${colones(result)}.`;
    const r = await onSave(result, message);
    setBusy(false);
    setError(r ?? "");
  }

  return (
    <Sheet open onClose={onClose} title="Actualizar ahorro" subtitle={`${label}: hoy tienes ${colones(current)}`} labelledBy="savings-title">
      <form className="form-grid" onSubmit={submit}>
        <div className="segmented three" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "add"} className={mode === "add" ? "selected" : ""} onClick={() => { setMode("add"); setAmount(""); }}><Icon name="plus" size={16} />Sumar</button>
          <button type="button" role="tab" aria-selected={mode === "subtract"} className={mode === "subtract" ? "selected" : ""} onClick={() => { setMode("subtract"); setAmount(""); }}><Icon name="arrowUp" size={16} />Restar</button>
          <button type="button" role="tab" aria-selected={mode === "set"} className={mode === "set" ? "selected" : ""} onClick={() => { setMode("set"); setAmount(current); }}><Icon name="edit" size={16} />Corregir</button>
        </div>
        <MoneyField label={mode === "set" ? "Total ahorrado" : mode === "add" ? "¿Cuánto sumas?" : "¿Cuánto restas?"} value={amount} onChange={setAmount} autoFocus big />
        <div className="balance-preview">
          <span>Quedará en total</span>
          <strong>{colones(result)}</strong>
        </div>
        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button className="btn primary block" disabled={busy || amount === ""}>{busy ? "Guardando…" : "Guardar"}</button>
      </form>
    </Sheet>
  );
}

function DailyCard({ period, movements, categoryById, onOpenMovement }: { period: Period; movements: Movement[]; categoryById: Record<string, Category>; onOpenMovement: (m: Movement) => void }) {
  const today = todayIso();
  const dates = periodDates(period.startsOn, period.endsOn);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(dates.includes(today) ? today : dates[dates.length - 1]);
  const daily = movements.reduce<Record<string, number>>((acc, m) => { const d = localDateOf(m.occurredAt); acc[d] = (acc[d] || 0) + m.amount; return acc; }, {});
  const chosenMovements = movements.filter((m) => localDateOf(m.occurredAt) === chosen);
  const max = Math.max(1, ...Object.values(daily));
  const focusDay = dates.includes(today) ? today : chosen;

  return (
    <section className="card daily-card">
      <button className="daily-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="daily-icon"><Icon name="calendar" size={20} /></span>
        <span><small>{focusDay === today ? "Gastado hoy" : `Gastado el ${shortDate(focusDay)}`}</small><b>{colones(daily[focusDay] || 0)}</b></span>
        <em>{open ? "Ocultar" : "Ver por día"}<Icon name="chevronDown" size={16} className={open ? "flip" : ""} /></em>
      </button>
      {open && (
        <div className="daily-body">
          <div className="days" role="listbox" aria-label="Días de la quincena">
            {dates.map((d) => (
              <button key={d} role="option" aria-selected={chosen === d} className={`${chosen === d ? "chosen" : ""} ${d === today ? "today" : ""}`} onClick={() => setChosen(d)} disabled={d > today}>
                <small>{parseIso(d).toLocaleDateString("es-CR", { weekday: "narrow" })}</small>
                <b>{parseIso(d).getDate()}</b>
                <i style={{ height: `${daily[d] ? Math.max(12, (daily[d] / max) * 100) : 0}%` }} />
              </button>
            ))}
          </div>
          <div className="day-detail">
            <div className="day-detail-title"><span>{shortDate(chosen)}</span><b>{colones(daily[chosen] || 0)}</b></div>
            {chosenMovements.length
              ? chosenMovements.map((m) => <MovementRow key={m.id} movement={m} category={categoryById[m.categoryId]} onOpen={onOpenMovement} showDate={false} />)
              : <p className="muted center">No registraste gastos este día.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
