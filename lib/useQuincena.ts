"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { friendlyError, supabase, supabaseConfigured } from "./supabase";
import { getPayPeriod, containsDate, parseIso } from "./period";
import { localDateOf, occurredAtFor } from "./format";
import { DEFAULT_SETTINGS, type Category, type Movement, type MovementInput, type NewCategoryInput, type Period, type Settings } from "./types";

type Row = Record<string, unknown>;

const MOVEMENT_COLUMNS = "id,amount,description,occurred_at,category_id,subcategory_id,period_id";

function toMovement(row: Row): Movement {
  return {
    id: String(row.id),
    title: String(row.description ?? ""),
    amount: Number(row.amount),
    categoryId: String(row.category_id),
    subcategoryId: (row.subcategory_id as string | null) ?? null,
    periodId: (row.period_id as string | null) ?? null,
    occurredAt: String(row.occurred_at),
  };
}

function toSettings(row: Row | null): Settings {
  if (!row) return DEFAULT_SETTINGS;
  return {
    displayName: String(row.display_name ?? ""),
    savingsGoal: Number(row.savings_goal ?? DEFAULT_SETTINGS.savingsGoal),
    savingsGoalLabel: String(row.savings_goal_label ?? DEFAULT_SETTINGS.savingsGoalLabel),
    savingsGoalDate: (row.savings_goal_date as string | null) ?? null,
    savingsBalance: Number(row.savings_balance ?? 0),
    payDay1: Number(row.pay_day_1 ?? DEFAULT_SETTINGS.payDay1),
    payDay2: Number(row.pay_day_2 ?? DEFAULT_SETTINGS.payDay2),
  };
}

