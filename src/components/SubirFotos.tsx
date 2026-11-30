"use client";
import { useRef } from "react";
import { ImagePlus, X } from "lucide-react";

export interface Foto {
  mimeType: string;
  data: string; // base64 sin prefijo
  vista: string; // dataURL para mostrar
  archivo: Blob;
}

/** Reduce la imagen a máx. 1280 px y JPEG para no exceder límites de envío. */
async function reducir(file: File): Promise<Foto> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = mal;
    i.src = url;
  });
  const max = 1280;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  const vista = c.toDataURL("image/jpeg", 0.82);
  const archivo = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.82));
  return { mimeType: "image/jpeg", data: vista.split(",")[1], vista, archivo };
}

export function SubirFotos({ fotos, onChange, max = 3 }: { fotos: Foto[]; onChange: (f: Foto[]) => void; max?: number }) {
  const ref = useRef<HTMLInputElement>(null);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files || []).slice(0, max - fotos.length);
    const nuevas = await Promise.all(archivos.filter((f) => f.type.startsWith("image/")).map(reducir));
    onChange([...fotos, ...nuevas]);
    e.target.value = "";
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {fotos.map((f, i) => (
        <div key={i} className="relative h-16 w-16 overflow-hidden rounded-lg border border-borde">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.vista} alt={`Vista previa de la foto ${i + 1}`} className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(fotos.filter((_, j) => j !== i))}
            className="absolute right-0.5 top-0.5 rounded bg-tinta/70 p-0.5 text-white"
            aria-label="Quitar foto"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
      {fotos.length < max && (
        <button type="button" onClick={() => ref.current?.click()} className="btn-secundario h-16 px-3 text-tinta-suave">
          <ImagePlus className="h-4 w-4" />
          Agregar foto
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={elegir} />
    </div>
  );
}
