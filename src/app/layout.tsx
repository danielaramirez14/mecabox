import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Encabezado } from "@/components/Encabezado";
import { Recorrido } from "@/components/Recorrido";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPCION =
  "Hecho por y para la comunidad mecatrónica: asistente con sistema experto, foro de problemas resueltos y estudio guiado para Ingeniería Mecatrónica.";

export const metadata: Metadata = {
  metadataBase: new URL("https://mecabox-lab.vercel.app"),
  title: { default: "MecaBox — Abre la caja, encuentra la solución", template: "%s · MecaBox" },
  description: DESCRIPCION,
  openGraph: {
    title: "MecaBox — Abre la caja, encuentra la solución",
    description: DESCRIPCION,
    url: "https://mecabox-lab.vercel.app",
    siteName: "MecaBox",
    locale: "es_MX",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "MecaBox — Abre la caja, encuentra la solución", description: DESCRIPCION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Encabezado />
        <Recorrido />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-borde bg-superficie">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-tinta-suave sm:flex-row sm:justify-between">
            <span>MecaBox · Proyecto estudiantil independiente. No es un sitio oficial del CUCostaSur ni de la Universidad de Guadalajara.</span>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <a href="/sugerencias" className="hover:text-tinta">Enviar comentarios</a>
              <a href="/privacidad" className="hover:text-tinta">Privacidad</a>
              <a href="/terminos" className="hover:text-tinta">Términos</a>
              <span>Proyecto final de Sistemas Expertos · 2026</span>
            </span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
