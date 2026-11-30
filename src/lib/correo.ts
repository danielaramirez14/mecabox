import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/* Correos de MecaBox por Gmail (cuenta dedicada + contraseña de aplicación en Vercel).
   GMAIL_USUARIO y GMAIL_CLAVE viven solo en el servidor. */

export const SITIO = "https://mecabox-lab.vercel.app";

export interface DatosCorreo {
  nombre?: string | null;
  token?: string | null;
  titulo?: string | null;
  actor?: string | null;
  publicacion_id?: number | null;
  actor_id?: string | null;
  motivo?: string | null;
  tipo_reporte?: string | null;
  sancion?: string | null;
  hasta?: string | null;
  tipo_sugerencia?: string | null;
  mensaje?: string | null;
}

export const MOTIVOS: Record<string, string> = {
  spam: "spam o publicidad",
  ofensivo: "contenido ofensivo o inapropiado",
  acoso: "acoso o ataques a una persona",
  peligroso: "información peligrosa o engañosa",
  otro: "otro motivo",
};

interface Contenido {
  asunto: string;
  titulo: string;
  parrafos: string[];
  boton?: { texto: string; url: string };
  conBaja: boolean;
}

function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function contenidoCorreo(tipo: string, d: DatosCorreo): Contenido | null {
  const hola = d.nombre ? `Hola, ${d.nombre}:` : "Hola:";
  const pub = d.publicacion_id ? `${SITIO}/foro/${d.publicacion_id}` : `${SITIO}/foro`;
  const titulo = d.titulo ? `«${d.titulo}»` : "tu publicación";
  switch (tipo) {
    case "bienvenida":
      return {
        asunto: "Te damos la bienvenida a MecaBox",
        titulo: "Tu cuenta está lista",
        parrafos: [
          hola,
          "Gracias por unirte a MecaBox, la plataforma hecha por y para la comunidad mecatrónica.",
          "Puedes describir un problema al asistente para que el sistema experto te guíe paso a paso, buscar casos resueltos en el foro, publicar tus dudas (con tu nombre o de forma anónima) y estudiar tus materias en MecaStudy.",
        ],
        boton: { texto: "Ir a MecaBox", url: `${SITIO}/?recorrido=1` },
        conBaja: true,
      };
    case "respuesta":
      return {
        asunto: "Nueva respuesta en tu publicación",
        titulo: "Respondieron tu publicación",
        parrafos: [hola, `${d.actor ?? "Una persona de la comunidad"} respondió a ${titulo}.`],
        boton: { texto: "Ver la respuesta", url: pub },
        conBaja: true,
      };
    case "solucion":
      return {
        asunto: "Tu respuesta fue marcada como solución",
        titulo: "Tu respuesta resolvió el problema",
        parrafos: [hola, `Tu respuesta en ${titulo} fue marcada como la solución. Gracias por ayudar a la comunidad.`],
        boton: { texto: "Ver la publicación", url: pub },
        conBaja: true,
      };
    case "seguidor":
      return {
        asunto: `${d.actor ?? "Alguien"} comenzó a seguirte en MecaBox`,
        titulo: "Tienes un nuevo seguidor",
        parrafos: [hola, `${d.actor ?? "Una persona"} comenzó a seguirte. Verá tus publicaciones en el foro con el filtro de personas que sigue.`],
        boton: d.actor_id ? { texto: "Ver su perfil", url: `${SITIO}/perfil/${d.actor_id}` } : undefined,
        conBaja: true,
      };
    case "avisos_activados":
      return {
        asunto: "Activaste los avisos por correo",
        titulo: "Avisos por correo activados",
        parrafos: [
          hola,
          "A partir de ahora te avisaremos por correo cuando respondan tus publicaciones, marquen tu respuesta como solución o alguien comience a seguirte.",
          "Puedes desactivarlos cuando quieras en Mi cuenta o con el enlace al final de cada correo.",
        ],
        boton: { texto: "Ir a Mi cuenta", url: `${SITIO}/cuenta` },
        conBaja: true,
      };
    case "reporte_nuevo": {
      const que = d.tipo_reporte === "comentario" ? "una respuesta" : d.tipo_reporte === "usuario" ? "un usuario" : "una publicación";
      return {
        asunto: "Nuevo reporte en MecaBox",
        titulo: "Hay un reporte por revisar",
        parrafos: [hola, `Alguien reportó ${que} por el motivo: ${MOTIVOS[d.motivo ?? ""] ?? d.motivo}.`],
        boton: { texto: "Revisar reportes", url: `${SITIO}/admin` },
        conBaja: false,
      };
    }
    case "sugerencia_nueva": {
      const tipo = d.tipo_sugerencia === "error" ? "un reporte de algo que no funciona" : d.tipo_sugerencia === "sugerencia" ? "una sugerencia" : "un comentario";
      return {
        asunto: "Nuevo comentario en la caja de sugerencias",
        titulo: "Llegó un mensaje a la caja de sugerencias",
        parrafos: [hola, `Alguien envió ${tipo}:`, `«${d.mensaje ?? ""}»`],
        boton: { texto: "Verlo en Administración", url: `${SITIO}/admin` },
        conBaja: false,
      };
    }
    case "sancion": {
      const permanente = !d.hasta;
      const restringida = d.sancion === "restringida";
      const que = restringida
        ? "Tu cuenta fue restringida: puedes entrar y leer, pero no publicar, responder, votar, seguir ni reportar."
        : "Tu cuenta fue suspendida: no podrás iniciar sesión.";
      return {
        asunto: restringida ? "Tu cuenta de MecaBox fue restringida" : "Tu cuenta de MecaBox fue suspendida",
        titulo: restringida ? "Cuenta restringida" : "Cuenta suspendida",
        parrafos: [
          hola,
          que,
          `Duración: ${permanente ? "permanente" : `hasta el ${d.hasta}`}.`,
          `Motivo: ${d.motivo ?? "incumplir las normas de la comunidad"}.`,
          "Si crees que se trata de un error, responde a este correo y lo revisaremos.",
        ],
        boton: { texto: "Ver los términos de uso", url: `${SITIO}/terminos` },
        conBaja: false,
      };
    }
    case "sancion_retirada":
      return {
        asunto: "Tu cuenta de MecaBox ya no tiene restricciones",
        titulo: "Restricción retirada",
        parrafos: [hola, "Revisamos tu caso y tu cuenta vuelve a funcionar con normalidad. Gracias por tu paciencia."],
        boton: { texto: "Ir a MecaBox", url: SITIO },
        conBaja: false,
      };
    case "cuenta_eliminada":
      return {
        asunto: "Tu cuenta de MecaBox fue eliminada",
        titulo: "Cuenta eliminada",
        parrafos: [
          hola,
          "Te confirmamos que tu cuenta de MecaBox fue eliminada junto con tu perfil, tu progreso de estudio y tus sesiones guardadas.",
          "Tus publicaciones y respuestas siguen en el foro como «Usuario eliminado», para que puedan seguir ayudando a otras personas.",
          "Si no fuiste tú quien la eliminó, responde a este correo.",
        ],
        conBaja: false,
      };
    default:
      return null;
  }
}

