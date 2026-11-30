"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, ClipboardCheck, FlaskConical, Layers, Loader2, NotebookPen, Plus, Sigma, ExternalLink } from "lucide-react";
import { api, supabase, mensajeError } from "@/lib/supabase";
import { MATERIAS, type Materia } from "@/lib/plan";
import { useSesion } from "@/components/useSesion";
import { Markdown } from "@/components/Markdown";
import { SubirFotos, type Foto } from "@/components/SubirFotos";

type Modo = "teoria" | "fichas" | "problemas" | "experimento" | "examen" | "repaso";

const MODOS: { id: Modo; nombre: string; icono: typeof BookOpen }[] = [
  { id: "teoria", nombre: "Teoría", icono: BookOpen },
  { id: "fichas", nombre: "Fichas", icono: Layers },
  { id: "problemas", nombre: "Problemas", icono: Sigma },
  { id: "experimento", nombre: "Experimento en casa", icono: FlaskConical },
  { id: "examen", nombre: "Simulacro", icono: ClipboardCheck },
  { id: "repaso", nombre: "Repasar mis apuntes", icono: NotebookPen },
];

interface PreguntaOM {
  pregunta: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}
type Resultado = Record<string, unknown>;

/** Cada elemento seleccionable es un tema de una unidad; si la unidad no tiene temas, la unidad misma. */
const llaveDe = (unidad: string, tema: string) => `${unidad}||${tema}`;
const elementosDe = (u: { nombre: string; temas: string[] }) => (u.temas.length ? u.temas : [""]).map((t) => llaveDe(u.nombre, t));

