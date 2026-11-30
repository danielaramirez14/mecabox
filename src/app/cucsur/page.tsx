import type { Metadata } from "next";
import Link from "next/link";
import { Cpu, FlaskConical } from "lucide-react";
import { EQUIPO, LABORATORIOS, MATERIAS, OTROS_ESPACIOS } from "@/lib/plan";

export const metadata: Metadata = { title: "CUCostaSur" };

export default function Cucsur() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Ingeniería Mecatrónica en el CUCostaSur</h1>
      <p className="mt-1 text-tinta-suave">Centro Universitario de la Costa Sur, Universidad de Guadalajara · Autlán de Navarro, Jalisco.</p>
      <p className="mt-2 text-xs text-tinta-suave">
        Información basada en la malla curricular de Ingeniería Mecatrónica del CUCostaSur (UdeG), recopilada de fuentes públicas. Esta página no es oficial del CUCostaSur ni de la UdeG.
        MecaBox está abierto a todos: si eres de otra institución, el asistente, el foro y MecaStudy también te sirven.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="tarjeta p-5">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-acento" />
            <h2 className="font-semibold">Laboratorios de la carrera</h2>
          </div>
          <ul className="mt-3 divide-y divide-borde text-sm">
            {LABORATORIOS.map((l) => (
              <li key={l.clave} className="flex gap-3 py-2">
                <span className="w-12 font-mono text-tinta-suave">{l.clave}</span>
                {l.nombre}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-tinta-suave">También: {OTROS_ESPACIOS.join(", ")}.</p>
        </section>
        <section className="tarjeta p-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-acento" />
            <h2 className="font-semibold">Equipo</h2>
          </div>
          <ul className="mt-3 space-y-2.5 text-sm">
            {EQUIPO.map((e) => (
              <li key={e.nombre}>
                <span className="font-medium">{e.nombre}</span>
                <span className="block text-tinta-suave">{e.uso}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Plan de estudios</h2>
        <p className="text-sm text-tinta-suave">Las materias con programa se pueden estudiar en MecaStudy.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <div key={s} className="tarjeta p-4">
              <p className="titulo-seccion mb-2">{s}° semestre</p>
              <ul className="space-y-1.5 text-sm">
                {MATERIAS.filter((m) => m.semestre === s).map((m) => (
                  <li key={m.clave} className="leading-snug">
                    {m.unidades.length ? (
                      <Link href="/estudio" className="hover:text-acento-fuerte">{m.nombre}</Link>
                    ) : (
                      <span className="text-tinta-suave">{m.nombre}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
