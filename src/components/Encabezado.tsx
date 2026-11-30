"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { useSesion } from "./useSesion";

const ENLACES = [
  { href: "/asistente", texto: "Asistente" },
  { href: "/foro", texto: "Foro" },
  { href: "/estudio", texto: "MecaStudy" },
  { href: "/conocimiento", texto: "Base de conocimiento" },
  { href: "/cucsur", texto: "CUCSur" },
];

export function Encabezado() {
  const ruta = usePathname();
  const { usuario, nombre, perfil } = useSesion();
  const [abierto, setAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-borde bg-superficie/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link href="/" onClick={() => setAbierto(false)}>
          <Logo />
        </Link>
        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {ENLACES.map((e) => {
            const activo = ruta.startsWith(e.href);
            return (
              <Link
                key={e.href}
                href={e.href}
                className={`relative rounded-md px-3 py-1.5 text-sm transition-colors ${
                  activo ? "font-medium text-tinta" : "text-tinta-suave hover:text-tinta"
                }`}
              >
                {e.texto}
                {activo && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded bg-acento" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto hidden md:block">
          {usuario ? (
            <Link href="/cuenta" className="btn-secundario py-1.5 pl-1.5">
              <Avatar url={perfil?.avatar_url} nombre={nombre} tam={24} />
              {nombre ?? "Mi cuenta"}
            </Link>
          ) : (
            <Link href="/cuenta" className="btn-primario">
              Iniciar sesión
            </Link>
          )}
        </div>
        <button className="ml-auto md:hidden" onClick={() => setAbierto(!abierto)} aria-label="Menú">
          {abierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {abierto && (
        <nav className="border-t border-borde bg-superficie px-4 py-2 md:hidden">
          {[...ENLACES, { href: "/cuenta", texto: usuario ? "Mi cuenta" : "Iniciar sesión" }].map((e) => (
            <Link
              key={e.href}
              href={e.href}
              onClick={() => setAbierto(false)}
              className={`block rounded-md px-2 py-2 text-sm ${ruta.startsWith(e.href) ? "font-medium text-acento-fuerte" : "text-tinta"}`}
            >
              {e.texto}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
