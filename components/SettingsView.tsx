"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "./icons";
import { MoneyField, Page } from "./ui";
import { getPayPeriod } from "@/lib/period";
import { periodLabel } from "@/lib/format";
import type { Settings } from "@/lib/types";

type Props = { settings: Settings; hasColumns: boolean; onSave: (s: Settings) => Promise<string | null>; notify: (m: string) => void };

export default function SettingsView({ settings, hasColumns, onSave, notify }: Props) {
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preview = getPayPeriod(new Date(), [draft.payDay1, draft.payDay2]);
  const set = (patch: Partial<Settings>) => setDraft({ ...draft, ...patch });
  const dayOptions = Array.from({ length: 31 }, (_, i) => i + 1);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await onSave(draft);
    setBusy(false);
    setError(r ?? "");
    if (!r) notify("Ajustes guardados.");
  }

  return (
    <Page title="Ajustes" subtitle="Tu nombre, tu meta de ahorro y tus días de pago.">
      {!hasColumns && (
        <div className="notice warning"><Icon name="alert" size={20} /><p><b>Falta un paso en Supabase.</b> Corre el archivo <code>supabase/instalar.sql</code> en el SQL Editor para poder guardar estos ajustes.</p></div>
      )}
      <form className="settings" onSubmit={submit}>
        <section className="card settings-block">
          <h3>Tú</h3>
          <label className="field"><span>¿Cómo te saludo?</span><input value={draft.displayName} onChange={(e) => set({ displayName: e.target.value })} placeholder="Tu nombre" /></label>
        </section>

        <section className="card settings-block">
          <h3>Meta de ahorro</h3>
          <label className="field"><span>Nombre de la meta</span><input value={draft.savingsGoalLabel} onChange={(e) => set({ savingsGoalLabel: e.target.value })} placeholder="Ej. Viaje, carro, emergencias" /></label>
          <div className="field-row two">
            <MoneyField label="Monto meta" value={draft.savingsGoal} onChange={(v) => set({ savingsGoal: Number(v) || 0 })} />
            <label className="field"><span>Para cuándo</span><input type="date" value={draft.savingsGoalDate ?? ""} onChange={(e) => set({ savingsGoalDate: e.target.value || null })} /></label>
          </div>
          <MoneyField label="Ya tengo ahorrado" value={draft.savingsBalance} onChange={(v) => set({ savingsBalance: Number(v) || 0 })} />
          <p className="hint">Este total lo manejas tú: también lo puedes sumar, restar o corregir desde la tarjeta de ahorro en Inicio. La meta de cada quincena es el monto de tu categoría Ahorro en Presupuesto.</p>
        </section>

        <section className="card settings-block">
          <h3>Días de pago</h3>
          <div className="field-row two">
            <label className="field"><span>Primer pago</span><select value={draft.payDay1} onChange={(e) => set({ payDay1: Number(e.target.value) })}>{dayOptions.map((d) => <option key={d} value={d}>Día {d}</option>)}</select></label>
            <label className="field"><span>Segundo pago</span><select value={draft.payDay2} onChange={(e) => set({ payDay2: Number(e.target.value) })}>{dayOptions.map((d) => <option key={d} value={d}>Día {d}</option>)}</select></label>
          </div>
          <p className="hint">Con estos días, tu quincena actual sería <b>{periodLabel(preview.start, preview.end)}</b>. Si un mes no tiene ese día (por ejemplo 30 en febrero), se usa el último día del mes.</p>
        </section>

        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? "Guardando…" : "Guardar ajustes"}</button>
      </form>
    </Page>
  );
}
