# MecaBox — Contexto del proyecto

> Archivo de contexto para Claude Code. Léelo completo antes de empezar. Última actualización: 30 nov 2026.

## Quién y para qué
- **Autora:** Daniela Elizabeth Ramírez Alvarado, Ing. Mecatrónica (7.º semestre), CUCostaSur (antes CUCSur), Universidad de Guadalajara, Autlán de Navarro, Jalisco.
- **Materia:** Sistemas Expertos — Prof. Mtro. Isao Peiro Suárez. Exposición del proyecto final reprogramada (era el 30 nov 2026; pasa al 1 o 3 dic 2026). El reporte se queda fechado el 30 nov 2026.
- **Historia:** el Avance 1 fue "MecaLab" (simulador de brazo 2 GDL). Hubo una **redirección de ideas** a **MecaBox**.
- **Publicada el 29 nov 2026** (su primera página web): **https://mecabox-lab.vercel.app** (respaldo: mecabox-self.vercel.app; `mecabox-cucsur` se quitó a propósito).

## Cómo trabajar con Daniela (IMPORTANTE)
- Español, tono cercano. **Paso a paso**, una cosa a la vez; espera su confirmación en pasos que ella hace.
- Usa Windows; no es experta en terminal: instrucciones muy concretas.
- Lo que ella dice es **explicación, no texto literal** para la web: redactar textos de forma profesional.
- Cuando dice "solo es pregunta / no lo hagas aún", **solo responder**, no implementar.
- Avisos de "destructive operations" en Supabase: **confirmarlos sin preguntar** si el SQL es normal (permisos, vistas, políticas); preguntar solo si borra datos reales.
- Nunca escribir contraseñas, claves secretas ni secretos de OAuth: ella los pega. Captchas también los hace ella.
- Cuidar uso de tokens/contexto.

## Qué es MecaBox
Lema: **"Abre la caja, encuentra la solución."** Texto superior: "Para la comunidad de Ingeniería Mecatrónica". Descripción: "Hecho por y para la comunidad mecatrónica…". Abierta a cualquier persona (alumnos, profes, egresados, curiosos, otras instituciones).

### Sistema experto ("La IA percibe, el sistema experto decide")
- `src/lib/experto/base.ts`: **56 reglas** SI–ENTONCES (Electrónica 16; Control, Mecánica, Programación, Robótica, Automatización 8 c/u), 41 diagnósticos, hechos preguntables e intermedios.
- `src/lib/experto/motor.ts`: encadenamiento hacia adelante, resolución por especificidad, factores de certeza (FC×mín; combinación c1+c2(1−c1)); IA=0.8, usuario=1.0; elige la siguiente pregunta y explica "¿por qué pregunta esto?".
- Flujo del asistente (`src/app/asistente/Asistente.tsx`): Gemini extrae hechos → **primero casos del foro (CBR)** "¿te sirvió?" → si no, preguntas del motor → diagnóstico + panel de razonamiento → explicación redactada por IA (sin cambiar diagnóstico) → "¿Se resolvió?" → publicar caso o preguntar a la comunidad. Si ninguna regla aplica, lo dice y da orientación marcada como generativa.

### Foro y comunidad
- Publicar con nombre o **anónimo real** (autor_id oculto por permisos de columna; vistas `publicaciones_vista` / `comentarios_vista`). Fotos en problema, solución y respuestas. Votos "me sirvió" en publicaciones y respuestas (anónimos). Marcar solución. Filtros (área, estado, sin responder, personas que sigo).
- Perfil editable (foto + datos opcionales), perfil público `/perfil/[id]`, seguir/seguidores/seguidos, **notificaciones** (campanita: respuesta, solución, me sirvió, seguidor, bienvenida; se borran si se deshace la acción), recorrido de primer uso (`src/components/Recorrido.tsx`), **eliminar cuenta** (opción B: publicaciones quedan como "Usuario eliminado", con recordatorio previo).
- **Moderación:** filtro de palabras en BD (trigger) + revisión con IA de texto y fotos (`/api/moderar`).
- Login con correo o **Google** (Google Cloud proyecto "MecaBox", app en producción; correo de soporte `mecabox-soporte@googlegroups.com`).

### MecaStudy
- 60 materias con temario (`datos/fichas_temarios.json`; plan en `src/lib/plan.ts`). Selección libre con casillas: todo el contenido, unidades o temas; tema propio solo para la sesión (no se guarda como oficial). Modos: teoría, fichas, problemas, experimento en casa, simulacro, repaso de apuntes con fotos. Sesiones guardadas ("Continuar estudiando", borrar, ver todas).
- **Seminarios** (IE128/IE129/IE130) se muestran en gris: son revisión de avances del proyecto modular; solo panel de dudas del proyecto → asistente/foro.
- Texto: "Temarios basados en la malla curricular de Ingeniería Mecatrónica del CUCostaSur, UdeG".

