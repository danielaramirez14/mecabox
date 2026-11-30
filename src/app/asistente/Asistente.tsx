"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, Brain, CheckCircle2, CircleHelp, Eye, FileText, Loader2, RotateCcw, Search, Send, Sparkles, X,
} from "lucide-react";
import { api, supabase, type Publicacion } from "@/lib/supabase";
import { AREAS, nombreArea, type Area, type Memoria, type PasoTraza } from "@/lib/experto/tipos";
import { diagnosticoPorId, esDiagnostico, hechoPorId, reglaPorId, textoDe } from "@/lib/experto/base";
import { diagnosticosDe, inferir, siguientePregunta, type Pregunta } from "@/lib/experto/motor";
import { MATERIAS } from "@/lib/plan";
import { SubirFotos, type Foto } from "@/components/SubirFotos";
import { Markdown } from "@/components/Markdown";
import { TarjetaPublicacion } from "@/components/TarjetaPublicacion";
import { useSesion } from "@/components/useSesion";

// casos: se muestran casos parecidos del foro y se pregunta si sirvieron
// cerrado: un caso del foro resolvió el problema (fin)
type Fase = "escribir" | "analizando" | "casos" | "cerrado" | "preguntando" | "resultado";

interface Analisis {
  area: Area;
  resumen: string;
  palabras_clave: string[];
  hechos: { id: string; valor: boolean }[];
  fuera_de_tema: boolean;
}

interface Respuesta {
  hecho: string;
  respuesta: "si" | "no" | "nose";
  regla: string;
}

const CERTEZA_IA = 0.8;
const MAX_PREGUNTAS = 8;

