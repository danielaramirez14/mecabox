/* Indicador de seguridad de la contraseña (rojo / amarillo / verde).
   Se acepta desde "media". */

const COMUNES = ["123456", "12345678", "password", "contraseña", "contrasena", "qwerty", "mecabox", "abc123", "111111", "000000"];

export interface Fuerza {
  nivel: 0 | 1 | 2 | 3; // 0 vacía, 1 débil, 2 media, 3 fuerte
  texto: string;
  consejo: string;
}

export const NIVEL_MINIMO = 2;

export function fuerzaClave(clave: string): Fuerza {
  if (!clave) return { nivel: 0, texto: "", consejo: "" };
  const c = clave.toLowerCase();
  const comun = COMUNES.some((p) => c.includes(p)) || /^(.)\1+$/.test(clave);
  let puntos = 0;
  if (clave.length >= 8) puntos++;
  if (clave.length >= 12) puntos++;
  if (/[a-z]/.test(clave) && /[A-Z]/.test(clave)) puntos++;
  if (/\d/.test(clave)) puntos++;
  if (/[^A-Za-z0-9]/.test(clave)) puntos++;

  const faltan: string[] = [];
  if (clave.length < 8) faltan.push("al menos 8 caracteres");
  if (!(/[a-z]/.test(clave) && /[A-Z]/.test(clave))) faltan.push("mayúsculas y minúsculas");
  if (!/\d/.test(clave)) faltan.push("números");
  if (!/[^A-Za-z0-9]/.test(clave)) faltan.push("símbolos");
  const consejo = comun
    ? "Evita contraseñas comunes o fáciles de adivinar."
    : faltan.length
      ? `Para hacerla más segura agrega ${faltan.join(", ").replace(/, ([^,]*)$/, " y $1")}.`
      : "";

  if (comun || clave.length < 8 || puntos <= 2) return { nivel: 1, texto: "Débil", consejo };
  if (puntos === 3) return { nivel: 2, texto: "Media", consejo };
  return { nivel: 3, texto: "Fuerte", consejo: "" };
}

const COLORES = ["", "#d32f2f", "#e0a800", "#2e7d32"]; // barra
const TEXTO = ["", "#b71c1c", "#8a6100", "#1b5e20"]; // texto con buen contraste

export function BarraClave({ clave }: { clave: string }) {
  const f = fuerzaClave(clave);
  if (f.nivel === 0) return null;
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1">
        {[1, 2, 3].map((i) => (
          <span key={i} className="h-1.5 flex-1 rounded-full bg-borde transition-colors" style={i <= f.nivel ? { background: COLORES[f.nivel] } : undefined} />
        ))}
      </div>
      <p className="mt-1 text-xs text-tinta-suave">
        Seguridad: <strong style={{ color: TEXTO[f.nivel] }}>{f.texto}</strong>
        {f.consejo && <> · {f.consejo}</>}
      </p>
    </div>
  );
}
