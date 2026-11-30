/* eslint-disable @next/next/no-img-element */

/** Cajita naranja (ícono de MecaBox). */
export function LogoIcono({ tam = 28 }: { tam?: number }) {
  return (
    <svg viewBox="0 0 32 32" style={{ width: tam, height: tam }} className="shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="var(--acento)" />
      <path d="M8 12.5 16 8.5l8 4v8.5l-8 4-8-4z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 12.5 16 16.5l8-4M16 16.5v8.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/** Cajita + logo de MecaBox (diseñado por Daniela en Canva). Archivo: public/logo-mecabox.png */
export function Logo({ alto = 24 }: { alto?: number }) {
  return (
    <span className="flex items-center gap-2">
      <LogoIcono tam={alto + 4} />
      <img src="/logo-mecabox.png" alt="MecaBox" style={{ height: alto, width: "auto" }} className="block" />
    </span>
  );
}
