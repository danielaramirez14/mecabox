export type Area =
  | "electronica"
  | "control"
  | "mecanica"
  | "programacion"
  | "robotica"
  | "automatizacion";

export const AREAS: { id: Area; nombre: string; descripcion: string }[] = [
  { id: "electronica", nombre: "Electrónica", descripcion: "Arduino, circuitos, alimentación, sensores" },
  { id: "control", nombre: "Control", descripcion: "PID, encoders, estabilidad y respuesta" },
  { id: "mecanica", nombre: "Mecánica", descripcion: "Vibración, bandas, engranes, guías, fatiga, impresión 3D" },
  { id: "programacion", nombre: "Programación", descripcion: "Arduino (C/C++) y Python: errores y lógica" },
  { id: "robotica", nombre: "Robótica", descripcion: "KUKA, UR7e, TCP, seguridad y pinzas" },
  { id: "automatizacion", nombre: "Automatización", descripcion: "PLC, neumática, sensores, motores y variadores" },
];

export const nombreArea = (a: string) => AREAS.find((x) => x.id === a)?.nombre ?? a;

/** Hecho del dominio. Si `pregunta` existe, el sistema puede preguntarlo al usuario. */
export interface Hecho {
  id: string;
  area: Area;
  texto: string; // cómo se lee el hecho en el razonamiento
  pregunta?: string; // si no tiene, es un hecho intermedio (solo se deduce)
}

export interface Condicion {
  hecho: string;
  valor: boolean;
}

export interface Regla {
  id: string;
  area: Area;
  si: Condicion[];
  entonces: string; // id de hecho intermedio o de diagnóstico (D_...)
  fc: number; // factor de certeza de la regla (0–1)
  porque: string; // justificación técnica de la regla
}

export interface Diagnostico {
  id: string;
  area: Area;
  titulo: string;
  causa: string;
  solucion: string[];
}

export type Fuente = "ia" | "usuario" | "regla";

export interface ValorHecho {
  valor: boolean;
  certeza: number;
  fuente: Fuente;
  regla?: string;
}

export type Memoria = Record<string, ValorHecho>;

export interface PasoTraza {
  orden: number;
  regla: string;
  premisas: { hecho: string; valor: boolean; certeza: number; fuente: Fuente }[];
  conclusion: string;
  certeza: number;
}
