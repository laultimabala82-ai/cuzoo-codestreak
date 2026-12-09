# CodeQuest — Análisis, errores y plan de mejora

Revisión de las **dos versiones 5.x** entregadas (codestreak.zip = V5.1 y codestreaks_v5.3.zip = V5.3),
contraste con la especificación de producto **CodeQuest** (mapa de aventura, cero sintaxis escrita,
contador pasivo, SM-2) y resultado: **CodeQuest V6**, una fusión corregida y ampliada.

Todo lo que sigue está verificado ejecutando el código, no leyendo la documentación.

---

## 1. Veredicto en una frase

> Las dos versiones eran un **panel de control con un cronómetro**, no el juego de aventura que describe el
> proyecto. V6 conserva la mecánica que sí funcionaba (SM-2, XP, arena, racha, contadores pasivos),
> repara **20 defectos reales** y construye el núcleo que faltaba: **mapa de nodos + retos de ordenar bloques**.

---

## 2. ¿Cuál de las dos versiones era mejor? (y qué se combina de cada una)

| | V5.1 (codestreak.zip) | V5.3 (codestreaks_v5.3.zip) |
|---|---|---|
| Timer | Manual (botón Iniciar/Pausar + tecla Espacio) | **Pasivo**, sin botones · **mejor** |
| confirm() / prompt() | Sí, bloqueaban la pantalla | **Eliminados** · **mejor** |
| Retos de escribir código | No | **Sí, con validación real** · **mejor** |
| Desafíos de práctica | **Sí, con autoevaluación** | **No** (el código quedó muerto) · V5.1 mejor |
| Control de pausa manual | Casilla "Pausar al salir de la pestaña" | Se perdió ese control |
| Errores | 7+ | 9+ (añadió regresiones) |
| Contenido | 39 preguntas | 39 preguntas |

**Decisión: la V5.3 es la mejor base.** El timer manual de la V5.1 es exactamente el rechazo que el
perfil TDAH no tolera. Pero la V5.3 **empeoró** dos cosas al añadir el modo escribidor:

1. **Sustituyó** el desafío de práctica por el reto de código, dejando openDrill() y DRILLS como
   código muerto. La V5.1 tenía ahí una pieza valiosa: **metacognición** (el jugador declara si lo
   resolvió solo, con pista o no). → Recuperado en V6 como misión propia.
2. **Perdió el interruptor** de pausa que la V5.1 ofrecía. → Sustituido por algo mejor: en Ajustes
   puedes desactivar el contador entero y la meta diaria es configurable.

**Lo que se combina de cada una en V6:**

- De **V5.3**: contador 100 % pasivo · eliminación de confirm/prompt · validación real de código
  escrito · Arena · examen semanal · Wrapped · checkpoint.
- De **V5.1**: desafíos de práctica con autoevaluación · la idea de "el jugador controla la pausa"
  (convertida en un interruptor real en Ajustes) · la nota de que la repetición espaciada da "más
  repaso útil" (convertida en mazo por tema).
- De **ambas**: SM-2, XP, racha, logros, sin servidor.

---

## 3. Catálogo de errores encontrados (20)

Severidad: 🔴 rompe una función · 🟠 comportamiento incorrecto o inaccesible · 🟡 latente / deuda.

### 🔴 El invitado de la Arena siempre era expulsado (V5.1 y V5.3)

arenaJoinCode() programaba un setTimeout de 4 s que comparaba !arena.opponentId.
Pero el manejador de join-ack solo rellenaba opponentId **si arena.mode era "host"**.
El invitado nunca obtenía opponentId → a los 4 s el mensaje "No se encontró la sala" y vuelta
al menú. **La sala entre pestañas no funcionaba jamás.**

*Corrección*: el invitado también acepta join-ack, el timeout sube a 6 s y solo se dispara si de
verdad no hay rival.

### 🔴 Las opciones de la Arena no se barajaban (V5.3)

El changelog de la V5.1 dice "opciones de respuesta barajadas (antes la correcta casi siempre era A o B)".
Pero buildQuestions("duel") usaba QUIZ en crudo, **saltándose ese barajado**. En la Arena la
respuesta correcta siempre estaba en la misma posición: se aprendía de memoria, no se aprendía.

*Corrección*: shuffleOpts() en todas las preguntas de la Arena, en las de bugs y en las parejas.

### 🔴 El contador de la V5.1 se paraba solo y hacía la meta casi imposible