export function Asistente() {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>("escribir");
  const [texto, setTexto] = useState("");
  const [areaElegida, setAreaElegida] = useState<string>("");
  const [materia, setMateria] = useState<string>("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [analisis, setAnalisis] = useState<Analisis | null>(null);
  const [area, setArea] = useState<Area>("electronica");
  const [base, setBase] = useState<Memoria>({}); // hechos de IA y usuario (sin deducidos)
  const [ignorados, setIgnorados] = useState<string[]>([]);
  const [respuestas, setRespuestas] = useState<Respuesta[]>([]);
  const [casos, setCasos] = useState<Publicacion[] | null>(null);
  const [buscarMas, setBuscarMas] = useState<number | null>(null); // nº de diagnósticos al pedir "otras causas"
  const [casoUtil, setCasoUtil] = useState<Publicacion | null>(null);
  const [resuelto, setResuelto] = useState<boolean | null>(null); // respuesta a "¿se resolvió tu problema?"
  const { usuario } = useSesion();

  const [explicacion, setExplicacion] = useState<{ texto: string; titulo: string; modo: "diagnostico" | "libre" } | null>(null);
  const [explicando, setExplicando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);

  // Consulta enviada desde la página de inicio
  useEffect(() => {
    const q = sessionStorage.getItem("mecabox:consulta");
    if (q) {
      sessionStorage.removeItem("mecabox:consulta");
      setTexto(q);
    }
  }, []);

  // Motor de inferencia: se recalcula siempre desde los hechos base
  const inferencia = useMemo(() => inferir(area, base), [area, base]);
  const diagnosticos = useMemo(() => diagnosticosDe(inferencia.memoria), [inferencia]);
  const pregunta: Pregunta | null = useMemo(
    () => (analisis ? siguientePregunta(area, inferencia.memoria, new Set(ignorados), inferencia.disparadas) : null),
    [analisis, area, inferencia, ignorados]
  );

  // Decidir la fase después de cada cambio
  useEffect(() => {
    if (!analisis || fase === "escribir" || fase === "analizando" || fase === "casos" || fase === "cerrado") return;
    const hayDiagnostico = diagnosticos.length > 0;
    const sinPreguntas = !pregunta || respuestas.length >= MAX_PREGUNTAS;
    if ((hayDiagnostico && (buscarMas === null || diagnosticos.length > buscarMas)) || sinPreguntas) setFase("resultado");
    else setFase("preguntando");
  }, [analisis, diagnosticos, pregunta, respuestas.length, buscarMas, fase]);

  // Pedir explicación cuando hay resultado
  const firma = diagnosticos.map((d) => d.id).join(",");
  useEffect(() => {
    if (fase !== "resultado" || !analisis) return;
    let cancelado = false;
    setExplicando(true);
    setExplicacion(null);
    const modo = diagnosticos.length ? "diagnostico" : "libre";
    api<{ explicacion: string; titulo: string }>("/api/explicar", {
      problema: texto,
      modo,
      diagnosticos: diagnosticos.map((d) => {
        const dx = diagnosticoPorId(d.id)!;
        return { titulo: dx.titulo, causa: dx.causa, solucion: dx.solucion, certeza: d.certeza };
      }),
      razonamiento: inferencia.traza.map((p) => `${p.regla}: ${reglaPorId(p.regla)?.porque}`).join("\n"),
    })
      .then((r) => !cancelado && setExplicacion({ texto: r.explicacion, titulo: r.titulo, modo }))
      .catch((e) => !cancelado && setError(e.message))
      .finally(() => !cancelado && setExplicando(false));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, firma]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [respuestas.length, fase]);

  async function analizar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFase("analizando");
    try {
      const r = await api<Analisis>("/api/analizar", {
        texto: materia ? `${texto}\n(Materia: ${materia})` : texto,
        area: areaElegida || undefined,
        imagenes: fotos.map((f) => ({ mimeType: f.mimeType, data: f.data })),
      });
      const mem: Memoria = {};
      for (const h of r.hechos) mem[h.id] = { valor: h.valor, certeza: CERTEZA_IA, fuente: "ia" };
      setAnalisis(r);
      setArea(r.area);
      setBase(mem);
      setIgnorados([]);
      setRespuestas([]);
      setBuscarMas(null);
      setResuelto(null);
      setCasoUtil(null);
      // Razonamiento basado en casos: primero buscar en el foro
      const consulta = r.palabras_clave.join(" or ");
      const { data } = await supabase.rpc("buscar_casos", { consulta, area_filtro: null, limite: 4 });
      const encontrados = (data as Publicacion[]) ?? [];
      setCasos(encontrados);
      setFase(encontrados.length ? "casos" : "preguntando");
    } catch (err) {
      setError((err as Error).message);
      setFase("escribir");
    }
  }

  async function casoMeSirvio(c: Publicacion) {
    setCasoUtil(c);
    setFase("cerrado");
    // Reforzar el caso: cuenta como "me sirvió" (solo con cuenta)
    if (usuario) await supabase.from("votos").insert({ publicacion_id: c.id });
  }

  function responder(r: "si" | "no" | "nose") {
    if (!pregunta) return;
    setRespuestas((prev) => [...prev, { hecho: pregunta.hecho, respuesta: r, regla: pregunta.regla.id }]);
    if (r === "nose") setIgnorados((prev) => [...prev, pregunta.hecho]);
    else setBase((prev) => ({ ...prev, [pregunta.hecho]: { valor: r === "si", certeza: 1, fuente: "usuario" } }));
  }

  function corregirHecho(id: string) {
    setBase((prev) => {
      const v = prev[id];
      return { ...prev, [id]: { valor: !v.valor, certeza: 1, fuente: "usuario" } };
    });
    setBuscarMas(null);
  }

  function cambiarArea(a: Area) {
    setArea(a);
    setRespuestas([]);
    setIgnorados([]);
    setBuscarMas(null);
    setBase((prev) => Object.fromEntries(Object.entries(prev).filter(([, v]) => v.fuente === "ia")));
  }

  function reiniciar() {
    setFase("escribir");
    setAnalisis(null);
    setBase({});
    setRespuestas([]);
    setIgnorados([]);
    setCasos(null);
    setExplicacion(null);
    setError(null);
    setBuscarMas(null);
    setResuelto(null);
    setCasoUtil(null);
  }

  function publicar() {
    const dx = diagnosticos.map((d) => diagnosticoPorId(d.id)!);
    const solucion = explicacion?.texto ?? dx.map((d) => `### ${d.titulo}\n${d.causa}\n\n${d.solucion.map((s) => `- ${s}`).join("\n")}`).join("\n\n");
    sessionStorage.setItem(
      "mecabox:borrador",
      JSON.stringify({
        titulo: explicacion?.titulo ?? analisis?.resumen ?? "",
        problema: texto,
        solucion,
        area,
        materia,
        resuelto: resuelto === true,
        razonamiento: { diagnosticos, traza: inferencia.traza, generativa: dx.length === 0 },
      })
    );
    router.push("/foro/nueva");
  }

  // ------------------------------------------------------------------ UI
  if (fase === "escribir" || fase === "analizando") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Asistente experto</h1>
        <p className="mt-1 text-tinta-suave">
          Describe tu problema con tus palabras. Mientras más detalles (qué usas, qué pasa, qué ya probaste), mejor razona el sistema.
        </p>
        <form onSubmit={analizar} className="tarjeta mt-6 space-y-4 p-5">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={6}
            className="campo resize-y text-base"
            placeholder="Ej. Tengo un Arduino Uno con dos servos. Cuando los servos se mueven, la placa se reinicia y el LCD se borra. Todo está conectado al pin de 5V."
            required
            minLength={8}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block text-tinta-suave">Área (opcional)</span>
              <select value={areaElegida} onChange={(e) => setAreaElegida(e.target.value)} className="campo">
                <option value="">Que el sistema la detecte</option>
                {AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-tinta-suave">Materia (opcional)</span>
              <select value={materia} onChange={(e) => setMateria(e.target.value)} className="campo">
                <option value="">Ninguna en particular</option>
                {MATERIAS.filter((m) => m.unidades.length).map((m) => (
                  <option key={m.clave} value={m.nombre}>
                    {m.semestre}° · {m.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div>
            <span className="mb-1 block text-sm text-tinta-suave">Fotos del circuito, pantalla o error (opcional)</span>
            <SubirFotos fotos={fotos} onChange={setFotos} />
          </div>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-tinta-suave">No incluyas datos personales.</span>
            <button className="btn-primario" disabled={fase === "analizando" || texto.trim().length < 8}>
              {fase === "analizando" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {fase === "analizando" ? "Analizando…" : "Analizar problema"}
            </button>
          </div>
        </form>
        <EjemplosDemo onElegir={setTexto} />
      </div>
    );
  }

  const hechosIA = Object.entries(base).filter(([, v]) => v.fuente === "ia");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Asistente experto</h1>
          <p className="text-sm text-tinta-suave">{analisis?.resumen}</p>
        </div>
        <button onClick={reiniciar} className="btn-secundario">
          <RotateCcw className="h-4 w-4" /> Nueva consulta
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* -------- Columna conversación -------- */}
        <div className="space-y-4">
          <div className="tarjeta p-4">
            <p className="titulo-seccion mb-2">Tu problema</p>
            <p className="whitespace-pre-wrap text-sm">{texto}</p>
            {fotos.length > 0 && (
              <div className="mt-3 flex gap-2">
                {fotos.map((f, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={f.vista} alt={`Foto ${i + 1} de tu problema`} className="h-14 w-14 rounded-md border border-borde object-cover" />
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-borde pt-3 text-sm">
              <span className="text-tinta-suave">Área detectada:</span>
              <select value={area} onChange={(e) => cambiarArea(e.target.value as Area)} className="campo w-auto py-1">
                {AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {analisis?.fuera_de_tema && (
            <Aviso tipo="aviso">Tu consulta no parece de Mecatrónica. El sistema experto solo cubre temas de la carrera.</Aviso>
          )}

          {/* Casos parecidos (razonamiento basado en casos) */}
          {fase === "casos" && casos && (
            <div className="aparecer tarjeta border-acento/40 p-4">
              <div className="mb-1 flex items-center gap-2">
                <Search className="h-4 w-4 text-acento" />
                <p className="font-medium">Alguien ya publicó un problema parecido</p>
              </div>
              <p className="mb-3 text-sm text-tinta-suave">
                Antes de razonar desde cero, revisa estos casos del foro. ¿Alguno resuelve tu problema?
              </p>
              <div className="space-y-3">
                {casos.map((c) => (
                  <CasoSimilar key={c.id} caso={c} onMeSirvio={() => casoMeSirvio(c)} />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-borde pt-4">
                <button onClick={() => setFase("preguntando")} className="btn-primario">
                  No me sirvieron, analiza mi caso <ArrowRight className="h-4 w-4" />
                </button>
                <span className="text-xs text-tinta-suave">El sistema experto trabajará en tu problema específico.</span>
              </div>
            </div>
          )}

          {fase === "cerrado" && casoUtil && (
            <div className="aparecer tarjeta overflow-hidden">
              <div className="flex items-center gap-2 border-b border-borde bg-exito-suave px-4 py-2.5 text-sm font-medium text-exito">
                <CheckCircle2 className="h-4 w-4" /> Problema resuelto con un caso del foro
              </div>
              <div className="p-4 text-sm">
                <p>
                  Te sirvió <Link href={`/foro/${casoUtil.id}`} className="font-medium text-acento-fuerte hover:underline">{casoUtil.titulo}</Link>.
                </p>
                <p className="mt-2 text-tinta-suave">
                  {usuario
                    ? "Se registró como “me sirvió”, así este caso aparecerá primero para quien tenga el mismo problema."
                    : "Si entras con tu cuenta, tu voto ayuda a que este caso aparezca primero para otros."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={reiniciar} className="btn-secundario">
                    <RotateCcw className="h-4 w-4" /> Nueva consulta
                  </button>
                  <button onClick={() => setFase("preguntando")} className="btn-texto">
                    En realidad no se resolvió, analiza mi caso
                  </button>
                </div>
              </div>
            </div>
          )}

          {(fase === "preguntando" || fase === "resultado") && casos && casos.length > 0 && (
            <details className="tarjeta p-4 text-sm">
              <summary className="cursor-pointer text-tinta-suave">Casos del foro que revisaste ({casos.length})</summary>
              <div className="mt-3 space-y-2">
                {casos.map((c) => (
                  <TarjetaPublicacion key={c.id} p={c} compacta />
                ))}
              </div>
            </details>
          )}

          {/* Preguntas y respuestas */}
          {respuestas.map((r, i) => (
            <div key={i} className="aparecer flex flex-col gap-2">
              <div className="tarjeta max-w-[90%] p-3 text-sm">
                <span className="mb-1 flex items-center gap-1.5 text-xs text-tinta-suave">
                  <Brain className="h-3.5 w-3.5" /> Sistema experto · probando regla {r.regla}
                </span>
                {hechoPorId(r.hecho)?.pregunta}
              </div>
              <div className="self-end rounded-xl bg-acento-suave px-3 py-2 text-sm font-medium text-acento-fuerte">
                {r.respuesta === "si" ? "Sí" : r.respuesta === "no" ? "No" : "No sé"}
              </div>
            </div>
          ))}

          {fase === "preguntando" && pregunta && (
            <div className="aparecer tarjeta border-acento/40 p-4">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-tinta-suave">
                <Brain className="h-3.5 w-3.5" /> Pregunta {respuestas.length + 1}
              </span>
              <p className="font-medium">{pregunta.pregunta}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => responder("si")} className="btn-primario">Sí</button>
                <button onClick={() => responder("no")} className="btn-secundario">No</button>
                <button onClick={() => responder("nose")} className="btn-texto">No sé</button>
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-tinta-suave hover:text-tinta">
                  <CircleHelp className="mr-1 inline h-3.5 w-3.5" />
                  ¿Por qué me pregunta esto?
                </summary>
                <div className="mt-2 rounded-lg bg-superficie-2 p-3">
                  <p>
                    Estoy intentando comprobar la regla <strong>{pregunta.regla.id}</strong>:
                  </p>
                  <ReglaTexto id={pregunta.regla.id} memoria={inferencia.memoria} />
                  <p className="mt-2 text-tinta-suave">{pregunta.regla.porque}</p>
                </div>
              </details>
            </div>
          )}

          {/* Resultado */}
          {fase === "resultado" && (
            <div className="aparecer space-y-4">
              {diagnosticos.length > 0 ? (
                diagnosticos.map((d, i) => {
                  const dx = diagnosticoPorId(d.id)!;
                  return (
                    <div key={d.id} className="tarjeta overflow-hidden">
                      <div className="flex items-center justify-between gap-3 border-b border-borde bg-exito-suave px-4 py-2.5">
                        <span className="flex items-center gap-2 text-sm font-medium text-exito">
                          <CheckCircle2 className="h-4 w-4" /> {i === 0 ? "Diagnóstico" : "Otra causa posible"}
                        </span>
                        <Certeza valor={d.certeza} />
                      </div>
                      <div className="p-4">
                        <h2 className="text-lg font-semibold">{dx.titulo}</h2>
                        <p className="mt-1 text-sm text-tinta-suave">{dx.causa}</p>
                        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
                          {dx.solucion.map((s, j) => (
                            <li key={j}>{s}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="tarjeta overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-borde bg-aviso-suave px-4 py-2.5 text-sm font-medium text-aviso">
                    <AlertTriangle className="h-4 w-4" /> El sistema experto no llegó a un diagnóstico
                  </div>
                  <div className="p-4 text-sm">
                    <p>
                      Ninguna regla de la base de conocimiento cubre tu caso con la información disponible. Abajo hay una
                      orientación generada por IA (no es una decisión del sistema experto).
                    </p>
                    <p className="mt-2 text-tinta-suave">
                      Pregúntale a la comunidad: otro estudiante o profesor puede responderte, y cuando se resuelva tu caso
                      ayudará a quien tenga el mismo problema. Puedes publicarlo de forma anónima.
                    </p>
                    <button onClick={publicar} className="btn-primario mt-3" disabled={explicando}>
                      Preguntar a la comunidad <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="tarjeta p-4">
                <div className="mb-2 flex items-center gap-2">
                  {explicacion?.modo === "libre" || (!explicacion && !diagnosticos.length) ? (
                    <Sparkles className="h-4 w-4 text-tinta-suave" />
                  ) : (
                    <FileText className="h-4 w-4 text-acento" />
                  )}
                  <p className="font-medium">
                    {diagnosticos.length ? "Explicación paso a paso" : "Orientación generativa (IA)"}
                  </p>
                </div>
                {explicando ? (
                  <p className="flex items-center gap-2 text-sm text-tinta-suave">
                    <Loader2 className="h-4 w-4 animate-spin" /> Redactando explicación…
                  </p>
                ) : explicacion ? (
                  <Markdown>{explicacion.texto}</Markdown>
                ) : (
                  error && <Aviso tipo="error">{error}</Aviso>
                )}
              </div>

              {!explicando && resuelto === null && (
                <div className="tarjeta p-4">
                  <p className="font-medium">¿Se resolvió tu problema?</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => setResuelto(true)} className="btn-primario">Sí, se resolvió</button>
                    <button onClick={() => setResuelto(false)} className="btn-secundario">Todavía no</button>
                  </div>
                </div>
              )}

              {resuelto === true && (
                <div className="aparecer tarjeta border-exito/40 p-4">
                  <p className="flex items-center gap-2 font-medium text-exito">
                    <CheckCircle2 className="h-4 w-4" /> Qué bien.
                  </p>
                  <p className="mt-1 text-sm text-tinta-suave">
                    Publícalo en el foro para que la próxima persona con este problema lo encuentre de inmediato. Podrás editar
                    el texto y publicar de forma anónima.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={publicar} className="btn-primario">
                      Publicar caso resuelto <ArrowRight className="h-4 w-4" />
                    </button>
                    <button onClick={reiniciar} className="btn-texto">Terminar sin publicar</button>
                  </div>
                </div>
              )}

              {resuelto === false && (
                <div className="aparecer tarjeta p-4">
                  <p className="font-medium">Sigamos.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pregunta && respuestas.length < MAX_PREGUNTAS && (
                      <button
                        onClick={() => { setResuelto(null); setBuscarMas(diagnosticos.length); setFase("preguntando"); }}
                        className="btn-primario"
                      >
                        Buscar otras causas
                      </button>
                    )}
                    <button onClick={publicar} className="btn-secundario">
                      Preguntar a la comunidad en el foro
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-tinta-suave">
                    Si lo publicas como pregunta abierta, cuando alguien responda y se resuelva podrás marcar la solución.
                  </p>
                </div>
              )}
            </div>
          )}
          <div ref={finRef} />
        </div>

        {/* -------- Panel de razonamiento -------- */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="tarjeta overflow-hidden">
            <div className="flex items-center gap-2 border-b border-borde px-4 py-3">
              <Eye className="h-4 w-4 text-acento" />
              <p className="font-medium">Razonamiento del sistema experto</p>
            </div>

            <div className="max-h-[calc(100vh-10rem)] space-y-5 overflow-y-auto p-4">
              <section>
                <p className="titulo-seccion mb-2">Hechos percibidos por la IA</p>
                {hechosIA.length === 0 ? (
                  <p className="text-sm text-tinta-suave">La IA no identificó hechos del catálogo; el sistema preguntará.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {hechosIA.map(([id, v]) => (
                      <li key={id} className="flex items-start justify-between gap-2 text-sm">
                        <span>
                          {!v.valor && <strong className="text-error">NO </strong>}
                          {hechoPorId(id)?.texto}
                        </span>
                        <button onClick={() => corregirHecho(id)} className="shrink-0 text-xs text-tinta-suave hover:text-error" title="Marcar como incorrecto">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <p className="titulo-seccion mb-2">Memoria de trabajo</p>
                <ul className="space-y-1">
                  {Object.entries(inferencia.memoria)
                    .filter(([id]) => !esDiagnostico(id))
                    .map(([id, v]) => (
                      <li key={id} className="flex items-center justify-between gap-2 text-sm">
                        <span className={v.valor ? "" : "text-tinta-suave line-through"}>{textoDe(id)}</span>
                        <Fuente fuente={v.fuente} certeza={v.certeza} />
                      </li>
                    ))}
                  {Object.keys(inferencia.memoria).length === 0 && <li className="text-sm text-tinta-suave">Vacía</li>}
                </ul>
              </section>

              <section>
                <p className="titulo-seccion mb-2">Reglas activadas (encadenamiento hacia adelante)</p>
                {inferencia.traza.length === 0 ? (
                  <p className="text-sm text-tinta-suave">Ninguna regla se ha activado todavía.</p>
                ) : (
                  <ol className="space-y-3">
                    {inferencia.traza.map((p) => (
                      <PasoRazonamiento key={p.orden} paso={p} />
                    ))}
                  </ol>
                )}
              </section>

              <p className="border-t border-borde pt-3 text-xs text-tinta-suave">
                Área: {nombreArea(area)} · Resolución de conflictos por especificidad · Certeza = FC(regla) × mín(certezas).{" "}
                <Link href="/conocimiento" className="text-acento-fuerte hover:underline">Ver todas las reglas</Link>
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ piezas */

function CasoSimilar({ caso, onMeSirvio }: { caso: Publicacion; onMeSirvio: () => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="rounded-lg border border-borde bg-fondo p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="etiqueta">{nombreArea(caso.area)}</span>
        {caso.resuelto && (
          <span className="inline-flex items-center gap-1 rounded-md bg-exito-suave px-2 py-0.5 text-xs font-medium text-exito">
            <CheckCircle2 className="h-3 w-3" /> Resuelto
          </span>
        )}
        <span className="text-xs text-tinta-suave">{caso.votos} personas dicen que les sirvió</span>
      </div>
      <p className="mt-1.5 font-medium">{caso.titulo}</p>
      <p className="mt-0.5 line-clamp-2 text-sm text-tinta-suave">{caso.problema}</p>
      {caso.solucion && (
        <>
          <button onClick={() => setAbierto(!abierto)} className="btn-texto -ml-2 mt-1">
            {abierto ? "Ocultar solución" : "Ver solución"}
          </button>
          {abierto && (
            <div className="mt-1 rounded-lg border border-borde bg-superficie p-3">
              <Markdown>{caso.solucion}</Markdown>
            </div>
          )}
        </>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={onMeSirvio} className="btn-secundario py-1.5">
          <CheckCircle2 className="h-4 w-4 text-exito" /> Esta solución me sirvió
        </button>
        <Link href={`/foro/${caso.id}`} target="_blank" className="btn-texto py-1.5">
          Abrir en el foro
        </Link>
      </div>
    </div>
  );
}

function PasoRazonamiento({ paso }: { paso: PasoTraza }) {
  const regla = reglaPorId(paso.regla)!;
  const minimo = Math.min(...paso.premisas.map((p) => p.certeza));
  return (
    <li className="aparecer rounded-lg border border-borde bg-fondo p-3 text-sm">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono text-xs font-semibold text-acento-fuerte">
          Paso {paso.orden} · Regla {paso.regla}
        </span>
        <Certeza valor={paso.certeza} />
      </div>
      <p>
        <span className="font-semibold">SI </span>
        {paso.premisas.map((p, i) => (
          <span key={p.hecho}>
            {i > 0 && <span className="font-semibold"> Y </span>}
            {!p.valor && "NO "}
            {textoDe(p.hecho)}
            <span className="text-xs text-tinta-suave"> ({etiquetaFuente(p.fuente)})</span>
          </span>
        ))}
      </p>
      <p className="mt-1">
        <span className="font-semibold">ENTONCES </span>
        <span className={esDiagnostico(paso.conclusion) ? "font-medium text-exito" : ""}>{textoDe(paso.conclusion)}</span>
      </p>
      <p className="mt-1.5 font-mono text-[11px] text-tinta-suave">
        {regla.fc} × mín({paso.premisas.map((p) => p.certeza).join(", ")}) = {Math.round(regla.fc * minimo * 100) / 100}
        {Math.abs(Math.round(regla.fc * minimo * 100) / 100 - paso.certeza) > 0.005 && ` → combinada con evidencia previa = ${paso.certeza}`}
      </p>
    </li>
  );
}

function ReglaTexto({ id, memoria }: { id: string; memoria: Memoria }) {
  const r = reglaPorId(id)!;
  return (
    <p className="mt-1">
      <span className="font-semibold">SI </span>
      {r.si.map((c, i) => {
        const v = memoria[c.hecho];
        const ok = v && v.valor === c.valor;
        return (
          <span key={c.hecho}>
            {i > 0 && <span className="font-semibold"> Y </span>}
            <span className={ok ? "text-exito" : ""}>
              {!c.valor && "NO "}
              {textoDe(c.hecho)}
              {ok ? " ✓" : " (?)"}
            </span>
          </span>
        );
      })}
      <span className="font-semibold"> ENTONCES </span>
      {textoDe(r.entonces)}
    </p>
  );
}

const etiquetaFuente = (f: string) => (f === "ia" ? "IA" : f === "usuario" ? "usuario" : "deducido");

function Fuente({ fuente, certeza }: { fuente: string; certeza: number }) {
  const estilos: Record<string, string> = {
    ia: "bg-superficie-2 text-tinta-suave",
    usuario: "bg-acento-suave text-acento-fuerte",
    regla: "bg-exito-suave text-exito",
  };
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] ${estilos[fuente]}`}>
      {etiquetaFuente(fuente)} {certeza.toFixed(2)}
    </span>
  );
}

function Certeza({ valor }: { valor: number }) {
  return (
    <span className="flex items-center gap-2 text-xs text-tinta-suave">
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-borde">
        <span className="block h-full rounded-full bg-exito" style={{ width: `${Math.round(valor * 100)}%` }} />
      </span>
      {Math.round(valor * 100)}%
    </span>
  );
}

function Aviso({ tipo, children }: { tipo: "error" | "aviso"; children: React.ReactNode }) {
  const c = tipo === "error" ? "bg-error-suave text-error border-error/20" : "bg-aviso-suave text-aviso border-aviso/20";
  return (
    <div className={`flex gap-2 rounded-lg border p-3 text-sm ${c}`}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

const EJEMPLOS = [
  "Tengo un Arduino Uno con dos servos SG90. Cuando los servos se mueven, la placa se reinicia y la pantalla LCD se borra. Los servos están conectados al pin de 5V del Arduino.",
  "Mi Arduino Nano genérico no aparece en el IDE, no sale ningún puerto COM. La placa sí enciende.",
  "Leo un botón con digitalRead y en el monitor serie salen unos y ceros al azar aunque no lo toque.",
  "En el laboratorio, el cilindro de doble efecto no se mueve cuando activo la salida del PLC.",
];

function EjemplosDemo({ onElegir }: { onElegir: (t: string) => void }) {
  return (
    <div className="mt-6">
      <p className="titulo-seccion mb-2">Ejemplos</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {EJEMPLOS.map((e) => (
          <button key={e} onClick={() => onElegir(e)} className="tarjeta p-3 text-left text-sm text-tinta-suave transition-colors hover:border-acento/50 hover:text-tinta">
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
