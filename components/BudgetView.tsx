"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "./icons";
import { MoneyField, Page } from "./ui";
import { colones } from "@/lib/format";
import type { Category, NewCategoryInput } from "@/lib/types";

type Result = Promise<string | null>;
type Props = {
  categories: Category[];
  income: number;
  onSaveIncome: (value: number) => Result;
  onSaveCategory: (category: Category, removedDetailIds: string[]) => Result;
  onAddCategory: (input: NewCategoryInput) => Result;
  notify: (message: string) => void;
};

export default function BudgetView({ categories, income, onSaveIncome, onSaveCategory, onAddCategory, notify }: Props) {
  const assigned = categories.reduce((sum, c) => sum + c.budget, 0);
  const difference = income - assigned;
  const [incomeDraft, setIncomeDraft] = useState<number | "">(income);
  const [adding, setAdding] = useState(false);
  const [savingIncome, setSavingIncome] = useState(false);

  async function submitIncome(e: FormEvent) {
    e.preventDefault();
    setSavingIncome(true);
    const r = await onSaveIncome(Number(incomeDraft) || 0);
    setSavingIncome(false);
    notify(r ?? "Ingreso de la quincena actualizado.");
  }

  return (
    <Page title="Tu presupuesto" subtitle="Cámbialo cuando cambie tu realidad. La siguiente quincena hereda estos montos y empieza en ₡0 utilizado.">
      <section className="card budget-editor">
        <form className="income-editor" onSubmit={submitIncome}>
          <MoneyField label="Ingreso de esta quincena" value={incomeDraft} onChange={setIncomeDraft} big />
          <button className="btn primary" disabled={savingIncome || incomeDraft === income}>{savingIncome ? "Guardando…" : "Guardar ingreso"}</button>
        </form>

        <div className={`assignment ${difference < 0 ? "danger" : difference > 0 ? "warning" : "good"}`}>
          <div><span>Presupuesto asignado</span><strong>{colones(assigned)} de {colones(income)}</strong></div>
          <b>{difference === 0 ? "✓ Todo asignado" : difference > 0 ? `${colones(difference)} sin asignar` : `${colones(-difference)} por encima`}</b>
        </div>

        <div className="budget-list">
          {categories.map((c) => <EditableCategory key={`${c.id}-${c.budget}-${c.details.length}`} category={c} onSave={onSaveCategory} notify={notify} />)}
        </div>

        {adding
          ? <NewCategoryForm onCancel={() => setAdding(false)} onSave={async (input) => { const r = await onAddCategory(input); if (!r) { setAdding(false); notify(`${input.name} agregada al presupuesto.`); } return r; }} />
          : <button className="add-dashed" onClick={() => setAdding(true)}><Icon name="plus" size={18} />Agregar otra categoría</button>}

        <p className="footnote">Los montos son tu plan. &ldquo;Utilizado&rdquo; solo aumenta cuando registras un movimiento. Al empezar una nueva quincena, vuelve a ₡0 y el historial se conserva.</p>
      </section>
    </Page>
  );
}

function EditableCategory({ category, onSave, notify }: { category: Category; onSave: (c: Category, removed: string[]) => Result; notify: (m: string) => void }) {
  const [draft, setDraft] = useState(category);
  const [removed, setRemoved] = useState<string[]>([]);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const detailsTotal = draft.details.reduce((s, d) => s + (d.amount || 0), 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("saving");
    const r = await onSave(draft, removed);
    if (r) { setError(r); setState("idle"); return; }
    setError("");
    setRemoved([]);
    setState("saved");
    notify(`${draft.name} actualizada.`);
    setTimeout(() => setState("idle"), 1800);
  }

  function setDetail(index: number, patch: Partial<Category["details"][number]>) {
    setDraft({ ...draft, details: draft.details.map((d, i) => (i === index ? { ...d, ...patch } : d)) });
  }

  return (
    <details className="editable">
      <summary>
        <span className="emoji" style={{ background: `${draft.color}1f` }}>{draft.icon}</span>
        <span className="editable-name"><b>{draft.name}</b><small>{draft.details.map((d) => d.name).join(" · ") || "Sin detalles"}</small></span>
        <strong>{colones(draft.budget)}</strong>
        <Icon name="edit" size={16} className="editable-edit" />
      </summary>
      <form onSubmit={submit}>
        <div className="field-row">
          <label className="field icon-field"><span>Ícono</span><input maxLength={4} value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })} /></label>
          <label className="field grow"><span>Nombre</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <label className="field color-field"><span>Color</span><input type="color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} /></label>
        </div>
        <MoneyField label="Monto de la categoría" value={draft.budget} onChange={(v) => setDraft({ ...draft, budget: Number(v) || 0 })} />
        <div className="details-editor">
          <h4>Detalles dentro de esta categoría</h4>
          {draft.details.map((d, i) => (
            <div key={d.id ?? `new-${i}`}>
              <input aria-label="Nombre del detalle" value={d.name} placeholder="Nombre" onChange={(e) => setDetail(i, { name: e.target.value })} />
              <div className="money-field small"><b>₡</b><input aria-label="Monto del detalle" type="number" inputMode="numeric" min={0} value={d.amount} onChange={(e) => setDetail(i, { amount: Math.max(0, Number(e.target.value)) })} /></div>
              <button type="button" className="icon-btn small" aria-label={`Quitar ${d.name}`} onClick={() => { if (d.id) setRemoved([...removed, d.id]); setDraft({ ...draft, details: draft.details.filter((_, j) => j !== i) }); }}><Icon name="close" size={16} /></button>
            </div>
          ))}
          <button type="button" className="link-btn" onClick={() => setDraft({ ...draft, details: [...draft.details, { name: "", amount: 0 }] })}><Icon name="plus" size={16} />Agregar detalle</button>
        </div>
        <p className={`details-sum ${detailsTotal !== draft.budget && draft.details.length ? "warning" : ""}`}>
          Los detalles suman {colones(detailsTotal)}{draft.details.length && detailsTotal !== draft.budget ? ` (la categoría tiene ${colones(draft.budget)})` : ""}
        </p>
        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button type="submit" className={`btn primary block save-${state}`} disabled={state === "saving"}>{state === "saving" ? "Guardando…" : state === "saved" ? "✓ Guardado" : "Guardar cambios"}</button>
      </form>
    </details>
  );
}

function NewCategoryForm({ onCancel, onSave }: { onCancel: () => void; onSave: (input: NewCategoryInput) => Result }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("💰");
  const [budget, setBudget] = useState<number | "">("");
  const [subcategory, setSubcategory] = useState("");
  const [error, setError] = useState("");
  return (
    <form className="new-category" onSubmit={async (e) => { e.preventDefault(); const r = await onSave({ name, icon, budget: Number(budget) || 0, subcategory }); setError(r ?? ""); }}>
      <h3>Nueva categoría</h3>
      <div className="field-row">
        <label className="field icon-field"><span>Ícono</span><input maxLength={4} value={icon} onChange={(e) => setIcon(e.target.value)} /></label>
        <label className="field grow"><span>Nombre</span><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Viajes" /></label>
      </div>
      <div className="field-row two">
        <MoneyField label="Monto" value={budget} onChange={setBudget} />
        <label className="field"><span>Primer detalle</span><input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="Ej. Boletos y hospedaje" /></label>
      </div>
      {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
      <div className="sheet-actions"><button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button><button type="submit" className="btn primary grow">Crear categoría</button></div>
    </form>
  );
}
