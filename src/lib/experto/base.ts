import type { Diagnostico, Hecho, Regla } from "./tipos";
import { HECHOS_AMPLIACION, REGLAS_AMPLIACION, DIAGNOSTICOS_AMPLIACION } from "./ampliacion";

/* =====================================================================
   BASE DE CONOCIMIENTO DE MECABOX
   Hechos (preguntables o intermedios), reglas SI–ENTONCES y diagnósticos.
   16 reglas por área (96 en total); la ampliación de 40 reglas está en ampliacion.ts.
   ===================================================================== */

export const HECHOS: Hecho[] = [
  // ---------------- ELECTRÓNICA / ARDUINO ----------------
  { id: "usa_arduino", area: "electronica", texto: "Se usa una placa Arduino o similar", pregunta: "¿Estás usando una placa Arduino (Uno, Nano, Mega) o similar?" },
  { id: "placa_no_reconocida", area: "electronica", texto: "La computadora no reconoce la placa / no aparece el puerto COM", pregunta: "¿La computadora no reconoce la placa o no aparece el puerto COM en el IDE?" },
  { id: "error_subida", area: "electronica", texto: "Falla al subir el programa (avrdude, not in sync, timeout)", pregunta: "¿Te sale un error al subir el programa (por ejemplo 'avrdude: not in sync' o 'timeout')?" },
  { id: "cable_solo_carga", area: "electronica", texto: "El cable USB podría ser solo de carga", pregunta: "¿El cable USB es de cargador de celular o no has probado con otro cable que transmita datos?" },
  { id: "placa_clon_ch340", area: "electronica", texto: "La placa es un clon con chip CH340", pregunta: "¿Tu placa es genérica/clon (el chip USB dice CH340 o CH341)?" },
  { id: "pines_0_1_ocupados", area: "electronica", texto: "Hay algo conectado a los pines 0 (RX) y 1 (TX)", pregunta: "¿Tienes algo conectado a los pines digitales 0 (RX) o 1 (TX), como un Bluetooth HC-05?" },
  { id: "puerto_ocupado", area: "electronica", texto: "Otro programa está usando el puerto serie", pregunta: "¿Tienes abierto el Monitor Serie u otro programa que use el puerto (otro IDE, Processing, Python)?" },
  { id: "usa_carga_inductiva", area: "electronica", texto: "Hay motores, servos, relés o solenoides en el circuito", pregunta: "¿Tu circuito tiene motores, servos, relés o solenoides?" },
  { id: "alimenta_desde_arduino", area: "electronica", texto: "Las cargas se alimentan desde el pin 5V del Arduino o del USB", pregunta: "¿Esos motores/servos/relés se alimentan directamente del pin 5V del Arduino o del USB?" },
  { id: "se_reinicia", area: "electronica", texto: "La placa se reinicia o se comporta de forma errática", pregunta: "¿La placa se reinicia sola o se comporta raro cuando algo se activa?" },
  { id: "lecturas_erraticas", area: "electronica", texto: "Las lecturas de entradas/sensores son aleatorias o inestables", pregunta: "¿Las lecturas de tus entradas o sensores cambian solas o salen valores aleatorios?" },
  { id: "usa_boton", area: "electronica", texto: "Se lee un botón o interruptor con digitalRead", pregunta: "¿Estás leyendo un botón o interruptor con digitalRead?" },
  { id: "tiene_resistencia_pull", area: "electronica", texto: "La entrada tiene resistencia pull-up/pull-down (o INPUT_PULLUP)", pregunta: "¿Ese botón tiene resistencia pull-up/pull-down o usas pinMode(pin, INPUT_PULLUP)?" },
  { id: "fuentes_separadas", area: "electronica", texto: "Se usan dos o más fuentes de alimentación", pregunta: "¿Usas más de una fuente de alimentación (por ejemplo, batería para motores y USB para el Arduino)?" },
  { id: "gnd_comun", area: "electronica", texto: "Las tierras (GND) de todas las fuentes están unidas", pregunta: "¿Están unidas las tierras (GND) de todas las fuentes y el Arduino?" },
  { id: "placa_no_enciende", area: "electronica", texto: "La placa no enciende (LED ON apagado)", pregunta: "¿La placa no enciende (el LED de ON está apagado)?" },
  { id: "componente_caliente", area: "electronica", texto: "Algún componente o el regulador se calienta mucho", pregunta: "¿Algún componente, el regulador o el chip se calienta demasiado al tocarlo?" },
  { id: "led_no_enciende", area: "electronica", texto: "Un LED no enciende", pregunta: "¿El problema es que un LED no enciende?" },
  { id: "led_polaridad_invertida", area: "electronica", texto: "El LED podría estar al revés (ánodo/cátodo invertidos)", pregunta: "¿Revisaste que la pata larga del LED (ánodo) vaya hacia el pin/positivo? ¿Podría estar al revés?" },
  { id: "led_sin_resistencia", area: "electronica", texto: "El LED se conectó sin resistencia limitadora", pregunta: "¿Conectaste el LED sin resistencia (por ejemplo, directo a 5V o al pin)?" },
  { id: "problema_comunicacion", area: "electronica", texto: "Existe un problema de comunicación USB–placa" },
  { id: "problema_alimentacion", area: "electronica", texto: "Existe una caída de voltaje por exceso de consumo" },
  { id: "entrada_flotante", area: "electronica", texto: "La entrada digital está flotando" },
  { id: "corto_circuito", area: "electronica", texto: "Probable cortocircuito en la alimentación" },

  // ---------------- CONTROL ----------------
  { id: "usa_pid", area: "control", texto: "Se usa un controlador P, PI o PID", pregunta: "¿Estás usando un controlador P, PI o PID?" },
  { id: "respuesta_oscila", area: "control", texto: "La respuesta oscila y tarda en estabilizarse (o no se estabiliza)", pregunta: "¿La salida oscila alrededor del valor deseado y le cuesta estabilizarse?" },
  { id: "sobreimpulso_grande", area: "control", texto: "Hay un sobreimpulso grande (se pasa mucho del setpoint)", pregunta: "¿La salida se pasa mucho del valor deseado antes de bajar (sobreimpulso grande)?" },
  { id: "error_estacionario", area: "control", texto: "Queda un error permanente respecto al setpoint", pregunta: "¿La salida se estabiliza pero nunca llega exactamente al valor deseado (queda un error fijo)?" },
  { id: "sin_integral", area: "control", texto: "La acción integral está en cero (Ki = 0)", pregunta: "¿Tienes la ganancia integral en cero (Ki = 0) o solo usas control P?" },
  { id: "actuador_satura", area: "control", texto: "El actuador llega a su límite (PWM 100%, voltaje máximo)", pregunta: "¿El actuador llega a su límite (PWM al 100 %, voltaje máximo) durante un buen rato?" },
  { id: "senal_ruidosa", area: "control", texto: "La medición del sensor tiene mucho ruido", pregunta: "¿La señal del sensor tiene mucho ruido o brincos?" },
  { id: "usa_derivativa", area: "control", texto: "Se usa acción derivativa (Kd > 0)", pregunta: "¿Usas acción derivativa (Kd mayor que cero)?" },
  { id: "muestreo_lento", area: "control", texto: "El periodo de muestreo es grande comparado con la dinámica", pregunta: "¿Tu lazo de control se ejecuta lento (por ejemplo con delay() grandes o cada >50 ms en un sistema rápido)?" },
  { id: "respuesta_lenta", area: "control", texto: "El sistema responde muy lento", pregunta: "¿El sistema tarda demasiado en llegar al valor deseado?" },
  { id: "ganancia_excesiva", area: "control", texto: "La ganancia proporcional es excesiva" },
  { id: "windup", area: "control", texto: "Hay acumulación integral (windup)" },

  // ---------------- MECÁNICA ----------------
  { id: "vibracion_excesiva", area: "mecanica", texto: "Hay vibración excesiva", pregunta: "¿El mecanismo vibra más de lo normal?" },
  { id: "vibra_con_velocidad", area: "mecanica", texto: "La vibración aumenta con la velocidad de giro", pregunta: "¿La vibración aumenta cuando sube la velocidad de giro?" },
  { id: "ejes_desalineados", area: "mecanica", texto: "Los ejes o el acoplamiento podrían estar desalineados", pregunta: "¿El motor y el eje que mueve están unidos por un acoplamiento que podría estar desalineado?" },
  { id: "ruido_rodamiento", area: "mecanica", texto: "Hay ruido metálico o zumbido en rodamientos", pregunta: "¿Escuchas un zumbido o ruido metálico que viene de los rodamientos/baleros?" },
  { id: "rodamiento_caliente", area: "mecanica", texto: "El rodamiento se calienta", pregunta: "¿El rodamiento o la chumacera se calienta al operar?" },
  { id: "juego_mecanico", area: "mecanica", texto: "Hay juego (backlash) al invertir el giro", pregunta: "¿Al cambiar el sentido de giro hay un 'juego' o retraso antes de que se mueva la salida?" },
  { id: "usa_engranes", area: "mecanica", texto: "La transmisión usa engranes", pregunta: "¿La transmisión es por engranes?" },
  { id: "grieta_pieza", area: "mecanica", texto: "Una pieza se agrietó o rompió", pregunta: "¿Alguna pieza se agrietó o se rompió?" },
  { id: "carga_ciclica", area: "mecanica", texto: "La pieza soporta carga repetitiva/cíclica", pregunta: "¿Esa pieza soporta cargas que se repiten (giros, golpes, vibración continua)?" },
  { id: "tornillos_aflojan", area: "mecanica", texto: "Los tornillos se aflojan solos", pregunta: "¿Los tornillos o tuercas se aflojan solos con el uso?" },
  { id: "desbalance", area: "mecanica", texto: "Hay desbalance en el elemento giratorio" },
  { id: "falla_rodamiento", area: "mecanica", texto: "Hay falla o mala lubricación de rodamiento" },

  // ---------------- PROGRAMACIÓN ----------------
  { id: "error_compilacion", area: "programacion", texto: "El código no compila", pregunta: "¿El código no compila (marca error antes de ejecutarse)?" },
  { id: "msg_not_declared", area: "programacion", texto: "El error dice 'was not declared in this scope' o 'undefined'", pregunta: "¿El error dice algo como 'was not declared in this scope' o 'is not defined'?" },
  { id: "msg_expected", area: "programacion", texto: "El error dice 'expected ; before…' o 'expected }'", pregunta: "¿El error dice 'expected ...' (por ejemplo 'expected ; before')?" },
  { id: "programa_congela", area: "programacion", texto: "El programa se congela o deja de responder", pregunta: "¿El programa se queda congelado o deja de responder a botones/sensores?" },
  { id: "usa_delay", area: "programacion", texto: "Se usa delay() o sleep() largos", pregunta: "¿Usas delay() o sleep() largos dentro del ciclo principal?" },
  { id: "varias_tareas", area: "programacion", texto: "El programa debe atender varias cosas a la vez", pregunta: "¿Tu programa tiene que atender varias cosas al mismo tiempo (leer botones, mover motores, mostrar datos)?" },
  { id: "serial_basura", area: "programacion", texto: "El Monitor Serie muestra caracteres raros", pregunta: "¿El Monitor Serie muestra caracteres raros o basura?" },
  { id: "baud_distinto", area: "programacion", texto: "La velocidad del monitor no coincide con Serial.begin()", pregunta: "¿La velocidad (baudios) del Monitor Serie podría ser distinta a la de Serial.begin()?" },
  { id: "indice_fuera", area: "programacion", texto: "Se accede a arreglos con índices que pueden salirse del rango", pregunta: "¿Usas arreglos/listas y algún índice podría salirse del tamaño (por ejemplo i <= N en lugar de i < N)?" },
  { id: "valores_extranos", area: "programacion", texto: "Aparecen valores extraños o el programa falla al azar", pregunta: "¿Aparecen valores extraños en variables o fallas al azar?" },
  { id: "error_sintaxis", area: "programacion", texto: "Hay un error de sintaxis" },
  { id: "bloqueo_por_delay", area: "programacion", texto: "El programa está bloqueado por esperas" },

  // ---------------- ROBÓTICA ----------------
  { id: "robot_ur", area: "robotica", texto: "El robot es un Universal Robots (UR7e)", pregunta: "¿Estás trabajando con el robot colaborativo UR7e (Universal Robots)?" },
  { id: "robot_kuka", area: "robotica", texto: "El robot es un KUKA", pregunta: "¿Estás trabajando con el brazo KUKA?" },
  { id: "paro_protectivo", area: "robotica", texto: "El robot hace paro protectivo / detecta colisión sin chocar", pregunta: "¿El robot se detiene con 'paro protectivo' o 'colisión detectada' aunque no chocó con nada?" },
  { id: "payload_no_configurado", area: "robotica", texto: "La carga útil (payload) y su centro de gravedad no están configurados", pregunta: "¿Instalaste una herramienta o pinza sin configurar su masa (payload) y centro de gravedad?" },
  { id: "punto_desplazado", area: "robotica", texto: "El robot llega a un punto desplazado del esperado", pregunta: "¿El robot llega a los puntos pero con la herramienta desplazada del lugar esperado?" },
  { id: "tcp_no_calibrado", area: "robotica", texto: "El TCP (punto central de la herramienta) no está calibrado", pregunta: "¿El TCP (Tool Center Point) de la herramienta no está configurado o calibrado?" },
  { id: "movimiento_brusco", area: "robotica", texto: "Hay giros bruscos o error en movimiento lineal", pregunta: "¿En movimientos lineales el robot hace giros bruscos de muñeca o marca error de singularidad?" },
  { id: "ejes_4_6_alineados", area: "robotica", texto: "Los ejes 4 y 6 quedan alineados en la trayectoria", pregunta: "¿En esa zona los ejes de la muñeca (4 y 6) quedan casi alineados?" },
  { id: "punto_lejano", area: "robotica", texto: "El punto objetivo está cerca del límite de alcance", pregunta: "¿El punto al que quieres llegar está muy lejos o muy cerca de la base del robot?" },
  { id: "error_alcance", area: "robotica", texto: "El controlador indica que el punto no es alcanzable", pregunta: "¿El controlador dice que el punto no es alcanzable o no encuentra solución de cinemática inversa?" },
  { id: "singularidad", area: "robotica", texto: "El robot pasa por una singularidad de muñeca" },
  { id: "error_herramienta", area: "robotica", texto: "La configuración de herramienta es incorrecta" },

  // ---------------- AUTOMATIZACIÓN ----------------
  { id: "plc_no_lee_sensor", area: "automatizacion", texto: "El PLC no detecta la señal del sensor", pregunta: "¿El PLC no detecta la señal de un sensor?" },
  { id: "led_sensor_enciende", area: "automatizacion", texto: "El LED propio del sensor sí enciende al detectar", pregunta: "¿El LED propio del sensor sí enciende cuando detecta?" },
  { id: "sensor_npn_pnp_distinto", area: "automatizacion", texto: "El tipo de sensor (NPN/PNP) podría no coincidir con la entrada del PLC (sink/source)", pregunta: "¿Revisaste si el sensor es NPN o PNP y si coincide con el tipo de entrada del PLC (sink/source)?" },
  { id: "material_no_metalico", area: "automatizacion", texto: "Se intenta detectar material no metálico con sensor inductivo", pregunta: "¿Usas un sensor inductivo para detectar algo que no es metal (plástico, madera, cartón)?" },
  { id: "cilindro_no_se_mueve", area: "automatizacion", texto: "El cilindro neumático no se mueve", pregunta: "¿El cilindro neumático no se mueve?" },
  { id: "manometro_sin_presion", area: "automatizacion", texto: "El manómetro de la unidad FRL marca poca o nula presión", pregunta: "¿El manómetro de la unidad de mantenimiento (FRL) marca poca o nada de presión?" },
  { id: "valvula_sin_senal", area: "automatizacion", texto: "La bobina de la electroválvula no recibe señal (LED apagado)", pregunta: "¿El LED de la bobina de la electroválvula se queda apagado cuando debería activarse?" },
  { id: "cilindro_golpea", area: "automatizacion", texto: "El cilindro se mueve muy rápido y golpea al final", pregunta: "¿El cilindro sale o entra demasiado rápido y golpea al final de carrera?" },
  { id: "salida_activa_sin_carga", area: "automatizacion", texto: "La salida del PLC está activa pero la carga no funciona", pregunta: "¿El LED de la salida del PLC enciende pero la carga (motor, lámpara, válvula) no funciona?" },
  { id: "bobina_duplicada", area: "automatizacion", texto: "La misma bobina/salida se escribe en dos lugares del ladder", pregunta: "¿En tu programa ladder la misma salida (bobina) aparece en más de un renglón?" },
  { id: "salida_no_responde_ladder", area: "automatizacion", texto: "Una salida no hace lo que indica su renglón", pregunta: "¿Una salida no obedece al renglón que debería activarla?" },
  { id: "falla_neumatica", area: "automatizacion", texto: "Hay una falla en el suministro neumático" },
  ...HECHOS_AMPLIACION,
];

