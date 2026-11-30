"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2, UserCheck, UserPlus } from "lucide-react";
import { supabase, type Perfil, type Publicacion } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { Avatar } from "@/components/Avatar";
import { TarjetaPublicacion } from "@/components/TarjetaPublicacion";
import { Reportar } from "@/components/Reportar";

/* Perfil público: solo muestra lo que la persona publicó con su nombre (nunca lo anónimo). */
export default function PerfilPublico() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { usuario } = useSesion();
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined);
  const [pubs, setPubs] = useState<Publicacion[]>([]);
  const [stats, setStats] = useState({ respuestas: 0, soluciones: 0, seguidores: 0, siguiendo: 0 });
  const [loSigo, setLoSigo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [lista, setLista] = useState<{ titulo: string; personas: { id: string; usuario: string; avatar_url: string | null; rol: string | null }[] } | null>(null);

  async function verLista(tipo: "seguidores" | "siguiendo") {
    const { data } =
      tipo === "seguidores"
        ? await supabase.from("seguidores").select("perfil:perfiles!seguidores_seguidor_id_fkey(id, usuario, avatar_url, rol)").eq("seguido_id", id).order("created_at", { ascending: false })
        : await supabase.from("seguidores").select("perfil:perfiles!seguidores_seguido_id_fkey(id, usuario, avatar_url, rol)").eq("seguidor_id", id).order("created_at", { ascending: false });
    const personas = ((data ?? []) as unknown as { perfil: { id: string; usuario: string; avatar_url: string | null; rol: string | null } }[]).map((x) => x.perfil).filter(Boolean);
    setLista({ titulo: tipo === "seguidores" ? "Seguidores" : "Siguiendo", personas });
  }

  const cargar = useCallback(async () => {
    const [p, pu, re, so, sg, si] = await Promise.all([
      supabase.from("perfiles").select("id, nombre, usuario, avatar_url, rol, institucion, carrera, semestre, bio").eq("id", id).maybeSingle(),
      supabase.from("publicaciones_vista").select("*").eq("autor_id", id).order("created_at", { ascending: false }).limit(30),
      supabase.from("comentarios_vista").select("id", { count: "exact", head: true }).eq("autor_id", id),
      supabase.from("comentarios_vista").select("id", { count: "exact", head: true }).eq("autor_id", id).eq("es_solucion", true),
      supabase.from("seguidores").select("seguidor_id", { count: "exact", head: true }).eq("seguido_id", id),
      supabase.from("seguidores").select("seguido_id", { count: "exact", head: true }).eq("seguidor_id", id),
    ]);
    setPerfil((p.data as Perfil) ?? null);
    setPubs((pu.data as Publicacion[]) ?? []);
    setStats({ respuestas: re.count ?? 0, soluciones: so.count ?? 0, seguidores: sg.count ?? 0, siguiendo: si.count ?? 0 });
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!usuario) return;
    supabase
      .from("seguidores")
      .select("seguido_id")
      .eq("seguidor_id", usuario.id)
      .eq("seguido_id", id)
      .then(({ data }) => setLoSigo(!!data?.length));
  }, [usuario, id]);

  async function alternarSeguir() {
    if (!usuario) return router.push(`/cuenta?volver=/perfil/${id}`);
    setOcupado(true);
    if (loSigo) await supabase.from("seguidores").delete().eq("seguidor_id", usuario.id).eq("seguido_id", id);
    else await supabase.from("seguidores").insert({ seguido_id: id });
    setLoSigo(!loSigo);
    setOcupado(false);
    cargar();
  }

  if (perfil === undefined) return <div className="mx-auto max-w-4xl px-4 py-10"><div className="tarjeta h-40 animate-pulse" /></div>;
  if (perfil === null)
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p>Este perfil no existe.</p>
        <Link href="/foro" className="btn-secundario mt-4">Ir al foro</Link>
      </div>
    );

  const esYo = usuario?.id === perfil.id;
  const detalles = [perfil.rol, perfil.carrera, perfil.semestre ? `${perfil.semestre}° semestre` : null, perfil.institucion].filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <section className="tarjeta flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
        <Avatar url={perfil.avatar_url} nombre={perfil.usuario} tam={88} />
        <div className="flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{perfil.usuario}</h1>
              {perfil.nombre && <p className="font-medium">{perfil.nombre}</p>}
              {detalles.length > 0 && <p className="text-sm text-tinta-suave">{detalles.join(" · ")}</p>}
            </div>
            {esYo ? (
              <Link href="/cuenta" className="btn-secundario">Editar mi perfil</Link>
            ) : (
              <button onClick={alternarSeguir} disabled={ocupado} className={loSigo ? "btn-secundario" : "btn-primario"}>
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : loSigo ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {loSigo ? "Siguiendo" : "Seguir"}
              </button>
            )}
          </div>
          {perfil.bio && <p className="mt-3 text-sm">{perfil.bio}</p>}
          {!esYo && <div className="mt-2"><Reportar objetivo={{ tipo: "usuario", id: perfil.id }} /></div>}
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {[
              ["Publicaciones", pubs.length],
              ["Respuestas", stats.respuestas],
              ["Soluciones aceptadas", stats.soluciones],
              ["Seguidores", stats.seguidores],
              ["Siguiendo", stats.siguiendo],
            ].map(([k, v]) => {
              const clic = k === "Seguidores" ? () => verLista("seguidores") : k === "Siguiendo" ? () => verLista("siguiendo") : null;
              return clic ? (
                <button key={k as string} onClick={clic} className="text-left hover:text-acento-fuerte">
                  <dt className="text-xs text-tinta-suave underline-offset-2 hover:underline">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </button>
              ) : (
                <div key={k as string}>
                  <dt className="text-xs text-tinta-suave">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      {lista && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4" onClick={() => setLista(null)}>
          <div className="tarjeta w-full max-w-sm overflow-hidden shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-borde px-4 py-3">
              <p className="font-semibold">{lista.titulo}</p>
              <button onClick={() => setLista(null)} className="text-sm text-tinta-suave hover:text-tinta">Cerrar</button>
            </div>
            <ul className="max-h-96 overflow-y-auto">
              {lista.personas.length === 0 && <li className="px-4 py-6 text-center text-sm text-tinta-suave">Todavía no hay nadie aquí.</li>}
              {lista.personas.map((x) => (
                <li key={x.id}>
                  <Link href={`/perfil/${x.id}`} onClick={() => setLista(null)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-superficie-2">
                    <Avatar url={x.avatar_url} nombre={x.usuario} tam={34} />
                    <span>
                      <span className="block text-sm font-medium">{x.usuario}</span>
                      {x.rol && <span className="text-xs text-tinta-suave">{x.rol}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          Publicaciones
          {stats.soluciones > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-exito-suave px-2 py-0.5 text-xs font-medium text-exito">
              <CheckCircle2 className="h-3 w-3" /> Ha ayudado a resolver {stats.soluciones} {stats.soluciones === 1 ? "caso" : "casos"}
            </span>
          )}
        </h2>
        {pubs.length === 0 ? (
          <p className="tarjeta p-5 text-sm text-tinta-suave">Todavía no hay publicaciones con su usuario.</p>
        ) : (
          <div className="space-y-3">
            {pubs.map((p) => (
              <TarjetaPublicacion key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