tick() hacía "si el salto es mayor de 5 s, cuenta 1 s" y, además, la casilla "Pausar al salir de la
pestaña" (activada por defecto) detenía el reloj al cambiar de pestaña. Un usuario que mira
documentación 30 s pierde ese tiempo: **la "hora completa" (+500 XP) era prácticamente inalcanzable**.
La V5.3 lo arregla, pero arrastra un fallo nuevo (ver siguiente).

### 🟠 El contador de la V5.3 seguía sumando por encima de la hora

pauseTimer() en V5.3 ya no limpia el intervalo, y tick() vuelve a poner running = true al siguiente
segundo porque el usuario sigue activo. todaySeconds sigue creciendo hasta FULL + 3600: el anillo
se queda al 100 % pero la pantalla muestra **75:00** y el mapa de calor marca el día como completo
desde los 60 min. En V6 el reloj se congela al alcanzar la meta.

### 🟠 El checkpoint semanal quedaba bloqueado para siempre

openLogroModal() activaba el flag del checkpoint solo en el botón *Guardar*. El botón *Cerrar*
(onclick en línea) descartaba el modal **sin consumir el flag**, así que el checkpoint de la semana
nunca aparecía por ese camino: un diálogo alcanzable una vez y bloqueado para siempre.

### 🟠 La precisión de aciertos era siempre 100 %

totalQuizzes solo se incrementaba **al acertar**, de modo que
totalCorrect / totalQuizzes era siempre 1. El perfil mentía sobre el rendimiento real.

*Corrección*: totalQuizzes cuenta **intentos**, totalCorrect cuenta aciertos.

### 🟠 El examen semanal era inalcanzable durante el primer mes

El botón del examen solo se pintaba si había al menos 7 checkpoints, es decir, tras **7 semanas**.
Sus 1200 XP —la recompensa más grande del juego— no existían para un usuario nuevo. En V6 el
examen aparece en Perfil siempre que haya checkpoint y la ruta de acceso es más clara.

### 🟠 El modo escribidor no escapaba el HTML

Las opciones y las explicaciones se inyectaban con innerHTML sin pasar por esc(). Hoy el contenido
es estático y no hay XSS, pero cualquier contenido futuro (o una explicación con "<") rompe el HTML
en silencio. Todo el contenido dinámico pasa ahora por esc().

### 🟠 Modales sin trampa de foco ni tecla Escape

Una pregunta abierta no se podía cerrar con el teclado: había que tocar la X con el dedo. Además el
foco se escapaba al fondo. En V6: Escape cierra, Tab cicla dentro del diálogo y el foco vuelve al
elemento que lo abrió.

### 🟠 Contraste AA incumplido en los textos secundarios

El gris #7a7aa0 sobre #111120 da **4.47:1**, por debajo del 4.5:1 que exige WCAG AA, y además
había texto a **10 px** (por debajo del mínimo cómodo de lectura). En V6 el token sube a #9397bd
(≈6.4:1) y **no queda ningún texto por debajo de 11 px**; los tamaños neo desde 12 px.

### 🟠 Sin soporte de prefers-reduced-motion

Confeti, pulsos y transiciones no se pueden desactivar. Relevante para TDAH y para personas con
sensibilidad vestibular. En V6 hay media query de sistema **y** un interruptor propio en Ajustes.

### 🟠 La racha no ofrecía ninguna gracia

Un día sin actividad ponía el contador a 0, sin más. En perfiles TDAH esto se traduce en
"no volveré a intentarlo". En V6: **escudos de racha** (1 por cada 3 días de racha, máximo 3), que
absorben un día perdido sin modal punitivo.

### 🟡 El "momentum" solo subía

addMomentum() sumaba y nunca restaba: en dos semanas llegaba a 100 para siempre. Como métrica no
significaba nada. En V6 se usa como impulso interno de la sesión y **se ha dejado de mostrar como
número**, porque un valor que no puede bajar engaña.

### 🟡 La V5.3 re-inicializaba el mazo SM-2 en cada render

initSM2() se llamaba en cada ensureToday() y en cada dueCards(), recorriendo todas las tarjetas y
tocando save() en cada paso. Con 124 tarjetas eso es trabajo desperdiciado en cada render.

### 🟡 codeCount, codeDate, arenaDay y arenaCount no existían en el estado inicial

