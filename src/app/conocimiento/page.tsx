import type { Metadata } from "next";
import { REGLAS, DIAGNOSTICOS, HECHOS, esDiagnostico, textoDe } from "@/lib/experto/base";
import { AREAS } from "@/lib/experto/tipos";

export const metadata: Metadata = { title: "Base de conocimiento" };

const COMPONENTES = [
  { t: "Base de conocimiento", d: `${REGLAS.length} reglas SI–ENTONCES, ${HECHOS.length} hechos y ${DIAGNOSTICOS.length} diagnósticos, escritos de forma explícita y revisable.` },
  { t: "Memoria de trabajo", d: "Hechos de la consulta actual: percibidos por la IA (certeza 0.8), confirmados por el usuario (1.0) o deducidos por reglas." },
  { t: "Motor de inferencia", d: "Encadenamiento hacia adelante con ciclo reconocer–actuar. Si faltan hechos, pregunta al usuario el que más acerca a una conclusión." },
  { t: "Módulo de explicación", d: "Muestra qué reglas se activaron, en qué orden, con qué certeza y por qué hace cada pregunta." },
  { t: "Interfaz en lenguaje natural", d: "Gemini entiende el texto y las fotos y los traduce a hechos del catálogo. No decide el diagnóstico." },
  { t: "Base de casos (CBR)", d: "El foro guarda problemas resueltos y se consulta antes de razonar: el sistema aprende de su comunidad." },
];

export default function Conocimiento() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Base de conocimiento</h1>
      <p className="mt-1 max-w-3xl text-tinta-suave">
        Arquitectura del sistema experto de MecaBox y todas sus reglas. <strong className="text-tinta">La IA percibe, el sistema experto decide.</strong>
      </p>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COMPONENTES.map((c) => (
          <div key={c.t} className="tarjeta p-4">
            <h2 className="font-medium">{c.t}</h2>
            <p className="mt-1 text-sm text-tinta-suave">{c.d}</p>
          </div>
        ))}
      </section>

      <section className="tarjeta mt-6 p-5 text-sm">
        <h2 className="font-medium">Factores de certeza</h2>
        <p className="mt-1 text-tinta-suave">
          Cada regla tiene un factor de certeza (FC). Al dispararse: <span className="font-mono text-tinta">certeza = FC × mín(certezas de las premisas)</span>.
          Si dos reglas llegan a la misma conclusión se combinan: <span className="font-mono text-tinta">c = c₁ + c₂(1 − c₁)</span>.
          Ante varias reglas aplicables se elige la más específica (más premisas).
        </p>
      </section>

      <nav className="sticky top-14 z-10 -mx-4 mt-8 flex gap-1 overflow-x-auto border-b border-borde bg-fondo/95 px-4 py-2 text-sm backdrop-blur">
        {AREAS.map((a) => (
          <a key={a.id} href={`#${a.id}`} className="whitespace-nowrap rounded-md px-3 py-1.5 text-tinta-suave hover:bg-superficie hover:text-tinta">
            {a.nombre} <span className="text-xs">({REGLAS.filter((r) => r.area === a.id).length})</span>
          </a>
        ))}
      </nav>

      {AREAS.map((a) => (
        <section key={a.id} id={a.id} className="scroll-mt-28 pt-8">
          <h2 className="text-lg font-semibold">{a.nombre}</h2>
          <p className="text-sm text-tinta-suave">{a.descripcion}</p>
          <div className="mt-4 space-y-2">
            {REGLAS.filter((r) => r.area === a.id).map((r) => (
              <div key={r.id} className="tarjeta grid gap-2 p-4 text-sm sm:grid-cols-[3.5rem_minmax(0,1fr)_4rem]">
                <span className="font-mono font-semibold text-acento-fuerte">{r.id}</span>
                <div>
                  <p>
                    <span className="font-semibold">SI </span>
                    {r.si.map((c, i) => (
                      <span key={c.hecho}>
                        {i > 0 && <span className="font-semibold"> Y </span>}
                        {!c.valor && "NO "}
                        {textoDe(c.hecho)}
                      </span>
                    ))}
                  </p>
                  <p className="mt-0.5">
                    <span className="font-semibold">ENTONCES </span>
                    <span className={esDiagnostico(r.entonces) ? "font-medium text-exito" : ""}>
                      {esDiagnostico(r.entonces) ? "Diagnóstico: " : ""}
                      {textoDe(r.entonces)}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-tinta-suave">{r.porque}</p>
                </div>
                <span className="font-mono text-xs text-tinta-suave sm:text-right">FC {r.fc}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
