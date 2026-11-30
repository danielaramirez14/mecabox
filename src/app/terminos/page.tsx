import type { Metadata } from "next";

export const metadata: Metadata = { title: "Términos de uso" };

export default function Terminos() {
  return (
    <article className="prosa mx-auto max-w-3xl px-4 py-12">
      <h1>Términos de uso</h1>
      <p className="text-tinta-suave">Última actualización: 29 de noviembre de 2026</p>
      <p>
        MecaBox es una herramienta educativa gratuita para estudiantes, docentes y cualquier persona interesada en la
        mecatrónica. Al usarla aceptas lo siguiente:
      </p>
      <h2>Uso educativo</h2>
      <p>
        Las respuestas del asistente, del sistema experto y de MecaStudy son apoyo al aprendizaje. Pueden contener errores:
        verifica la información y sigue siempre las indicaciones de seguridad de tus profesores y de los responsables de
        cada laboratorio, sobre todo al trabajar con electricidad, máquinas, neumática o robots.
      </p>
      <h2>Contenido que publicas</h2>
      <ul>
        <li>Eres responsable de lo que publicas. Sé respetuoso y no publiques datos personales de nadie.</li>
        <li>No publiques respuestas de exámenes en curso ni contenido que no tengas derecho a compartir.</li>
        <li>Al publicar en el foro permites que otras personas lo lean y que el sistema lo use como caso de referencia.</li>
        <li>El contenido inapropiado puede eliminarse.</li>
      </ul>
      <h2>Proyecto académico</h2>
      <p>
        MecaBox es un proyecto escolar independiente. No es un servicio oficial de ninguna universidad. El servicio se
        ofrece tal cual, sin garantías, y puede cambiar o dejar de estar disponible.
      </p>
      <p>
        Consulta también el <a href="/privacidad">aviso de privacidad</a>.
      </p>
    </article>
  );
}
