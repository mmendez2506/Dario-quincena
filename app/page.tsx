"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuincena } from "@/lib/useQuincena";
import { periodLabel, todayIso } from "@/lib/format";
import type { Movement } from "@/lib/types";
import { Icon, type IconName } from "@/components/icons";
import { Sheet } from "@/components/ui";
import Dashboard from "@/components/Dashboard";
import MovementsView from "@/components/MovementsView";
import MovementSheet from "@/components/MovementSheet";
import BudgetView from "@/components/BudgetView";
import SettingsView from "@/components/SettingsView";

type Section = "inicio" | "movimientos" | "presupuesto" | "ajustes";

const SECTIONS: { id: Section; icon: IconName; label: string; short: string }[] = [
  { id: "inicio", icon: "home", label: "Inicio", short: "Inicio" },
  { id: "movimientos", icon: "list", label: "Movimientos", short: "Gastos" },
  { id: "presupuesto", icon: "wallet", label: "Presupuesto", short: "Presupuesto" },
  { id: "ajustes", icon: "settings", label: "Ajustes", short: "Ajustes" },
];

export default function Home() {
  const data = useQuincena();
  const [section, setSection] = useState<Section>("inicio");
  const [sheet, setSheet] = useState<{ open: boolean; movement: Movement | null }>({ open: false, movement: null });
  const [periodMenu, setPeriodMenu] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3600);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  function go(next: Section) {
    setSection(next);
    setPeriodMenu(false);
    window.scrollTo({ top: 0 });
  }

  const openNew = () => {
    if (!data.categories.length) { go("presupuesto"); notify("Primero crea una categoría para poder registrar gastos."); return; }
    setSheet({ open: true, movement: null });
  };
  const openMovement = (movement: Movement) => setSheet({ open: true, movement });
  const closeSheet = useCallback(() => setSheet((s) => ({ ...s, open: false })), []);

  if (data.status === "loading" && !data.period) {
    return <main className="splash"><div className="brand-logo big pulse" aria-hidden="true">₡</div><p>Cargando tu quincena…</p></main>;
  }
  if (data.status === "error" || !data.period) {
    return (
      <main className="splash">
        <div className="brand-logo big" aria-hidden="true">₡</div>
        <h1>No pudimos cargar tus datos</h1>
        <p>{data.errorMessage || "Revisa tu conexión a internet."}</p>
        <button className="btn primary" onClick={() => data.retry()}>Intentar de nuevo</button>
      </main>
    );
  }

  const { period, categories, movements, settings } = data;
  const isCurrent = todayIso() >= period.startsOn && todayIso() <= period.endsOn;
  const lastCategory = movements[0]?.categoryId ?? categories.find((c) => c.kind === "expense")?.id ?? categories[0]?.id ?? "";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">₡</div>
          <div><h1>Mi Quincena</h1><p>de Darío</p></div>
        </div>
        <button className="btn primary block sidebar-add" onClick={openNew}><Icon name="plus" size={18} />Registrar movimiento</button>
        <nav aria-label="Secciones">
          {SECTIONS.map((s) => (
            <button key={s.id} className={section === s.id ? "active" : ""} aria-current={section === s.id ? "page" : undefined} onClick={() => go(s.id)}>
              <Icon name={s.icon} size={20} />{s.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="greeting">
            <h2>¡Hola{settings.displayName ? `, ${settings.displayName}` : ""}! <span aria-hidden="true">👋</span></h2>
            <p>{isCurrent ? "Quincena actual" : "Viendo una quincena anterior"}</p>
          </div>
          <div className="period-picker">
            <button className={`period-btn ${isCurrent ? "" : "past"}`} onClick={() => setPeriodMenu((o) => !o)} aria-expanded={periodMenu} aria-haspopup="listbox">
              <Icon name="calendar" size={18} /><span>{periodLabel(period.startsOn, period.endsOn)}</span><Icon name="chevronDown" size={16} />
            </button>
          </div>
        </header>

        {!isCurrent && (
          <button className="notice info back-current" onClick={async () => { const r = await data.selectPeriod(data.periods[0].id); if (r) notify(r); }}>
            <Icon name="calendar" size={18} /><span>Estás viendo una quincena anterior.</span><b>Volver a la actual</b>
          </button>
        )}

        {section === "inicio" && <Dashboard settings={settings} period={period} categories={categories} movements={movements} periods={data.periods} periodTotals={data.periodTotals} onSetSavings={data.setSavingsBalance} notify={notify} onOpenMovement={openMovement} onNavigate={(s) => go(s as Section)} />}
        {section === "movimientos" && <MovementsView movements={movements} categories={categories} onOpenMovement={openMovement} />}
        {section === "presupuesto" && <BudgetView key={`${period.id}-${period.income}`} categories={categories} income={period.income} onSaveIncome={data.saveIncome} onSaveCategory={data.saveCategory} onAddCategory={data.addCategory} notify={notify} />}
        {section === "ajustes" && <SettingsView key={JSON.stringify(settings)} settings={settings} hasColumns={data.hasSettingsColumns} onSave={data.saveSettings} notify={notify} />}
      </main>

      <nav className="bottom-nav" aria-label="Secciones">
        {SECTIONS.map((s) => (
          <button key={s.id} className={section === s.id ? "active" : ""} aria-current={section === s.id ? "page" : undefined} onClick={() => go(s.id)}>
            <Icon name={s.icon} size={22} /><span>{s.short}</span>
          </button>
        ))}
      </nav>

      <button className="fab" aria-label="Registrar movimiento" onClick={openNew}><Icon name="plus" size={28} strokeWidth={2.4} /></button>

      <Sheet open={periodMenu} onClose={() => setPeriodMenu(false)} title="Elige una quincena" labelledBy="period-title">
        <div className="period-list" role="listbox" aria-label="Quincenas">
          {data.periods.map((p, i) => (
            <button key={p.id} role="option" aria-selected={p.id === data.periodId} className={p.id === data.periodId ? "current" : ""}
              onClick={async () => { setPeriodMenu(false); const r = await data.selectPeriod(p.id); if (r) notify(r); }}>
              <Icon name="calendar" size={18} />
              <span>{periodLabel(p.startsOn, p.endsOn)}</span>
              <small>{p.id === data.periodId ? "Viendo ahora" : i === 0 ? "Actual" : ""}</small>
            </button>
          ))}
        </div>
      </Sheet>

      <MovementSheet
        open={sheet.open}
        movement={sheet.movement}
        categories={categories}
        defaultCategoryId={lastCategory}
        onClose={closeSheet}
        onCreate={async (input) => { const r = await data.addMovement(input); if (!r) { notify(`${input.description} registrado.`); if (section !== "movimientos") go("inicio"); } return r; }}
        onUpdate={async (original, input) => { const r = await data.updateMovement(original, input); if (!r) notify("Movimiento actualizado."); return r; }}
        onDelete={async (m) => { const r = await data.deleteMovement(m.id); if (!r) notify(`${m.title} borrado.`); return r; }}
      />

      {toast && <div className={`toast ${/^(No se|No hay|Revisa|Falta)/.test(toast) ? "error" : ""}`} role="status"><Icon name={/^(No se|No hay|Revisa|Falta)/.test(toast) ? "alert" : "check"} size={18} />{toast}</div>}
    </div>
  );
}
