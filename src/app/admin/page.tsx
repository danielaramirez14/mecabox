"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase, mensajeError } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { fecha } from "@/components/TarjetaPublicacion";

interface Reporte {
  id: number;
  tipo: "publicacion" | "comentario" | "usuario";
  motivo: string;
  detalle: string | null;
  created_at: string;
  reportante: string | null;
  reportado_id: string | null;
  reportado: string | null;
  publicacion_id: number | null;
  comentario_id: number | null;
  titulo: string | null;
  contenido: string | null;
  oculta: boolean;
}
interface Sancion {
  usuario_id: string;
  usuario: string;
  tipo: "restringida" | "suspendida";
  hasta: string | null;
  motivo: string;
}

interface Sugerencia {
  id: number;
  tipo: string;
  mensaje: string;
  correo: string | null;
  pagina: string | null;
  foto: string | null;
  estado: "nueva" | "leida" | "resuelta";
  created_at: string;
  usuario: string | null;
  usuario_id: string | null;
}
const TIPOS_SUG: Record<string, string> = { sugerencia: "Sugerencia", error: "Algo no funciona", otro: "Otro" };

const MOTIVOS: Record<string, string> = {
  spam: "Spam o publicidad",
  ofensivo: "Ofensivo o inapropiado",
  acoso: "Acoso",
  peligroso: "Información peligrosa o engañosa",
  otro: "Otro",
};
const TIPOS = { publicacion: "Publicación", comentario: "Respuesta", usuario: "Usuario" };

