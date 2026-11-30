"use client";
import { useState } from "react";
import Link from "next/link";
import { Flag, Loader2, X } from "lucide-react";
import { supabase, mensajeError } from "@/lib/supabase";
import { useSesion } from "./useSesion";

const OPCIONES = [
  { id: "spam", texto: "Spam o publicidad" },
  { id: "ofensivo", texto: "Contenido ofensivo o inapropiado" },
  { id: "acoso", texto: "Acoso o ataques a una persona" },
  { id: "peligroso", texto: "Información peligrosa o engañosa" },
  { id: "otro", texto: "Otro motivo" },
];

type Objetivo = { tipo: "publicacion"; id: number } | { tipo: "comentario"; id: number } | { tipo: "usuario"; id: string };

/** Botón "Reportar" con su ventana. Quien es reportado nunca sabe quién lo reportó. */
export function Reportar({ objetivo, propio = false }: { objetivo: Objetivo; propio?: boolean }) {
  const { usuario } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [detalle, setDetalle] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");
  if (propio) return null;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!motivo) return;
    setEstado("enviando");
    const fila = {
      tipo: objetivo.tipo,
      motivo,
      detalle: detalle.trim() || null,
      publicacion_id: objetivo.tipo === "publicacion" ? objetivo.id : null,
      comentario_id: objetivo.tipo === "comentario" ? objetivo.id : null,
      usuario_id: objetivo.tipo === "usuario" ? objetivo.id : null,
    };
    const { error } = await supabase.from("reportes").insert(fila);
    if (!error) return setEstado("ok");
    setEstado(error.code === "23505" ? "Ya habías reportado esto. Lo revisaremos pronto." : mensajeError(error));
  }

  const nombre = objetivo.tipo === "usuario" ? "este usuario" : objetivo.tipo === "comentario" ? "esta respuesta" : "esta publicación";

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex items-center gap-1 text-xs text-tinta-suave hover:text-error" title={`Reportar ${nombre}`}>
        <Flag className="h-3.5 w-3.5" /> Reportar
      </button>
      {abierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setAbierto(false)}>
          <div className="tarjeta w-full max-w-md p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Reportar ${nombre}`}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold">Reportar {nombre}</h2>
              <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="text-tinta-suave hover:text-tinta">
                <X className="h-5 w-5" />
              </button>
            </div>
            {!usuario ? (
              <p className="mt-3 text-sm text-tinta-suave">
                Para reportar necesitas <Link href="/cuenta" className="text-acento-fuerte hover:underline">iniciar sesión</Link>.
              </p>
            ) : estado === "ok" ? (
              <p className="mt-3 text-sm">Gracias. Revisaremos el reporte; la otra persona no sabrá quién lo envió.</p>
            ) : (
              <form onSubmit={enviar} className="mt-3 space-y-3 text-sm">
                <fieldset className="space-y-1.5">
                  <legend className="mb-1 text-tinta-suave">¿Cuál es el problema?</legend>
                  {OPCIONES.map((o) => (
                    <label key={o.id} className="flex items-center gap-2">
                      <input type="radio" name="motivo" value={o.id} checked={motivo === o.id} onChange={() => setMotivo(o.id)} />
                      {o.texto}
                    </label>
                  ))}
                </fieldset>
                <label className="block">
                  <span className="mb-1 block text-tinta-suave">Detalles (opcional)</span>
                  <textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} className="campo" rows={3} maxLength={500} />
                </label>
                {estado && estado !== "enviando" && <p className="text-error">{estado}</p>}
                <button type="submit" className="btn-primario w-full" disabled={!motivo || estado === "enviando"}>
                  {estado === "enviando" && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enviar reporte
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
