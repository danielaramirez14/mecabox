"use client";
import { useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

export type EstadoUsuario = "" | "revisando" | "disponible" | "ocupado" | "invalido" | "actual";

export const REGLAS_USUARIO = "De 3 a 20 caracteres: letras, números, guion bajo (_) o guion (-). Sin espacios ni acentos.";

/** Campo de nombre de usuario que avisa mientras se escribe si está disponible. */
export function CampoUsuario({
  valor,
  onCambio,
  onEstado,
  actual,
}: {
  valor: string;
  onCambio: (v: string) => void;
  onEstado: (e: EstadoUsuario) => void;
  actual?: string;
}) {
  const [estado, setEstado] = useState<EstadoUsuario>("");

  useEffect(() => {
    let vivo = true;
    const fijar = (e: EstadoUsuario) => {
      if (!vivo) return;
      setEstado(e);
      onEstado(e);
    };
    const t = setTimeout(async () => {
      if (!valor) return fijar("");
      if (actual && valor === actual) return fijar("actual");
      if (!/^[A-Za-z0-9_-]{3,20}$/.test(valor)) return fijar("invalido");
      fijar("revisando");
      const { data } = await supabase.rpc("usuario_disponible", { p: valor });
      fijar((data as EstadoUsuario) || "invalido");
    }, 350);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [valor, actual, onEstado]);

  const aviso: Record<EstadoUsuario, { texto: string; clase: string } | null> = {
    "": null,
    actual: null,
    revisando: { texto: "Revisando…", clase: "text-tinta-suave" },
    disponible: { texto: "Disponible", clase: "text-exito" },
    ocupado: { texto: "Ese usuario ya está en uso o no está disponible", clase: "text-error" },
    invalido: { texto: REGLAS_USUARIO, clase: "text-error" },
  };
  const a = aviso[estado];

  return (
    <>
      <input
        name="username"
        value={valor}
        onChange={(e) => onCambio(e.target.value.replace(/\s/g, ""))}
        className="campo"
        required
        minLength={3}
        maxLength={20}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Ej. dani_meca"
      />
      {a ? (
        <span className={`mt-1 flex items-center gap-1 text-xs ${a.clase}`}>
          {estado === "revisando" ? <Loader2 className="h-3 w-3 animate-spin" /> : estado === "disponible" ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
          {a.texto}
        </span>
      ) : (
        <span className="mt-1 block text-xs text-tinta-suave">{REGLAS_USUARIO}</span>
      )}
    </>
  );
}
