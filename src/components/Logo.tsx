export function LogoIcono({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="var(--acento)" />
      {/* caja con engrane estilizado */}
      <path d="M8 12.5 16 8.5l8 4v8.5l-8 4-8-4z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 12.5 16 16.5l8-4M16 16.5v8.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoIcono />
      <span className="text-[1.1rem] font-semibold tracking-tight text-tinta">
        Meca<span className="text-acento">Box</span>
      </span>
    </span>
  );
}
