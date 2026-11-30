"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

/* Enlace "Dejar de recibir avisos por correo" (funciona sin iniciar sesión). */
export default function Avisos() {
  const [estado, setEstado] = useState<"cargando" | "ok" | "error">("cargando");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("t");
    const resultado = t
      ? supabase.rpc("dar_de_baja", { p_token: t }).then(({ data, error }) => !error && !!data)
      : Promise.resolve(false);
    resultado.then((ok) => setEstado(ok ? "ok" : "error"));
  }, []);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="tarjeta p-6">
        {estado === "cargando" && (
          <p className="flex items-center gap-2 text-sm text-tinta-suave">
            <Loader2 className="h-4 w-4 animate-spin" /> Actualizando tus preferencias…
          </p>
        )}
        {estado === "ok" && (
          <>
            <h1 className="text-xl font-semibold tracking-tight">Listo, ya no recibirás avisos por correo</h1>
            <p className="mt-2 text-sm text-tinta-suave">
              Seguirás viendo tus notificaciones en la campanita de MecaBox. Si cambias de opinión, puedes volver a activarlos en{" "}
              <Link href="/cuenta" className="text-acento-fuerte hover:underline">Mi cuenta</Link>.
            </p>
          </>
        )}
        {estado === "error" && (
          <>
            <h1 className="text-xl font-semibold tracking-tight">No pudimos procesar el enlace</h1>
            <p className="mt-2 text-sm text-tinta-suave">
              Es posible que el enlace esté incompleto o que la cuenta ya no exista. También puedes desactivar los avisos desde{" "}
              <Link href="/cuenta" className="text-acento-fuerte hover:underline">Mi cuenta</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