Funcionaba por propiedad dinámica, pero rompía la importación/exportación y cualquier validación
de esquema. En V6 el estado tiene forma explícita y se valida al importar.

### 🟡 openDrill() y DRILLS quedaron como código muerto en la V5.3

### 🟡 renderBadges() y renderHeatmap() reconstruían el DOM entero en cada renderAll()

renderAll() se dispara tras cada acción; rehacer 17 badges + 30 celdas + 7 islas en cada clic es
desperdicio en móvil.

### 🟡 sort(() => Math.random()-.5) para barajar (examen)

No es un barajado fiable: el comparador inconsistente produce ordenaciones sesgadas.
→ shuffle() de Fisher-Yates en todo el proyecto.

### 🟡 Riesgo de seguridad (ya lo intuías)

El validador de código es un conjunto de expresiones regulares. **No es un sandbox.** Como mucho
evita ejecuciones accidentales; no resiste un ataque dirigido. En V6 el documento lo dice
explícitamente en Ajustes, en lugar de dejarlo implícito.

### 🟡 La Arena no tenía estado de "esperando" ni cancelación

---

## 4. Análisis psicológico (perfil TDAH)

### 4.1 Lo que ya funcionaba y se conserva intacto

- **Contador pasivo.** Eliminar el botón "Iniciar" es la decisión más importante de las dos
  versiones: convierte un cronómetro en un medidor. Se conserva, y se le da un marco mejor
  ("meta de hoy" en vez de "1 hora").
- **SM-2 con feedback explicativo.** La explicación corta tras cada respuesta es lo que separa
  "acertar" de "aprender". Se conserva y se amplía a 124 tarjetas.
- **Variedad de recompensa.** XP + gemas + estrellas + logros + racha.
- **Cero pantallas de derrota.** No hay "has fallado", no hay modal de derrota. Se mantiene.

### 4.2 Lo que se ha cambiado y por qué

| Problema | Antes | Ahora | Por qué |
|---|---|---|---|
| Objetivo rígido | "1 hora" con 4 fases | Meta configurable (15/30/60/90 min) reinterpretada como **progreso hacia un objetivo** | Un objetivo no se puede "fallar": o llegas, o sigues |
| Racha punitiva | día perdido → 0, en silencio | **Escudos** (1 por cada 3 días) + mensajes neutros | Con TDAH, perder la racha es el motivo típico de abandono |
| Error = castigo | el fallo te quita XP y el nudo | **Pista** cuesta menos XP (15 vs 25) pero nunca bloquea; **"Saltar y seguir"** siempre visible | Reducir el coste del error mantiene el flujo |
| Abandono | vuelves y la racha está a 0 | Si pasan ≥2 días, el héroe dice "no pasa nada, elige el reto más corto" | Re-entry sin culpa reduce la rampa de arranque |
| Demasiadas opciones | panel con 8 secciones | **Un solo CTA** ("Continuar") + "Reto rápido" + 5 pestañas fijas | Una acción principal por pantalla |
| Miedo a la sintaxis | había que escribir código | **21 retos de ordenar bloques** (Scratch-like) | Es la mecánica que de verdad elimina el miedo a teclear |
| "Perder" el progreso | salir del reto lo destruía en silencio | Aviso **dentro de la app** (nunca confirm()) | Sin sorpresas ni pantallas bloqueantes |

### 4.3 Lo que se ha añadido por psicología de la atención

- **Un concepto por nodo.** Cada nodo es un reto de 2–9 preguntas de un solo tema, de 3–6 minutos.
  Nada de "lecciones de 40 minutos".
- **Variedad dentro del nodo.** Cada nodo mezcla tipos de reto (bloques + preguntas), así que la
  atención no se estanca en un formato.
- **Derrota re-framing.** La pantalla de final de nodo siempre da XP por lo hecho, incluso con 1
  estrella. Nunca "0 puntos".
- **Acceso rápido a lo pendiente.** El botón *Repasar ahora* en el hub, el *Reto rápido* en el mapa y
  el primer nodo sin terminar enlazado desde "Continuar".
- **Progreso visible en todo momento.** Nodo actual con anillo pulsante, barras por isla, estrellas
  por nodo, anillo de meta del día, mapa de calor de 30 días.

---

## 5. Revisión visual

### 5.1 Problemas del diseño anterior

