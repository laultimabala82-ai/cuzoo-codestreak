# PROGRESS — CUZOO OFFICE

Regla: nada se marca como hecho sin ejecutar su comprobación. Última ejecución: ver salida en el informe de la sesión; comandos en `CLAUDE.md`.

## Hecho (comprobación ejecutada y en verde)
| Hito | Qué | Comprobación |
|---|---|---|
| M1 | Edificio de 5 plantas / 42 salas dirigido por datos; entrar, salir, volver (pila, Esc, migas, ascensor/rail) | `node test/e2e.mjs`: visita 42/42 salas y vuelve; clic real edificio→planta; Esc. `node --test` (layout, añadir sala solo con datos) |
| M2 | 1 CLAWD por empleado del registro (128), apariencia única, persistente; estación con objetos por especialización; ficha | unit: 128 apariencias únicas y deterministas; e2e: 128 actores = ids del registro; recargar conserva apariencia y asiento |
| M3 | Estados, reloj simulado, animación por cargo | unit + e2e: sin datos → `unknown`; desconectado nunca trabaja; reunión solo registrada o simulada y etiquetada; un caso por estado |
| M4 | Adaptador de archivos, eventos incrementales, caché, backoff, sin modelo | unit: evento afecta solo a su id; fuente caída conserva datos con hora; e2e: 0 peticiones externas, caída simulada |
| M5 | Búsqueda global, ficha, resumen | unit + e2e: buscar "larranaga" → escritorio HP-022 + ficha; resumen = 128 empleados del registro |
| M6 | Rendimiento | e2e: 128 CLAWD, cámara en movimiento: ~60 fps, <1 ms de dibujo por frame (umbral fijado en ≥30 fps y <12 ms tras medir; entorno: Chromium headless sin GPU) |

## v1.1 — CLAWD y oficina (comprobado con la suite completa)
- CLAWD rehecho según la mascota (cuerpo cuadrado, brazos laterales, ojos cuadrados, 4 patas; naranja #d97757 y variantes), con bufanda de división, 11 sombreros/accesorios, marcas y caras.
- 29 animaciones (`web/js/anims.js`): idle, blink, look, wiggle, wave, stretch, yawn, hop, happy, dance, sleep, sip, think, shy, headbang, type, draw, write, talk, read, review, plan, sketch, celebrate, walk, sad, dizzy, surprise, love; con partículas (zzz, notas, corazones, confeti, destellos, bombilla, sudor, vapor, código, bocadillo).
- Reglas: sin evidencia (unknown/outdated) solo gestos neutros; sueño solo con estado `resting` declarado; desconectado = triste y translúcido; un `done` real reciente dispara "celebrate"; pasar el ratón saluda y clicar muestra cariño. Tecla **G**: galería de animaciones.
- Oficina: papel pintado a rayas, zócalo, suelos por tema (parquet, moqueta, damero), alfombras, lámparas, carteles, banderines, globos, acuario, lámpara de lava, reloj con la hora del reloj activo, neón pulsante, cielo con amanecer/ocaso, sol con rayos, pájaros, globo aerostático, árboles, coches.
- Pruebas añadidas: catálogo válido, reglas de elección de animación, galería dibujada en navegador.

## Parcial
- Estados `waiting/resting/inactive/unavailable/disconnected` solo llegan por eventos `status` declarados (o por simulación etiquetada): ningún hook de Claude Code los produce hoy.
- Colaboración real = misma sesión con ≥2 empleados activos; no hay más fuentes.
- Rendimiento y proyectos asignados por empleado: "sin datos" (no existen en el registro).
- Rotación de apariencia/personalización: ciclo de 4 atributos; sin editor completo.

## Pendiente
- Historial/repetición de actividad (línea de tiempo), alertas más ricas, adaptador API, tests visuales de regresión, JSDoc/typecheck, accesibilidad por teclado dentro del lienzo.
- Hoy el registro de tareas no asigna empleados (los responsables son "CEO"/"Orquestador"): las fichas lo muestran como "ninguna asignada".

## Bloqueado
- Nada.

## Avisos
- Dos pantallas pequeñas (<760 px) se adaptan con paneles inferiores; no probado en dispositivos reales.
- La simulación nunca escribe en el registro real; sus estados se dibujan con anillo hueco y la insignia SIMULACIÓN.
