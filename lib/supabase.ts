import { createClient } from "@supabase/supabase-js";

// Proyecto de Supabase de Darío. La "publishable key" es pública por diseño
// (es la que usa el navegador), por eso puede ir en el código.
// Si algún día cambias de proyecto, puedes sobrescribirlas con las variables
// NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (.env.local o Vercel).
// Nunca pongas aquí la "secret key" (sb_secret_...): esa sí es secreta.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gtznnsvsoaxlitdcwjhp.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_Kr1KRMVX45-7RlwX_8dYwg_E53ARj76";

export const supabaseConfigured = Boolean(url && key);

/**
 * fetch con reintentos: en iPhone, al volver a abrir la app (o con señal débil)
 * la primera petición a veces falla con "TypeError: Load failed".
 * - Reintenta hasta 3 veces si la conexión se corta (no si Supabase responde un error).
 * - Corta cada intento a los 15 s para que nunca se quede pegado "Guardando…".
 * Es seguro reintentar guardados porque cada gasto nuevo lleva su propio id:
 * si el primer intento sí había llegado, el segundo choca con ese id y no duplica.
 */
async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    init?.signal?.addEventListener("abort", () => controller.abort());
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } catch (error) {
      lastError = error;
      if (init?.signal?.aborted) throw error;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

export const supabase = createClient(url || "https://falta-configurar.supabase.co", key || "falta-configurar", { global: { fetch: resilientFetch } });

/** Mensaje claro cuando el problema es la conexión. */
export function friendlyError(message: string): string {
  if (/load failed|failed to fetch|networkerror|network request failed|aborted|abort/i.test(message)) {
    return "Se perdió la conexión. Revisa tu internet y vuelve a intentar.";
  }
  return message;
}
