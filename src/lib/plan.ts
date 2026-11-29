import fichas from "../../datos/fichas_temarios.json";

/* Plan de Ingeniería Mecatrónica CUCSur (horario oficial 2026-A) + temarios de las fichas. */

export interface Unidad {
  nombre: string;
  temas: string[];
}

export interface Materia {
  clave: string;
  nombre: string;
  semestre: number;
  creditos: number;
  unidades: Unidad[];
  fuente?: string;
  url?: string;
}

const PLAN: [number, string, string, number][] = [
  [1, "IE009", "Química", 6], [1, "MT101", "Precálculo", 9], [1, "IE010", "Introducción a la Mecatrónica", 6], [1, "IB056", "Álgebra Lineal", 8],
  [1, "IE008", "Introducción al Diseño de Algoritmos", 8], [1, "IE018", "Dibujo Asistido por Computadora para Ingeniería", 6], [1, "IE033", "Metrología", 7], [1, "IE023", "Taller de Lectura y Redacción", 6],
  [2, "IE041", "Técnicas de Programación", 7], [2, "IE027", "Estática", 6], [2, "IE017", "Circuitos Eléctricos de CD", 7], [2, "IE014", "Cálculo Diferencial", 8],
  [2, "IE025", "Electricidad y Magnetismo", 6], [2, "IE140", "Liderazgo", 6], [2, "IE051", "Ética", 6], [2, "IE061", "Redes de Cómputo I", 8],
  [3, "IE013", "Cálculo de Varias Variables", 8], [3, "IE019", "Dinámica", 6], [3, "IE015", "Cálculo Integral", 8], [3, "IE081", "Mecánica de Materiales", 6],
  [3, "IE050", "Estructura de Datos", 8], [3, "IE020", "Diseño Electrónico Analógico", 8], [3, "IE089", "Redes de Cómputo II", 7], [3, "IE016", "Circuitos Electrónicos de CA", 7],
  [4, "IE045", "Bases de Datos", 8], [4, "IE021", "Diseño Electrónico Digital", 8], [4, "IE038", "Procesos de Manufactura", 7], [4, "IE084", "Probabilidad y Estadística", 6],
  [4, "IE037", "Motores Eléctricos", 7], [4, "IE024", "Ecuaciones Diferenciales", 8], [4, "IE028", "Variable Compleja", 7], [4, "IE126", "Métodos Numéricos", 7],
  [5, "IE032", "Controladores Lógicos Programables", 8], [5, "IE063", "Sistemas Dinámicos", 6], [5, "IE039", "Sensores e Instrumentación", 7], [5, "IE026", "Electrónica de Potencia", 8],
  [5, "IE042", "Teoría de Control", 8], [5, "IE036", "Microcontroladores", 7], [5, "IE035", "Diseño de Elementos de Máquinas", 7], [5, "IE044", "Análisis de Fourier", 8],
  [6, "IE060", "Protocolos de Comunicación Industrial", 8], [6, "IE034", "Electroneumática", 7], [6, "IE052", "Interfaces Hombre Máquina", 8], [6, "IE030", "Análisis y Diseño de Mecanismos", 6],
  [6, "IE029", "Análisis de Sistemas y Señales", 8], [6, "IE047", "Control Digital", 8], [6, "IE049", "Diseño Electrónico Asistido por Computadora", 6], [6, "IE053", "Manufactura Asistida por Computadora (CAM)", 8],
  [6, "IE128", "Seminario de Actualización Tecnológica I (Proyecto Modular I)", 7],
  [7, "IE056", "Programación Avanzada en PLC's", 8], [7, "I3780", "Formulación y Evaluación de Proyectos", 7], [7, "IE004", "Plan de Negocios I", 7], [7, "IE040", "Sistemas Robóticos", 7],
  [7, "IE066", "Sistemas Expertos", 8], [7, "IE043", "Inteligencia Artificial", 8], [7, "IE031", "Control Avanzado", 7], [7, "IE065", "Sistemas Embebidos", 8],
  [7, "IE129", "Seminario de Actualización Tecnológica II (Proyecto Modular II)", 7],
  [8, "IE067", "Supervisión, Control y Adquisición de Datos (SCADA)", 8], [8, "IE124", "Seguridad Industrial", 5], [8, "IE141", "Plan de Negocios II", 6], [8, "IE062", "Robótica Industrial", 7],
  [8, "D1444", "Derecho Laboral", 6], [8, "IE070", "Visión Artificial", 8], [8, "IE046", "Control Difuso", 7], [8, "IE130", "Seminario de Actualización Tecnológica III (Proyecto Modular III)", 7],
];

type Ficha = { clave: string; url?: string; fuente?: string; encontrada: boolean; unidades: Unidad[] };
const porClave = new Map((fichas as Ficha[]).map((f) => [f.clave, f]));

export const MATERIAS: Materia[] = PLAN.map(([semestre, clave, nombre, creditos]) => {
  const f = porClave.get(clave);
  return {
    semestre,
    clave,
    nombre,
    creditos,
    unidades: f?.encontrada ? f.unidades.map((u) => ({ nombre: u.nombre.trim(), temas: u.temas })) : [],
    fuente: f?.fuente,
    url: f?.url && f.url.startsWith("http") ? f.url : undefined,
  };
});

export const materiaPorClave = (c: string) => MATERIAS.find((m) => m.clave === c);

export const LABORATORIOS = [
  { clave: "E-07", nombre: "Laboratorio de Electrónica" },
  { clave: "E-08", nombre: "Brazo robot KUKA" },
  { clave: "E-09", nombre: "Laboratorio de Automatización" },
  { clave: "E-12", nombre: "Laboratorio CAD-CAM" },
  { clave: "E-13", nombre: "Laboratorio de Adquisición de Datos" },
  { clave: "P-13", nombre: "Laboratorio de Redes" },
];

export const OTROS_ESPACIOS = ["Física", "Hidráulica", "Ensaye de Materiales", "Torno y Soldadura", "Mecánica Automotriz", "Impresión 3D y CAD/CAM"];

export const EQUIPO = [
  { nombre: "Brazos robóticos KUKA", uso: "Programación, control y calibración en Robótica Industrial." },
  { nombre: "Robot colaborativo UR7e (Universal Robots)", uso: "Programación y robótica colaborativa." },
  { nombre: "Robot humanoide NAO", uso: "Robótica social y competencias." },
  { nombre: "Electroneumática", uso: "Unidades FRL, cilindros de simple y doble efecto, electroválvulas, sensores inductivos, capacitivos y ópticos, relevadores y PLC." },
  { nombre: "Instrumentación", uso: "LabVIEW, Python, osciloscopios y generadores de señales." },
  { nombre: "Prototipos estudiantiles", uso: "Sumobots, visión artificial y proyectos con Arduino." },
];

export const CONTEXTO_CUCSUR = `Contexto: Ingeniería Mecatrónica, CUCSur (Universidad de Guadalajara), Autlán de Navarro, Jalisco.
Laboratorios: ${LABORATORIOS.map((l) => `${l.clave} ${l.nombre}`).join("; ")}. Otros espacios: ${OTROS_ESPACIOS.join(", ")}.
Equipo: ${EQUIPO.map((e) => `${e.nombre} (${e.uso})`).join("; ")}.`;
