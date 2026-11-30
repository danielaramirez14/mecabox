"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Avatar } from "./Avatar";
import { LogoIcono } from "./Logo";

interface Notificacion {
  id: number;
  tipo: "respuesta" | "solucion" | "voto_publicacion" | "voto_respuesta" | "seguidor" | "bienvenida";
  publicacion_id: number | null;
  leida: boolean;
  created_at: string;
  actor_id: string | null;
  actor_nombre: string | null;
  actor_avatar: string | null;
  publicacion_titulo: string | null;
}

function texto(n: Notificacion) {
  const quien = n.actor_nombre ?? "Alguien";
  const pub = n.publicacion_titulo ? `“${n.publicacion_titulo}”` : "tu publicación";
  switch (n.tipo) {
    case "respuesta":
      return `${quien} respondió tu publicación ${pub}`;
    case "solucion":
      return `Tu respuesta en ${pub} fue marcada como la solución`;
    case "voto_publicacion":
      return `A alguien le sirvió tu publicación ${pub}`;
    case "voto_respuesta":
      return `A alguien le sirvió tu respuesta en ${pub}`;
    case "seguidor":
      return `${quien} comenzó a seguirte`;
    case "bienvenida":
      return "Te damos la bienvenida a MecaBox. Toca aquí para ver un recorrido rápido.";
  }
}

function enlace(n: Notificacion) {
  if (n.tipo === "seguidor" && n.actor_id) return `/perfil/${n.actor_id}`;
  if (n.tipo === "bienvenida") return "/?recorrido=1";
  return n.publicacion_id ? `/foro/${n.publicacion_id}` : "/foro";
}

function hace(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}

export function Notificaciones() {
  const [lista, setLista] = useState<Notificacion[]>([]);
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("notificaciones_vista").select("*").order("created_at", { ascending: false }).limit(30);
    setLista((data as Notificacion[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
    const t = setInterval(cargar, 60000);
    const alVolver = () => cargar();
    window.addEventListener("focus", alVolver);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", alVolver);
    };
  }, [cargar]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [abierto]);

  const sinLeer = lista.filter((n) => !n.leida).length;

  async function marcarTodas() {
    const ids = lista.filter((n) => !n.leida).map((n) => n.id);
    if (!ids.length) return;
    setLista((l) => l.map((n) => ({ ...n, leida: true })));
    await supabase.from("notificaciones").update({ leida: true }).in("id", ids);
  }

  async function abrir(n: Notificacion) {
    setAbierto(false);
    if (n.tipo === "bienvenida") window.dispatchEvent(new Event("mecabox:recorrido"));
    if (!n.leida) {
      setLista((l) => l.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
      await supabase.from("notificaciones").update({ leida: true }).eq("id", n.id);
    }
  }

  return (
    <div ref={caja} className="relative">
      <button
        onClick={() => setAbierto(!abierto)}
        className="relative rounded-lg p-2 text-tinta-suave hover:bg-superficie-2 hover:text-tinta"
        aria-label={`Notificaciones${sinLeer ? `, ${sinLeer} sin leer` : ""}`}
      >
        <Bell className="h-5 w-5" />
        {sinLeer > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-acento-boton px-1 text-[10px] font-semibold text-white">
            {sinLeer > 9 ? "9+" : sinLeer}
          </span>
        )}
      </button>
      {abierto && (
        <div className="absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-borde bg-superficie shadow-lg">
          <div className="flex items-center justify-between border-b border-borde px-4 py-2.5">
            <p className="text-sm font-semibold">Notificaciones</p>
            {sinLeer > 0 && (
              <button onClick={marcarTodas} className="text-xs text-acento-fuerte hover:underline">
                Marcar todas como leídas
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {lista.length === 0 && <li className="px-4 py-6 text-center text-sm text-tinta-suave">No tienes notificaciones todavía.</li>}
            {lista.map((n) => (
              <li key={n.id}>
                <Link
                  href={enlace(n)}
                  onClick={() => abrir(n)}
                  className={`flex gap-3 border-b border-borde px-4 py-3 text-sm last:border-0 hover:bg-superficie-2 ${n.leida ? "" : "bg-acento-suave/60"}`}
                >
                  {n.tipo === "bienvenida" ? <LogoIcono tam={28} /> : <Avatar url={n.actor_avatar} nombre={n.actor_nombre} tam={28} />}
                  <span className="flex-1">
                    <span className="block leading-snug">{texto(n)}</span>
                    <span className="text-xs text-tinta-suave">{hace(n.created_at)}</span>
                  </span>
                  {!n.leida && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-acento" />}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
