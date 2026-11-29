import { geminiJSON, ErrorGemini, type Imagen } from "@/lib/gemini";
import { revisarLimite } from "@/lib/limite";
import { catalogoHechos } from "@/lib/experto/motor";
import { AREAS } from "@/lib/experto/tipos";

/* PERCEPCIÓN: Gemini lee el texto/fotos y extrae HECHOS del catálogo.
   No diagnostica: las decisiones las toma el motor de reglas. */

export async function POST(req: Request) {
  const limite = await revisarLimite(req);
  if (!limite.ok) return Response.json({ error: limite.mensaje }, { status: 429 });

  const { texto, area, imagenes } = (await req.json()) as { texto: string; area?: string; imagenes?: Imagen[] };
  if (!texto || texto.trim().length < 8) return Response.json({ error: "Describe tu problema con un poco más de detalle." }, { status: 400 });

  const sistema = `Eres el módulo de PERCEPCIÓN de un sistema experto de Ingeniería Mecatrónica.
Tu trabajo NO es resolver el problema. Solo debes:
1) Clasificar el área: ${AREAS.map((a) => `${a.id} (${a.descripcion})`).join(", ")}.
2) Extraer, del catálogo dado, únicamente los hechos que el usuario afirma o niega de forma clara (texto o fotos). No supongas.
   valor=true si el hecho ocurre, valor=false si el usuario dice explícitamente que no ocurre.
3) Escribir un resumen técnico de una línea y de 3 a 6 palabras clave en español para buscar casos parecidos.
4) Marcar fuera_de_tema=true si la consulta no tiene relación con ingeniería/mecatrónica.`;

  const prompt = `Catálogo de hechos (id, área, significado):
${JSON.stringify(catalogoHechos())}

${area ? `El usuario indicó el área: ${area}.` : ""}
Problema del usuario:
"""${texto.slice(0, 4000)}"""`;

  try {
    const r = await geminiJSON<{
      area: string;
      resumen: string;
      palabras_clave: string[];
      hechos: { id: string; valor: boolean }[];
      fuera_de_tema: boolean;
    }>({
      sistema,
      texto: prompt,
      imagenes: (imagenes || []).slice(0, 3),
      temperatura: 0.1,
      esquema: {
        type: "OBJECT",
        properties: {
          area: { type: "STRING", enum: AREAS.map((a) => a.id) },
          resumen: { type: "STRING" },
          palabras_clave: { type: "ARRAY", items: { type: "STRING" } },
          hechos: {
            type: "ARRAY",
            items: { type: "OBJECT", properties: { id: { type: "STRING" }, valor: { type: "BOOLEAN" } }, required: ["id", "valor"] },
          },
          fuera_de_tema: { type: "BOOLEAN" },
        },
        required: ["area", "resumen", "palabras_clave", "hechos", "fuera_de_tema"],
      },
    });
    const validos = new Set(catalogoHechos().map((h) => h.id));
    r.hechos = (r.hechos || []).filter((h) => validos.has(h.id));
    if (area && AREAS.some((a) => a.id === area)) r.area = area;
    return Response.json(r);
  } catch (e) {
    const status = e instanceof ErrorGemini ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status });
  }
}
