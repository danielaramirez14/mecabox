import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Foro de casos",
  description: "Problemas reales de mecatrónica y cómo se resolvieron: electrónica, control, mecánica, programación, robótica y automatización.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return children;
}
