"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, type Perfil, type Session } from "@/lib/supabase";

export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session);
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const recargarPerfil = useCallback(async () => {
    if (!sesion) return setPerfil(null);
    const { data } = await supabase.from("perfiles").select("*").eq("id", sesion.user.id).single();
    setPerfil((data as Perfil) ?? null);
  }, [sesion]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargarPerfil();
  }, [recargarPerfil]);

  // Avisar a otros componentes (por ejemplo el encabezado) cuando cambia el perfil
  useEffect(() => {
    const f = () => recargarPerfil();
    window.addEventListener("mecabox:perfil", f);
    return () => window.removeEventListener("mecabox:perfil", f);
  }, [recargarPerfil]);

  return {
    sesion,
    usuario: sesion?.user ?? null,
    cargando,
    perfil,
    nombre: perfil?.usuario ?? (sesion ? sesion.user.email?.split("@")[0] ?? null : null),
    recargarPerfil,
  };
}
