import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "MecaStudy",
  description: "Estudia las materias de Ingeniería Mecatrónica: teoría, fichas, problemas resueltos, experimentos en casa y simulacros de examen.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return children;
}
