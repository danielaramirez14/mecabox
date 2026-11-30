import type { MetadataRoute } from "next";
import { supabaseServidor } from "@/lib/supabase-servidor";

const SITIO = "https://mecabox-lab.vercel.app";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas = ["", "/asistente", "/foro", "/estudio", "/conocimiento", "/cucsur", "/sugerencias", "/privacidad", "/terminos"].map((r) => ({
    url: `${SITIO}${r}`,
    changeFrequency: "weekly" as const,
    priority: r === "" ? 1 : 0.7,
  }));
  const { data } = await supabaseServidor.from("publicaciones_vista").select("id, created_at").order("created_at", { ascending: false }).limit(1000);
  const casos = (data ?? []).map((p) => ({ url: `${SITIO}/foro/${p.id}`, lastModified: new Date(p.created_at), changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...fijas, ...casos];
}
