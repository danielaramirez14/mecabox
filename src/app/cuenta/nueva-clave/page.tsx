"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BarraClave, fuerzaClave, NIVEL_MINIMO } from "@/components/FuerzaClave";

/* Destino del enlace "¿Olvidaste tu contraseña?": Supabase abre la sesión desde el enlace
   y aquí se elige la contraseña nueva. */
export default function NuevaClave() {
  const [listo, setListo] = useState<"esperando" | "si" | "no">("esperando");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [ver, setVer] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "error" | "ok"; texto: string } | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "PASSWORD_RECOVERY" || sesion) setListo("si");
    });
    supabase.auth.getSession().then(({ data: d }) => d.session && setListo("si"));
    const t = setTimeout(() => setListo((l) => (l === "esperando" ? "no" : l)), 4000);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (fuerzaClave(clave).nivel < NIVEL_MINIMO) return setMsg({ tipo: "error", texto: "Elige una contraseña de seguridad media o fuerte." });
    if (clave !== clave2) return setMsg({ tipo: "error", texto: "Las contraseñas no coinciden." });
    setCargando(true);
    const { error } = await supabase.auth.updateUser({ password: clave });
    setCargando(false);
    if (error) {
      const igual = error.message.toLowerCase().includes("different");
      return setMsg({ tipo: "error", texto: igual ? "La contraseña nueva debe ser distinta de la anterior." : error.message });
    }
    setMsg({ tipo: "ok", texto: "Tu contraseña se actualizó. Ya iniciaste sesión con ella." });
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">Crear contraseña nueva</h1>
      {listo === "esperando" && (
        <p className="mt-4 flex items-center gap-2 text-sm text-tinta-suave">
          <Loader2 className="h-4 w-4 animate-spin" /> Verificando el enlace…
        </p>
      )}
      {listo === "no" && (
        <p className="tarjeta mt-6 p-5 text-sm text-tinta-suave">
          El enlace no es válido o ya caducó. Pide uno nuevo desde{" "}
          <Link href="/cuenta" className="text-acento-fuerte hover:underline">Iniciar sesión</Link> con la opción «¿Olvidaste tu contraseña?».
        </p>
      )}
      {listo === "si" && (
        <form onSubmit={guardar} className="tarjeta mt-6 space-y-3 p-5">
          <label className="block text-sm">
            <span className="mb-1 block text-tinta-suave">Contraseña nueva</span>
            <span className="relative block">
              <input type={ver ? "text" : "password"} value={clave} onChange={(e) => setClave(e.target.value)} className="campo pr-10" required minLength={6} autoComplete="new-password" />
              <button
                type="button"
                onClick={() => setVer(!ver)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-tinta-suave hover:text-tinta"
                aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
            <BarraClave clave={clave} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-tinta-suave">Repite la contraseña</span>
            <input type={ver ? "text" : "password"} value={clave2} onChange={(e) => setClave2(e.target.value)} className="campo" required minLength={6} autoComplete="new-password" />
          </label>
          {msg && <p className={`rounded-lg p-3 text-sm ${msg.tipo === "error" ? "bg-error-suave text-error" : "bg-exito-suave text-exito"}`}>{msg.texto}</p>}
          {msg?.tipo === "ok" ? (
            <Link href="/cuenta" className="btn-primario w-full">Ir a Mi cuenta</Link>
          ) : (
            <button type="submit" className="btn-primario w-full" disabled={cargando}>
              {cargando && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar contraseña
            </button>
          )}
        </form>
      )}
    </div>
  );
}