export default function Estudio() {
  const { usuario } = useSesion();
  const [semestre, setSemestre] = useState(5);
  const [clave, setClave] = useState<string | null>(null);
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [modo, setModo] = useState<Modo>("teoria");
  const [cache, setCache] = useState<Record<string, Resultado>>({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [aportados, setAportados] = useState<{ unidad: string; tema: string }[]>([]);
  const [nuevoTema, setNuevoTema] = useState("");

  const materias = MATERIAS.filter((m) => m.semestre === semestre);
  const materia = clave ? MATERIAS.find((m) => m.clave === clave)! : null;

  useEffect(() => {
    if (!clave) return;
    supabase
      .from("temas_aportados")
      .select("unidad, tema")
      .eq("materia_clave", clave)
      .then(({ data }) => setAportados(data ?? []));
  }, [clave]);

  const unidades = useMemo(() => {
    if (!materia) return [];
    const us = materia.unidades.map((u) => ({ ...u, temas: [...u.temas] }));
    const extra = aportados.filter((a) => !us.some((u) => u.nombre === a.unidad));
    for (const a of aportados) us.find((u) => u.nombre === a.unidad)?.temas.push(a.tema);
    if (extra.length) us.push({ nombre: "Temas aportados por estudiantes", temas: extra.map((e) => e.tema) });
    return us;
  }, [materia, aportados]);

  // Resumen de la selección: por unidad, si está completa o qué temas
  const seleccion = useMemo(() => {
    const set = new Set(marcados);
    return unidades
      .map((u) => {
        const elems = elementosDe(u);
        const sel = elems.filter((k) => set.has(k));
        return { unidad: u.nombre, completa: sel.length === elems.length, temas: sel.map((k) => k.split("||")[1]).filter(Boolean), hay: sel.length > 0 };
      })
      .filter((x) => x.hay);
  }, [marcados, unidades]);

  const todo = seleccion.length === unidades.length && seleccion.every((s) => s.completa) && unidades.length > 0;
  const etiqueta = !seleccion.length
    ? ""
    : todo
      ? "Todo el contenido de la materia"
      : seleccion.length === 1 && seleccion[0].completa
        ? `${seleccion[0].unidad}`
        : seleccion.length === 1 && seleccion[0].temas.length === 1
          ? seleccion[0].temas[0]
          : (() => {
              const u = seleccion.filter((s) => s.completa).length;
              const t = seleccion.reduce((n, s) => n + (s.completa ? 0 : s.temas.length), 0);
              const partes = [u && `${u} ${u === 1 ? "unidad completa" : "unidades completas"}`, t && `${t} ${t === 1 ? "tema" : "temas"}`].filter(Boolean);
              return `Selección: ${partes.join(" y ")}`;
            })();

  const llave = materia && seleccion.length ? `${materia.clave}|${[...marcados].sort().join(";")}|${modo}` : "";
  const resultado = cache[llave];

  function alternar(keys: string[], encender: boolean) {
    setMarcados((prev) => {
      const s = new Set(prev);
      keys.forEach((k) => (encender ? s.add(k) : s.delete(k)));
      return [...s];
    });
  }

  async function generar() {
    if (!seleccion.length || !materia) return;
    setCargando(true);
    setError(null);
    try {
      const r = await api<Resultado>("/api/estudio", {
        materia: materia.nombre,
        modo,
        alcance: todo ? "materia" : "seleccion",
        seleccion,
        temasUnidad: todo ? unidades.map((u) => u.nombre) : undefined,
        tema: etiqueta,
        imagenes: modo === "repaso" ? fotos.map((f) => ({ mimeType: f.mimeType, data: f.data })) : undefined,
      });
      setCache((c) => ({ ...c, [llave]: r }));
      if (usuario && modo !== "examen" && modo !== "repaso")
        await supabase.from("progreso").insert({ materia: materia.nombre, tema: etiqueta, modo });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  async function guardarPuntaje(p: number) {
    if (usuario && materia && seleccion.length) await supabase.from("progreso").insert({ materia: materia.nombre, tema: etiqueta, modo, puntaje: p });
  }

  async function aportarTema(e: React.FormEvent) {
    e.preventDefault();
    if (!materia || !nuevoTema.trim()) return;
    const unidad = materia.unidades.length ? "Temas aportados por estudiantes" : "General";
    const { error } = await supabase.from("temas_aportados").insert({ materia_clave: materia.clave, unidad, tema: nuevoTema.trim() });
    if (error) return alert(mensajeError(error));
    setAportados((a) => [...a, { unidad, tema: nuevoTema.trim() }]);
    setNuevoTema("");
  }

  function elegirMateria(m: Materia) {
    setClave(clave === m.clave ? null : m.clave);
    setMarcados([]);
    setAbiertas(m.unidades[0] ? [m.unidades[0].nombre] : []);
    setAportados([]);
  }

  const todosLosElementos = unidades.flatMap(elementosDe);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">MecaStudy</h1>
      <p className="mt-1 text-tinta-suave">
        Elige una materia y marca lo que quieras repasar: todo el contenido, algunas unidades o solo ciertos temas.
      </p>

      <div className="mt-6 flex flex-wrap gap-1 rounded-lg border border-borde bg-superficie p-1 text-sm">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
          <button
            key={s}
            onClick={() => { setSemestre(s); setClave(null); setMarcados([]); }}
            className={`flex-1 rounded-md px-3 py-1.5 ${semestre === s ? "bg-acento text-white" : "text-tinta-suave hover:bg-superficie-2"}`}
          >
            {s}°
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Selector */}
        <aside className="space-y-2">
          {materias.map((m) => (
            <div key={m.clave} className={`tarjeta overflow-hidden ${clave === m.clave ? "border-acento/60" : ""}`}>
              <button onClick={() => elegirMateria(m)} className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left">
                <span>
                  <span className="block text-sm font-medium">{m.nombre}</span>
                  {!m.unidades.length && <span className="text-xs text-tinta-suave">Sin programa cargado</span>}
                </span>
                <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-tinta-suave transition-transform ${clave === m.clave ? "rotate-180" : ""}`} />
              </button>
              {clave === m.clave && (
                <div className="border-t border-borde bg-fondo px-2 py-2">
                  {unidades.length === 0 && (
                    <p className="px-1 py-1 text-xs text-tinta-suave">
                      Aún no tenemos el programa de esta materia. Si sabes qué temas se ven, agrégalos para que el siguiente estudiante ya los encuentre.
                    </p>
                  )}
                  {unidades.length > 0 && (
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <button
                        onClick={() => setMarcados(todo ? [] : todosLosElementos)}
                        className={`rounded-md border px-2 py-1 text-xs font-medium ${todo ? "border-acento bg-acento-suave text-acento-fuerte" : "border-borde bg-superficie text-tinta hover:border-acento/50"}`}
                      >
                        Estudiar todo el contenido
                      </button>
                      {marcados.length > 0 && (
                        <button onClick={() => setMarcados([])} className="text-[11px] text-tinta-suave hover:text-tinta">
                          Limpiar selección
                        </button>
                      )}
                    </div>
                  )}
                  {unidades.map((u) => {
                    const elems = elementosDe(u);
                    const n = elems.filter((k) => marcados.includes(k)).length;
                    const abierta = abiertas.includes(u.nombre);
                    return (
                      <div key={u.nombre} className="mb-0.5">
                        <div className="flex items-start gap-2 rounded px-1 py-1.5">
                          <input
                            type="checkbox"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--acento)]"
                            checked={n === elems.length}
                            ref={(el) => {
                              if (el) el.indeterminate = n > 0 && n < elems.length;
                            }}
                            onChange={(e) => alternar(elems, e.target.checked)}
                            aria-label={`Seleccionar ${u.nombre}`}
                          />
                          <button
                            onClick={() => setAbiertas((a) => (abierta ? a.filter((x) => x !== u.nombre) : [...a, u.nombre]))}
                            className="flex flex-1 items-start justify-between gap-2 text-left text-xs font-semibold text-tinta"
                          >
                            <span>{u.nombre}</span>
                            {u.temas.length > 0 && <ChevronDown className={`h-3.5 w-3.5 shrink-0 ${abierta ? "rotate-180" : ""}`} />}
                          </button>
                        </div>
                        {abierta && (
                          <div className="mb-1 ml-2 border-l border-borde pl-3">
                            <button onClick={() => setMarcados(elems)} className="py-0.5 text-[11px] font-medium text-acento-fuerte hover:underline">
                              Estudiar solo esta unidad
                            </button>
                            {u.temas.map((t) => {
                              const k = llaveDe(u.nombre, t);
                              return (
                                <label key={t} className="flex cursor-pointer items-start gap-2 py-1 text-xs text-tinta-suave hover:text-tinta">
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--acento)]"
                                    checked={marcados.includes(k)}
                                    onChange={(e) => alternar([k], e.target.checked)}
                                  />
                                  <span className={marcados.includes(k) ? "text-tinta" : ""}>{t}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {usuario ? (
                    <form onSubmit={aportarTema} className="mt-2 flex gap-1">
                      <input value={nuevoTema} onChange={(e) => setNuevoTema(e.target.value)} className="campo py-1 text-xs" placeholder="Agregar un tema que se vea" maxLength={200} />
                      <button className="btn-secundario px-2 py-1" aria-label="Agregar tema"><Plus className="h-3.5 w-3.5" /></button>
                    </form>
                  ) : (
                    <p className="mt-2 px-1 text-[11px] text-tinta-suave">
                      <Link href="/cuenta?volver=/estudio" className="text-acento-fuerte hover:underline">Entra</Link> para aportar temas y guardar tu progreso.
                    </p>
                  )}
                  {m.url && (
                    <a href={m.url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 px-1 text-[11px] text-tinta-suave hover:text-tinta">
                      <ExternalLink className="h-3 w-3" /> Programa oficial (PDF)
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </aside>

        {/* Contenido */}
        <section className="min-w-0">
          {!seleccion.length || !materia ? (
            <div className="tarjeta flex h-full min-h-64 flex-col items-center justify-center p-10 text-center text-tinta-suave">
              <BookOpen className="h-8 w-8 text-borde" strokeWidth={1.5} />
              <p className="mt-3">Elige una materia y marca las unidades o temas que quieras estudiar.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="tarjeta p-4">
                <p className="text-xs text-tinta-suave">{materia.nombre}</p>
                <h2 className="text-lg font-semibold">{etiqueta}</h2>
                {!todo && (seleccion.length > 1 || !seleccion[0].completa) && (
                  <ul className="mt-2 space-y-0.5 text-xs text-tinta-suave">
                    {seleccion.map((s) => (
                      <li key={s.unidad}>
                        <span className="font-medium text-tinta">{s.unidad}</span>
                        {s.completa ? " · completa" : `: ${s.temas.join(", ")}`}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {MODOS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setModo(m.id); setError(null); }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                        modo === m.id ? "border-acento bg-acento-suave text-acento-fuerte" : "border-borde text-tinta-suave hover:text-tinta"
                      }`}
                    >
                      <m.icono className="h-3.5 w-3.5" /> {m.nombre}
                    </button>
                  ))}
                </div>
                {modo === "repaso" && (
                  <div className="mt-3 border-t border-borde pt-3">
                    <p className="mb-2 text-sm text-tinta-suave">Sube fotos de tus apuntes, pizarrón o material de clase (hasta 4).</p>
                    <SubirFotos fotos={fotos} onChange={setFotos} max={4} />
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3">
                  <button onClick={generar} disabled={cargando || (modo === "repaso" && !fotos.length)} className="btn-primario">
                    {cargando && <Loader2 className="h-4 w-4 animate-spin" />}
                    {resultado ? "Generar otra vez" : "Generar"}
                  </button>
                  {cargando && <span className="text-sm text-tinta-suave">Preparando contenido…</span>}
                </div>
                {error && <p className="mt-3 rounded-lg bg-error-suave p-3 text-sm text-error">{error}</p>}
              </div>

              {resultado && !cargando && <Vista modo={modo} r={resultado} onPuntaje={guardarPuntaje} />}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ vistas */

function Vista({ modo, r, onPuntaje }: { modo: Modo; r: Resultado; onPuntaje: (p: number) => void }) {
  if (modo === "teoria")
    return (
      <article className="tarjeta aparecer p-6">
        <h3 className="mb-3 text-xl font-semibold">{r.titulo as string}</h3>
        <Markdown>{r.contenido as string}</Markdown>
      </article>
    );

  if (modo === "fichas")
    return (
      <div className="aparecer">
        <p className="mb-2 text-sm text-tinta-suave">Haz clic en una ficha para ver la respuesta.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(r.fichas as { frente: string; reverso: string }[]).map((f, i) => (
            <Ficha key={i} frente={f.frente} reverso={f.reverso} />
          ))}
        </div>
      </div>
    );

  if (modo === "problemas")
    return (
      <div className="aparecer space-y-3">
        {(r.problemas as { enunciado: string; solucion: string; respuesta: string }[]).map((p, i) => (
          <Problema key={i} n={i + 1} {...p} />
        ))}
      </div>
    );

  if (modo === "experimento") {
    const e = r as { titulo: string; objetivo: string; materiales: string[]; seguridad: string[]; pasos: string[]; que_observar: string; explicacion: string; en_cucsur: string };
    return (
      <article className="tarjeta aparecer space-y-5 p-6">
        <div>
          <h3 className="text-xl font-semibold">{e.titulo}</h3>
          <p className="mt-1 text-tinta-suave">{e.objetivo}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Lista titulo="Materiales" items={e.materiales} />
          <div className="rounded-lg border border-aviso/30 bg-aviso-suave p-3">
            <p className="titulo-seccion mb-1.5 text-aviso">Seguridad</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">{e.seguridad.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        </div>
        <div>
          <p className="titulo-seccion mb-1.5">Procedimiento</p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm">{e.pasos.map((s, i) => <li key={i}><Markdown className="inline [&_p]:inline">{s}</Markdown></li>)}</ol>
        </div>
        <div>
          <p className="titulo-seccion mb-1.5">Qué observar</p>
          <Markdown>{e.que_observar}</Markdown>
        </div>
        <div>
          <p className="titulo-seccion mb-1.5">Por qué pasa</p>
          <Markdown>{e.explicacion}</Markdown>
        </div>
        <div className="rounded-lg bg-acento-suave p-3 text-sm">
          <p className="titulo-seccion mb-1 text-acento-fuerte">Para profundizar en el CUCSur</p>
          {e.en_cucsur}
        </div>
      </article>
    );
  }

  if (modo === "examen") return <Examen preguntas={r.preguntas as PreguntaOM[]} onPuntaje={onPuntaje} />;

  return (
    <div className="aparecer space-y-4">
      <article className="tarjeta p-6">
        <h3 className="mb-3 text-lg font-semibold">Resumen de tus apuntes</h3>
        <Markdown>{r.contenido as string}</Markdown>
      </article>
      <Examen preguntas={r.preguntas as PreguntaOM[]} onPuntaje={onPuntaje} titulo="Preguntas de repaso" />
    </div>
  );
}

function Ficha({ frente, reverso }: { frente: string; reverso: string }) {
  const [v, setV] = useState(false);
  return (
    <button onClick={() => setV(!v)} className={`ficha h-44 w-full text-left ${v ? "volteada" : ""}`}>
      <div className="ficha-interior h-full">
        <div className="ficha-cara tarjeta flex flex-col justify-center p-4">
          <span className="titulo-seccion mb-1">Pregunta</span>
          <Markdown className="font-medium">{frente}</Markdown>
        </div>
        <div className="ficha-cara reverso tarjeta flex flex-col justify-center overflow-auto border-acento/40 bg-acento-suave p-4">
          <span className="titulo-seccion mb-1 text-acento-fuerte">Respuesta</span>
          <Markdown>{reverso}</Markdown>
        </div>
      </div>
    </button>
  );
}

function Problema({ n, enunciado, solucion, respuesta }: { n: number; enunciado: string; solucion: string; respuesta: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="tarjeta p-5">
      <p className="titulo-seccion mb-1">Problema {n}</p>
      <Markdown>{enunciado}</Markdown>
      <button onClick={() => setVer(!ver)} className="btn-texto mt-2 -ml-2">{ver ? "Ocultar solución" : "Ver solución"}</button>
      {ver && (
        <div className="mt-2 border-t border-borde pt-3">
          <Markdown>{solucion}</Markdown>
          <p className="mt-3 rounded-lg bg-exito-suave p-2.5 text-sm text-exito">
            <strong>Respuesta: </strong>
            <Markdown className="inline [&_p]:inline">{respuesta}</Markdown>
          </p>
        </div>
      )}
    </div>
  );
}

function Examen({ preguntas, onPuntaje, titulo = "Simulacro de examen" }: { preguntas: PreguntaOM[]; onPuntaje: (p: number) => void; titulo?: string }) {
  const [resp, setResp] = useState<Record<number, number>>({});
  const [calificado, setCalificado] = useState(false);
  const aciertos = preguntas.filter((p, i) => resp[i] === p.correcta).length;
  const calificacion = Math.round((aciertos / preguntas.length) * 100);

  return (
    <div className="tarjeta aparecer p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{titulo}</h3>
        {calificado && (
          <span className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold ${calificacion >= 60 ? "bg-exito-suave text-exito" : "bg-error-suave text-error"}`}>
            {calificacion}/100
          </span>
        )}
      </div>
      <ol className="space-y-5">
        {preguntas.map((p, i) => (
          <li key={i}>
            <div className="flex gap-2 text-sm font-medium">
              <span>{i + 1}.</span>
              <Markdown className="[&_p]:m-0">{p.pregunta}</Markdown>
            </div>
            <div className="mt-2 space-y-1.5 pl-5">
              {p.opciones.map((o, j) => {
                const marcada = resp[i] === j;
                let estilo = marcada ? "border-acento bg-acento-suave" : "border-borde hover:bg-superficie-2";
                if (calificado && j === p.correcta) estilo = "border-exito bg-exito-suave";
                else if (calificado && marcada) estilo = "border-error bg-error-suave";
                return (
                  <button
                    key={j}
                    disabled={calificado}
                    onClick={() => setResp({ ...resp, [i]: j })}
                    className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm ${estilo}`}
                  >
                    <span className="font-mono text-xs text-tinta-suave">{"abcd"[j]})</span>
                    <Markdown className="[&_p]:m-0">{o}</Markdown>
                  </button>
                );
              })}
              {calificado && (
                <div className="rounded-lg bg-superficie-2 p-2.5 text-sm text-tinta-suave">
                  <Markdown className="[&_p]:m-0">{p.explicacion}</Markdown>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!calificado ? (
        <button
          onClick={() => { setCalificado(true); onPuntaje(calificacion); }}
          disabled={Object.keys(resp).length < preguntas.length}
          className="btn-primario mt-5"
        >
          Calificar
        </button>
      ) : (
        <p className="mt-5 text-sm text-tinta-suave">{aciertos} de {preguntas.length} correctas.</p>
      )}
    </div>
  );
}

function Lista({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <div>
      <p className="titulo-seccion mb-1.5">{titulo}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((s, i) => <li key={i}>{s}</li>)}</ul>
    </div>
  );
}
