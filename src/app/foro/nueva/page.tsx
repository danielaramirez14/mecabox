"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Brain, EyeOff, Loader2 } from "lucide-react";
import { supabase, subirImagenes, revisarContenido, mensajeError } from "@/lib/supabase";
import { AREAS } from "@/lib/experto/tipos";
import { MATERIAS } from "@/lib/plan";
import { useSesion } from "@/components/useSesion";
import { SubirFotos, type Foto } from "@/components/SubirFotos";
import { Avatar } from "@/components/Avatar";

export default function NuevaPublicacion() {
  const router = useRouter();
  const { usuario, perfil, nombre, cargando } = useSesion();
  const [titulo, setTitulo] = useState("");
  const [problema, setProblema] = useState("");
  const [solucion, setSolucion] = useState("");
  const [area, setArea] = useState("electronica");
  const [materia, setMateria] = useState("");
  const [anonimo, setAnonimo] = useState(false);
  const [resuelto, setResuelto] = useState(false);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [fotosSolucion, setFotosSolucion] = useState<Foto[]>([]);
  const [razonamiento, setRazonamiento] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const b = sessionStorage.getItem("mecabox:borrador");
    if (!b) return;
    const d = JSON.parse(b);
    /* eslint-disable react-hooks/set-state-in-effect */
    setTitulo(d.titulo ?? "");
    setProblema(d.problema ?? "");
    setSolucion(d.solucion ?? "");
    setArea(d.area ?? "electronica");
    setMateria(d.materia ?? "");
    setRazonamiento(d.razonamiento ?? null);
    setResuelto(!!d.resuelto);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    setEnviando(true);
    setError(null);
    try {
      const motivo = await revisarContenido(`${titulo}\n${problema}\n${solucion}`, [...fotos, ...fotosSolucion].map((f) => ({ mimeType: f.mimeType, data: f.data })));
      if (motivo) {
        setError(motivo);
        setEnviando(false);
        return;
      }
      const urls = await subirImagenes(usuario.id, fotos.map((f) => f.archivo));
      const urlsSol = await subirImagenes(usuario.id, fotosSolucion.map((f) => f.archivo));
      const { data, error: err } = await supabase
        .from("publicaciones")
        .insert({
          titulo, problema, solucion: solucion || null, area, materia: materia || null, anonimo,
          resuelto: resuelto && !!solucion, fotos: urls, fotos_solucion: urlsSol, razonamiento,
        })
        .select("id")
        .single();
      if (err) throw err;
      sessionStorage.removeItem("mecabox:borrador");
      router.push(`/foro/${data.id}`);
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  }

  if (cargando) return null;

  if (!usuario)
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Necesitas una cuenta para publicar</h1>
        <p className="mt-2 text-tinta-suave">Es gratis. Tu borrador se guarda mientras entras. Puedes publicar de forma anónima: nadie verá tu usuario.</p>
        <Link href="/cuenta?volver=/foro/nueva" className="btn-primario mt-6">
          Iniciar sesión o crear cuenta
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Publicar en el foro</h1>
      <p className="mt-1 text-tinta-suave">
        Puede ser una duda (aunque parezca sencilla) o un problema que ya resolviste. No incluyas datos privados.
      </p>

      {!!razonamiento && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-borde bg-acento-suave p-3 text-sm text-acento-fuerte">
          <Brain className="mt-0.5 h-4 w-4 shrink-0" />
          Se adjuntará el razonamiento del sistema experto (reglas activadas) para que otros vean cómo se llegó a la respuesta.
        </div>
      )}

      <form onSubmit={enviar} className="mt-6 space-y-4">
        {/* Anónimo, muy visible */}
        <div className="tarjeta grid gap-2 p-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setAnonimo(false)}
            className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm ${!anonimo ? "border-acento bg-acento-suave" : "border-transparent hover:bg-superficie-2"}`}
          >
            <Avatar url={perfil?.avatar_url} nombre={nombre} tam={32} />
            <span>
              <span className="block font-medium">Publicar como {nombre}</span>
              <span className="text-xs text-tinta-suave">Tu usuario y foto serán visibles</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setAnonimo(true)}
            className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm ${anonimo ? "border-acento bg-acento-suave" : "border-transparent hover:bg-superficie-2"}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-superficie-2 text-tinta-suave">
              <EyeOff className="h-4 w-4" />
            </span>
            <span>
              <span className="block font-medium">Publicar como anónimo</span>
              <span className="text-xs text-tinta-suave">Nadie podrá ver quién lo publicó</span>
            </span>
          </button>
        </div>

        <div className="tarjeta space-y-4 p-5">
          <Campo etiqueta="Título">
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} className="campo" required minLength={5} maxLength={160} placeholder="Resume tu duda o problema en una línea" />
          </Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Área">
              <select value={area} onChange={(e) => setArea(e.target.value)} className="campo">
                {AREAS.map((a) => (
                  <option key={a.id} value={a.id}>{a.nombre}</option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Materia (opcional)">
              <select value={materia} onChange={(e) => setMateria(e.target.value)} className="campo">
                <option value="">Ninguna</option>
                {MATERIAS.map((m) => (
                  <option key={m.clave} value={m.nombre}>{m.semestre}° · {m.nombre}</option>
                ))}
              </select>
            </Campo>
          </div>
          <Campo etiqueta="Problema o pregunta">
            <textarea value={problema} onChange={(e) => setProblema(e.target.value)} rows={5} className="campo" required minLength={10} />
          </Campo>
          <div className="text-sm">
            <span className="mb-1 block text-tinta-suave">Fotos del problema (opcional)</span>
            <SubirFotos fotos={fotos} onChange={setFotos} max={4} />
          </div>
        </div>

        <div className="tarjeta space-y-4 p-5">
          <Campo etiqueta="Solución (déjala vacía si es una pregunta para la comunidad)">
            <textarea value={solucion} onChange={(e) => setSolucion(e.target.value)} rows={8} className="campo font-mono text-[13px]" placeholder="Admite Markdown y fórmulas con $...$" />
          </Campo>
          <div className="text-sm">
            <span className="mb-1 block text-tinta-suave">Fotos de la solución (opcional)</span>
            <SubirFotos fotos={fotosSolucion} onChange={setFotosSolucion} max={4} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={resuelto} onChange={(e) => setResuelto(e.target.checked)} className="accent-[var(--acento)]" disabled={!solucion} />
            La solución funcionó (caso resuelto)
          </label>
        </div>

        {error && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{error}</p>}
        <div className="flex items-center justify-end gap-3">
          <span className="text-xs text-tinta-suave">{anonimo ? "Se publicará como anónimo" : `Se publicará como ${nombre}`}</span>
          <button className="btn-primario" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />} Publicar
          </button>
        </div>
      </form>
    </div>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-tinta-suave">{etiqueta}</span>
      {children}
    </label>
  );
}