1. **Escala tipográfica rota**: conviven 9, 10, 11, 12, 13 y 44 px sin jerarquía. Texto de 10 px en
   etiquetas de misión, en las descripciones y en los badges.
2. **Contraste justo por debajo de AA** en todo el texto secundario.
3. **Botones planos**: sin sombra inferior, sin la sensación de "botón de juego" de Duolingo/arcade.
4. **Animación sin control**: confeti de 50 piezas sin interruptor y sin reduced-motion.
5. **Grilla de 2 columnas en móvil**: a 430 px cada tarjeta quedaba en ~190 px, con la rejilla de
   dominio aplastada a una sola columna y valores enormes.
6. **El runner no ocupaba la pantalla**: al desbordar el contenido, centrar con flexbox y overflow
   recortaba la parte superior **y la hacía inalcanzable** (bug clásico de flexbox).
7. **Foco invisible**: no había focus-visible; la navegación por teclado era casi ciega.
8. **El mapa de nodos no existía**, que es el punto.

### 5.2 Lo que se ha rehecho

- **Sistema de tokens** (--fs-xs a --fs-3xl, --r-sm a --r-xl, --sp-1 a --sp-7, --shadow-1/2):
  ningún texto por debajo de 11 px, --muted subido a 6.4:1.
- **Botones 3D** con sombra inferior que se hunde al pulsar, estilo Duolingo.
- **Tema claro y oscuro** completos (tokens invertidos), conmutable y persistente.
- **Movimiento reducido**: por preferencia del sistema **y** por interruptor propio.
- **focus-visible** con anillo de 3 px en cian, Escape para cerrar, trampa de foco en los diálogos.
- **Anillo de meta** en el héroe del mapa, con fases (Calentamiento → Construcción → Jefe final →
  Cierre) proporcionales a la meta elegida.
- **Mapa de islas**: 7 islas con color propio, barra de progreso, 35 nodos que serpentean en columnas
  1/3 · 1/2 · 2/3, estados bloqueado / actual / superado / jefe, estrellas por nodo y conectores
  punteados que se tiñen al completar.
- **Retos de bloques** con borde de color por tipo (var, loop, cond, body, ret), asa de arrastre,
  ranuras numeradas, arrastre real con pointer events **y** alternativa de tocar (accesible y usable
  con una mano).
- **HUD** compacto: nivel, XP, racha, gemas y silencio en una sola fila.

---

## 6. Lo que faltaba respecto a la especificación de CodeQuest

| Pedido en la descripción | Estado antes | Estado en V6 |
|---|---|---|
| "Mapa de aventura con nodos (estilo isla)" | ❌ no existía | ✅ 7 islas · 35 nodos · 7 jefes · estrellas |
| "Ordenar bloques lógicos tipo Scratch" | ❌ no existía | ✅ **21 retos** de ordenar bloques con arrastrar y soltar |
| "Cero código escrito" | ⚠️ se escribía código | ✅ El camino por defecto **no escribe nada**; el modo escribidor es una opción explícita en "Jugar" |
| "12 lecciones" | ❌ 39 preguntas sueltas sin ruta | ✅ 35 nodos ordenados en dificultad, 124 tarjetas en el mazo |
| "Faltan APIs, bases de datos y orientación a objetos" | ❌ | ✅ 3 islas nuevas · 36 preguntas nuevas |
| "XP, rachas y gemas" | ⚠️ gemas inexistentes | ✅ gemas con **utilidad real** (escudo de racha), no decorativas |
| "Sin menús confusos ni listas de tareas" | ⚠️ panel con 8 bloques | ✅ 5 pestañas fijas + 1 CTA principal |
| "Se pausa si no tocas 60 s o cambias de pestaña" | ✅ V5.3 | ✅ se conserva y se documenta en Ajustes |
| "SM-2 entre bastidores" | ⚠️ intervalos 1/3 (no estándar) | ✅ SM-2 estándar (1 → 6 → I·EF), mazo por tema, lapsas contabilizadas |
| "Transparencia sobre lo que no funciona" | ⚠️ | ✅ Ajustes tiene una sección **"Qué es real y qué no"** |

### Ampliación de contenido

| Tema | Antes | Ahora |
|---|---|---|
| Fundamentos | 6 | **18** |
| JavaScript | 13 | **27** |
| Python | 10 | **22** |
| CSS | 6 | **18** |
| Datos / SQL | 3 | **15** |
| APIs / HTTP | 0 | **12** |
| POO / Patrones | 0 | **12** |
| **Total** | **39** | **124** |