export const REGLAS: Regla[] = [
  // ---------------- ELECTRÓNICA (estrella de la demo) ----------------
  { id: "E1", area: "electronica", si: [{ hecho: "usa_arduino", valor: true }, { hecho: "placa_no_reconocida", valor: true }], entonces: "problema_comunicacion", fc: 0.9, porque: "Si la PC no enumera el dispositivo USB, la falla está entre el cable, el driver o el convertidor USB-serie." },
  { id: "E2", area: "electronica", si: [{ hecho: "error_subida", valor: true }], entonces: "problema_comunicacion", fc: 0.7, porque: "Un error de avrdude indica que el bootloader no respondió por el puerto serie." },
  { id: "E3", area: "electronica", si: [{ hecho: "problema_comunicacion", valor: true }, { hecho: "cable_solo_carga", valor: true }], entonces: "D_CABLE_CARGA", fc: 0.9, porque: "Muchos cables de cargador no tienen las líneas de datos D+ y D-." },
  { id: "E4", area: "electronica", si: [{ hecho: "problema_comunicacion", valor: true }, { hecho: "placa_clon_ch340", valor: true }, { hecho: "cable_solo_carga", valor: false }], entonces: "D_DRIVER_CH340", fc: 0.85, porque: "Las placas clon usan el chip CH340, que en Windows requiere instalar su controlador." },
  { id: "E5", area: "electronica", si: [{ hecho: "error_subida", valor: true }, { hecho: "pines_0_1_ocupados", valor: true }], entonces: "D_PINES_SERIE", fc: 0.9, porque: "Los pines 0 y 1 son el mismo puerto serie que usa el bootloader para cargar el programa." },
  { id: "E6", area: "electronica", si: [{ hecho: "error_subida", valor: true }, { hecho: "puerto_ocupado", valor: true }], entonces: "D_PUERTO_OCUPADO", fc: 0.85, porque: "Un puerto COM solo puede abrirlo un programa a la vez." },
  { id: "E7", area: "electronica", si: [{ hecho: "usa_carga_inductiva", valor: true }, { hecho: "alimenta_desde_arduino", valor: true }], entonces: "problema_alimentacion", fc: 0.85, porque: "Motores y relés consumen picos de corriente mayores a los ~500 mA que entrega el USB." },
  { id: "E8", area: "electronica", si: [{ hecho: "se_reinicia", valor: true }, { hecho: "usa_carga_inductiva", valor: true }], entonces: "problema_alimentacion", fc: 0.8, porque: "Un reinicio al activar una carga indica caída de voltaje (brown-out) en el microcontrolador." },
  { id: "E9", area: "electronica", si: [{ hecho: "problema_alimentacion", valor: true }], entonces: "D_FUENTE_EXTERNA", fc: 0.9, porque: "La solución es separar la potencia de la lógica con fuente externa y tierra común." },
  { id: "E10", area: "electronica", si: [{ hecho: "lecturas_erraticas", valor: true }, { hecho: "usa_boton", valor: true }, { hecho: "tiene_resistencia_pull", valor: false }], entonces: "entrada_flotante", fc: 0.9, porque: "Una entrada CMOS sin referencia capta ruido y lee 0 y 1 al azar." },
  { id: "E11", area: "electronica", si: [{ hecho: "entrada_flotante", valor: true }], entonces: "D_PULLUP", fc: 0.95, porque: "Una resistencia pull-up/pull-down fija el nivel lógico cuando el botón está abierto." },
  { id: "E12", area: "electronica", si: [{ hecho: "lecturas_erraticas", valor: true }, { hecho: "fuentes_separadas", valor: true }, { hecho: "gnd_comun", valor: false }], entonces: "D_TIERRA_COMUN", fc: 0.9, porque: "Sin GND común, los voltajes no tienen la misma referencia y las señales no se interpretan bien." },
  { id: "E13", area: "electronica", si: [{ hecho: "placa_no_enciende", valor: true }, { hecho: "componente_caliente", valor: true }], entonces: "corto_circuito", fc: 0.85, porque: "Calentamiento sin encendido indica corriente excesiva: típico de un corto." },
  { id: "E14", area: "electronica", si: [{ hecho: "corto_circuito", valor: true }], entonces: "D_CORTO", fc: 0.9, porque: "Hay que aislar el corto antes de dañar el regulador o el puerto USB." },
  { id: "E15", area: "electronica", si: [{ hecho: "led_no_enciende", valor: true }, { hecho: "led_polaridad_invertida", valor: true }], entonces: "D_LED_POLARIDAD", fc: 0.9, porque: "Un diodo solo conduce en polarización directa (ánodo a positivo)." },
  { id: "E16", area: "electronica", si: [{ hecho: "led_no_enciende", valor: true }, { hecho: "led_sin_resistencia", valor: true }], entonces: "D_LED_QUEMADO", fc: 0.8, porque: "Sin resistencia la corriente excede los ~20 mA nominales y el LED se daña." },

  // ---------------- CONTROL ----------------
  { id: "C1", area: "control", si: [{ hecho: "usa_pid", valor: true }, { hecho: "respuesta_oscila", valor: true }, { hecho: "sobreimpulso_grande", valor: true }], entonces: "ganancia_excesiva", fc: 0.8, porque: "Kp alto reduce el amortiguamiento del lazo cerrado y aumenta el sobreimpulso." },
  { id: "C2", area: "control", si: [{ hecho: "ganancia_excesiva", valor: true }], entonces: "D_BAJAR_KP", fc: 0.85, porque: "Reducir Kp o agregar acción derivativa aumenta el amortiguamiento." },
  { id: "C3", area: "control", si: [{ hecho: "error_estacionario", valor: true }, { hecho: "sin_integral", valor: true }], entonces: "D_AGREGAR_KI", fc: 0.9, porque: "Un control solo P deja error en estado estacionario ante escalón en sistemas tipo 0." },
  { id: "C4", area: "control", si: [{ hecho: "actuador_satura", valor: true }, { hecho: "sobreimpulso_grande", valor: true }, { hecho: "sin_integral", valor: false }], entonces: "windup", fc: 0.85, porque: "Mientras el actuador satura, el integrador sigue acumulando error y luego provoca sobreimpulso." },
  { id: "C5", area: "control", si: [{ hecho: "windup", valor: true }], entonces: "D_ANTIWINDUP", fc: 0.9, porque: "Limitar o congelar el integrador cuando hay saturación evita la acumulación." },
  { id: "C6", area: "control", si: [{ hecho: "senal_ruidosa", valor: true }, { hecho: "usa_derivativa", valor: true }], entonces: "D_FILTRO_DERIVATIVO", fc: 0.85, porque: "La derivada amplifica el ruido de alta frecuencia." },
  { id: "C7", area: "control", si: [{ hecho: "respuesta_oscila", valor: true }, { hecho: "muestreo_lento", valor: true }], entonces: "D_MUESTREO", fc: 0.75, porque: "Un periodo de muestreo grande agrega retardo y reduce el margen de fase." },
  { id: "C8", area: "control", si: [{ hecho: "respuesta_lenta", valor: true }, { hecho: "actuador_satura", valor: false }, { hecho: "usa_pid", valor: true }], entonces: "D_SUBIR_KP", fc: 0.7, porque: "Si el actuador no está al límite, hay margen para aumentar la ganancia." },

  // ---------------- MECÁNICA ----------------
  { id: "M1", area: "mecanica", si: [{ hecho: "vibracion_excesiva", valor: true }, { hecho: "vibra_con_velocidad", valor: true }], entonces: "desbalance", fc: 0.7, porque: "La fuerza de desbalance crece con el cuadrado de la velocidad angular (F = m·e·ω²)." },
  { id: "M2", area: "mecanica", si: [{ hecho: "desbalance", valor: true }, { hecho: "ejes_desalineados", valor: false }], entonces: "D_BALANCEO", fc: 0.8, porque: "Descartada la desalineación, la causa más probable es masa excéntrica." },
  { id: "M3", area: "mecanica", si: [{ hecho: "vibracion_excesiva", valor: true }, { hecho: "ejes_desalineados", valor: true }], entonces: "D_ALINEACION", fc: 0.85, porque: "La desalineación genera cargas cíclicas en acoplamiento y rodamientos." },
  { id: "M4", area: "mecanica", si: [{ hecho: "ruido_rodamiento", valor: true }, { hecho: "rodamiento_caliente", valor: true }], entonces: "falla_rodamiento", fc: 0.85, porque: "Ruido más temperatura indican fricción excesiva en el rodamiento." },
  { id: "M5", area: "mecanica", si: [{ hecho: "falla_rodamiento", valor: true }], entonces: "D_RODAMIENTO", fc: 0.9, porque: "Se debe lubricar o reemplazar antes de que se trabe o dañe el eje." },
  { id: "M6", area: "mecanica", si: [{ hecho: "juego_mecanico", valor: true }, { hecho: "usa_engranes", valor: true }], entonces: "D_BACKLASH", fc: 0.85, porque: "El juego entre dientes (backlash) produce zona muerta al invertir el giro." },
  { id: "M7", area: "mecanica", si: [{ hecho: "grieta_pieza", valor: true }, { hecho: "carga_ciclica", valor: true }], entonces: "D_FATIGA", fc: 0.85, porque: "Una pieza bajo carga cíclica puede fallar por fatiga aun con esfuerzos menores al de fluencia." },
  { id: "M8", area: "mecanica", si: [{ hecho: "tornillos_aflojan", valor: true }, { hecho: "vibracion_excesiva", valor: true }], entonces: "D_TORNILLOS", fc: 0.8, porque: "La vibración reduce la precarga de las uniones atornilladas." },

  // ---------------- PROGRAMACIÓN ----------------
  { id: "P1", area: "programacion", si: [{ hecho: "error_compilacion", valor: true }, { hecho: "msg_expected", valor: true }], entonces: "error_sintaxis", fc: 0.9, porque: "'expected' indica que el compilador esperaba un símbolo que falta." },
  { id: "P2", area: "programacion", si: [{ hecho: "error_sintaxis", valor: true }], entonces: "D_SINTAXIS", fc: 0.9, porque: "El error real suele estar en la línea anterior a la que marca el compilador." },
  { id: "P3", area: "programacion", si: [{ hecho: "error_compilacion", valor: true }, { hecho: "msg_not_declared", valor: true }], entonces: "D_NO_DECLARADA", fc: 0.9, porque: "La variable no existe en ese ámbito (scope) o está mal escrita." },
  { id: "P4", area: "programacion", si: [{ hecho: "programa_congela", valor: true }, { hecho: "usa_delay", valor: true }], entonces: "bloqueo_por_delay", fc: 0.8, porque: "delay() detiene todo el programa; nada más se ejecuta mientras espera." },
  { id: "P5", area: "programacion", si: [{ hecho: "bloqueo_por_delay", valor: true }, { hecho: "varias_tareas", valor: true }], entonces: "D_MILLIS", fc: 0.9, porque: "Para multitarea cooperativa se usa temporización no bloqueante con millis()." },
  { id: "P6", area: "programacion", si: [{ hecho: "serial_basura", valor: true }, { hecho: "baud_distinto", valor: true }], entonces: "D_BAUDIOS", fc: 0.95, porque: "Emisor y receptor deben usar la misma velocidad para decodificar los bits." },
  { id: "P7", area: "programacion", si: [{ hecho: "valores_extranos", valor: true }, { hecho: "indice_fuera", valor: true }], entonces: "D_INDICE", fc: 0.85, porque: "Escribir fuera de un arreglo corrompe otras variables en memoria." },
  { id: "P8", area: "programacion", si: [{ hecho: "programa_congela", valor: true }, { hecho: "usa_delay", valor: false }, { hecho: "varias_tareas", valor: true }], entonces: "D_CICLO_BLOQUEANTE", fc: 0.6, porque: "Sin delay, un congelamiento suele venir de un while que nunca termina." },

  // ---------------- ROBÓTICA ----------------
  { id: "R1", area: "robotica", si: [{ hecho: "paro_protectivo", valor: true }, { hecho: "payload_no_configurado", valor: true }], entonces: "D_PAYLOAD", fc: 0.9, porque: "El robot estima el torque esperado con el payload; si no coincide con el real, interpreta la diferencia como colisión." },
  { id: "R2", area: "robotica", si: [{ hecho: "punto_desplazado", valor: true }, { hecho: "tcp_no_calibrado", valor: true }], entonces: "error_herramienta", fc: 0.85, porque: "Las posiciones se calculan para el TCP; si está mal definido, la punta real queda desplazada." },
  { id: "R3", area: "robotica", si: [{ hecho: "error_herramienta", valor: true }], entonces: "D_TCP", fc: 0.9, porque: "Calibrar el TCP corrige el desplazamiento en todos los puntos." },
  { id: "R4", area: "robotica", si: [{ hecho: "movimiento_brusco", valor: true }, { hecho: "ejes_4_6_alineados", valor: true }], entonces: "singularidad", fc: 0.85, porque: "Con los ejes 4 y 6 colineales se pierde un grado de libertad (singularidad de muñeca)." },
  { id: "R5", area: "robotica", si: [{ hecho: "singularidad", valor: true }], entonces: "D_SINGULARIDAD", fc: 0.9, porque: "Se evita cambiando la orientación o usando movimiento articular en esa zona." },
  { id: "R6", area: "robotica", si: [{ hecho: "error_alcance", valor: true }, { hecho: "punto_lejano", valor: true }], entonces: "D_ALCANCE", fc: 0.85, porque: "Fuera del espacio de trabajo la cinemática inversa no tiene solución." },
  { id: "R7", area: "robotica", si: [{ hecho: "paro_protectivo", valor: true }, { hecho: "robot_ur", valor: true }, { hecho: "payload_no_configurado", valor: false }], entonces: "D_SENSIBILIDAD_UR", fc: 0.6, porque: "En el UR7e los límites de seguridad (fuerza, momento, velocidad) pueden ser muy restrictivos para la tarea." },
  { id: "R8", area: "robotica", si: [{ hecho: "punto_desplazado", valor: true }, { hecho: "robot_kuka", valor: true }, { hecho: "tcp_no_calibrado", valor: false }], entonces: "D_BASE_KUKA", fc: 0.6, porque: "En KUKA los puntos se guardan respecto a un sistema BASE; si la base activa no es la correcta, todo se desplaza." },

  // ---------------- AUTOMATIZACIÓN ----------------
  { id: "A1", area: "automatizacion", si: [{ hecho: "plc_no_lee_sensor", valor: true }, { hecho: "led_sensor_enciende", valor: true }, { hecho: "sensor_npn_pnp_distinto", valor: true }], entonces: "D_NPN_PNP", fc: 0.9, porque: "Un sensor NPN (drena corriente) no activa una entrada que espera corriente entrante (PNP), y viceversa." },
  { id: "A2", area: "automatizacion", si: [{ hecho: "plc_no_lee_sensor", valor: true }, { hecho: "led_sensor_enciende", valor: false }, { hecho: "material_no_metalico", valor: true }], entonces: "D_TIPO_SENSOR", fc: 0.9, porque: "El sensor inductivo solo detecta metales; para otros materiales se usa capacitivo u óptico." },
  { id: "A3", area: "automatizacion", si: [{ hecho: "cilindro_no_se_mueve", valor: true }, { hecho: "manometro_sin_presion", valor: true }], entonces: "falla_neumatica", fc: 0.9, porque: "Sin presión de suministro el cilindro no puede generar fuerza." },
  { id: "A4", area: "automatizacion", si: [{ hecho: "falla_neumatica", valor: true }], entonces: "D_SUMINISTRO_AIRE", fc: 0.9, porque: "Hay que restablecer la presión antes de revisar la lógica." },
  { id: "A5", area: "automatizacion", si: [{ hecho: "cilindro_no_se_mueve", valor: true }, { hecho: "manometro_sin_presion", valor: false }, { hecho: "valvula_sin_senal", valor: true }], entonces: "D_SENAL_VALVULA", fc: 0.85, porque: "Con presión correcta pero sin energizar la bobina, la válvula no conmuta." },
  { id: "A6", area: "automatizacion", si: [{ hecho: "cilindro_golpea", valor: true }], entonces: "D_REGULADOR_CAUDAL", fc: 0.85, porque: "La velocidad del cilindro se controla estrangulando el aire de escape." },
  { id: "A7", area: "automatizacion", si: [{ hecho: "salida_activa_sin_carga", valor: true }], entonces: "D_CABLEADO_SALIDA", fc: 0.8, porque: "Si el PLC activa la salida, la falla está en el circuito externo: común, fusible, relé o carga." },
  { id: "A8", area: "automatizacion", si: [{ hecho: "salida_no_responde_ladder", valor: true }, { hecho: "bobina_duplicada", valor: true }], entonces: "D_BOBINA_DUPLICADA", fc: 0.9, porque: "En el escaneo del PLC, el último renglón que escribe una bobina es el que gana." },
  ...REGLAS_AMPLIACION,
];

