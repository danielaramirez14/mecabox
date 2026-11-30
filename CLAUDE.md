# MecaBox — Contexto del proyecto

> Archivo de contexto para Claude Code. Todo lo de aquí ya fue decidido con Daniela en una conversación previa. Léelo completo antes de empezar.

## Quién y para qué
- **Autora:** Daniela Elizabeth Ramírez Alvarado, Ing. Mecatrónica, CUCSur (Universidad de Guadalajara), Autlán de Navarro, Jalisco.
- **Materia:** Sistemas Expertos — Prof. Mtro. Isao Peiro Suárez.
- **Entrega:** proyecto final. La exposición es **mostrar el programa funcionando al público**. Fecha: **mañana (lunes 30 nov 2026) ~11:00 am**.
- **Requisito del profe:** programa hecho con IA, que NO sea un juego; debe ser educativo o herramienta útil para la carrera/estudiantes. Meta: calificación de 100, algo grande, funcional e impactante.
- **Avance 1 entregado** se llamaba "MecaLab" (laboratorios virtuales con brazo robótico 2 GDL, modo oscuro). La idea evolucionó a **MecaBox**.

## Cómo trabajar con Daniela (IMPORTANTE)
- Habla en **español**, tono cercano.
- **Paso a paso, un paso a la vez**, y espera a que ella confirme antes de seguir. Se pierde si recibe muchas explicaciones juntas.
- Usa Windows. No es experta en terminal/configuración: guíala con instrucciones muy concretas.
- Cuida el uso de tokens: escribe archivos completos de una vez, evita reescrituras innecesarias.

## Qué es MecaBox
"La caja de herramientas de la mecatrónica." Plataforma web **pública** tipo **Reddit/foro + sistema experto + estudio**, para estudiantes de Mecatrónica (especialmente CUCSur) y cualquier persona con dudas de la carrera.

### 1. Asistente experto + foro (núcleo)
- El usuario escribe su problema (texto + fotos opcionales) y opcionalmente la materia/área.
- El sistema **clasifica el área** (Electrónica, Control, Mecánica, Programación, Robótica, Automatización) y lo ayuda.
- **Antes de responder, busca en el foro** problemas parecidos ya resueltos (estilo "googleas tu duda y alguien ya la tuvo").
- Si no existe, ofrece **publicar** el problema y su solución (editable, sin datos privados) para ayudar a otros.
- **Sin cuenta:** puede buscar, leer y preguntar (con límite de preguntas por persona/IP para no agotar Gemini). No se guarda progreso.
- **Con cuenta:** publicar, comentar, guardar progreso, profundizar. Se puede publicar **anónimo**.
- Cualquier persona con cuenta puede entrar (no solo alumnos/profes).

### 2. Componente de SISTEMA EXPERTO (lo que justifica la materia — no debe perderse)
Diferencia clave a defender en la exposición: **"La IA percibe, el sistema experto decide."**
- **Base de conocimiento:** reglas SI–ENTONCES explícitas por área (≈8–12 reglas por área, una área más completa como estrella de la demo; Electrónica/Arduino es buena candidata).
- **Motor de inferencia:** encadenamiento hacia adelante; el sistema hace preguntas para obtener hechos faltantes.
- **Módulo de explicación:** mostrar **en pantalla el razonamiento** (qué reglas se activaron, en qué orden, por qué). Es el momento "wow" de la demo.
- **Razonamiento basado en casos (CBR):** el foro funciona como base de casos; problemas resueltos y validados se reutilizan → "un sistema experto que aprende de su comunidad".
- **Gemini** se usa para: entender lenguaje natural, extraer hechos del texto/fotos, clasificar área y explicar en lenguaje sencillo. Las decisiones de diagnóstico vienen de las reglas.

### 3. MecaStudy (sección de estudio)
- El usuario elige semestre / materia / unidad / tema.
- Si la materia tiene programa cargado, adapta el contenido a esos temas. Si no, **pregunta al usuario qué temas se ven** (o que suba el temario/foto) y lo **guarda** para que el siguiente alumno ya lo tenga.
- Genera: teoría paso a paso, fichas de estudio, problemas con solución, experimentos/ejercicios físicos para hacer en casa, repaso de materiales de clase subidos (fotos/apuntes), modo examen (simulacro con calificación).