/** Rango [desde, hasta) en hora local para filtrar movimientos de una quincena. */
function dateRange(p: Period) {
  const from = parseIso(p.startsOn); from.setHours(0, 0, 0, 0);
  const to = parseIso(p.endsOn); to.setHours(0, 0, 0, 0); to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export const isSavingCategory = (c: Pick<Category, "kind" | "name">) => c.kind === "saving" || c.name.toLowerCase().includes("ahorro");

export type Status = "loading" | "ready" | "error";

export function useQuincena() {
  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hasSettingsColumns, setHasSettingsColumns] = useState(true);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const [rawCategories, setRawCategories] = useState<Omit<Category, "spent">[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);

  const period = periods.find((p) => p.id === periodId) ?? null;

  const categories: Category[] = useMemo(() => {
    const totals = movements.reduce<Record<string, number>>((acc, m) => { acc[m.categoryId] = (acc[m.categoryId] || 0) + m.amount; return acc; }, {});
    return rawCategories.map((c) => ({ ...c, spent: totals[c.id] || 0 }));
  }, [rawCategories, movements]);

  const fail = (message: string) => { throw new Error(friendlyError(message)); };

  const loadCategories = useCallback(async () => {
    const { data, error } = await supabase.from("categories").select("id,name,icon,color,budget,kind,sort_order,subcategories(id,name,planned_amount)").order("sort_order");
    if (error) fail(`No se pudieron leer las categorías: ${error.message}`);
    setRawCategories((data ?? []).map((row: Row) => {
      const subs = ((row.subcategories as Row[]) ?? []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
      return {
        id: String(row.id), name: String(row.name), icon: String(row.icon), color: String(row.color), budget: Number(row.budget),
        kind: String(row.kind ?? "expense"), sortOrder: Number(row.sort_order ?? 0),
        details: subs.map((s) => ({ id: String(s.id), name: String(s.name), amount: Number(s.planned_amount ?? 0) })),
      };
    }));
    return data ?? [];
  }, []);

  /** Movimientos de una quincena por FECHA (no por period_id), así nunca se "pierden" si hay quincenas traslapadas. */
  const loadMovements = useCallback(async (p: Period) => {
    const { from, to } = dateRange(p);
    const { data, error } = await supabase.from("movements").select(MOVEMENT_COLUMNS).gte("occurred_at", from).lt("occurred_at", to).order("occurred_at", { ascending: false });
    if (error) fail(`No se pudieron leer los movimientos: ${error.message}`);
    setMovements((data ?? []).map(toMovement));
  }, []);

  const loadPeriods = useCallback(async () => {
    const { data } = await supabase.from("periods").select("id,starts_on,ends_on,income").order("starts_on", { ascending: false });
    const list: Period[] = (data ?? []).map((r: Row) => ({ id: String(r.id), startsOn: String(r.starts_on), endsOn: String(r.ends_on), income: Number(r.income) }));
    setPeriods(list);
    return list;
  }, []);

  const init = useCallback(async () => {
    setStatus("loading");
    try {
      if (!supabaseConfigured) fail("Falta conectar Supabase: crea el archivo .env.local (o las variables en Vercel) con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY. Mira el README.");
      const { data: settingsRow, error: settingsError } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
      if (settingsError) fail(`No se pudo leer Supabase: ${settingsError.message}`);
      const nextSettings = toSettings(settingsRow);
      setSettings(nextSettings);
      setHasSettingsColumns(!!settingsRow && "pay_day_1" in settingsRow);

      const cycle = getPayPeriod(new Date(), [nextSettings.payDay1, nextSettings.payDay2]);
      let list = await loadPeriods();
      let current = list.find((p) => p.startsOn === cycle.start && p.endsOn === cycle.end)
        ?? list.find((p) => containsDate(p.startsOn, p.endsOn, cycle.start) && containsDate(p.startsOn, p.endsOn, cycle.end));
      if (!current) {
        const income = list[0]?.income ?? 0;
        const { error } = await supabase.from("periods").insert({ starts_on: cycle.start, ends_on: cycle.end, income });
        if (error) fail(`No se pudo crear la quincena: ${error.message}`);
        list = await loadPeriods();
        current = list.find((p) => p.startsOn === cycle.start && p.endsOn === cycle.end);
      }
      if (!current) fail("No se encontró la quincena actual.");
      setPeriodId(current!.id);
      await Promise.all([loadCategories(), loadMovements(current!)]);
      setStatus("ready");
    } catch (error) {
      setErrorMessage(friendlyError(error instanceof Error ? error.message : String(error)));
      setStatus("error");
    }
  }, [loadCategories, loadMovements, loadPeriods]);

  useEffect(() => {
    // Carga inicial al tener sesión: sincroniza el estado local con Supabase.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void init();
  }, [init]);

  const refreshAfterMovement = useCallback(async () => {
    if (!periodId) return;
    const current = periods.find((p) => p.id === periodId);
    // Si recargar la lista falla, el guardado igual ya se hizo: no lo convertimos en error.
    try { if (current) await loadMovements(current); } catch { /* se actualiza al volver a abrir la app */ }
  }, [periodId, periods, loadMovements]);

  // Al volver a abrir la app o recuperar internet: si había error, reintenta; si no, actualiza la lista.
  useEffect(() => {
    const onWake = () => {
      if (document.visibilityState !== "visible") return;
      if (status === "error") void init();
      else if (status === "ready") void refreshAfterMovement();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);
    return () => { document.removeEventListener("visibilitychange", onWake); window.removeEventListener("online", onWake); };
  }, [status, init, refreshAfterMovement]);

  /** Devuelve null si salió bien, o el mensaje de error. */
  type Result = Promise<string | null>;

  const selectPeriod = useCallback(async (id: string): Result => {
    const target = periods.find((p) => p.id === id);
    if (!target) return "No se encontró esa quincena.";
    try { await loadMovements(target); setPeriodId(id); return null; } catch (e) { return (e as Error).message; }
  }, [periods, loadMovements]);

  /** Quincena para una fecha: primero la que estás viendo; si la fecha no cae ahí, otra que la contenga. */
  const periodForDate = useCallback((date: string) => {
    const current = periods.find((p) => p.id === periodId);
    if (current && containsDate(current.startsOn, current.endsOn, date)) return current.id;
    return periods.find((p) => containsDate(p.startsOn, p.endsOn, date))?.id ?? periodId;
  }, [periods, periodId]);

  const addMovement = useCallback(async (input: MovementInput): Result => {
    // id generado aquí: si la conexión se corta y se reintenta, no se duplica el gasto.
    const { error } = await supabase.from("movements").insert({
      id: crypto.randomUUID(),
      period_id: periodForDate(input.date), category_id: input.categoryId, subcategory_id: input.subcategoryId,
      amount: input.amount, description: input.description, occurred_at: occurredAtFor(input.date),
    });
    if (error && error.code !== "23505") return `No se pudo guardar: ${friendlyError(error.message)}`;
    await refreshAfterMovement();
    return null;
  }, [periodForDate, refreshAfterMovement]);

  const updateMovement = useCallback(async (original: Movement, input: MovementInput): Result => {
    const sameDay = localDateOf(original.occurredAt) === input.date;
    const { error } = await supabase.from("movements").update({
      period_id: sameDay ? original.periodId : periodForDate(input.date), category_id: input.categoryId, subcategory_id: input.subcategoryId,
      amount: input.amount, description: input.description, occurred_at: sameDay ? original.occurredAt : occurredAtFor(input.date),
    }).eq("id", original.id);
    if (error) return `No se pudo actualizar: ${friendlyError(error.message)}`;
    await refreshAfterMovement();
    return null;
  }, [periodForDate, refreshAfterMovement]);

  const deleteMovement = useCallback(async (id: string): Result => {
    const { error } = await supabase.from("movements").delete().eq("id", id);
    if (error) return `No se pudo borrar: ${friendlyError(error.message)}`;
    await refreshAfterMovement();
    return null;
  }, [refreshAfterMovement]);

  const saveIncome = useCallback(async (income: number): Result => {
    if (!periodId || income < 0) return "Ingreso inválido.";
    const { error } = await supabase.from("periods").update({ income }).eq("id", periodId);
    if (error) return `No se pudo guardar el ingreso: ${error.message}`;
    setPeriods((list) => list.map((p) => (p.id === periodId ? { ...p, income } : p)));
    return null;
  }, [periodId]);

  const saveCategory = useCallback(async (next: Category, removedDetailIds: string[]): Result => {
    if (!next.name.trim() || next.budget < 0) return "Revisa el nombre y el monto.";
    const { error } = await supabase.from("categories").update({ name: next.name.trim(), icon: next.icon || "💰", color: next.color, budget: next.budget }).eq("id", next.id);
    if (error) return `No se pudo guardar la categoría: ${error.message}`;
    for (const id of removedDetailIds) {
      const { error: e } = await supabase.from("subcategories").delete().eq("id", id);
      if (e) return `No se pudo quitar un detalle: ${e.message}`;
    }
    for (const detail of next.details) {
      if (!detail.name.trim()) continue;
      const payload = { name: detail.name.trim(), planned_amount: detail.amount || 0 };
      const { error: e } = detail.id
        ? await supabase.from("subcategories").update(payload).eq("id", detail.id)
        : await supabase.from("subcategories").insert({ ...payload, category_id: next.id });
      if (e) return `No se pudo guardar ${detail.name}: ${e.message}`;
    }
    await loadCategories();
    return null;
  }, [loadCategories]);

  const addCategory = useCallback(async (input: NewCategoryInput): Result => {
    if (!input.name.trim() || input.budget < 0) return "Revisa el nombre y el monto.";
    const palette = ["#6850df", "#32b874", "#f5a524", "#f55f91", "#4c9aee", "#8a79d6", "#df74ba", "#d99438", "#14b8a6"];
    const { data, error } = await supabase.from("categories").insert({
      name: input.name.trim(), icon: input.icon || "💰", color: palette[rawCategories.length % palette.length],
      budget: input.budget, kind: "expense", sort_order: rawCategories.length + 1,
    }).select("id").single();
    if (error) return `No se pudo crear la categoría: ${error.message}`;
    if (input.subcategory.trim()) await supabase.from("subcategories").insert({ category_id: data.id, name: input.subcategory.trim(), planned_amount: input.budget });
    await loadCategories();
    return null;
  }, [rawCategories.length, loadCategories]);

  const saveSettings = useCallback(async (next: Settings): Result => {
    const { error } = await supabase.from("settings").update({
      display_name: next.displayName.trim(), savings_goal: next.savingsGoal, savings_goal_label: next.savingsGoalLabel.trim(),
      savings_goal_date: next.savingsGoalDate || null, savings_balance: Math.max(0, Math.round(next.savingsBalance)), pay_day_1: next.payDay1, pay_day_2: next.payDay2,
    }).eq("id", 1);
    if (error) return /savings_balance/i.test(error.message) ? "Falta correr el script supabase/instalar.sql en Supabase." : /column|schema cache/i.test(error.message) ? "Falta correr el script supabase/instalar.sql en Supabase." : `No se pudieron guardar los ajustes: ${error.message}`;
    const payDaysChanged = next.payDay1 !== settings.payDay1 || next.payDay2 !== settings.payDay2;
    setSettings(next);
    if (payDaysChanged) await init();
    return null;
  }, [settings.payDay1, settings.payDay2, init]);

  /** Cambia el total ahorrado (lo maneja la usuaria a mano). */
  const setSavingsBalance = useCallback(async (value: number): Result => {
    const amount = Math.max(0, Math.round(value));
    const { error } = await supabase.from("settings").update({ savings_balance: amount }).eq("id", 1);
    if (error) return /savings_balance|column|schema cache/i.test(error.message) ? "Falta correr el script supabase/instalar.sql en Supabase." : `No se pudo guardar el ahorro: ${error.message}`;
    setSettings((s) => ({ ...s, savingsBalance: amount }));
    return null;
  }, []);

  /** Total gastado por categoría en otra quincena (para comparar en Resumen). */
  const periodTotals = useCallback(async (pid: string) => {
    const target = periods.find((p) => p.id === pid);
    if (!target) return {};
    const { from, to } = dateRange(target);
    const { data } = await supabase.from("movements").select("amount,category_id").gte("occurred_at", from).lt("occurred_at", to);
    return (data ?? []).reduce<Record<string, number>>((acc, r: Row) => { acc[String(r.category_id)] = (acc[String(r.category_id)] || 0) + Number(r.amount); return acc; }, {});
  }, [periods]);

  return {
    status, errorMessage, retry: init,
    settings, hasSettingsColumns, periods, period, periodId, categories, movements,
    selectPeriod, setSavingsBalance, addMovement, updateMovement, deleteMovement, saveIncome, saveCategory, addCategory, saveSettings,
    periodTotals,
  };
}

export type QuincenaData = ReturnType<typeof useQuincena>;