Además: 21 retos de bloques · 15 desafíos de práctica · 10 retos de código escrito · 12 cacería de
bugs · 10 parejas de conceptos para la Arena · 17 logros.

---

## 7. Lo que sigue sin existir (y no se finge)

Está escrito dentro de la propia app, en **Ajustes → "Qué es real y qué no"**, para que ningún
usuario crea que hay más de lo que hay:

- **No hay cuentas ni servidor.** La racha, el XP y el progreso viven en localStorage de este
  navegador. Si borras los datos del navegador, los pierdes. Ahora tienes **exportar / importar**
  para tener copia, pero no hay sincronización entre dispositivos.
- **No se ejecuta Python ni SQL.** El "modo escribidor" valida el texto con expresiones regulares
  para *forma*, no ejecuta nada.
- **El bot de la Arena no es una IA.** Usa probabilidades fijas por dificultad (50 % / 70 % / 90 % de
  acierto) y un tiempo simulado.
- **No hay clasificación online ni recordatorios en segundo plano.** No hay backend donde meterlos.
- **El validador de código no es un sandbox.** Bloquea errores torpes; no resiste un ataque dirigido.
- **No hay tests dentro del repositorio.** La verificación que hice (sintaxis, integridad del banco de
  preguntas, recorrido completo con Playwright) vive fuera del proyecto.

### Si quieres cerrar la mayor de esas carencias

**Pyodide** (CPython compilado a WebAssembly, ~10 MB) permitiría ejecutar Python real en el navegador.
Trade-off honesto: rompe el requisito de "un solo index.html" (el runtime se descarga aparte),
engorda la primera carga y complica el modo offline. Por eso **no lo he metido**: lo dejo como
recomendación prioritaria y el resto del diseño ya está preparado para alojarlo (el modo escribidor
tiene una capa de validación aislada que se puede sustituir por un runPython() real sin tocar la UI).

---

## 8. Arquitectura de V6

    index.html   (un solo archivo: HTML + CSS + JS, sin dependencias)
    ├── Design system por tokens (tema claro/oscuro, reduced-motion, focus-visible)
    ├── 5 vistas: Mapa · Jugar · Arena · Perfil · Ajustes
    ├── Núcleo
    │   ├── store localStorage (migración automática desde codestreak_v4)
    │   ├── SM-2 (init / update / due / por tema)
    │   ├── contador pasivo (60 s sin actividad o pestaña oculta → pausa)
    │   ├── racha con escudos, XP, gemas, nivel, momentum interno
    │   └── feedback: toast, confeti, partículas, sfx (WebAudio), háptica
    ├── Motor de retos
    │   ├── runner de pantalla completa (bloques + preguntas)
    │   ├── retos de bloques (arrastre + toque, accesible)
    │   ├── preguntas con pista, explicación y "saltar"
    │   ├── revisión SM-2, examen semanal, checkpoint, resumen mensual
    │   └── modo escribidor (validación por regex, chips de ayuda)
    ├── Arena (bot + sala entre pestañas con BroadcastChannel)
    └── PWA: manifest.json · sw.js (red primero, caché de respaldo) · iconos SVG

**Migración**: si existiera un codestreak_v4 en localStorage, V6 lo importa automáticamente
(XP, historial, repasos SM-2, checkpoints, racha) y avisa con un toast. **No se pierde progreso.**

---

## 9. Verificación ejecutada

| Comprobación | Resultado |
|---|---|
| node --check del bloque script completo | ✅ sin errores de sintaxis |
| Integridad del banco: 124 ids únicos, 4 opciones distintas, ans en rango, exp presente | ✅ 0 problemas |
| Referencias rotas de LEVELS → preguntas y → retos de bloques | ✅ 0 |
| Recorrido Playwright (móvil 430×900): mapa → nivel → pregunta → bloques → repaso → arena → ajustes → perfil | ✅ **0 errores de consola** |
| Finalización de un nodo completo | ✅ nodo marcado, estrellas guardadas, levelsDone actualizado |
| Persistencia | ✅ localStorage con 124 tarjetas SM-2 creadas |
| Exportar progreso | ✅ codequest-progreso-AAAA-MM-DD.json |
| Cambio de tema | ✅ claro/oscuro |
| Layout en escritorio (1280×900) | ✅ navegación superior, tarjetas a 2 columnas |

