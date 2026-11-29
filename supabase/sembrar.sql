-- =====================================================================
-- MecaBox — casos iniciales del foro (para la demo)
-- Requisito: haber creado al menos una cuenta en la página.
-- Las publicaciones quedan a nombre de la PRIMERA cuenta creada.
-- Pegar en: Supabase → SQL Editor → New query → Run
-- =====================================================================

do $$
declare
  yo uuid := (select id from auth.users order by created_at limit 1);
  p bigint;
begin
  if yo is null then
    raise exception 'Primero crea una cuenta en la página de MecaBox.';
  end if;
  insert into public.perfiles (id, nombre) values (yo, 'Usuario') on conflict (id) do nothing;

  -- 1. Electrónica: servos reinician el Arduino
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, false,
    'Arduino se reinicia cuando se mueven los servos',
    'Tengo un Arduino Uno con dos servos SG90 para un brazo de 2 GDL. Cuando los dos servos se mueven al mismo tiempo, la placa se reinicia y la pantalla LCD se borra. Todo está conectado al pin de 5V del Arduino y se alimenta por USB.',
    E'### Causa\nLos servos piden picos de corriente (cada SG90 puede pasar de 500 mA al arrancar). El USB y el regulador del Arduino no los soportan, el voltaje cae y el microcontrolador se reinicia (*brown-out*).\n\n### Lo que funcionó\n- Alimenté los servos con una fuente externa de 5 V / 3 A.\n- Uní el **GND** de la fuente con el GND del Arduino (sin esto los servos se movían raro).\n- Agregué un capacitor de 470 µF entre 5V y GND de la fuente, cerca de los servos.\n\nDesde entonces no se ha vuelto a reiniciar.',
    'electronica', 'Microcontroladores', true, 4)
  returning id into p;
  insert into comentarios (publicacion_id, autor_id, anonimo, cuerpo) values
    (p, yo, true, 'Me pasó lo mismo con un relé de 4 canales. Con fuente aparte y tierra común quedó.');

  -- 2. Programación: delay bloquea botones
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, true,
    'El botón no responde mientras parpadea un LED',
    'Hice un programa que hace parpadear un LED con delay(1000) y además debe leer un botón para encender un motor. El botón casi nunca responde, tengo que dejarlo presionado mucho tiempo.',
    E'### Causa\n`delay()` detiene todo el programa: mientras espera, no se lee el botón.\n\n### Solución\nUsar `millis()` para temporizar sin bloquear:\n\n```cpp\nunsigned long t0 = 0;\nbool led = false;\n\nvoid loop() {\n  if (millis() - t0 >= 1000) {\n    t0 = millis();\n    led = !led;\n    digitalWrite(13, led);\n  }\n  if (digitalRead(2) == LOW) {\n    // encender motor\n  }\n}\n```',
    'programacion', 'Técnicas de Programación', true, 3);

  -- 3. Automatización: sensor NPN con entrada PNP
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, false,
    'El PLC no detecta el sensor inductivo aunque el LED del sensor sí prende',
    'En la práctica de Controladores Lógicos Programables conecté un sensor inductivo de 3 hilos a la entrada I0.0. El LED del sensor enciende cuando acerco un tornillo, pero la entrada del PLC nunca se activa.',
    E'### Causa\nEl sensor era **NPN** y el común de entradas del PLC estaba cableado para sensores **PNP** (entrada tipo *sink*). El sensor no entregaba corriente hacia la entrada.\n\n### Solución\n- Revisar la etiqueta del sensor (NPN/PNP).\n- Cambiar el cableado del común de entradas al tipo correcto (en nuestro PLC, el común a +24 V para NPN).\n- Volver a probar: el LED de la entrada del PLC debe encender junto con el del sensor.',
    'automatizacion', 'Controladores Lógicos Programables', true, 5);

  -- 4. Control: PID oscila
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, true,
    'Mi control PID de temperatura oscila mucho',
    'Controlo la temperatura de un pequeño horno con un PID en Arduino y un relé de estado sólido. La temperatura sube, se pasa unos 15 °C del setpoint y luego oscila sin estabilizarse. Uso Kp = 20, Ki = 5, Kd = 0.',
    E'### Lo que funcionó\n1. Bajé **Kp** a 6: el sobreimpulso bajó bastante.\n2. Reduje **Ki** a 0.3, porque el horno es lento y el integrador se acumulaba mientras el relé estaba al 100 % (*windup*).\n3. Limité el término integral entre 0 y 255.\n4. Agregué un poco de **Kd** (2) con un filtro de promedio móvil en la lectura del termopar.\n\nAhora se pasa menos de 2 °C y se estabiliza en unos 3 minutos.',
    'control', 'Teoría de Control', true, 2);

  -- 5. Robótica: UR7e paro protectivo con pinza
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, false,
    'UR7e hace paro protectivo al levantar la pinza',
    'Instalamos una pinza en el UR7e y cada vez que el robot se mueve rápido marca "paro protectivo", aunque no choca con nada.',
    E'### Causa\nNo se había configurado la **carga útil (payload)** de la pinza. El robot compara el torque esperado con el real; la masa extra la interpretaba como colisión.\n\n### Solución\nEn la instalación del robot se configuró la masa de la pinza y su centro de gravedad (con el asistente de carga útil). También se verificó que el programa usara esa configuración de herramienta.',
    'robotica', 'Robótica Industrial', true, 3);

  -- 6. Mecánica: vibración por desalineación (sin resolver, para que la comunidad ayude)
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, true,
    'Banda transportadora vibra y hace ruido en el acoplamiento',
    'Armamos una banda transportadora para el proyecto modular. El motorreductor está unido al rodillo con un acoplamiento rígido y a cierta velocidad todo vibra y el acoplamiento se calienta. ¿Qué podemos revisar?',
    null, 'mecanica', 'Análisis y Diseño de Mecanismos', false, 0)
  returning id into p;
  insert into comentarios (publicacion_id, autor_id, anonimo, cuerpo) values
    (p, yo, false, E'Suena a **desalineación**. Con acoplamiento rígido cualquier diferencia entre ejes se vuelve carga cíclica. Prueben alinear con regla/reloj comparador o cambiar a un acoplamiento flexible tipo mandíbula.');

  -- 7. Electroneumática: cilindro golpea
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, false,
    'Cilindro de doble efecto sale muy rápido y golpea',
    'En el tablero de electroneumática, el cilindro de doble efecto sale y regresa demasiado rápido y golpea fuerte al final de la carrera.',
    E'### Solución\nSe instalaron **reguladores de caudal unidireccionales** en ambas salidas del cilindro, regulando el aire de **escape** (*meter-out*). Así el movimiento es suave en los dos sentidos. Presión de trabajo en el FRL: 5 bar.',
    'automatizacion', 'Electroneumática', true, 2);

  -- 8. Electrónica: LED no enciende
  insert into publicaciones (autor_id, anonimo, titulo, problema, solucion, area, materia, resuelto, votos)
  values (yo, true,
    'LED no enciende en la protoboard',
    'Conecté un LED al pin 13 con una resistencia de 220 Ω y el programa Blink, pero el LED externo no enciende (el de la placa sí parpadea).',
    E'Estaba **al revés**. La pata larga (ánodo) va hacia el pin a través de la resistencia y la corta (cátodo, lado plano) a GND. Al voltearlo funcionó.',
    'electronica', 'Circuitos Eléctricos de CD', true, 1);
end $$;