export default function Admin() {
  const { usuario, cargando } = useSesion();
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);
  const [pestana, setPestana] = useState<"reportes" | "sanciones" | "sugerencias">("reportes");
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [sanciones, setSanciones] = useState<Sancion[]>([]);
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);

  const cargar = useCallback(async () => {
    const [r, s, g] = await Promise.all([supabase.rpc("reportes_admin"), supabase.rpc("sanciones_admin"), supabase.rpc("sugerencias_admin")]);
    setSugerencias((g.data as Sugerencia[]) ?? []);
    setReportes((r.data as Reporte[]) ?? []);
    setSanciones((s.data as Sancion[]) ?? []);
  }, []);

  useEffect(() => {
    if (!usuario) return;
    supabase.rpc("es_admin").then(({ data }) => {
      setEsAdmin(!!data);
      if (data) cargar();
    });
  }, [usuario, cargar]);

  if (cargando || (usuario && esAdmin === null)) return null;
  if (!usuario || !esAdmin)
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-tinta-suave">
        Esta página es solo para administradores. <Link href="/" className="text-acento-fuerte hover:underline">Volver al inicio</Link>
      </div>
    );

  // Agrupar reportes del mismo contenido
  const grupos = new Map<string, Reporte[]>();
  for (const r of reportes) {
    const k = `${r.tipo}-${r.comentario_id ?? r.publicacion_id ?? r.reportado_id}`;
    grupos.set(k, [...(grupos.get(k) ?? []), r]);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
        <ShieldCheck className="h-6 w-6 text-acento" /> Administración
      </h1>
      <div className="mt-5 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-borde text-sm">
        {(["reportes", "sanciones", "sugerencias"] as const).map((t) => (
          <button key={t} onClick={() => setPestana(t)} className={`-mb-px border-b-2 px-3 py-2 ${pestana === t ? "border-acento font-medium" : "border-transparent text-tinta-suave"}`}>
            {t === "reportes"
              ? `Reportes pendientes (${grupos.size})`
              : t === "sanciones"
                ? `Cuentas sancionadas (${sanciones.length})`
                : `Sugerencias (${sugerencias.filter((x) => x.estado === "nueva").length} nuevas)`}
          </button>
        ))}
      </div>

      {pestana === "reportes" && (
        <div className="mt-5 space-y-4">
          {grupos.size === 0 && <p className="tarjeta p-5 text-sm text-tinta-suave">No hay reportes pendientes.</p>}
          {[...grupos.values()].map((g) => (
            <TarjetaReporte key={g[0].id} grupo={g} alTerminar={cargar} />
          ))}
        </div>
      )}

      {pestana === "sugerencias" && (
        <div className="mt-5 space-y-3">
          {sugerencias.length === 0 && <p className="tarjeta p-5 text-sm text-tinta-suave">Todavía no hay mensajes.</p>}
          {sugerencias.map((g) => (
            <article key={g.id} className={`tarjeta p-4 text-sm ${g.estado === "resuelta" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="etiqueta">{TIPOS_SUG[g.tipo] ?? g.tipo}</span>
                {g.estado === "nueva" && <span className="font-medium text-acento-fuerte">Nueva</span>}
                {g.estado === "resuelta" && <span className="font-medium text-exito">Resuelta</span>}
                <span className="text-tinta-suave">
                  {fecha(g.created_at)} · {g.usuario ?? "Sin cuenta"}
                  {g.correo && <> · {g.correo}</>}
                  {g.pagina && <> · desde {g.pagina}</>}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line">{g.mensaje}</p>
              {g.foto && (
                <a href={g.foto} target="_blank" rel="noreferrer" className="mt-2 inline-block text-acento-fuerte hover:underline">Ver captura</a>
              )}
              <div className="mt-3 flex gap-2">
                {g.estado !== "leida" && (
                  <button className="btn-secundario" onClick={async () => { await supabase.rpc("marcar_sugerencia", { p_id: g.id, p_estado: "leida" }); cargar(); }}>Marcar como leída</button>
                )}
                {g.estado !== "resuelta" && (
                  <button className="btn-secundario" onClick={async () => { await supabase.rpc("marcar_sugerencia", { p_id: g.id, p_estado: "resuelta" }); cargar(); }}>Marcar como resuelta</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {pestana === "sanciones" && (
        <div className="mt-5 space-y-3">
          {sanciones.length === 0 && <p className="tarjeta p-5 text-sm text-tinta-suave">No hay cuentas sancionadas.</p>}
          {sanciones.map((s) => (
            <div key={s.usuario_id} className="tarjeta flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <Link href={`/perfil/${s.usuario_id}`} className="font-medium hover:underline">{s.usuario}</Link>
                <p className="text-tinta-suave">
                  {s.tipo === "restringida" ? "Restringida" : "Suspendida"} · {s.hasta ? `hasta el ${new Date(s.hasta).toLocaleString("es-MX")}` : "permanente"} · {s.motivo}
                </p>
              </div>
              <button
                className="btn-secundario"
                onClick={async () => {
                  if (!confirm(`¿Quitar la sanción a ${s.usuario}? Se le avisará por correo.`)) return;
                  const { error } = await supabase.rpc("quitar_sancion", { p_usuario: s.usuario_id });
                  if (error) alert(mensajeError(error));
                  cargar();
                }}
              >
                Quitar sanción
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TarjetaReporte({ grupo, alTerminar }: { grupo: Reporte[]; alTerminar: () => void }) {
  const r = grupo[0];
  const [ocupado, setOcupado] = useState(false);
  const [sancionar, setSancionar] = useState(false);
  const [tipo, setTipo] = useState<"restringida" | "suspendida">("restringida");
  const [dias, setDias] = useState("3");
  const [motivo, setMotivo] = useState(MOTIVOS[r.motivo] ?? "");
  const enlace = r.publicacion_id ? `/foro/${r.publicacion_id}` : r.reportado_id ? `/perfil/${r.reportado_id}` : null;

  async function accion(p: "descartar" | "borrar") {
    if (p === "borrar" && !confirm("¿Borrar este contenido? No se puede deshacer.")) return;
    setOcupado(true);
    const { error } = await supabase.rpc("resolver_reporte", { p_id: r.id, p_accion: p });
    setOcupado(false);
    if (error) return alert(mensajeError(error));
    alTerminar();
  }

  async function aplicarSancion(e: React.FormEvent) {
    e.preventDefault();
    if (!r.reportado_id) return;
    setOcupado(true);
    const { error } = await supabase.rpc("sancionar", {
      p_usuario: r.reportado_id,
      p_tipo: tipo,
      p_dias: dias === "permanente" ? null : Number(dias),
      p_motivo: motivo.trim() || "Incumplir las normas de la comunidad",
    });
    setOcupado(false);
    if (error) return alert(mensajeError(error));
    alTerminar();
  }

  return (
    <article className="tarjeta p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="etiqueta">{TIPOS[r.tipo]}</span>
        <span className="font-medium text-error">{grupo.length} {grupo.length === 1 ? "reporte" : "reportes"}</span>
        {r.oculta && <span className="etiqueta">Oculto automáticamente</span>}
        <span className="text-tinta-suave">· último {fecha(r.created_at)}</span>
      </div>
      {r.titulo && <p className="mt-2 font-medium">{r.titulo}</p>}
      {r.contenido && <p className="mt-1 whitespace-pre-line rounded-lg bg-superficie-2 p-3 text-tinta-suave">{r.contenido}</p>}
      <p className="mt-2 text-tinta-suave">
        Autor: <strong className="text-tinta">{r.reportado ?? "Usuario eliminado"}</strong>
        {enlace && <> · <Link href={enlace} className="text-acento-fuerte hover:underline" target="_blank">Ver en la página</Link></>}
      </p>
      <ul className="mt-2 space-y-1 text-xs text-tinta-suave">
        {grupo.map((x) => (
          <li key={x.id}>
            <strong className="text-tinta">{MOTIVOS[x.motivo] ?? x.motivo}</strong> · por {x.reportante ?? "usuario eliminado"}
            {x.detalle && <>: “{x.detalle}”</>}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-secundario" disabled={ocupado} onClick={() => accion("descartar")}>Descartar</button>
        {r.tipo !== "usuario" && <button className="btn-secundario" disabled={ocupado} onClick={() => accion("borrar")}>Borrar contenido</button>}
        {r.reportado_id && <button className="btn-secundario" disabled={ocupado} onClick={() => setSancionar(!sancionar)}>Sancionar al autor</button>}
        {ocupado && <Loader2 className="h-4 w-4 animate-spin self-center" />}
      </div>
      {sancionar && (
        <form onSubmit={aplicarSancion} className="mt-3 grid gap-2 rounded-lg border border-borde p-3 sm:grid-cols-3">
          <label>
            <span className="mb-1 block text-xs text-tinta-suave">Tipo</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)} className="campo">
              <option value="restringida">Restringir (no publica ni responde)</option>
              <option value="suspendida">Suspender (no puede entrar)</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs text-tinta-suave">Duración</span>
            <select value={dias} onChange={(e) => setDias(e.target.value)} className="campo">
              {["1", "3", "7", "30"].map((d) => <option key={d} value={d}>{d} {d === "1" ? "día" : "días"}</option>)}
              <option value="permanente">Permanente</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs text-tinta-suave">Motivo (se incluye en el correo)</span>
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} className="campo" maxLength={200} />
          </label>
          <button type="submit" className="btn-primario sm:col-span-3" disabled={ocupado}>Aplicar sanción y avisar por correo</button>
        </form>
      )}
    </article>
  );
}
