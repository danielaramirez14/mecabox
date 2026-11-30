import { UserRound } from "lucide-react";

/** Foto de perfil o iniciales. Si es anónimo (sin nombre) muestra un ícono neutro. */
export function Avatar({ url, nombre, tam = 28 }: { url?: string | null; nombre?: string | null; tam?: number }) {
  const estilo = { width: tam, height: tam, fontSize: tam * 0.4 };
  if (url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" style={estilo} className="shrink-0 rounded-full border border-borde object-cover" />;
  if (!nombre)
    return (
      <span style={estilo} className="flex shrink-0 items-center justify-center rounded-full bg-superficie-2 text-tinta-suave">
        <UserRound style={{ width: tam * 0.55, height: tam * 0.55 }} />
      </span>
    );
  const iniciales = nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span style={estilo} className="flex shrink-0 items-center justify-center rounded-full bg-acento-suave font-semibold text-acento-fuerte">
      {iniciales}
    </span>
  );
}

export function GaleriaFotos({ urls, alto = "h-28" }: { urls?: string[] | null; alto?: string }) {
  if (!urls?.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {urls.map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noreferrer" aria-label={`Abrir foto ${i + 1} de ${urls.length} en tamaño completo`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={`Foto ${i + 1} adjunta`} className={`${alto} rounded-lg border border-borde object-cover transition-opacity hover:opacity-90`} />
        </a>
      ))}
    </div>
  );
}
