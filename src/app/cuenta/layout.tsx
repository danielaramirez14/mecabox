import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Inicia sesión o crea tu cuenta en MecaBox para publicar, responder y guardar tu progreso de estudio.",
  robots: { index: false, follow: true },
};
export default function L({ children }: { children: React.ReactNode }) {
  return children;
}
