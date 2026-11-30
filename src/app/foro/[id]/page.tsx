"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Brain, CheckCircle2, Loader2, ThumbsUp, Trash2 } from "lucide-react";
import { supabase, subirImagenes, revisarContenido, mensajeError, type Comentario, type Publicacion } from "@/lib/supabase";
import { nombreArea, type PasoTraza } from "@/lib/experto/tipos";
import { diagnosticoPorId, textoDe } from "@/lib/experto/base";
import { useSesion } from "@/components/useSesion";
import { Markdown } from "@/components/Markdown";
import { GaleriaFotos } from "@/components/Avatar";
import { SubirFotos, type Foto } from "@/components/SubirFotos";
import { fecha, Autor } from "@/components/TarjetaPublicacion";
import { Reportar } from "@/components/Reportar";

interface Razonamiento {
  diagnosticos?: { id: string; certeza: number }[];
  traza?: PasoTraza[];
  generativa?: boolean;
}

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { usuario } = useSesion();
  const [p, setP] = useState<Publicacion | null | undefined>(undefined);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [mia, setMia] = useState(false);
  const [vote, setVote] = useState(false);
  const [misVotosResp, setMisVotosResp] = useState<number[]>([]);
  const [texto, setTexto] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [anonimo, setAnonimo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    const [{ data: pub }, { data: coms }] = await Promise.all([
      supabase.from("publicaciones_vista").select("*").eq("id", id).maybeSingle(),
      supabase.from("comentarios_vista").select("*").eq("publicacion_id", id).order("created_at"),
    ]);
    setP((pub as Publicacion) ?? null);
    setComentarios((coms as Comentario[]) ?? []);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!usuario) return;
    supabase.rpc("es_mia", { p_id: Number(id) }).then(({ data }) => setMia(!!data));
    supabase.from("votos").select("publicacion_id").eq("publicacion_id", id).eq("usuario_id", usuario.id).then(({ data }) => setVote(!!data?.length));
    supabase.from("votos_comentarios").select("comentario_id").eq("usuario_id", usuario.id).then(({ data }) => setMisVotosResp((data ?? []).map((x) => x.comentario_id as number)));
  }, [usuario, id]);

  async function votarRespuesta(c: Comentario) {
    if (!usuario) return router.push(`/cuenta?volver=/foro/${id}`);
    if (c.es_mio) return;
    const ya = misVotosResp.includes(c.id);
    if (ya) await supabase.from("votos_comentarios").delete().eq("comentario_id", c.id).eq("usuario_id", usuario.id);
    else await supabase.from("votos_comentarios").insert({ comentario_id: c.id });
    setMisVotosResp((v) => (ya ? v.filter((x) => x !== c.id) : [...v, c.id]));
    cargar();
  }

  async function votar() {
    if (!usuario) return router.push(`/cuenta?volver=/foro/${id}`);
    if (vote) await supabase.from("votos").delete().eq("publicacion_id", id).eq("usuario_id", usuario.id);
    else await supabase.from("votos").insert({ publicacion_id: Number(id) });
    setVote(!vote);
    cargar();
  }

  async function comentar(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    setEnviando(true);
    try {
      const motivo = await revisarContenido(texto, fotos.map((f) => ({ mimeType: f.mimeType, data: f.data })));
      if (motivo) throw new Error(motivo);
      const urls = await subirImagenes(usuario.id, fotos.map((f) => f.archivo));
      const { error } = await supabase.from("comentarios").insert({ publicacion_id: Number(id), cuerpo: texto, anonimo, fotos: urls });
      if (error) throw error;
      setTexto("");
      setFotos([]);
      cargar();
    } catch (err) {
      alert(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function marcarSolucion(cid: number) {
    const { error } = await supabase.rpc("marcar_solucion", { p_comentario: cid });
    if (error) alert(error.message);
    cargar();
  }

  async function borrarComentario(cid: number) {
    if (!confirm("¿Borrar tu respuesta?")) return;
    await supabase.from("comentarios").delete().eq("id", cid);
    cargar();
  }

  async function borrar() {
    if (!confirm("¿Borrar esta publicación? No se puede deshacer.")) return;
    await supabase.from("publicaciones").delete().eq("id", id);
    router.push("/foro");
  }

  async function marcarResuelto() {
    await supabase.from("publicaciones").update({ resuelto: !p?.resuelto }).eq("id", id);
    cargar();
  }

  if (p === undefined) return <div className="mx-auto max-w-3xl px-4 py-10"><div className="tarjeta h-64 animate-pulse" /></div>;
  if (p === null)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p>Esta publicación no existe.</p>
        <Link href="/foro" className="btn-secundario mt-4">Volver al foro</Link>
      </div>
    );

  const raz = p.razonamiento as Razonamiento | null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/foro" className="inline-flex items-center gap-1 text-sm text-tinta-suave hover:text-tinta">
        <ArrowLeft className="h-4 w-4" /> Foro
      </Link>

      <article className="tarjeta mt-4 p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="etiqueta">{nombreArea(p.area)}</span>
          {p.materia && <span className="etiqueta">{p.materia}</span>}
          {p.resuelto ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-exito-suave px-2 py-0.5 text-xs font-medium text-exito">
              <CheckCircle2 className="h-3 w-3" /> Resuelto
            </span>
          ) : (
            <span className="inline-flex items-center rounded-md bg-aviso-suave px-2 py-0.5 text-xs font-medium text-aviso">Esperando respuesta</span>
          )}
        </div>
        <h1 className="text-xl font-semibold leading-snug">{p.titulo}</h1>
        <div className="mt-2 flex items-center gap-2 text-xs text-tinta-suave">
          <Autor id={p.autor_id} nombre={p.autor_nombre} avatar={p.autor_avatar} tam={22} />
          <span>· {fecha(p.created_at)}</span>
          <span className="ml-auto"><Reportar objetivo={{ tipo: "publicacion", id: p.id }} propio={mia} /></span>
        </div>

        <h2 className="titulo-seccion mt-5 mb-1">Problema</h2>
        <p className="whitespace-pre-wrap text-[0.95rem]">{p.problema}</p>
        <GaleriaFotos urls={p.fotos} />

        {(p.solucion || !!p.fotos_solucion?.length) && (
          <>
            <h2 className="titulo-seccion mt-6 mb-1">Solución</h2>
            {p.solucion && <Markdown>{p.solucion}</Markdown>}
            <GaleriaFotos urls={p.fotos_solucion} />
          </>
        )}

        {raz && (raz.traza?.length || raz.generativa) ? (
          <details className="mt-6 rounded-lg border border-borde bg-fondo p-3 text-sm">
            <summary className="flex cursor-pointer items-center gap-2 font-medium">
              <Brain className="h-4 w-4 text-acento" />
              {raz.generativa ? "Respuesta generativa (sin regla aplicable)" : "Razonamiento del sistema experto"}
            </summary>
            {raz.diagnosticos?.map((d) => (
              <p key={d.id} className="mt-2">
                Diagnóstico: <strong>{diagnosticoPorId(d.id)?.titulo}</strong> · certeza {Math.round(d.certeza * 100)}%
              </p>
            ))}
            <ol className="mt-2 space-y-1.5">
              {raz.traza?.map((t) => (
                <li key={t.orden} className="text-tinta-suave">
                  <span className="font-mono text-xs text-acento-fuerte">{t.regla}</span> SI{" "}
                  {t.premisas.map((x) => `${x.valor ? "" : "NO "}${textoDe(x.hecho)}`).join(" Y ")} ENTONCES {textoDe(t.conclusion)}
                </li>
              ))}
            </ol>
          </details>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-borde pt-4">
          <button onClick={votar} className={vote ? "btn-primario" : "btn-secundario"}>
            <ThumbsUp className="h-4 w-4" /> Me sirvió · {p.votos}
          </button>
          {mia && (
            <>
              <button onClick={marcarResuelto} className="btn-secundario">
                {p.resuelto ? "Marcar sin resolver" : "Marcar como resuelto"}
              </button>
              <button onClick={borrar} className="btn-texto text-error hover:bg-error-suave">
                <Trash2 className="h-4 w-4" /> Borrar
              </button>
            </>
          )}
        </div>
      </article>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold">Respuestas ({comentarios.length})</h2>
        {comentarios.length === 0 && !p.resuelto && (
          <p className="mb-3 text-sm text-tinta-suave">Nadie ha respondido todavía. Si sabes cómo resolverlo, ayuda con tu respuesta.</p>
        )}
        <div className="space-y-3">
          {comentarios.map((c) => (
            <div key={c.id} className={`tarjeta p-4 ${c.es_solucion ? "border-exito/50" : ""}`}>
              <div className="mb-2 flex items-center justify-between gap-2 text-xs text-tinta-suave">
                <span className="flex items-center gap-2">
                  <Autor id={c.autor_id} nombre={c.autor_nombre} avatar={c.autor_avatar} tam={22} />
                  <span>· {fecha(c.created_at)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <Reportar objetivo={{ tipo: "comentario", id: c.id }} propio={c.es_mio} />
                  {c.es_solucion ? (
                    <span className="inline-flex items-center gap-1 font-medium text-exito">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Solución
                    </span>
                  ) : (
                    mia && (
                      <button onClick={() => marcarSolucion(c.id)} className="text-acento-fuerte hover:underline">
                        Marcar como solución
                      </button>
                    )
                  )}
                  {c.es_mio && (
                    <button onClick={() => borrarComentario(c.id)} className="hover:text-error" aria-label="Borrar respuesta">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </span>
              </div>
              <Markdown>{c.cuerpo}</Markdown>
              <GaleriaFotos urls={c.fotos} alto="h-24" />
              <div className="mt-2">
                <button
                  onClick={() => votarRespuesta(c)}
                  disabled={c.es_mio}
                  title={c.es_mio ? "Es tu respuesta" : "Me sirvió esta respuesta"}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors disabled:cursor-default ${
                    misVotosResp.includes(c.id) ? "border-acento bg-acento-suave text-acento-fuerte" : "border-borde text-tinta-suave hover:text-tinta"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> Me sirvió · {c.votos ?? 0}
                </button>
              </div>
            </div>
          ))}
        </div>

        {usuario ? (
          <form onSubmit={comentar} className="tarjeta mt-4 space-y-3 p-4">
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} className="campo" placeholder="Escribe una respuesta… (admite Markdown y $fórmulas$)" required minLength={2} />
            <SubirFotos fotos={fotos} onChange={setFotos} max={3} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} className="accent-[var(--acento)]" />
                Responder como anónimo
              </label>
              <button className="btn-primario" disabled={enviando}>
                {enviando && <Loader2 className="h-4 w-4 animate-spin" />} Responder
              </button>
            </div>
          </form>
        ) : (
          <p className="tarjeta mt-4 p-4 text-sm text-tinta-suave">
            <Link href={`/cuenta?volver=/foro/${id}`} className="font-medium text-acento-fuerte hover:underline">Inicia sesión</Link> para responder.
          </p>
        )}
      </section>
    </div>
  );
}
