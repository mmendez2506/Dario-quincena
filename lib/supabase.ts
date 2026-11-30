import { createClient } from "@supabase/supabase-js";

// La dirección y la clave pública (anon) de TU proyecto de Supabase.
// Se configuran como variables de entorno (archivo .env.local en tu compu y en Vercel):
//   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
// Nunca pongas aquí la "service_role key": esa sí es secreta.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url || "https://falta-configurar.supabase.co", key || "falta-configurar");
