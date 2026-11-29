"use client";
import { createClient, type Session } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

/** fetch a nuestras rutas /api enviando el token si hay sesión (para límite de uso). */
export async function api<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  const res = await fetch(ruta, { method: "POST", headers, body: JSON.stringify(cuerpo) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Ocurrió un error. Intenta de nuevo.");
  return json as T;
}

export type { Session };

/** Sube imágenes (ya reducidas) al bucket "fotos" dentro de la carpeta del usuario y regresa sus URLs públicas. */
export async function subirImagenes(usuarioId: string, archivos: Blob[], prefijo = ""): Promise<string[]> {
  const urls: string[] = [];
  for (const a of archivos) {
    const ruta = `${usuarioId}/${prefijo}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage.from("fotos").upload(ruta, a, { contentType: "image/jpeg" });
    if (error) throw error;
    urls.push(supabase.storage.from("fotos").getPublicUrl(ruta).data.publicUrl);
  }
  return urls;
}

export interface Perfil {
  id: string;
  nombre: string;
  avatar_url: string | null;
  rol: string | null;
  institucion: string | null;
  carrera: string | null;
  semestre: number | null;
  bio: string | null;
}

export interface Publicacion {
  id: number;
  titulo: string;
  problema: string;
  solucion: string | null;
  area: string;
  materia: string | null;
  resuelto: boolean;
  anonimo: boolean;
  fotos: string[] | null;
  fotos_solucion: string[] | null;
  razonamiento: unknown;
  votos: number;
  created_at: string;
  autor_nombre: string | null;
  autor_id: string | null;
  autor_avatar: string | null;
  num_comentarios?: number;
}

export interface Comentario {
  id: number;
  publicacion_id: number;
  cuerpo: string;
  anonimo: boolean;
  es_solucion: boolean;
  fotos: string[] | null;
  created_at: string;
  autor_nombre: string | null;
  autor_id: string | null;
  autor_avatar: string | null;
  es_mio: boolean;
}