### 4. Contexto CUCSur (base de conocimiento local)
- Materias por semestre, programas de materia (temas por unidad), laboratorios y equipo.
- Equipo conocido: robot **KUKA** y robot colaborativo **UR7e** (confirmado).
- ✅ Datos recibidos: ver `datos/cucsur.md` (plan por semestre, labs, equipo) y `datos/fichas_temarios.json` (temas por unidad). **No inventar** materias ni laboratorios.

## Pendientes con Daniela
- **Recordarle** que suba los programas de Plan de Negocios y materias administrativas (Liderazgo, Ética, Derecho Laboral, Formulación y Evaluación de Proyectos, Taller de Lectura y Redacción, Seminarios) para agregarlos a `datos/fichas_temarios.json`.
- Inicio de sesión con Google: hacerlo después de publicar en Vercel (necesita la URL final). Apple no (cuesta). Passkeys no (Supabase no lo trae listo).
- La página es para cualquier persona (alumnos, profes, externos): los datos de estudiante del perfil son opcionales.

## Diseño visual (pedido de Daniela)
- **Tema claro** (Daniela NO quiere colores oscuros). Basado en el logo IMECA: naranja y blanco.
- Fondo blanco/hueso, texto gris carbón, naranja solo como acento (botones principales, enlaces, detalles), no en superficies grandes. Sin neón ni degradados llamativos.
- Todos los colores como variables en un solo lugar (`src/app/globals.css`) para poder cambiarlos fácil después.
- Que no se vea "hecho por IA": sin emojis, sin brillos, sin frases tipo "✨ potenciado por IA". Iconos de línea discretos.

## Stack y cuentas (ya decidido)
- **Framework:** Next.js (App Router) + TypeScript + Tailwind. Diseño claro y profesional (ver "Diseño visual").
- **Hosting:** Vercel (gratis), conectado al repo de GitHub → deploy automático. *(Pendiente crear cuenta.)*
- **GitHub:** usuario `danielaramirez14`. Repo sugerido: `mecabox`.
- **Base de datos + auth + storage de fotos:** Supabase (plan Free), proyecto `mecabox`, región Americas, Data API y RLS automáticos activados.
  - Página publicada: https://mecabox-lab.vercel.app (también mecabox-self.vercel.app). Ya no usar mecabox-cucsur.
  - `NEXT_PUBLIC_SUPABASE_URL=https://xkxacxxxatuvmqgepygg.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_t2C6UbALT83_TZMt-oYCKQ_Hcbild2U`
  - La contraseña de la base de datos la tiene Daniela guardada (no está aquí).
- **IA dentro de la página:** **Google Gemini (gratis)**. Daniela ya tiene la clave.
  - ⚠️ La clave es del **formato nuevo que empieza con `AQ.`** (no `AIza`). Usar el endpoint nativo `generativelanguage.googleapis.com` enviando la clave en el header `x-goog-api-key` (o el SDK oficial `@google/genai`). **No** usar el endpoint compatible con OpenAI (rechaza claves `AQ.`).
  - La clave va **solo** como variable de entorno del servidor (`GEMINI_API_KEY`) en `.env.local` y en Vercel. **Nunca** en el código ni en GitHub. Llamadas a Gemini siempre desde rutas del servidor (API routes).
- Todo debe ser **gratis** para Daniela.

## Estado y siguientes pasos
1. ✅ Clave de Gemini creada.
2. ✅ Cuenta GitHub (`danielaramirez14`).
3. ✅ Proyecto Supabase creado (datos arriba).
4. ⏳ Instalar Git en Windows y abrir Claude Code (pestaña "Code" de la app de escritorio de Claude) en una carpeta `MecaBox`.
5. ⏳ Daniela envía datos de CUCSur (materias, programas, labs) en un solo mensaje.
6. ⏳ Construir la página completa, crear tablas/políticas en Supabase, probar.
7. ⏳ Crear cuenta de Vercel, conectar repo, poner variables de entorno, publicar.
8. ⏳ Revisar reglas con Daniela, sembrar el foro con algunos problemas reales resueltos, preparar la demo en vivo (un caso donde se vea el razonamiento del sistema experto).
