/* eslint-disable @next/next/no-img-element */

/** Logo de MecaBox (diseñado por Daniela en Canva). Archivo: public/logo-mecabox.png */
export function Logo({ alto = 26 }: { alto?: number }) {
  return <img src="/logo-mecabox.png" alt="MecaBox" style={{ height: alto, width: "auto" }} className="block" />;
}
