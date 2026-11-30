import type { Metadata } from "next";
import { supabaseServidor } from "@/lib/supabase-servidor";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await supabaseServidor.from("publicaciones_vista").select("titulo, problema").eq("id", Number(id)).maybeSingle();
  if (!data) return { title: "Publicación" };
  const descripcion = String(data.problema).replace(/\s+/g, " ").slice(0, 155);
  return { title: data.titulo, description: descripcion, openGraph: { title: data.titulo, description: descripcion } };
}
export default function L({ children }: { children: React.ReactNode }) {
  return children;
}
