import { createClient } from "@supabase/supabase-js";

// Proyecto de Supabase de Darío. La "publishable key" es pública por diseño
// (es la que usa el navegador), por eso puede ir en el código.
// Si algún día cambias de proyecto, puedes sobrescribirlas con las variables
// NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (.env.local o Vercel).
// Nunca pongas aquí la "secret key" (sb_secret_...): esa sí es secreta.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gtznnsvsoaxlitdcwjhp.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_Kr1KRMVX45-7RlwX_8dYwg_E53ARj76";

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url || "https://falta-configurar.supabase.co", key || "falta-configurar");
