"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { supabase, type Publicacion } from "@/lib/supabase";
import { AREAS } from "@/lib/experto/tipos";
import { TarjetaPublicacion } from "@/components/TarjetaPublicacion";
import { useSesion } from "@/components/useSesion";

export default function Foro() {
  const [q, setQ] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [area, setArea] = useState("");
  const [solo, setSolo] = useState<"todas" | "resueltas" | "abiertas" | "sinresponder">("todas");
  const [orden, setOrden] = useState<"recientes" | "votos">("recientes");
  const [pubs, setPubs] = useState<Publicacion[] | null>(null);
  const [deQuienSigo, setDeQuienSigo] = useState(false);
  const { usuario } = useSesion();

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setPubs(null);
      let data: Publicacion[] | null;
      let seguidos: string[] | null = null;
      if (deQuienSigo && usuario) {
        const { data: s } = await supabase.from("seguidores").select("seguido_id").eq("seguidor_id", usuario.id);
        seguidos = (s ?? []).map((x) => x.seguido_id as string);
        if (!seguidos.length) {
          if (!cancelado) setPubs([]);
          return;
        }
      }
      if (busqueda) {
        const palabras = busqueda.trim().split(/\s+/).join(" or ");
        const r = await supabase.rpc("buscar_casos", { consulta: palabras, area_filtro: area || null, limite: 50 });
        data = r.data as Publicacion[] | null;
        if (solo !== "todas") data = (data ?? []).filter((p) => (solo === "sinresponder" ? !p.resuelto && !p.num_comentarios : p.resuelto === (solo === "resueltas")));
        if (seguidos) data = (data ?? []).filter((p) => p.autor_id && seguidos!.includes(p.autor_id));
      } else {
        let query = supabase.from("publicaciones_vista").select("*").limit(60);
        if (area) query = query.eq("area", area);
        if (seguidos) query = query.in("autor_id", seguidos);
        if (solo === "sinresponder") query = query.eq("resuelto", false).eq("num_comentarios", 0);
        else if (solo !== "todas") query = query.eq("resuelto", solo === "resueltas");
        query = orden === "votos" ? query.order("votos", { ascending: false }) : query.order("created_at", { ascending: false });
        data = (await query).data as Publicacion[] | null;
      }
      if (!cancelado) setPubs(data ?? []);
    })();
    return () => {
      cancelado = true;
    };
  }, [busqueda, area, solo, orden, deQuienSigo, usuario]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Foro de casos</h1>
          <p className="mt-1 text-tinta-suave">Problemas reales de la carrera y cómo se resolvieron. También es la base de casos del sistema experto.</p>
        </div>
        <Link href="/foro/nueva" className="btn-primario">
          <Plus className="h-4 w-4" /> Preguntar o publicar
        </Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusqueda(q);
        }}
        className="mt-6 flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-tinta-suave" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="campo pl-9" placeholder="Buscar: servo, puerto COM, PID, cilindro…" />
        </div>
        <button className="btn-secundario">Buscar</button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <button onClick={() => setArea("")} className={chip(area === "")}>Todas las áreas</button>
        {AREAS.map((a) => (
          <button key={a.id} onClick={() => setArea(a.id)} className={chip(area === a.id)}>
            {a.nombre}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <select value={solo} onChange={(e) => setSolo(e.target.value as typeof solo)} className="campo w-auto py-1.5">
          <option value="todas">Todas</option>
          <option value="resueltas">Resueltas</option>
          <option value="abiertas">Sin resolver</option>
          <option value="sinresponder">Sin responder (ayuda a alguien)</option>
        </select>
        {usuario && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={deQuienSigo} onChange={(e) => setDeQuienSigo(e.target.checked)} className="accent-[var(--acento)]" />
            Solo de personas que sigo
          </label>
        )}
        {!busqueda && (
          <select value={orden} onChange={(e) => setOrden(e.target.value as typeof orden)} className="campo w-auto py-1.5">
            <option value="recientes">Más recientes</option>
            <option value="votos">Más útiles</option>
          </select>
        )}
        {busqueda && (
          <button onClick={() => { setBusqueda(""); setQ(""); }} className="btn-texto">
            Quitar búsqueda “{busqueda}”
          </button>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {pubs === null ? (
          [0, 1, 2].map((i) => <div key={i} className="tarjeta h-24 animate-pulse" />)
        ) : pubs.length === 0 ? (
          <div className="tarjeta p-8 text-center text-sm text-tinta-suave">
            No hay publicaciones con esos filtros.{" "}
            <Link href="/asistente" className="font-medium text-acento-fuerte hover:underline">Pregúntale al asistente</Link>
          </div>
        ) : (
          pubs.map((p) => <TarjetaPublicacion key={p.id} p={p} />)
        )}
      </div>
    </div>
  );
}

const chip = (activo: boolean) =>
  `rounded-full border px-3 py-1 transition-colors ${activo ? "border-acento bg-acento-suave text-acento-fuerte" : "border-borde bg-superficie text-tinta-suave hover:text-tinta"}`;
