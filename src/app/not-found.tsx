import Link from "next/link";
import { LogoIcono } from "@/components/Logo";

export default function NoEncontrada() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <LogoIcono tam={48} />
      <p className="mt-5 font-mono text-sm text-tinta-suave">Error 404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Esta caja está vacía</h1>
      <p className="mt-2 text-sm text-tinta-suave">La página que buscas no existe o se movió. Revisa la dirección o vuelve a empezar desde aquí:</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn-primario">Ir al inicio</Link>
        <Link href="/foro" className="btn-secundario">Ver el foro</Link>
        <Link href="/asistente" className="btn-secundario">Usar el asistente</Link>
      </div>
    </div>
  );
}