export const DIAGNOSTICOS: Diagnostico[] = [
  // Electrónica
  { id: "D_CABLE_CARGA", area: "electronica", titulo: "Cable USB sin líneas de datos", causa: "El cable solo transmite energía, por eso la placa enciende pero la PC no la reconoce.", solucion: ["Usa un cable USB que sepas que transmite datos (por ejemplo, el de una impresora o uno con el que hayas pasado archivos al celular).", "Vuelve a abrir el IDE y revisa Herramientas → Puerto."] },
  { id: "D_DRIVER_CH340", area: "electronica", titulo: "Falta el controlador CH340", causa: "Las placas clon usan el convertidor USB-serie CH340, que Windows no siempre instala solo.", solucion: ["Descarga e instala el driver CH340/CH341 del fabricante (WCH).", "Desconecta y vuelve a conectar la placa.", "Verifica en el Administrador de dispositivos que aparezca 'USB-SERIAL CH340 (COMx)'.", "Selecciona ese COM en el IDE."] },
  { id: "D_PINES_SERIE", area: "electronica", titulo: "Los pines 0/1 interfieren con la carga del programa", causa: "El módulo conectado a RX/TX ocupa el mismo puerto serie que usa el bootloader.", solucion: ["Desconecta lo que esté en los pines 0 y 1 mientras subes el programa.", "Después reconéctalo, o mejor muévelo a otros pines usando SoftwareSerial."] },
  { id: "D_PUERTO_OCUPADO", area: "electronica", titulo: "El puerto serie está ocupado", causa: "Otro programa tiene abierto el puerto COM.", solucion: ["Cierra el Monitor/Plotter Serie y cualquier otro programa que use el puerto.", "Si persiste, desconecta y reconecta la placa y vuelve a subir."] },
  { id: "D_FUENTE_EXTERNA", area: "electronica", titulo: "Caída de voltaje por alimentar cargas desde el Arduino", causa: "Motores, servos y relés piden picos de corriente que el regulador/USB no puede dar; el voltaje cae y el microcontrolador se reinicia.", solucion: ["Alimenta motores/servos con una fuente externa adecuada (por ejemplo 5–6 V, ≥2 A para varios servos).", "Une el GND de la fuente externa con el GND del Arduino.", "Usa un driver (L298N, TB6612, módulo de relé con optoacoplador) en vez de conectar la carga directo al pin.", "Coloca un diodo de protección (flyback, p. ej. 1N4007) en paralelo con bobinas de relés y motores DC.", "Agrega un capacitor (100–470 µF) cerca de la carga para absorber picos."] },
  { id: "D_PULLUP", area: "electronica", titulo: "Entrada flotante: falta resistencia pull-up", causa: "Cuando el botón está abierto el pin no está conectado a nada y capta ruido.", solucion: ["Usa pinMode(pin, INPUT_PULLUP) y conecta el botón entre el pin y GND.", "Con pull-up la lógica se invierte: presionado = LOW.", "Alternativa: resistencia externa de 10 kΩ a GND (pull-down) o a 5V (pull-up)."] },
  { id: "D_TIERRA_COMUN", area: "electronica", titulo: "Falta tierra común entre fuentes", causa: "Las señales se miden respecto a GND; si cada fuente tiene su propia referencia, los niveles lógicos no coinciden.", solucion: ["Une con un cable los GND de todas las fuentes, módulos y el Arduino.", "No unas los positivos de fuentes distintas, solo las tierras."] },
  { id: "D_CORTO", area: "electronica", titulo: "Probable cortocircuito", causa: "Hay un camino de baja resistencia entre 5V/VIN y GND que calienta componentes e impide el encendido.", solucion: ["Desconecta la alimentación de inmediato.", "Retira todo lo conectado a la placa y prueba si enciende sola.", "Con el multímetro en continuidad, revisa que 5V y GND no estén unidos en la protoboard.", "Reconecta los módulos uno por uno para encontrar el culpable."] },
  { id: "D_LED_POLARIDAD", area: "electronica", titulo: "LED conectado al revés", causa: "El LED es un diodo: solo conduce si el ánodo (pata larga) está hacia el positivo.", solucion: ["Gira el LED: pata larga al pin (a través de la resistencia), pata corta/lado plano a GND."] },
  { id: "D_LED_QUEMADO", area: "electronica", titulo: "LED dañado por falta de resistencia", causa: "Sin resistencia limitadora la corriente supera la nominal del LED.", solucion: ["Reemplaza el LED.", "Calcula la resistencia: R = (5 V − 2 V) / 0.015 A ≈ 200 Ω; usa 220 Ω.", "Prueba el LED nuevo con su resistencia."] },
  // Control
  { id: "D_BAJAR_KP", area: "control", titulo: "Ganancia proporcional demasiado alta", causa: "Kp excesivo reduce el amortiguamiento: más sobreimpulso y oscilación.", solucion: ["Reduce Kp a la mitad y observa la respuesta.", "Agrega acción derivativa (Kd) para amortiguar.", "Ajusta con un método sistemático (Ziegler–Nichols o prueba y error documentada)."] },
  { id: "D_AGREGAR_KI", area: "control", titulo: "Falta acción integral", causa: "Un controlador solo proporcional deja error en estado estacionario.", solucion: ["Agrega una ganancia integral pequeña (Ki) y auméntala poco a poco.", "Vigila que no aparezca sobreimpulso excesivo."] },
  { id: "D_ANTIWINDUP", area: "control", titulo: "Windup del integrador", causa: "El actuador saturado no puede seguir la orden, pero el integrador sigue acumulando error.", solucion: ["Limita (clamp) el valor del término integral.", "Deja de integrar cuando la salida está saturada (anti-windup por integración condicional).", "Limita la salida al rango real del actuador (p. ej. 0–255 en PWM)."] },
  { id: "D_FILTRO_DERIVATIVO", area: "control", titulo: "La derivada amplifica el ruido", causa: "La acción derivativa responde a cambios rápidos, y el ruido es justamente eso.", solucion: ["Filtra la medición (promedio móvil o filtro pasa-bajas de primer orden).", "Aplica la derivada sobre la medición y no sobre el error.", "Reduce Kd si el filtro no es suficiente."] },
  { id: "D_MUESTREO", area: "control", titulo: "Periodo de muestreo demasiado grande", causa: "El retardo de muestreo reduce el margen de fase y desestabiliza el lazo.", solucion: ["Ejecuta el lazo a periodo fijo con millis() en lugar de delay().", "Regla práctica: muestrear al menos 10–20 veces más rápido que el ancho de banda del sistema."] },
  { id: "D_SUBIR_KP", area: "control", titulo: "Respuesta lenta por ganancia baja", causa: "El controlador tiene margen pero está ajustado de forma conservadora.", solucion: ["Aumenta Kp gradualmente.", "Si aparece sobreimpulso, compensa con Kd."] },
  // Mecánica
  { id: "D_BALANCEO", area: "mecanica", titulo: "Desbalance del elemento giratorio", causa: "Una masa excéntrica genera una fuerza que crece con la velocidad.", solucion: ["Revisa poleas, ruedas o hélices: suciedad, piezas flojas o deformadas.", "Realiza balanceo estático agregando o quitando masa.", "Para alta velocidad, considera balanceo dinámico."] },
  { id: "D_ALINEACION", area: "mecanica", titulo: "Desalineación de ejes", causa: "Ejes no colineales generan cargas cíclicas en acoplamiento y rodamientos.", solucion: ["Alinea con regla o reloj comparador (paralela y angular).", "Usa un acoplamiento flexible (tipo mandíbula o de fuelle).", "Verifica que la base del motor no tenga pata coja."] },
  { id: "D_RODAMIENTO", area: "mecanica", titulo: "Rodamiento dañado o mal lubricado", causa: "Fricción excesiva por falta de lubricante, contaminación o desgaste.", solucion: ["Lubrica según el fabricante.", "Si el ruido sigue, reemplaza el rodamiento.", "Revisa ajuste y precarga, y que no haya desalineación."] },
  { id: "D_BACKLASH", area: "mecanica", titulo: "Juego entre engranes (backlash)", causa: "Holgura entre dientes que genera zona muerta al invertir el giro.", solucion: ["Ajusta la distancia entre centros.", "Usa engranes antibacklash o reductores de juego reducido.", "En control, compensa la zona muerta por software."] },
  { id: "D_FATIGA", area: "mecanica", titulo: "Falla por fatiga", causa: "Las cargas cíclicas propagan grietas desde concentradores de esfuerzo.", solucion: ["Elimina esquinas vivas: agrega radios de acuerdo (filetes).", "Recalcula con criterio de fatiga (Goodman/Soderberg).", "Considera mejor material, mayor sección o tratamiento superficial."] },
  { id: "D_TORNILLOS", area: "mecanica", titulo: "Uniones atornilladas que pierden precarga", causa: "La vibración afloja tuercas y tornillos.", solucion: ["Aprieta al torque especificado.", "Usa fijador de roscas, tuercas autoblocantes o arandelas de seguridad.", "Ataca también la causa de la vibración."] },
  // Programación
  { id: "D_SINTAXIS", area: "programacion", titulo: "Error de sintaxis", causa: "Falta un símbolo (; } ) ) o sobra alguno.", solucion: ["Revisa la línea que marca el error y la anterior.", "Verifica que cada { tenga su }.", "Usa autoformato (Ctrl+T en Arduino IDE) para ver la estructura."] },
  { id: "D_NO_DECLARADA", area: "programacion", titulo: "Variable o función no declarada", causa: "Se usa un nombre que no existe en ese ámbito o está mal escrito (las mayúsculas importan).", solucion: ["Revisa que el nombre esté escrito igual en todos lados.", "Declara la variable antes de usarla.", "Si debe usarse en setup() y loop(), declárala global (fuera de las funciones).", "Si es de una librería, verifica el #include."] },
  { id: "D_MILLIS", area: "programacion", titulo: "delay() bloquea el programa", causa: "Durante un delay el microcontrolador no hace nada más.", solucion: ["Reemplaza delay() por temporización con millis().", "Ejemplo: if (millis() - t0 >= 500) { t0 = millis(); /* tarea */ }", "Organiza el programa como máquina de estados."] },
  { id: "D_BAUDIOS", area: "programacion", titulo: "Velocidad serial distinta", causa: "Emisor y receptor interpretan los bits a ritmos distintos.", solucion: ["Pon en el Monitor Serie la misma velocidad que en Serial.begin() (por ejemplo 9600 o 115200)."] },
  { id: "D_INDICE", area: "programacion", titulo: "Acceso fuera de los límites de un arreglo", causa: "En C/C++ no hay verificación de límites: escribir fuera del arreglo corrompe memoria.", solucion: ["Usa i < N (no i <= N) en los ciclos.", "Valida los índices antes de usarlos.", "Imprime los índices por serial para depurar."] },
  { id: "D_CICLO_BLOQUEANTE", area: "programacion", titulo: "Ciclo que nunca termina", causa: "Un while/for espera una condición que no cambia.", solucion: ["Revisa las condiciones de los while.", "Agrega un tiempo máximo de espera (timeout).", "Imprime mensajes por serial para ver dónde se queda."] },
  // Robótica
  { id: "D_PAYLOAD", area: "robotica", titulo: "Payload y centro de gravedad no configurados", causa: "El robot espera cierto torque; la masa real de la herramienta lo hace parecer una colisión.", solucion: ["UR7e: configura en Instalación → Carga útil la masa y el centro de gravedad de la herramienta (o usa el asistente de carga útil).", "KUKA: define los datos de carga de la herramienta.", "Verifica que el programa use la herramienta correcta."] },
  { id: "D_TCP", area: "robotica", titulo: "TCP mal definido", causa: "Las posiciones se calculan para un punto de herramienta distinto al real.", solucion: ["Calibra el TCP (UR: asistente de 4 puntos; KUKA: método XYZ 4 puntos).", "Verifica girando la herramienta alrededor de una punta fija: el TCP no debe moverse.", "Activa ese TCP en el programa."] },
  { id: "D_SINGULARIDAD", area: "robotica", titulo: "Singularidad de muñeca", causa: "Con los ejes 4 y 6 alineados, el robot pierde un grado de libertad y algunas velocidades articulares se disparan.", solucion: ["Cambia ligeramente la orientación de la herramienta en esa zona.", "Usa movimiento articular (MoveJ / PTP) en lugar de lineal para pasar la zona.", "Reubica la pieza para que la trayectoria no cruce la singularidad."] },
  { id: "D_ALCANCE", area: "robotica", titulo: "Punto fuera del espacio de trabajo", causa: "La cinemática inversa no tiene solución para esa posición y orientación.", solucion: ["Acerca el punto o cambia la orientación pedida.", "Revisa el alcance del robot (UR7e: 850 mm aprox.).", "Reubica la pieza o el robot."] },
  { id: "D_SENSIBILIDAD_UR", area: "robotica", titulo: "Límites de seguridad muy restrictivos en el UR", causa: "La fuerza o velocidad de la tarea supera los límites configurados.", solucion: ["Revisa en Instalación → Seguridad los límites de fuerza, momento y velocidad.", "Reduce velocidad y aceleración en el programa.", "Cambiar la configuración de seguridad requiere autorización del responsable del laboratorio."] },
  { id: "D_BASE_KUKA", area: "robotica", titulo: "Sistema BASE incorrecto en KUKA", causa: "Los puntos se guardaron respecto a otra BASE o se cambió la base activa.", solucion: ["Verifica qué BASE y TOOL están activas en el programa.", "Si la mesa se movió, vuelve a medir la BASE (método de 3 puntos)."] },
  // Automatización
  { id: "D_NPN_PNP", area: "automatizacion", titulo: "Sensor NPN/PNP incompatible con la entrada del PLC", causa: "El tipo de salida del sensor no coincide con el tipo de entrada (sink/source).", solucion: ["Identifica si el sensor es NPN o PNP (etiqueta o hoja de datos).", "Configura el común de entradas del PLC al tipo correcto, o cambia el sensor.", "Como alternativa, usa un relé intermedio."] },
  { id: "D_TIPO_SENSOR", area: "automatizacion", titulo: "Tipo de sensor incorrecto para el material", causa: "Los sensores inductivos solo detectan metales.", solucion: ["Usa un sensor capacitivo (detecta casi cualquier material) u óptico.", "Ajusta la sensibilidad del capacitivo con su potenciómetro."] },
  { id: "D_SUMINISTRO_AIRE", area: "automatizacion", titulo: "Falta presión de aire", causa: "Sin presión de suministro el actuador no genera fuerza.", solucion: ["Verifica que el compresor esté encendido y la válvula de paso abierta.", "Ajusta el regulador de la unidad FRL (típico 4–6 bar).", "Busca fugas en mangueras y conexiones."] },
  { id: "D_SENAL_VALVULA", area: "automatizacion", titulo: "La electroválvula no recibe señal", causa: "Hay presión, pero la bobina no se energiza.", solucion: ["Verifica en el PLC que la salida se active.", "Mide voltaje en la bobina (24 VDC típico).", "Revisa cableado, común de salidas y el conector de la bobina.", "Prueba el accionamiento manual de la válvula."] },
  { id: "D_REGULADOR_CAUDAL", area: "automatizacion", titulo: "Velocidad del cilindro sin regular", causa: "El aire sale libremente y el pistón acelera sin control.", solucion: ["Instala reguladores de caudal unidireccionales en las salidas del cilindro.", "Regula el escape (meter-out) para un movimiento suave.", "Si el cilindro lo tiene, ajusta la amortiguación de final de carrera."] },
  { id: "D_CABLEADO_SALIDA", area: "automatizacion", titulo: "Falla en el circuito externo de la salida", causa: "El PLC activa la salida, pero algo entre la salida y la carga no está bien.", solucion: ["Verifica que el común de salidas tenga alimentación.", "Revisa fusibles y relés intermedios.", "Mide voltaje en la carga con la salida activa.", "Verifica que la carga no exceda la corriente de la salida (usa un relé si es necesario)."] },
  { id: "D_BOBINA_DUPLICADA", area: "automatizacion", titulo: "Bobina duplicada en ladder", causa: "Dos renglones escriben la misma salida y el último sobrescribe al primero en cada escaneo.", solucion: ["Deja una sola bobina por salida.", "Combina las condiciones en paralelo (OR) en un solo renglón.", "Si necesitas set/reset, usa SET/RST (o S/R) en lugar de bobinas normales."] },
  ...DIAGNOSTICOS_AMPLIACION,
];

export const hechoPorId = (id: string) => HECHOS.find((h) => h.id === id);
export const diagnosticoPorId = (id: string) => DIAGNOSTICOS.find((d) => d.id === id);
export const reglaPorId = (id: string) => REGLAS.find((r) => r.id === id);
export const esDiagnostico = (id: string) => id.startsWith("D_");
export const textoDe = (id: string) =>
  esDiagnostico(id) ? diagnosticoPorId(id)?.titulo ?? id : hechoPorId(id)?.texto ?? id;
