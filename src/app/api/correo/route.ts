import { createClient } from "@supabase/supabase-js";
import { enviarCorreo, type DatosCorreo } from "@/lib/correo";

/* La base de datos (pg_net) avisa aquí con el id de un correo pendiente.
   tomar_correo lo entrega una sola vez y lo borra; un id inventado no regresa nada. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id || !UUID.test(id)) return Response.json({ error: "id inválido" }, { status: 400 });

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.rpc("tomar_correo", { p_id: id });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const correo = (data as { para: string; tipo: string; datos: DatosCorreo }[] | null)?.[0];
  if (!correo) return Response.json({ error: "No encontrado" }, { status: 404 });

  try {
    await enviarCorreo(correo.para, correo.tipo, correo.datos);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("Error al enviar correo:", e);
    return Response.json({ error: "No se pudo enviar" }, { status: 502 });
  }
}
