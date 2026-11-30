"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageSquare, ThumbsUp } from "lucide-react";
import type { Publicacion } from "@/lib/supabase";
import { nombreArea } from "@/lib/experto/tipos";
import { Avatar } from "./Avatar";

export function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

/** Nombre del autor; si no es anónimo, lleva a su perfil público. */
export function Autor({ id, nombre, avatar, tam = 18, dentroDeEnlace = false }: { id: string | null; nombre: string | null; avatar: string | null; tam?: number; dentroDeEnlace?: boolean }) {
  const router = useRouter();
  const contenido = (
    <>
      <Avatar url={avatar} nombre={nombre} tam={tam} />
      {nombre ?? "Anónimo"}
    </>
  );
  if (!id) return <span className="flex items-center gap-1.5">{contenido}</span>;
  if (dentroDeEnlace)
    return (
      <span
        role="link"
        tabIndex={0}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          router.push(`/perfil/${id}`);
        }}
        className="flex cursor-pointer items-center gap-1.5 hover:text-acento-fuerte hover:underline"
      >
        {contenido}
      </span>
    );
  return (
    <Link href={`/perfil/${id}`} className="flex items-center gap-1.5 hover:text-acento-fuerte hover:underline">
      {contenido}
    </Link>
  );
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
        <Autor id={p.autor_id} nombre={p.autor_nombre} avatar={p.autor_avatar} dentroDeEnlace />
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
