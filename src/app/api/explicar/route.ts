import { geminiJSON, ErrorGemini } from "@/lib/gemini";
import { revisarLimite } from "@/lib/limite";
import { CONTEXTO_CUCSUR } from "@/lib/plan";

/* EXPLICACIÓN en lenguaje sencillo.
   modo "diagnostico": redacta lo que decidió el motor de reglas, sin cambiarlo.
   modo "libre": no hubo regla aplicable → respuesta generativa, marcada como tal en la interfaz. */

export async function POST(req: Request) {
  const limite = await revisarLimite(req);
  if (!limite.ok) return Response.json({ error: limite.mensaje }, { status: 429 });

  const { problema, modo, diagnosticos, razonamiento } = (await req.json()) as {
    problema: string;
    modo: "diagnostico" | "libre";
    diagnosticos?: { titulo: string; causa: string; solucion: string[]; certeza: number }[];
    razonamiento?: string;
  };

  const sistema =
    modo === "diagnostico"
      ? `Eres el módulo de explicación de un sistema experto de Mecatrónica para estudiantes del CUCostaSur.
El diagnóstico YA fue decidido por el motor de reglas. NO lo cambies, NO agregues otras causas como si fueran el diagnóstico.
Explica en español, claro y cercano pero profesional, sin emojis:
- Por qué ocurre (concepto técnico breve).
- Pasos concretos para resolverlo (basados en la solución dada).
- Cómo verificar que quedó resuelto.
Usa Markdown con encabezados cortos (###) y listas. Fórmulas en LaTeX: las que tengan fracciones o raíces en su propia línea con $$...$$; dentro del texto solo expresiones cortas con $...$. Máximo ~250 palabras.
No inventes datos sobre el CUCostaSur (frecuencia de fallas, equipos, prácticas). Menciona un laboratorio solo si es útil y está en la lista.
${CONTEXTO_CUCSUR}`
      : `Eres un asesor de Ingeniería Mecatrónica para estudiantes del CUCostaSur. La base de reglas no cubrió este caso.
Da una orientación útil en español, sin emojis: posibles causas ordenadas por probabilidad, cómo comprobar cada una y qué hacer.
Sé honesto si falta información y di qué datos ayudarían. Markdown con ### y listas. Máximo ~300 palabras.
${CONTEXTO_CUCSUR}`;

  const texto =
    modo === "diagnostico"
      ? `Problema del estudiante:\n"""${problema}"""\n\nDiagnóstico del motor de reglas:\n${JSON.stringify(diagnosticos)}\n\nRazonamiento:\n${razonamiento ?? ""}`
      : `Problema del estudiante:\n"""${problema}"""`;

  try {
    const r = await geminiJSON<{ explicacion: string; titulo: string }>({
      sistema: sistema + `\nAdemás, propone un título corto (máx. 80 caracteres) para publicar este caso en un foro, sin datos personales.`,
      texto,
      temperatura: 0.4,
      esquema: {
        type: "OBJECT",
        properties: { explicacion: { type: "STRING" }, titulo: { type: "STRING" } },
        required: ["explicacion", "titulo"],
      },
    });
    return Response.json(r);
  } catch (e) {
    const status = e instanceof ErrorGemini ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status });
  }
}
