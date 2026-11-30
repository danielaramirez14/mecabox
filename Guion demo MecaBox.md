# Guion de la demo — MecaBox (≈ 7 minutos)

**Antes de empezar (5 min antes):**
- Abrir https://mecabox-lab.vercel.app en la compu del proyector, con tu sesión iniciada.
- Tener otra pestaña en **Base de conocimiento** por si preguntan por las reglas.
- Probar una consulta rápida para que la IA "despierte".
- Si falla el internet: tener abiertas las capturas del reporte como respaldo.

---

## 1. Presentación (30 s) — Página de inicio
> "Mi proyecto empezó como MecaLab, un simulador de un brazo robótico. Al avanzar me di cuenta de que no respondía a lo que pide la materia ni a una necesidad real, así que lo redirigí a **MecaBox**, cuyo lema es **"Abre la caja, encuentra la solución"**: una plataforma pública que combina un **sistema experto**, un **foro de casos resueltos** y una sección de **estudio**. La idea central es: **la IA percibe, el sistema experto decide**."

Señalar los números: 56 reglas, 41 diagnósticos, 60 materias con programa.

## 2. Razonamiento basado en casos (1 min) — Asistente
- Clic en el ejemplo **"Tengo un Arduino Uno con dos servos…"** → **Analizar problema**.
> "Antes de razonar desde cero, el sistema busca en el foro si alguien ya tuvo ese problema. Esto es razonamiento basado en casos: el foro es la base de casos."
- Abrir **Ver solución** del primer caso.
> "Si me sirve, termina aquí y el caso gana un voto para salir primero la próxima vez. Así el sistema aprende de su comunidad."

## 3. El momento clave: el motor de inferencia (2 min)
- **Nueva consulta** → ejemplo **"Mi Arduino Nano genérico no aparece en el IDE…"** → Analizar → **No me sirvieron, analiza mi caso**.
- Señalar el panel derecho **Razonamiento del sistema experto**:
> "La IA solo extrajo hechos: que uso un Arduino y que no aparece el puerto. Fíjense que tienen certeza 0.8 porque los percibió la IA. Con eso se activó la **regla E1** por encadenamiento hacia adelante y dedujo que hay un problema de comunicación USB."
- Abrir **¿Por qué me pregunta esto?**
> "El sistema no tiene suficientes hechos, así que pregunta lo que le falta para probar la regla E3."
- Responder **No** (cable) y **Sí** (placa clon CH340).
> "Mis respuestas tienen certeza 1.0. Se activa la **regla E4** y llega al diagnóstico: falta el controlador CH340, con su certeza calculada como factor de la regla por el mínimo de las premisas."
- Bajar a la explicación:
> "Hasta aquí decidió el sistema experto. Ahora la IA solo redacta la explicación en lenguaje sencillo, sin cambiar el diagnóstico."
- Mostrar **¿Se resolvió tu problema? → Sí** → **Publicar caso resuelto**.
> "Si se resolvió, lo publico y el siguiente estudiante ya lo encuentra. Si no, puedo preguntar a la comunidad."

## 4. Base de conocimiento (45 s)
- Ir a **Base de conocimiento**.
> "Estas son las reglas SI–ENTONCES por área, con su factor de certeza y su justificación. Están escritas de forma explícita: cualquiera puede revisarlas, no es una caja negra."

## 5. Foro y comunidad (1 min)
- Ir a **Foro**, abrir una publicación.
> "Se puede publicar con tu nombre de usuario o de forma **anónima** (nadie puede saber quién fue), subir fotos, votar 'me sirvió' y marcar la respuesta que resolvió el caso. Hay perfiles, seguidores y notificaciones, también por correo. Todo pasa por un filtro de lenguaje inapropiado y una revisión con IA; además, cualquiera puede **reportar** contenido, y yo lo reviso desde una página de **administración** donde puedo restringir o suspender cuentas."

## 6. MecaStudy (1 min)
- Ir a **MecaStudy** → 5° → **Microcontroladores** → marcar 2 o 3 temas → **Simulacro** → **Generar**.
> "Los temas vienen de las fichas de identificación de curso. Puedo estudiar toda la materia, una unidad o temas sueltos, y generar teoría, fichas, problemas, experimentos para hacer en casa o un simulacro calificado. Mis sesiones se guardan para continuar después."

## 7. Cierre (30 s)
> "MecaBox está publicada y la puede usar cualquier persona. Usé Claude Code como asistente de desarrollo, Next.js, Supabase, Gemini y Vercel, todo en planes gratuitos. Lo más importante: aunque usa IA, **las decisiones se toman con reglas explícitas y explicables**, que es lo que define a un sistema experto."

---

**Si preguntan…**
- *¿Por qué no solo usar ChatGPT/Gemini?* → La IA puede inventar; aquí el diagnóstico es trazable: se ve qué regla, con qué hechos y con qué certeza.
- *¿Cómo aprende?* → Por casos: cada problema resuelto en el foro se reutiliza en las siguientes búsquedas.
- *¿Qué pasa si ninguna regla aplica?* → Lo dice claramente, da una orientación marcada como generativa y ofrece preguntar a la comunidad.
- *¿Es segura?* → Las contraseñas las maneja Supabase cifradas, cada tabla tiene reglas de acceso, las claves secretas solo están en el servidor y pasé el asesor de seguridad de Supabase.
- *¿Cuántas reglas tiene?* → 96 en 6 áreas (16 por área), con 79 diagnósticos posibles. Se basan en fallas típicas de libros y manuales; el siguiente paso es validarlas con profesores.
