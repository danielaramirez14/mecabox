import "server-only";

/* Llamadas a Gemini SOLO desde el servidor.
   La clave (formato AQ.) va en el header x-goog-api-key al endpoint nativo. */

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
// Modelos "lite": responden en 1–2 s. Si uno falla o está saturado, se prueba el siguiente.
const MODELOS = [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];

export interface Imagen {
  mimeType: string;
  data: string; // base64 sin prefijo
}

interface Opciones {
  sistema: string;
  texto: string;
  imagenes?: Imagen[];
  esquema?: object; // responseSchema → respuesta JSON
  temperatura?: number;
}

export class ErrorGemini extends Error {
  constructor(msg: string, public status = 500) {
    super(msg);
  }
}

export async function gemini({ sistema, texto, imagenes = [], esquema, temperatura = 0.4 }: Opciones): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new ErrorGemini("Falta GEMINI_API_KEY en el servidor.");

  const body = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [
      {
        role: "user",
        parts: [{ text: texto }, ...imagenes.map((i) => ({ inlineData: { mimeType: i.mimeType, data: i.data } }))],
      },
    ],
    generationConfig: {
      temperature: temperatura,
      ...(esquema ? { responseMimeType: "application/json", responseSchema: esquema } : {}),
    },
  };

  let ultimoError = "";
  for (const modelo of [...new Set(MODELOS)]) {
    try {
      const res = await fetch(`${BASE}/${modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      });
      if (res.status === 429 || res.status === 404 || res.status >= 500) {
        ultimoError = `${modelo}: ${res.status}`;
        continue; // probar el siguiente modelo
      }
      const json = await res.json();
      if (!res.ok) throw new ErrorGemini(json?.error?.message || `Error ${res.status}`, res.status);
      const out = (json.candidates?.[0]?.content?.parts ?? [])
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!out) throw new ErrorGemini("La IA no devolvió respuesta (posible bloqueo de contenido).", 502);
      return out;
    } catch (e) {
      if (e instanceof ErrorGemini) throw e;
      ultimoError = String(e);
    }
  }
  throw new ErrorGemini(`El servicio de IA está saturado. Intenta en un minuto. (${ultimoError})`, 503);
}

/** Protege comandos LaTeX dentro del JSON: "\times", "\frac", "\beta", "\rho", "\vec"…
 *  sin esto, JSON.parse convierte \t, \f, \b, \r en caracteres de control y rompe las fórmulas. */
function protegerLatex(json: string) {
  return json
    .replace(/(?<!\\)\\([tfbr])(?=[a-zA-Z]{2,})/g, "\\\\$1")
    .replace(/(?<!\\)\\n(?=(eq|u\b|abla|ot|ewline|e\b|exists|i\b|leq|geq))/g, "\\\\n")
    .replace(/(?<!\\)\\u(?![0-9a-fA-F]{4})/g, "\\\\u")
    .replace(/(?<!\\)\\(?!["\\/bfnrtu])/g, "\\\\");
}

export async function geminiJSON<T>(op: Opciones): Promise<T> {
  const txt = protegerLatex(await gemini(op));
  try {
    return JSON.parse(txt) as T;
  } catch {
    const m = txt.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]) as T;
    throw new ErrorGemini("Respuesta de IA con formato inválido.", 502);
  }
}
