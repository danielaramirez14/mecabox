import Link from "next/link";
import { ArrowRight, BookOpen, Cpu, MessagesSquare, Network } from "lucide-react";
import { AvisoCuentaEliminada, BuscadorInicio, RecientesInicio } from "./inicio-cliente";
import { REGLAS, DIAGNOSTICOS } from "@/lib/experto/base";
import { MATERIAS } from "@/lib/plan";

const PASOS = [
  { n: "1", t: "Percepción", d: "La IA lee tu texto y tus fotos y extrae hechos concretos.", quien: "IA" },
  { n: "2", t: "Casos previos", d: "Busca en el foro problemas parecidos que ya se resolvieron.", quien: "Foro" },
  { n: "3", t: "Inferencia", d: "El motor aplica reglas SI–ENTONCES y te pregunta lo que falta.", quien: "Sistema experto" },
  { n: "4", t: "Explicación", d: "Te muestra qué reglas se activaron, en qué orden y por qué.", quien: "Sistema experto" },
];

export default function Inicio() {
  const conTemario = MATERIAS.filter((m) => m.unidades.length).length;
  return (
    <div>
      <AvisoCuentaEliminada />
      <section className="border-b border-borde bg-superficie">
        <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
          <p className="titulo-seccion mb-3 text-acento-fuerte">Para la comunidad de Ingeniería Mecatrónica</p>
          <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight md:text-[2.6rem]">
            Abre la caja, encuentra la solución.
          </h1>
          <p className="mt-4 max-w-2xl text-tinta-suave md:text-lg">
            Hecho por y para la comunidad mecatrónica. Describe tu problema: MecaBox busca si alguien ya lo resolvió, razona con reglas de expertos y te explica la
            solución paso a paso.
          </p>
          <BuscadorInicio />
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-tinta-suave">
            <span>
              <strong className="text-tinta">{REGLAS.length}</strong> reglas en la base de conocimiento
            </span>
            <span>
              <strong className="text-tinta">{DIAGNOSTICOS.length}</strong> diagnósticos posibles
            </span>
            <span>
              <strong className="text-tinta">{conTemario}</strong> materias con programa oficial
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-3">
        {[
          { href: "/asistente", icono: Cpu, t: "Asistente experto", d: "Diagnóstico con reglas y razonamiento visible. Electrónica, control, mecánica, programación, robótica y automatización." },
          { href: "/foro", icono: MessagesSquare, t: "Foro de casos", d: "Problemas reales resueltos por la comunidad. Publica el tuyo, también de forma anónima." },
          { href: "/estudio", icono: BookOpen, t: "MecaStudy", d: "Teoría, fichas, problemas, experimentos en casa y simulacros de examen según el programa de tu materia." },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="tarjeta group p-5 transition-colors hover:border-acento/50">
            <c.icono className="h-5 w-5 text-acento" strokeWidth={1.75} />
            <h2 className="mt-3 font-semibold">{c.t}</h2>
            <p className="mt-1 text-sm text-tinta-suave">{c.d}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-acento-fuerte">
              Abrir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </section>

      <section className="border-y border-borde bg-superficie">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="flex items-center gap-2">
            <Network className="h-5 w-5 text-acento" strokeWidth={1.75} />
            <h2 className="text-xl font-semibold">Cómo funciona</h2>
          </div>
          <p className="mt-2 max-w-2xl text-tinta-suave">
            <strong className="text-tinta">La IA percibe, el sistema experto decide.</strong> El modelo de lenguaje solo
            entiende tu descripción; el diagnóstico sale de reglas explícitas que puedes revisar.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {PASOS.map((p) => (
              <li key={p.n} className="relative rounded-xl border border-borde bg-fondo p-4">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-acento-suave text-sm font-semibold text-acento-fuerte">
                  {p.n}
                </span>
                <h3 className="mt-3 font-medium">{p.t}</h3>
                <p className="mt-1 text-sm text-tinta-suave">{p.d}</p>
                <span className="mt-3 inline-block text-xs text-tinta-suave">{p.quien}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-tinta-suave">
            Los casos resueltos en el foro alimentan las siguientes búsquedas: un sistema experto que aprende de su
            comunidad.{" "}
            <Link href="/conocimiento" className="font-medium text-acento-fuerte hover:underline">
              Ver la base de conocimiento
            </Link>
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-semibold">Publicaciones recientes</h2>
          <Link href="/foro" className="text-sm font-medium text-acento-fuerte hover:underline">
            Ver el foro
          </Link>
        </div>
        <RecientesInicio />
      </section>
    </div>
  );
}
