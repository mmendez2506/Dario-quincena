"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "./icons";
import { MoneyField, Sheet } from "./ui";
import { colones, localDateOf, todayIso } from "@/lib/format";
import type { Category, Movement, MovementInput } from "@/lib/types";

type Props = {
  open: boolean;
  movement: Movement | null; // null = nuevo
  categories: Category[];
  defaultCategoryId: string;
  minDate?: string;
  onClose: () => void;
  onCreate: (input: MovementInput) => Promise<string | null>;
  onUpdate: (original: Movement, input: MovementInput) => Promise<string | null>;
  onDelete: (movement: Movement) => Promise<string | null>;
};

export default function MovementSheet(props: Props) {
  if (!props.open) return null;
  // El key reinicia el formulario cada vez que se abre con otro movimiento.
  return <MovementForm key={props.movement?.id ?? "nuevo"} {...props} />;
}

function MovementForm({ open, movement, categories, defaultCategoryId, onClose, onCreate, onUpdate, onDelete }: Props) {
  const editing = movement !== null;
  const [amount, setAmount] = useState<number | "">(movement?.amount ?? "");
  const [categoryId, setCategoryId] = useState(movement?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? "");
  const category = categories.find((c) => c.id === categoryId) ?? categories[0];
  const [subcategoryId, setSubcategoryId] = useState<string>(movement?.subcategoryId ?? category?.details[0]?.id ?? "");
  const [description, setDescription] = useState(movement?.title ?? "");
  const [date, setDate] = useState(movement ? localDateOf(movement.occurredAt) : todayIso());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Muestra la categoría elegida aunque esté fuera de la vista en la tira de categorías.
  useEffect(() => {
    pickerRef.current?.querySelector<HTMLElement>(".selected")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [categoryId]);

  if (!category) return null;
  const sub = category.details.find((d) => d.id === subcategoryId);
  const previous = editing && movement!.categoryId === category.id ? movement!.amount : 0;
  const availableAfter = category.budget - category.spent + previous - (Number(amount) || 0);

  function changeCategory(id: string) {
    setCategoryId(id);
    const next = categories.find((c) => c.id === id);
    setSubcategoryId(next?.details[0]?.id ?? "");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!amount || amount < 1 || busy) return;
    setBusy(true);
    setError("");
    const input: MovementInput = {
      amount: Number(amount), categoryId: category.id, subcategoryId: subcategoryId || null,
      description: description.trim() || sub?.name || category.name, date,
    };
    let result: string | null;
    try { result = editing ? await onUpdate(movement!, input) : await onCreate(input); }
    catch { result = "Se perdió la conexión. Revisa tu internet y vuelve a intentar."; }
    setBusy(false);
    if (result) setError(result); else onClose();
  }

  async function remove() {
    if (!movement) return;
    setBusy(true);
    let result: string | null;
    try { result = await onDelete(movement); }
    catch { result = "Se perdió la conexión. Revisa tu internet y vuelve a intentar."; }
    setBusy(false);
    if (result) setError(result); else onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? "Editar movimiento" : "Registrar movimiento"} subtitle={editing ? "Corrige lo que necesites." : "La app hará las cuentas por ti."}>
      <form className="form-grid" onSubmit={submit}>
        <MoneyField label="Monto" value={amount} onChange={setAmount} autoFocus={!editing} big />

        <div className="field">
          <span>Categoría</span>
          <div className="chip-picker" role="radiogroup" aria-label="Categoría" ref={pickerRef}>
            {categories.map((c) => (
              <button type="button" role="radio" aria-checked={c.id === category.id} key={c.id} className={c.id === category.id ? "selected" : ""} style={{ "--chip": c.color } as React.CSSProperties} onClick={() => changeCategory(c.id)}>
                <span>{c.icon}</span>{c.name}
              </button>
            ))}
          </div>
        </div>

        {category.details.length > 0 && (
          <label className="field">
            <span>Detalle</span>
            <select value={subcategoryId} onChange={(e) => setSubcategoryId(e.target.value)}>
              {category.details.map((d) => <option key={d.id ?? d.name} value={d.id ?? ""}>{d.name}</option>)}
              <option value="">Sin detalle</option>
            </select>
          </label>
        )}

        <div className="field-row">
          <label className="field grow">
            <span>Descripción</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} autoComplete="off" enterKeyHint="done" placeholder={`Ej. ${sub?.name ?? category.name}`} />
          </label>
          <label className="field date">
            <span>Fecha</span>
            <input type="date" value={date} max={todayIso()} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>

        <div className={`balance-preview ${availableAfter < 0 ? "danger" : ""}`}>
          <span>{category.icon} Quedará en {category.name}</span>
          <strong>{availableAfter < 0 ? `−${colones(availableAfter)}` : colones(availableAfter)}</strong>
        </div>

        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}

        <div className="sheet-actions">
          {editing && (confirmDelete ? (
            <div className="confirm-delete">
              <span>¿Borrar este movimiento?</span>
              <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>No</button>
              <button type="button" className="btn danger" disabled={busy} onClick={remove}>Sí, borrar</button>
            </div>
          ) : (
            <button type="button" className="btn ghost danger-text" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={18} />Borrar</button>
          ))}
          {!confirmDelete && <button className="btn primary grow" type="submit" disabled={busy || !amount}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Guardar movimiento"}</button>}
        </div>
      </form>
    </Sheet>
  );
}