---

## 10. Orden de trabajo sugerido a partir de aquí

1. **Pyodide** en el modo escribidor → Python y SQL realmente ejecutados (rompe single-file).
2. **Editor de código real** (Monaco o CodeMirror vía CDN) con ejecutar y ver salida.
3. **Vídeos cortos** (30 s) por concepto, incrustados y con transcripción.
4. **Mazo de repaso por nodo** (no solo global) para que el SM-2 siga el mapa.
5. **Sincronización opcional** con un backend mínimo (Cloudflare Workers + KV) y cuentas anónimas.
6. **Tests automatizados** dentro del repo (Playwright + validador del banco de preguntas).
7. **Más islas**: Git, testing, algoritmos, accesibilidad, TypeScript.

---

## 11. V7/V8: de "reconocer" a "producir código" y medir con CQR

### 11.1 Decisiones de diseño
- **Producir, no solo reconocer.** V6 enseñaba a reconocer código; la simulación (`sim/RESULTADOS.md`)
  mostraba que producir código apenas subía. V7 añade una escalera por concepto (ejemplo → predecir/trazar
  → Parsons → bug → huecos → código), misiones con sandbox y tests ocultos, Mundo vivo (programar a Bit) y
  proyectos descargables.
- **Un solo indicador de dominio: CQR 1–1000.** 160 conceptos con peso; dominio = 0.35·reconocer +
  0.65·producir, con frescura (SM-2) que resta como máximo 30 %. El XP queda como recompensa. Los hitos
  (100, 250, 450, 700, 900) exigen un proyecto/jefe y no se saltan con puntos. Sin puntos por tiempo conectado.
- **Dificultad adaptativa** por isla (escalón 1-5) para mantener la zona de flujo.
- **Motivación sana.** Hora extra (+25 % XP) tras la meta, con guardas: aviso a las 3 h, recomendación de parar
  a las 4 h, nunca bloquea. Bloques de ~20 min repartidos y descansos activos; Modo Intensivo (180 min) opcional.
- **Menos fricción de entrada.** Prueba de colocación de 8 min y ruta enfocada hacia CQR 100/300; tutor local por
  tipo de error; tarjetas de variedad cuando hay señales de aburrimiento (no bloqueantes, descartables).
- **Social ligero y honesto.** Escuadrón de 2 y fantasmas asíncronos; recordatorios de mejor esfuerzo; métricas
  anónimas exportables a mano. Todo local; sin cuentas ni servidor.
- **Entrega.** Un `index.html` generado desde `src/` (`node build.mjs`), caché del service worker con hash de build,
  zip con los archivos publicables.

### 11.2 Simulaciones (`sim/RESULTADOS.md`, `sim/RESULTADOS_V8.md`)
**Aviso: son un modelo Monte Carlo con supuestos propios (efectos de cada palanca sorteados ±50 %), no datos de
personas reales.** Sirven para comparar versiones y ordenar palancas, no para predecir.
- V7 vs V6 (1000 simulaciones × 50 jugadores, 7 días): dominio 10.4 → 14.4 puntos y producir código 5.7 → 11.1.
- V8 (1000 × 1000 personas, 1 h/día), meta "80 % en CQR 100 y 40 % en CQR 300 a las 5 semanas": con efectos
  nominales **72 % y 28 %** a 35 días (77 % y 39 % a 42 días); pesimista (×0.5) 36 % y 5 %; optimista (×1.5)
  92 % y 64 %. Es decir, **la meta solo se alcanza con efectos optimistas** (hacen falta ≈ ×1.15 de los nominales).
  V6 y V7 quedan en 0-1 % en el mismo horizonte.
- **El cuello de botella es la adherencia, no el contenido.** Solo el 15 % cumple la hora diaria (≥ 80 % de los
  días) y casi todo el incumplimiento se debe a vida/falta de tiempo (85 %). Si todos cumplieran 1 h/día: 76 % en
  CQR 100 y 33 % en CQR 300 a 35 días; con 3 h/día: 91 % en CQR 100 a 14 días y 62 % en CQR 300 a 11 días.
- **Caveat del 0 % de abandono por aburrimiento en V8:** es sospechosamente optimista; indica que el modelo
  sobrestima las palancas de variedad y adaptación (V6: 82 %, V7: 17 %). No debe leerse como resultado esperado.
