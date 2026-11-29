import { HECHOS, REGLAS, esDiagnostico, hechoPorId } from "./base";
import type { Area, Condicion, Memoria, PasoTraza, Regla } from "./tipos";

/* =====================================================================
   MOTOR DE INFERENCIA — encadenamiento hacia adelante
   - Ciclo reconocer–actuar: en cada ciclo se arma el conjunto conflicto
     (reglas cuyas premisas se cumplen) y se dispara UNA regla.
   - Resolución de conflictos: especificidad (más premisas primero),
     luego orden en la base.
   - Factores de certeza (estilo MYCIN):
       certeza(conclusión) = FC(regla) × min(certeza de premisas)
       si ya existía:  c = c1 + c2·(1 − c1)
   ===================================================================== */

const UMBRAL = 0.2;

type Estado = "cumple" | "falla" | "desconocida";

export function evaluar(c: Condicion, mem: Memoria): Estado {
  const v = mem[c.hecho];
  if (!v) return "desconocida";
  if (v.valor === c.valor && v.certeza >= UMBRAL) return "cumple";
  if (v.valor !== c.valor) return "falla";
  return "desconocida";
}

export function reglasDe(area: Area): Regla[] {
  return REGLAS.filter((r) => r.area === area);
}

export interface ResultadoInferencia {
  memoria: Memoria;
  traza: PasoTraza[];
  disparadas: string[];
}

export function inferir(
  area: Area,
  memoriaInicial: Memoria,
  trazaPrevia: PasoTraza[] = [],
  disparadasPrevias: string[] = []
): ResultadoInferencia {
  const memoria: Memoria = { ...memoriaInicial };
  const traza = [...trazaPrevia];
  const disparadas = new Set(disparadasPrevias);
  const reglas = reglasDe(area);

  for (let ciclo = 0; ciclo < 100; ciclo++) {
    const conflicto = reglas
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => !disparadas.has(r.id) && r.si.every((c) => evaluar(c, memoria) === "cumple"))
      .sort((a, b) => b.r.si.length - a.r.si.length || a.i - b.i);

    if (conflicto.length === 0) break;
    const regla = conflicto[0].r;

    const premisas = regla.si.map((c) => {
      const v = memoria[c.hecho];
      return { hecho: c.hecho, valor: c.valor, certeza: v.certeza, fuente: v.fuente };
    });
    const minimo = Math.min(...premisas.map((p) => p.certeza));
    let certeza = regla.fc * minimo;
    const previo = memoria[regla.entonces];
    if (previo && previo.valor) certeza = previo.certeza + certeza * (1 - previo.certeza);
    certeza = Math.round(certeza * 100) / 100;

    memoria[regla.entonces] = { valor: true, certeza, fuente: "regla", regla: regla.id };
    disparadas.add(regla.id);
    traza.push({ orden: traza.length + 1, regla: regla.id, premisas, conclusion: regla.entonces, certeza });
  }

  return { memoria, traza, disparadas: [...disparadas] };
}

/** Hechos preguntables que faltan para poder disparar una regla (expande hechos intermedios). */
function faltantes(regla: Regla, mem: Memoria, ignorados: Set<string>, prof = 0): string[] | null {
  const res: string[] = [];
  for (const c of regla.si) {
    const e = evaluar(c, mem);
    if (e === "falla") return null;
    if (e === "cumple") continue;
    if (ignorados.has(c.hecho)) return null;
    const h = hechoPorId(c.hecho);
    if (h?.pregunta) {
      res.push(c.hecho);
    } else {
      if (prof > 2) return null;
      // Hecho intermedio: buscar reglas que lo concluyan
      const productoras = REGLAS.filter((r) => r.entonces === c.hecho);
      let mejor: string[] | null = null;
      for (const p of productoras) {
        const f = faltantes(p, mem, ignorados, prof + 1);
        if (f && (!mejor || f.length < mejor.length)) mejor = f;
      }
      if (!mejor) return null;
      res.push(...mejor);
    }
  }
  return res;
}

function satisfechas(regla: Regla, mem: Memoria, prof = 0): number {
  let n = 0;
  for (const c of regla.si) {
    if (evaluar(c, mem) === "cumple") n++;
    else if (prof < 2 && !hechoPorId(c.hecho)?.pregunta) {
      n += Math.max(0, ...REGLAS.filter((r) => r.entonces === c.hecho).map((r) => satisfechas(r, mem, prof + 1)));
    }
  }
  return n;
}

export interface Pregunta {
  hecho: string;
  pregunta: string;
  regla: Regla; // regla que se intenta probar (para explicar "¿por qué pregunta esto?")
}

export function siguientePregunta(
  area: Area,
  mem: Memoria,
  ignorados: Set<string>,
  disparadas: string[]
): Pregunta | null {
  const hayHechosDelArea = HECHOS.some((h) => h.area === area && mem[h.id]);
  const candidatas = reglasDe(area)
    .map((r, i) => ({ r, i, f: disparadas.includes(r.id) || mem[r.entonces] ? null : faltantes(r, mem, ignorados), s: satisfechas(r, mem) }))
    .filter((x) => x.f && x.f.length > 0 && (x.s > 0 || !hayHechosDelArea))
    // Preferir reglas que llevan a diagnóstico, con más premisas ya satisfechas y menos preguntas pendientes
    .sort((a, b) => b.s - a.s || (a.s === 0 ? a.i - b.i : a.f!.length - b.f!.length) || a.i - b.i);

  const top = candidatas[0];
  if (!top) return null;
  const hecho = top.f![0];
  return { hecho, pregunta: hechoPorId(hecho)!.pregunta!, regla: top.r };
}

export function diagnosticosDe(mem: Memoria) {
  return Object.entries(mem)
    .filter(([id, v]) => esDiagnostico(id) && v.valor)
    .map(([id, v]) => ({ id, certeza: v.certeza }))
    .sort((a, b) => b.certeza - a.certeza);
}

/** Lista compacta de hechos preguntables para que Gemini extraiga del texto. */
export function catalogoHechos() {
  return HECHOS.filter((h) => h.pregunta).map((h) => ({ id: h.id, area: h.area, significa: h.texto }));
}
