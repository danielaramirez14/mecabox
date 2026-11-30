import Link from "next/link";
import { CheckCircle2, MessageSquare, ThumbsUp } from "lucide-react";
import type { Publicacion } from "@/lib/supabase";
import { nombreArea } from "@/lib/experto/tipos";
import { Avatar } from "./Avatar";

export function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

export function TarjetaPublicacion({ p, compacta = false, mostrarAnonima = false }: { p: Publicacion; compacta?: boolean; mostrarAnonima?: boolean }) {
  return (
    <Link href={`/foro/${p.id}`} className="tarjeta block p-4 transition-colors hover:border-acento/50">
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        {mostrarAnonima && p.anonimo && (
          <span className="inline-flex items-center rounded-md bg-tinta px-2 py-0.5 text-xs font-medium text-white">Anónima</span>
        )}
        <span className="etiqueta">{nombreArea(p.area)}</span>
        {p.materia && <span className="etiqueta">{p.materia}</span>}
        {p.resuelto && (
          <span className="inline-flex items-center gap-1 rounded-md bg-exito-suave px-2 py-0.5 text-xs font-medium text-exito">
            <CheckCircle2 className="h-3 w-3" /> Resuelto
          </span>
        )}
      </div>
      <h3 className="font-medium leading-snug text-tinta">{p.titulo}</h3>
      {!compacta && <p className="mt-1 line-clamp-2 text-sm text-tinta-suave">{p.problema}</p>}
      <div className="mt-2 flex items-center gap-4 text-xs text-tinta-suave">
        <span className="flex items-center gap-1.5">
          <Avatar url={p.autor_avatar} nombre={p.autor_nombre} tam={18} />
          {p.autor_nombre ?? "Anónimo"}
        </span>
        <span>{fecha(p.created_at)}</span>
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3 w-3" /> {p.votos}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3 w-3" /> {p.num_comentarios ?? 0}
        </span>
      </div>
    </Link>
  );
}