function html(c: Contenido, token?: string | null) {
  const naranja = "#b35e00";
  const parrafos = c.parrafos.map((p) => `<p style="margin:0 0 14px;line-height:1.6">${esc(p)}</p>`).join("");
  const boton = c.boton
    ? `<p style="margin:22px 0 6px"><a href="${c.boton.url}" style="display:inline-block;background:${naranja};color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:600">${esc(c.boton.texto)}</a></p>`
    : "";
  const baja =
    c.conBaja && token
      ? `<br><a href="${SITIO}/avisos?t=${token}" style="color:#5c6169">Dejar de recibir avisos por correo</a>`
      : "";
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f8f7f4;font-family:Segoe UI,Arial,sans-serif;color:#23262b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f7f4;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e2dc;border-radius:12px">
<tr><td style="padding:14px 20px;border-bottom:1px solid #e4e2dc"><img src="${SITIO}/logo-correo.png" alt="MecaBox" width="162" height="36" style="display:block;width:162px;height:36px"></td></tr>
<tr><td style="padding:26px 28px 22px;font-size:15px">
<h1 style="margin:0 0 16px;font-size:20px">${esc(c.titulo)}</h1>${parrafos}${boton}
</td></tr></table>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#5c6169">MecaBox · Abre la caja, encuentra la solución.<br>Recibes este correo porque tienes (o tenías) una cuenta en MecaBox.${baja}</p>
</td></tr></table></body></html>`;
}

function texto(c: Contenido, token?: string | null) {
  return [
    c.titulo,
    "",
    ...c.parrafos,
    c.boton ? `\n${c.boton.texto}: ${c.boton.url}` : "",
    "",
    "MecaBox · Abre la caja, encuentra la solución.",
    c.conBaja && token ? `Dejar de recibir avisos: ${SITIO}/avisos?t=${token}` : "",
  ].join("\n");
}

let transporte: Transporter | null = null;

export async function enviarCorreo(para: string, tipo: string, datos: DatosCorreo) {
  const c = contenidoCorreo(tipo, datos);
  if (!c) throw new Error(`Tipo de correo desconocido: ${tipo}`);
  const usuario = process.env.GMAIL_USUARIO;
  const clave = process.env.GMAIL_CLAVE?.replace(/\s+/g, "");
  if (!usuario || !clave) throw new Error("Faltan GMAIL_USUARIO o GMAIL_CLAVE");
  transporte ??= nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: usuario, pass: clave } });
  const baja = c.conBaja && datos.token ? `${SITIO}/avisos?t=${datos.token}` : undefined;
  await transporte.sendMail({
    from: { name: "MecaBox", address: usuario },
    to: para,
    replyTo: { name: "Soporte MecaBox", address: "mecabox-soporte@googlegroups.com" },
    subject: c.asunto,
    html: html(c, datos.token),
    text: texto(c, datos.token),
    headers: baja ? { "List-Unsubscribe": `<${baja}>` } : undefined,
  });
}
