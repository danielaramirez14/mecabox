import { geminiJSON, ErrorGemini, type Imagen } from "@/lib/gemini";
import { revisarLimite } from "@/lib/limite";
import { CONTEXTO_CUCSUR } from "@/lib/plan";

export type Modo = "teoria" | "fichas" | "problemas" | "experimento" | "examen" | "repaso";

const S = { type: "STRING" };
const ARR_S = { type: "ARRAY", items: S };
const PREGUNTAS = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: { pregunta: S, opciones: ARR_S, correcta: { type: "INTEGER" }, explicacion: S },
    required: ["pregunta", "opciones", "correcta", "explicacion"],
  },
};

const ESQUEMAS: Record<Modo, object> = {
  teoria: { type: "OBJECT", properties: { titulo: S, contenido: S }, required: ["titulo", "contenido"] },
  fichas: {
    type: "OBJECT",
    properties: { fichas: { type: "ARRAY", items: { type: "OBJECT", properties: { frente: S, reverso: S }, required: ["frente", "reverso"] } } },
    required: ["fichas"],
  },
  problemas: {
    type: "OBJECT",
    properties: {
      problemas: {
        type: "ARRAY",
        items: { type: "OBJECT", properties: { enunciado: S, solucion: S, respuesta: S }, required: ["enunciado", "solucion", "respuesta"] },
      },
    },
    required: ["problemas"],
  },
  experimento: {
    type: "OBJECT",
    properties: { titulo: S, objetivo: S, materiales: ARR_S, seguridad: ARR_S, pasos: ARR_S, que_observar: S, explicacion: S, en_cucsur: S },
    required: ["titulo", "objetivo", "materiales", "seguridad", "pasos", "que_observar", "explicacion", "en_cucsur"],
  },
  examen: { type: "OBJECT", properties: { preguntas: PREGUNTAS }, required: ["preguntas"] },
  repaso: { type: "OBJECT", properties: { contenido: S, preguntas: PREGUNTAS }, required: ["contenido", "preguntas"] },
};

const INSTRUCCIONES: Record<Modo, string> = {
  teoria:
    "Explica la teoría paso a paso: idea intuitiva, definiciones, fórmulas clave (LaTeX con $...$ o $$...$$), un ejemplo resuelto corto y errores comunes. Markdown con ### para secciones. 400–700 palabras.",
  fichas: "Genera 8 fichas de estudio (pregunta o concepto al frente, respuesta breve y precisa al reverso). Puedes usar LaTeX con $...$.",
  problemas:
    "Genera 3 problemas de dificultad creciente con datos numéricos realistas. Para cada uno: enunciado, solución paso a paso en Markdown (LaTeX con $...$) y la respuesta final corta.",
  experimento:
    "Diseña un experimento o ejercicio físico que un estudiante pueda hacer en casa con materiales baratos y comunes (o con un Arduino básico). Incluye medidas de seguridad. En 'en_cucsur' indica qué laboratorio o equipo del CUCostaSur serviría para profundizarlo, SOLO de la lista del contexto.",
  examen:
    "Genera un simulacro de examen de 6 preguntas de opción múltiple (4 opciones, 'correcta' es el índice 0–3). Mezcla conceptos y cálculo. Explicación breve de la respuesta correcta. Puedes usar LaTeX con $...$.",
  repaso:
    "El estudiante subió fotos de sus apuntes o material de clase. Lee el contenido, haz un resumen organizado en Markdown (### secciones, LaTeX con $...$), corrige errores evidentes señalándolos, y genera 4 preguntas de opción múltiple para repasar.",
};

export async function POST(req: Request) {
  const limite = await revisarLimite(req);
  if (!limite.ok) return Response.json({ error: limite.mensaje }, { status: 429 });

  const { materia, unidad, tema, modo, imagenes, temasUnidad, alcance = "tema", seleccion } = (await req.json()) as {
    materia: string;
    unidad?: string;
    tema: string;
    modo: Modo;
    imagenes?: Imagen[];
    temasUnidad?: string[];
    alcance?: "materia" | "unidad" | "tema" | "seleccion";
    seleccion?: { unidad: string; completa: boolean; temas: string[] }[];
  };
  if (!ESQUEMAS[modo]) return Response.json({ error: "Modo inválido" }, { status: 400 });
  if (modo === "repaso" && !imagenes?.length) return Response.json({ error: "Sube al menos una foto de tus apuntes." }, { status: 400 });

  const sistema = `Eres MecaStudy, tutor de Ingeniería Mecatrónica para estudiantes del CUCostaSur.
Escribe en español de México, claro y profesional, sin emojis ni frases de relleno.
Ajusta el contenido al programa oficial de la materia cuando se indique. Sé técnicamente correcto; si algo depende de supuestos, dilo.
Fórmulas: las que tengan fracciones, integrales, sumatorias, raíces o matrices escríbelas en bloque, en su propia línea con $$...$$. Dentro de una oración usa $...$ solo para símbolos o expresiones cortas (por ejemplo $V = IR$).
${CONTEXTO_CUCSUR}`;

  const enfoque =
    alcance === "seleccion" && seleccion?.length
      ? `Alcance: SELECCIÓN DEL ESTUDIANTE. Cubre únicamente esto:
${seleccion.map((s) => `- ${s.unidad}${s.completa ? " (unidad completa)" : `: ${s.temas.join("; ")}`}`).join("\n")}
Reparte el contenido de forma equilibrada entre lo seleccionado y no incluyas temas fuera de la lista.`
      : alcance === "materia"
      ? `Alcance: TODA LA MATERIA. Unidades del programa: ${temasUnidad?.join("; ")}.
Haz un repaso integral que recorra las unidades en orden, destacando las ideas y fórmulas más importantes de cada una (no profundices en un solo tema). Reparte preguntas, fichas o problemas entre varias unidades.`
      : alcance === "unidad"
        ? `Alcance: UNIDAD COMPLETA "${unidad}". Temas de la unidad: ${temasUnidad?.length ? temasUnidad.join("; ") : "(no detallados en el programa)"}.
Cubre la unidad de forma integrada, pasando por sus temas principales y cómo se relacionan.`
        : `Unidad: ${unidad ?? ""}
Tema: ${tema}
${temasUnidad?.length ? `Temas de esa unidad según el programa (contexto): ${temasUnidad.join("; ")}` : ""}`;

  const texto = `Materia: ${materia}
${enfoque}

Tarea: ${INSTRUCCIONES[modo]}`;

  try {
    const r = await geminiJSON<Record<string, unknown>>({
      sistema,
      texto,
      imagenes: (imagenes || []).slice(0, 4),
      esquema: ESQUEMAS[modo],
      temperatura: modo === "examen" || modo === "problemas" ? 0.5 : 0.4,
    });
    return Response.json(r);
  } catch (e) {
    const status = e instanceof ErrorGemini ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status });
  }
}
