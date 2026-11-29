import "server-only";
import { createClient } from "@supabase/supabase-js";

/* Límite de uso de IA por persona/IP para no agotar la cuota gratuita de Gemini.
   Sin cuenta: LIMITE_ANONIMO por hora. Con cuenta: LIMITE_CUENTA por hora.
   (En memoria del servidor: suficiente para un proyecto gratuito.) */

const LIMITE_ANONIMO = 10;
const LIMITE_CUENTA = 60;
const VENTANA_MS = 60 * 60 * 1000;

const usos = new Map<string, number[]>();

async function usuarioDeToken(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  const { data } = await sb.auth.getUser(auth.slice(7));
  return data.user?.id ?? null;
}

export async function revisarLimite(req: Request): Promise<{ ok: true } | { ok: false; mensaje: string }> {
  const usuario = await usuarioDeToken(req);
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const clave = usuario ? `u:${usuario}` : `ip:${ip}`;
  const limite = usuario ? LIMITE_CUENTA : LIMITE_ANONIMO;

  const ahora = Date.now();
  const lista = (usos.get(clave) || []).filter((t) => ahora - t < VENTANA_MS);
  if (lista.length >= limite) {
    return {
      ok: false,
      mensaje: usuario
        ? "Llegaste al límite de consultas por hora. Intenta más tarde."
        : `Sin cuenta puedes hacer ${LIMITE_ANONIMO} consultas por hora. Crea una cuenta gratis para tener más.`,
    };
  }
  lista.push(ahora);
  usos.set(clave, lista);
  return { ok: true };
}
