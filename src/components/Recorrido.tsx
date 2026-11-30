"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BookOpen, Cpu, MessagesSquare, X } from "lucide-react";
import { useSesion } from "./useSesion";
import { LogoIcono } from "./Logo";

const VISTO = "mecabox:recorrido-visto";

const PASOS = [
  {
    icono: Cpu,
    titulo: "Asistente experto",
    texto: "Describe tu problema con texto o fotos. Primero se buscan casos parecidos en el foro; si no hay, el sistema experto te hace preguntas y te muestra paso a paso cómo llegó al diagnóstico.",
    href: "/asistente",
    boton: "Probar el asistente",
  },
  {
    icono: MessagesSquare,
    titulo: "Foro de casos",
    texto: "Pregunta, responde y comparte lo que te funcionó. Puedes publicar con tu nombre o de forma anónima, y marcar la respuesta que resolvió tu caso.",
    href: "/foro",
    boton: "Ir al foro",
  },
  {
    icono: BookOpen,
    titulo: "MecaStudy",
    texto: "Elige tu materia y marca la unidad o los temas que quieras repasar. Genera teoría, fichas, problemas, experimentos o un simulacro, y continúa después donde te quedaste.",
    href: "/estudio",
    boton: "Empezar a estudiar",
  },
  {
    icono: Bell,
    titulo: "Tu cuenta",
    texto: "En la campana verás cuando alguien responda o te siga. En Mi cuenta puedes personalizar tu perfil y volver a ver este recorrido cuando quieras.",
    href: "/cuenta",
    boton: "Ver mi cuenta",
  },
];

/** Recorrido de primer uso: aparece una vez al crear la cuenta, o con ?recorrido=1. */
export function Recorrido() {
  const { usuario } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState(-1); // -1 = bienvenida

  useEffect(() => {
    const forzado = new URLSearchParams(window.location.search).get("recorrido") === "1";
    let visto = false;
    try {
      visto = localStorage.getItem(VISTO) === "1";
    } catch {}
    const cuentaNueva = usuario && Date.now() - new Date(usuario.created_at).getTime() < 24 * 60 * 60 * 1000;
    if (forzado || (cuentaNueva && !visto)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPaso(-1);
      setAbierto(true);
    }
    const abrir = () => {
      setPaso(-1);
      setAbierto(true);
    };
    window.addEventListener("mecabox:recorrido", abrir);
    return () => window.removeEventListener("mecabox:recorrido", abrir);
  }, [usuario]);

  function cerrar() {
    setAbierto(false);
    try {
      localStorage.setItem(VISTO, "1");
    } catch {}
    if (window.location.search.includes("recorrido=1")) window.history.replaceState(null, "", window.location.pathname);
  }

  if (!abierto) return null;
  const actual = paso >= 0 ? PASOS[paso] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4" role="dialog" aria-modal="true" aria-label="Recorrido de MecaBox">
      <div className="tarjeta aparecer w-full max-w-md overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="flex gap-1.5">
            {[-1, ...PASOS.map((_, i) => i)].map((i) => (
              <span key={i} className={`h-1.5 w-6 rounded-full ${i <= paso ? "bg-acento" : "bg-borde"}`} />
            ))}
          </div>
          <button onClick={cerrar} className="rounded p-1 text-tinta-suave hover:text-tinta" aria-label="Cerrar recorrido">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-5">
          {!actual ? (
            <>
              <LogoIcono tam={40} />
              <h2 className="mt-4 text-xl font-semibold">Te damos la bienvenida a MecaBox</h2>
              <p className="mt-2 text-sm text-tinta-suave">
                La caja de herramientas de la mecatrónica. Te mostramos en cuatro pasos lo que puedes hacer aquí.
              </p>
            </>
          ) : (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-acento-suave text-acento-fuerte">
                <actual.icono className="h-5 w-5" />
              </span>
              <p className="mt-4 text-xs text-tinta-suave">Paso {paso + 1} de {PASOS.length}</p>
              <h2 className="text-lg font-semibold">{actual.titulo}</h2>
              <p className="mt-2 text-sm text-tinta-suave">{actual.texto}</p>
              <Link href={actual.href} onClick={cerrar} className="mt-3 inline-block text-sm font-medium text-acento-fuerte hover:underline">
                {actual.boton}
              </Link>
            </>
          )}

          <div className="mt-6 flex items-center justify-between">
            <button onClick={cerrar} className="text-sm text-tinta-suave hover:text-tinta">
              {paso < PASOS.length - 1 ? "Saltar" : ""}
            </button>
            <div className="flex gap-2">
              {paso >= 0 && (
                <button onClick={() => setPaso(paso - 1)} className="btn-secundario">
                  Atrás
                </button>
              )}
              {paso < PASOS.length - 1 ? (
                <button onClick={() => setPaso(paso + 1)} className="btn-primario">
                  {paso === -1 ? "Comenzar" : "Siguiente"}
                </button>
              ) : (
                <button onClick={cerrar} className="btn-primario">
                  Listo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
