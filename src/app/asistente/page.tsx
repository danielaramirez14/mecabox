import type { Metadata } from "next";
import { Asistente } from "./Asistente";

export const metadata: Metadata = { title: "Asistente experto" };

export default function Pagina() {
  return <Asistente />;
}
