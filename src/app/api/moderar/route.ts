import { geminiJSON, type Imagen } from "@/lib/gemini";
import { revisarLimite } from "@/lib/limite";

/* Revisión de contenido antes de publicar (texto y fotos).
   Si la IA falla, se permite (la base de datos tiene además un filtro de palabras). */

export async function POST(req: Request) {
  const limite = await revisarLimite(req);
  if (!limite.ok) return Response.json({ permitido: true });

  const { texto, imagenes } = (await req.json()) as { texto?: string; imagenes?: Imagen[] };
  if (!texto?.trim() && !imagenes?.length) return Response.json({ permitido: true });

  try {
    const r = await geminiJSON<{ permitido: boolean; motivo: string }>({
      sistema: `Eres el moderador de un foro académico de Ingeniería Mecatrónica usado por estudiantes y profesores.
Marca permitido=false SOLO si el contenido incluye:
- groserías, insultos o burlas hacia personas (también disfrazados con símbolos o abreviaturas);
- contenido sexual, desnudos o vulgaridades;
- acoso, amenazas, discriminación o discurso de odio;
- datos personales de alguien (teléfonos, direcciones, matrículas, correos, nombres completos de terceros exhibidos);
- spam o publicidad sin relación con la ingeniería.
Permite términos técnicos, frustración normal ("no me sale", "ya me desesperé"), preguntas sencillas y fotos de circuitos, pantallas, apuntes o equipo.
Si no se permite, escribe en "motivo" una frase breve y respetuosa en español explicando qué cambiar, sin repetir las palabras ofensivas.`,
      texto: `Contenido a revisar:\n"""${(texto ?? "").slice(0, 6000)}"""`,
      imagenes: (imagenes ?? []).slice(0, 4),
      temperatura: 0,
      esquema: {
        type: "OBJECT",
        properties: { permitido: { type: "BOOLEAN" }, motivo: { type: "STRING" } },
        required: ["permitido", "motivo"],
      },
    });
    return Response.json({ permitido: r.permitido !== false, motivo: r.motivo });
  } catch {
    return Response.json({ permitido: true });
  }
}