- Meta B (≥ 3 h/día y CQR 300 en 1.5 semanas): en el modelo **nadie** sostiene 3 h/día (0 %) ni siquiera con modo
  intensivo; CQR 300 al día 11 llega a 8.7 % (30 % con efectos ×1.5). El modo intensivo solo acelera a quien aguanta.
- Palancas por impacto (pp en CQR100/CQR300): bloques repartidos +34/+28, ruta enfocada +12/+13, tutor +10/+12,
  contenido ×3 +8/+9, mentor/cohorte +5/+5; el resto < 3.

### 11.3 Límites conocidos
- **Python y SQL no se ejecutan** (no hay intérprete en el navegador); sus salidas se verificaron aparte con
  `python3` y `sqlite3`. Solo JS, HTML y CSS corren en el sandbox.
- **Sandbox de mejor esfuerzo** (diferidos de las revisiones): el Worker aún puede alcanzar `fetch` de mismo
  origen; `import()` dinámico o `new Worker(blob)` anidado podrían salir a red; `Array.prototype.push` y
  `Function.prototype.call` son sobrescribibles por el código del jugador; `runHTML` puede falsificar su mensaje
  `cq-result` (no se usa para dar XP); un `</style>` en el CSS del jugador rompe su propia vista previa; no se
  verifica el agotamiento de memoria del Worker.
- **Recordatorios de mejor esfuerzo** (permisos del navegador, `TimestampTrigger` no universal, sin push).
- **Fantasmas y códigos de escuadrón no autenticados.** Cualquiera con el código puede suplantar.
- **`webcode`** evalúa el CSS sin `@media`; el contenido **asíncrono** se practica con lógica pura (sin red).
- Otros diferidos: sin fase roja en algunos tests de contenido, las estrellas no bajan por pista usada, los
  contadores omiten actividades de contexto hijo (proyectos/jefe), los jefes solo admiten rondas del registro de
  actividades, y los hitos 250+ del CQR están aproximados.
- La Prueba de colocación y la ruta enfocada son heurísticas no calibradas con datos reales.

### 11.3b V9: instrucciones para principiantes absolutos
- Feedback: «no todos saben siquiera algo». Respuesta: maestro paciente (palabras sencillas, una idea cada vez, ejemplos
  antes que jerga, nunca culpar). Piezas: bienvenida guiada, «Cómo se juega» por tipo, isla `cero`, Diccionario,
  instrucciones dentro de los retos y guía del siguiente paso.
- **Isla `cero` («Primeros pasos») y el CQR**: se añade con `addTrack(..., {first:true})` (va primero en el mapa y se
  recomienda a quien no ha avanzado en otra isla ni hecho la colocación; la colocación puede saltarla). Es un
  *calentamiento*: `CQR_WARMUP_TRACKS` la excluye de `cqrFromBeat` y de `levelConcepts`, y el hito 900 no exige su
  jefe. Así el diseño de 160 conceptos queda intacto (`CONCEPTS` sigue en 12 pistas; `TRACK_KEYS` pasa a 13).
- Estado nuevo y tolerante: `state.settings.tourDone` y `state.help = {seen:{tipo:true}, skipAuto?}`. Los perfiles con
  progreso anterior no reciben bienvenida ni tarjetas solas (`skipAuto`); siguen teniendo el botón ❓.
- Las pruebas automáticas silencian la bienvenida y las tarjetas con `localStorage['codequest_ux_off']='1'`
  (`tests/helpers.cjs`, `muteUx`); `tests/ux.test.cjs` las prueba con `openApp({ux:true})`.

### 11.4 Qué validar con jugadores reales
1. ¿Cuántas personas cumplen realmente la hora diaria y qué la rompe? (la adherencia manda en el modelo).
2. ¿Llegan a CQR 100 en 2-5 semanas? ¿Qué proporción abandona y por qué (aburrimiento vs vida)? El export de
   métricas está pensado para esto.
3. ¿El CQR refleja saber programar? Comparar CQR contra una tarea externa ciega (escribir un programa pequeño).
4. ¿La ruta enfocada y la colocación saltan lo correcto, o dejan huecos?
5. Efecto real de bloques repartidos, tutor y variedad, que en el modelo son hipótesis.
6. Seguridad percibida de la Hora extra y del Modo Intensivo (¿empuja a sobreuso?).
7. Funcionamiento de los recordatorios en iOS/Android y de la instalación como PWA.