### Sección CUCostaSur (`/cucsur`)
Labs E-07, E-08 (KUKA), E-09, E-12, E-13, P-13, S-2 Laboratorio 3D (nombre oficial por confirmar). Equipo: KUKA, **UR7e**, electroneumática, instrumentación (NAO se quitó: no está en uso). Visible para todos con aviso "no es sitio oficial". No mostrar claves ni créditos de materias en la UI.

## Diseño
- Tema claro. Colores en `src/app/globals.css`: naranja del logo `#e87a00`; botones con texto blanco usan `--acento-boton #b35e00` (contraste 4.65). Para revertir: `--acento-boton: var(--acento)`.
- Logo de Daniela (Canva) en `public/logo-mecabox.png` + cajita naranja; ícono de pestaña `src/app/icon.png`; imagen para compartir `src/app/opengraph-image.png`.
- Sin emojis ni estética "hecha por IA". Fórmulas: KaTeX; la IA pone fórmulas largas en `$$…$$`; `src/lib/gemini.ts` protege `\t \f \b` del LaTeX al parsear JSON.

## Stack y cuentas
- Next.js 16 (App Router, sin cacheComponents) + TypeScript + Tailwind v4. Páginas casi todas cliente; Supabase desde el navegador con RLS.
- **Gemini:** clave `AQ.` solo en servidor (`GEMINI_API_KEY` en `.env.local` y Vercel), endpoint nativo con header `x-goog-api-key`. Modelos lite (`gemini-3.5-flash-lite`, respaldo `gemini-3.1-flash-lite`) porque responden en 1–3 s. Límite de uso por IP/usuario en `src/lib/limite.ts`.
- **Supabase** `xkxacxxxatuvmqgepygg` (URL y publishable key en `.env.local`). SQL aplicado en orden: `supabase/esquema.sql`, `sembrar.sql`, `cambios_1.sql` … `cambios_17.sql` (todos ya ejecutados; el 17 limita sugerencias a 5 cada 8 h por cuenta o IP (md5) y filtra groserías; el 16 agrega la caja de sugerencias `/sugerencias` (pestaña en `/admin`); el 15 agrega reportes, sanciones (`sanciones`, `banned_until`), administradores y página `/admin`; el 14 agrega nombre de usuario único tipo Reddit, cambio cada 14 días con `cambiar_usuario`; el 13 aplica el Asesor de seguridad: fotos sin listado, triggers sin EXECUTE). Para correr SQL nuevo: abrir SQL Editor en el panel del navegador y usar `window.monaco.editor.getModels()[0].setValue(...)`.
- **GitHub** `danielaramirez14/mecabox` (privado) → **Vercel** proyecto `mecabox` (team danielaramirez), despliegue automático con `git push`.
- Todo gratis. `*.docx` y `*.pdf` están en `.gitignore` (reporte con datos personales).

## Entregables hechos
- `Reporte Final MecaBox.docx/.pdf` (8 páginas, formato del Avance 1; script generador en el scratchpad de la sesión, no en el repo) y `Guion demo MecaBox.md`.

### Correos (hecho 30 nov 2026)
- Remitente **mecabox.avisos@gmail.com** (Gmail dedicado, contraseña de aplicación en Vercel `GMAIL_USUARIO`/`GMAIL_CLAVE` y en Supabase → Auth → SMTP, smtp.gmail.com:465).
- `cambios_10.sql`: trigger en `notificaciones` (respuesta, solución, seguidor, bienvenida; los "me sirvió" no) y en `eliminar_mi_cuenta` → `encolar_correo` guarda en `correos_pendientes` y llama con pg_net a `/api/correo` (`src/lib/correo.ts`, nodemailer), que toma el correo con `tomar_correo(id)`. Preferencias en `preferencias_correo` (interruptor en Mi cuenta; enlace de baja `/avisos?t=token`).
- "¿Olvidaste tu contraseña?" en `/cuenta` → `/cuenta/nueva-clave`. Plantillas de Supabase (confirmar cuenta, recuperar contraseña) en español.
- Límite: ~500 correos/día de Gmail. A futuro: Resend + dominio propio.

## Pendientes (después de la expo)
- **Programas faltantes:** Plan de Negocios II, Derecho Laboral, Seminario III (8.º, Daniela aún no los tiene), Taller de Lectura y Redacción, Ética, Seminario I; versiones completas de Precálculo, Cálculo Diferencial e Integral.
- Página 404 en español, sitemap/robots.txt, títulos de Foro/MecaStudy/Mi cuenta, alt text en fotos, analíticas de Vercel.
- Dominio propio (GitHub Student Pack da uno gratis 1 año). Validar/ampliar reglas con profesores.
- Probar con una segunda cuenta: notificaciones, seguir, eliminar cuenta.
