import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function Privacidad() {
  return (
    <article className="prosa mx-auto max-w-3xl px-4 py-12">
      <h1>Aviso de privacidad</h1>
      <p className="text-tinta-suave">Última actualización: 29 de noviembre de 2026</p>
      <p>
        MecaBox es un proyecto académico, gratuito y sin fines de lucro, creado como proyecto final de la materia de
        Sistemas Expertos en Ingeniería Mecatrónica. Este aviso explica qué datos se usan y para qué.
      </p>
      <h2>Datos que se recopilan</h2>
      <ul>
        <li><strong>Cuenta:</strong> correo electrónico, nombre de usuario y, si lo escribes, tu nombre. Si entras con Google, se reciben tu nombre, correo y foto de perfil de Google.</li>
        <li><strong>Perfil (opcional):</strong> foto, rol, institución, carrera, semestre y descripción, solo si tú los llenas.</li>
        <li><strong>Contenido:</strong> publicaciones, respuestas, fotos que subas y tu progreso de estudio.</li>
        <li><strong>Consultas al asistente:</strong> el texto y las fotos que envías se procesan con Google Gemini para generar la respuesta. No se guardan en MecaBox salvo que decidas publicarlas en el foro.</li>
      </ul>
      <h2>Para qué se usan</h2>
      <ul>
        <li>Permitirte iniciar sesión, publicar, responder y guardar tu progreso.</li>
        <li>Mostrar tu usuario y foto en lo que publiques, excepto cuando eliges publicar de forma anónima: en ese caso nadie puede ver quién lo publicó. La única excepción es la administración del sitio, que puede ver al autor de un contenido reportado solo para revisar el reporte.</li>
        <li>Revisar reportes de la comunidad. Quien es reportado nunca sabe quién lo reportó.</li>
        <li>Enviarte correos de la cuenta (confirmación, recuperar contraseña, bienvenida, confirmación de cuenta eliminada) y avisos de actividad: respuestas, soluciones y nuevos seguidores. Los avisos se pueden desactivar en Mi cuenta o con el enlace al final de cada correo.</li>
        <li>Limitar el número de consultas por persona para que el servicio siga siendo gratuito.</li>
      </ul>
      <p>MecaBox no vende ni comparte tus datos con terceros, no muestra publicidad y no usa tus datos de Google para ningún otro fin.</p>
      <h2>Servicios utilizados</h2>
      <ul>
        <li>Supabase: base de datos, inicio de sesión y almacenamiento de fotos.</li>
        <li>Vercel: alojamiento de la página.</li>
        <li>Google Gemini: procesamiento del lenguaje y de imágenes de las consultas.</li>
        <li>Gmail: envío de los correos de MecaBox.</li>
      </ul>
      <h2>Tus derechos</h2>
      <p>
        Puedes editar tu perfil, borrar tus publicaciones y respuestas, y desactivar los avisos por correo en cualquier
        momento. También puedes eliminar tu cuenta desde Mi cuenta: se borran tu perfil, tu progreso y tus sesiones de
        estudio; tus publicaciones y respuestas quedan en el foro como «Usuario eliminado».
      </p>
      <h2>Recomendación</h2>
      <p>No publiques datos personales (teléfonos, matrículas, direcciones) en el foro ni en las consultas.</p>
    </article>
  );
}
