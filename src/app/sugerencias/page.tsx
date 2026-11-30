"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { supabase, subirImagenes, mensajeError, revisarContenido } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { SubirFotos, type Foto } from "@/components/SubirFotos";

const TIPOS = [
  { id: "sugerencia", texto: "Sugerencia o idea" },
  { id: "error", texto: "Algo no funciona" },
  { id: "otro", texto: "Otro" },
];

/* Caja de comentarios de la página: llega a la administración y por correo. */
export default function Sugerencias() {
  const { usuario } = useSesion();
  const [tipo, setTipo] = useState("sugerencia");
  const [mensaje, setMensaje] = useState("");
  const [correo, setCorreo] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    try {
      const imgs = fotos.map((f) => ({ mimeType: f.mimeType, data: f.data }));
      const motivo = await revisarContenido(mensaje, usuario ? imgs : []);
      if (motivo) return setEstado(motivo);
      const [foto] = usuario && fotos.length ? await subirImagenes(usuario.id, fotos.map((f) => f.archivo), "comentario-") : [];
      const pagina = new URLSearchParams(window.location.search).get("desde");
      const { error } = await supabase.from("sugerencias").insert({
        tipo,
        mensaje: mensaje.trim(),
        correo: !usuario && correo.trim() ? correo.trim() : null,
        pagina: pagina && pagina.startsWith("/") ? pagina.slice(0, 200) : null,
        foto: foto ?? null,
      });
      if (error) throw error;
      setEstado("ok");
    } catch (err) {
      const m = mensajeError(err);
      setEstado(m.includes("MECABOX_LIMITE") ? "Ya enviaste 5 mensajes en las últimas 8 horas. Intenta más tarde." : m);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Enviar comentarios</h1>
      <p className="mt-1 text-sm text-tinta-suave">
        ¿Tienes una idea para mejorar MecaBox o encontraste algo que no funciona? Cuéntanos. Para reportar una publicación o a un usuario, usa el botón «Reportar» que aparece junto a ellos.
      </p>
      {estado === "ok" ? (
        <div className="tarjeta mt-6 p-5 text-sm">
          <p className="font-medium">¡Gracias! Recibimos tu mensaje.</p>
          <p className="mt-1 text-tinta-suave">Lo revisaremos pronto. <Link href="/" className="text-acento-fuerte hover:underline">Volver al inicio</Link></p>
        </div>
      ) : (
        <form onSubmit={enviar} className="tarjeta mt-6 space-y-4 p-5 text-sm">
          <fieldset>
            <legend className="mb-2 text-tinta-suave">Tipo de mensaje</legend>
            <div className="flex flex-wrap gap-2">
              {TIPOS.map((t) => (
                <label key={t.id} className={`cursor-pointer rounded-lg border px-3 py-1.5 ${tipo === t.id ? "border-acento bg-acento-suave font-medium text-acento-fuerte" : "border-borde"}`}>
                  <input type="radio" name="tipo" value={t.id} checked={tipo === t.id} onChange={() => setTipo(t.id)} className="sr-only" />
                  {t.texto}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-1 block text-tinta-suave">{tipo === "error" ? "¿Qué pasó y en qué página?" : "Tu mensaje"}</span>
            <textarea value={mensaje} onChange={(e) => setMensaje(e.target.value)} className="campo" rows={5} required minLength={5} maxLength={2000} />
          </label>
          {usuario ? (
            <div>
              <span className="mb-1 block text-tinta-suave">Captura de pantalla (opcional)</span>
              <SubirFotos fotos={fotos} onChange={setFotos} max={1} />
            </div>
          ) : (
            <label className="block">
              <span className="mb-1 block text-tinta-suave">Tu correo (opcional, solo si quieres respuesta)</span>
              <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className="campo" maxLength={200} />
            </label>
          )}
          {estado && estado !== "enviando" && <p className="text-error">{estado}</p>}
          <button type="submit" className="btn-primario w-full" disabled={estado === "enviando" || mensaje.trim().length < 5}>
            {estado === "enviando" && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar
          </button>
        </form>
      )}
    </div>
  );
}
