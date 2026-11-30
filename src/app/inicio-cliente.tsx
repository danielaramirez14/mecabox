"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { supabase, type Publicacion } from "@/lib/supabase";
import { TarjetaPublicacion } from "@/components/TarjetaPublicacion";

export function BuscadorInicio() {
  const [q, setQ] = useState("");
  const router = useRouter();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) {
          sessionStorage.setItem("mecabox:consulta", q.trim());
          router.push("/asistente");
        }
      }}
      className="mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="campo h-11 flex-1 text-base"
        placeholder="Ej. Mi Arduino se reinicia cuando arranca el servo"
      />
      <button className="btn-primario h-11 px-5">
        Analizar <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}

export function AvisoCuentaEliminada() {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVer(new URLSearchParams(window.location.search).get("cuenta") === "eliminada");
  }, []);
  if (!ver) return null;
  return (
    <div className="border-b border-borde bg-exito-suave px-4 py-3 text-center text-sm text-exito">
      Tu cuenta se eliminó correctamente. Gracias por haber formado parte de MecaBox.
    </div>
  );
}

export function RecientesInicio() {
  const [pubs, setPubs] = useState<Publicacion[] | null>(null);
  useEffect(() => {
    supabase
      .from("publicaciones_vista")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4)
      .then(({ data }) => setPubs((data as Publicacion[]) ?? []));
  }, []);

  if (pubs === null) return <div className="grid gap-3 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="tarjeta h-28 animate-pulse" />)}</div>;
  if (pubs.length === 0)
    return <p className="tarjeta p-6 text-sm text-tinta-suave">Aún no hay publicaciones. Sé la primera persona en compartir un problema resuelto.</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {pubs.map((p) => (
        <TarjetaPublicacion key={p.id} p={p} />
      ))}
    </div>
  );
}
