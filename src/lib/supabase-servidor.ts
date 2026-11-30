import { createClient } from "@supabase/supabase-js";

/** Cliente de solo lectura para el servidor (títulos de página, sitemap). */
export const supabaseServidor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  auth: { persistSession: false },
});
