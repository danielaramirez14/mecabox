"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2, UserCheck, UserPlus } from "lucide-react";
import { supabase, type Perfil, type Publicacion } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { Avatar } from "@/components/Avatar";
import { TarjetaPublicacion } from "@/components/TarjetaPublicacion";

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

  const cargar = useCallback(async () => {
    const [p, pu, re, so, sg, si] = await Promise.all([
      supabase.from("perfiles").select("id, nombre, avatar_url, rol, institucion, carrera, semestre, bio").eq("id", id).maybeSingle(),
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
        <Avatar url={perfil.avatar_url} nombre={perfil.nombre} tam={88} />
        <div className="flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{perfil.nombre}</h1>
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
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {[
              ["Publicaciones", pubs.length],
              ["Respuestas", stats.respuestas],
              ["Soluciones aceptadas", stats.soluciones],
              ["Seguidores", stats.seguidores],
              ["Siguiendo", stats.siguiendo],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt className="text-xs text-tinta-suave">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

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
          <p className="tarjeta p-5 text-sm text-tinta-suave">Todavía no hay publicaciones con su nombre.</p>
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
