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

## v2.0 — Sistema de gestión (comprobado: `test_core.py` 9, `test_server` 6, `e2e` sección G)
- Núcleo único (`cuzoo/tools/core.py`, SQLite): proyectos, tareas con dependencias, aprobaciones, decisiones, clientes, finanzas, objetivos, riesgos, reuniones, ejecuciones, auditoría, alertas y reportes derivados. Validación de campos, enums y referencias.
- Cola autónoma (`cuzoo/tools/runner.py`): piloto del CEO, dependencias, aprobación previa, paralelismo, un empleado = una tarea a la vez, revisor independiente de solo lectura, reintentos con la corrección, bloqueo tras N intentos, tiempo máximo, límite de gasto diario, recuperación tras reinicio, planificación por el responsable con aprobación en bloque.
- Paneles en la Office (botón «Gestión», tecla m): Bandeja, Tablero (arrastrar), Proyectos, Clientes, Finanzas, Objetivos, Riesgos, Reuniones, Decisiones, Reportes, Ajustes. Formularios generados desde el esquema.
- La ficha del empleado muestra sus tareas abiertas reales; cada ejecución real emite eventos verificados; las reuniones registradas se publican a su hora.
- API de escritura solo local, con cabecera propia y origen local (anti-CSRF). Eventos leídos de forma incremental; la rotación del registro ya no desfasa el cursor.
- Retirado `cuzoo/tools/dashboard.py` (duplicado).

## v2.1 — cierre de pendientes y huecos (comprobado: `test_core.py` 11, `test_server` 7, pasada a 390 px)
- Decisiones DEC-001…008 importadas del Markdown al núcleo. Exportación CSV por entidad (`/api/export?kind=…`, enlace en cada lista; neutraliza fórmulas). Contraseña opcional (`CUZOO_PASSWORD`). Pantalla de 390 px: barra, tablero y formularios sin desbordes.
- Planificación por el responsable verificada con un agente real (EN-001 propuso 7 tareas con dependencias y una aprobación en bloque).
- Corregido: la sesión de los eventos de la cola es la tarea (dos tareas en paralelo ya no figuran como "colaborando"); la ejecución manual respeta el límite de gasto diario y lleva tope por ejecución; los agentes de la cola no pueden usar `core.py` para aprobar, cerrar tareas ni cambiar registros (barrera, no sandbox); falta de `claude` en el equipo → aviso en la Bandeja en lugar de bloquear tareas.

## v2.2 — piezas faltantes (comprobado: suites completas + ejecución real)
- Plan completo con agentes reales: 3 tareas, 4 agentes (EN-018 y EN-024 en paralelo, EN-005 dependiente, EN-002 revisa), 0,69 USD. Comprobado: los dos paralelos figuran como "working/verified", no "colaborando"; la tarea dependiente recibió los resultados de sus predecesoras; cada ejecución llevó `--max-budget-usd`; la revisora ejecutó `node` para verificar. El juego resultante funciona en el navegador (8 clics → 12 puntos con combo).
- Los comandos del plugin (`team`, `company`, `report`, `state`, `boot`, `review`, `idea`, `init`) y el hook de sesión usan el núcleo en lugar de los registros Markdown; el trabajo lanzado desde el chat queda como tareas con evidencia.
- Revisores con herramientas de ejecución y sin Write/Edit; consultores con Bash solo para verificar.
- "En ejecución" y "En revisión" solo los pone la cola (el tablero ya no puede crear estados sin proceso).
- Ficha del empleado: proyectos asignados derivados del núcleo (dirige o tiene tareas abiertas).
- La Office vive en `cuzoo/office/` y se instala con el plugin (verificado con instalación desde el marketplace local).

## Parcial
- Estados `waiting/resting/inactive/unavailable/disconnected` solo llegan por eventos `status` declarados (o por simulación etiquetada): ningún hook de Claude Code los produce hoy.
- Colaboración real = misma sesión con ≥2 empleados activos; no hay más fuentes.
- Proyectos asignados por empleado en la ficha: "sin datos" (el rendimiento sí está en Reportes).
- Rotación de apariencia/personalización: ciclo de 4 atributos; sin editor completo.

## Pendiente
- Historial/repetición de actividad (línea de tiempo), alertas más ricas, adaptador API, tests visuales de regresión, JSDoc/typecheck, accesibilidad por teclado dentro del lienzo.
- Gestión: sin multiusuario ni roles (una sola contraseña opcional, solo 127.0.0.1); arrastrar tarjetas no funciona en pantallas táctiles (se cambia el estado desde el formulario); los agentes de la cola no pueden crear tareas por sí mismos (solo vía plan aprobado); un agente con `Bash(python3:*)` podría escribir en la base directamente: la barrera del CLI no es un sandbox.

## Bloqueado
- Nada.

## Avisos
- Dos pantallas pequeñas (<760 px) se adaptan con paneles inferiores; no probado en dispositivos reales.
- La simulación nunca escribe en el registro real; sus estados se dibujan con anillo hueco y la insignia SIMULACIÓN.
