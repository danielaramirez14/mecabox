import type { Metadata } from "next";
import { supabaseServidor } from "@/lib/supabase-servidor";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await supabaseServidor.from("perfiles").select("usuario").eq("id", id).maybeSingle();
  return { title: data?.usuario ? `Perfil de ${data.usuario}` : "Perfil" };
}
export default function L({ children }: { children: React.ReactNode }) {
  return children;
}
