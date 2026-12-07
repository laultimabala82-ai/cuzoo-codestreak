# CodeQuest V7 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir CodeQuest V6 en un juego que enseñe a programar de verdad (leer, depurar, escribir y ejecutar código) con ~400 preguntas, 12 islas, minijuegos, motivación sana más allá de la hora diaria y estilo caricaturesco.

**Architecture:** El código fuente pasa a `src/` (CSS, módulos JS por responsabilidad, contenido en archivos de datos) y `build.mjs` los incrusta en **un único `index.html`** sin dependencias, que es lo que se entrega (PWA offline). Las actividades nuevas se enchufan al runner existente mediante un registro de "beats" (`registerBeat`). El código del jugador se ejecuta solo en un Web Worker con timeout y en iframes `sandbox`.

**Tech Stack:** HTML/CSS/JS puro (sin módulos ES: todo comparte el ámbito global, en orden de archivo), Web Worker vía Blob, WebAudio, `localStorage`. Pruebas: Node + Playwright (ya instalado; `require('playwright')`), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-07-codequest-v7-design.md`

## Global Constraints

- Salida final: un solo `index.html`, sin librerías ni CDN, funciona offline (PWA con `sw.js`).
- Clave de estado `codequest_v7`; migrar desde `codequest_v6` y `codestreak_v4` sin perder progreso.
- Código del jugador: nunca `eval` en el hilo principal; solo Worker (`terminate()` tras timeout de 1500 ms por defecto) o iframe con `sandbox` **sin** `allow-same-origin`.
- Accesibilidad heredada de la V6: contraste AA (≥ 4.5:1), nada de texto < 11 px, objetivos táctiles ≥ 44 px, `prefers-reduced-motion` y el ajuste propio `state.settings.motion`, foco atrapado y Escape en modales, todo texto dinámico pasa por `esc()`.
- Sin patrones oscuros: nada de culpa ni bloqueos por faltar; avisos de descanso; la Hora extra es opcional.
- Textos de la interfaz en español. Los identificadores del código que escribe el jugador en el Mundo vivo van en español (`avanzar()`), decisión propia para bajar la barrera inicial.
- Las 12 islas del diseño se materializan como estas pistas (`TRACKS`): `core, js, py, css, data, api, oop, html, dbg, algo, world, lab` (las siete de la V6 `core, js, py, css, data, api, oop` más las nuevas `html, dbg, algo, world, lab`).
- Cada commit termina con las líneas de atribución que indique el entorno.

## Review Focus

- Código del jugador con bucle infinito, salida enorme o `while(true)` → el juego sigue vivo, muestra "tu código tardó demasiado" y se puede editar de nuevo (Task 3, 9).
- Código del jugador que intenta `document`, `localStorage`, `fetch`, `parent` → falla con mensaje, nunca toca el estado del juego (Task 3).
- Guardado V6/v5 corrupto, parcial o `localStorage` no disponible (modo privado) → arranca limpio sin pantalla en blanco (Task 2).
- Envío vacío o solo espacios en un reto de código, o doble clic en "Comprobar" → no suma XP dos veces (Tasks 8, 9).
- Teclado móvil que tapa el editor, falta de teclas `{ } ( ) ; "` → barra de símbolos y el editor se desplaza al foco (Task 4).
- Cambio de hora/medianoche durante la Hora extra → se reinicia el día sin duplicar cofres ni XP (Task 13).
- Usuario con `reduced-motion` → ninguna animación esencial; todo funciona sin ella (Task 14).

---

## File Structure

```
build.mjs                      # une src/ → index.html (+ actualiza versión de caché en sw.js)
src/template.html              # HTML de la V6 con marcadores <!--@STYLE--> y <!--@SCRIPT-->
src/styles/*.css               # tokens y componentes (orden alfabético = orden de unión)
src/js/00-core.js              # lo actual de la V6 hasta el runner (estado, XP, SM-2, timer)
src/js/10-content-v6.js        # contenido actual (Q_*, BLOCKS, LEVELS, DRILLS…)
src/js/20-engine-v6.js         # mapa, runner, bloques, arena, perfil, exámenes
src/js/30-sandbox.js           # runJS(), runHTML()
src/js/31-editor.js            # mountEditor()
src/js/32-beats.js             # registerBeat(), ACTIVITIES, addQuestions/addLevels/addTrack
src/js/40-act-read.js          # example, predict, trace
src/js/41-act-parsons.js       # parsons
src/js/42-act-fix.js           # bug, fill
src/js/43-act-code.js          # code, webcode, project
src/js/44-world.js             # Mundo vivo
src/js/50-games.js             # bugblitz, syntaxsprint, towers
src/js/51-boss.js              # boss
src/js/60-engagement.js        # adaptativo, Hora extra, cofres, descanso
src/js/61-mascot.js            # mascotSVG(), reacciones
src/js/7x-content-*.js         # paquetes de contenido (Tasks 15-19)
src/js/99-boot.js              # boot()
tests/                         # *.test.cjs con Playwright
```

**Ejecutar pruebas:** `node build.mjs && node --test tests/*.test.cjs` (los tests abren `file://…/index.html`).

---

### Task 1: Estructura de fuentes, build y arnés de pruebas

**Files:**
- Create: `build.mjs`, `src/template.html`, `src/styles/10-base.css`, `src/js/00-core.js`, `src/js/10-content-v6.js`, `src/js/20-engine-v6.js`, `src/js/99-boot.js`, `tests/helpers.cjs`, `tests/smoke.test.cjs`
- Modify: `index.html` (pasa a ser salida generada), `.gitignore` no (el `index.html` se versiona)

**Interfaces:**
- Produces: `build.mjs` (CLI `node build.mjs`, escribe `index.html`); `tests/helpers.cjs` exporta `openApp(opts?: {seed?: object, viewport?: {width:number,height:number}}) → Promise<{page, browser, errors: string[], close(): Promise<void>}>` (`errors` acumula `pageerror` y `console.error`; `seed` se escribe en `localStorage` antes de cargar).

- [ ] **Step 1: Escribir `tests/smoke.test.cjs`** con estas aserciones: tras `openApp()`, `errors` está vacío; `document.querySelectorAll('.map-node').length === 35`; `ALL_QUESTIONS.length === 124`; `state.xp === 0`.
- [ ] **Step 2: Ejecutarlo** (`node --test tests/smoke.test.cjs`); debe FALLAR porque `build.mjs`/`helpers` no existen.
- [ ] **Step 3: Partir `index.html` actual** por script puntual: `<style>…</style>` → `src/styles/10-base.css`; `<script>…</script>` → `src/js/` en los cortes marcados por los banners `/* ===== … ===== */` existentes (core hasta antes de `CONTENIDO`, contenido, motor); mover la llamada final `boot();` a `99-boot.js`; el resto del HTML → `src/template.html` con `<!--@STYLE-->` y `<!--@SCRIPT-->`. `build.mjs` concatena `src/styles/*.css` y `src/js/*.js` en orden alfabético, y reemplaza `const CACHE = 'codequest-…'` en `sw.js` por `codequest-v7-<hash corto del index.html>`.
- [ ] **Step 4: Ejecutar** `node build.mjs && node --test tests/smoke.test.cjs` → PASS. Además `diff` de comportamiento: abrir ambos (V6 original en `git stash`/copia) y comparar `ALL_QUESTIONS.length` y `LEVELS.length`.
- [ ] **Step 5: Commit** `refactor: fuentes en src/ y build a index.html único`.

---

### Task 2: Estado v7 y migración segura

**Files:**
- Modify: `src/js/00-core.js` (`APP`, `freshState`, `load`)
- Test: `tests/state.test.cjs`

**Interfaces:**
- Produces: `APP = 'codequest_v7'`; campos nuevos en `freshState()`: `rung: {[track]: number}` (1–8, inicia 3), `bonus: {date:string|null, open:boolean, chests:number, xpEarned:number}`, `chestPity:number`, `sessionStart:number`, `lastBreakAt:number`, `projects:{[id]:{done:boolean, code?:object}}`, `worldProgress:{[levelId]:number}`, `schema:7`. `safeStorage` = `{get(k), set(k,v)}` que no lanza si `localStorage` falla.

- [ ] **Step 1: Tests** (`tests/state.test.cjs`): (a) con semilla `codequest_v6` `{xp:1200, streak:4, progress:{c1:{done:true,stars:3}}}` → `state.xp===1200`, `state.progress.c1.stars===3`, `state.rung.core===3`, y existe `localStorage.codequest_v7`; (b) semilla `codequest_v6` = `"{rota"` → arranca limpio, `errors` vacío; (c) con `Storage.prototype.setItem` forzado a lanzar, `openApp` carga y `.map-node` existen.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** migración en `load()`: leer `codequest_v7`, si no `codequest_v6`, si no `codestreak_v4` (lógica existente); `Object.assign` con `freshState()` como base para rellenar campos nuevos; envolver acceso en `safeStorage`.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: estado v7 con migración desde v6/v5`.

---

### Task 3: Ejecutor en sandbox (`runJS`, `runHTML`)

**Files:**
- Create: `src/js/30-sandbox.js`
- Test: `tests/sandbox.test.cjs`

**Interfaces:**
- Produces:
  - `runJS(code: string, opts?: {tests?: Array<{name:string, call:string, want:any, hidden?:boolean}>, timeoutMs?: number, expose?: string[]}) → Promise<{ok:boolean, timedOut:boolean, error:string|null, logs:string[], results:Array<{name:string, pass:boolean, got:any, want:any, hidden:boolean}>}>`. `call` es una expresión evaluada tras el código (p. ej. `"sumar(2,3)"`); comparación por `JSON.stringify`. `logs` captura `console.log` (máx. 50 líneas, 200 caracteres c/u).
  - `runHTML(host: HTMLElement, html: string, css: string) → {frame: HTMLIFrameElement, query(selector:string) → Promise<{count:number, text:string, style:Record<string,string>}>}`; iframe con `sandbox="allow-scripts"` y `srcdoc`, nunca `allow-same-origin`; `query` usa `postMessage`.

- [ ] **Step 1: Tests** en `tests/sandbox.test.cjs`:
  - `runJS("function sumar(a,b){return a+b}", {tests:[{name:'2+3',call:'sumar(2,3)',want:5}]})` → `ok===true`, `results[0].pass===true`.
  - `runJS("while(true){}")` → `timedOut===true` en < 3000 ms y la página sigue respondiendo (`page.evaluate(()=>1+1)`).
  - `runJS("typeof document + typeof localStorage + typeof fetch")` con `console.log` → logs contiene `"undefinedundefinedundefined"` (en Worker no hay `document`/`localStorage`; `fetch` se anula explícitamente al inicio del worker).
  - `runJS("throw new Error('x')")` → `ok===false`, `error` contiene `"x"`.
  - `runJS("for(let i=0;i<1e5;i++)console.log(i)")` → `logs.length<=50`.
  - `runHTML(host,'<h1>Hola</h1>','h1{color:red}').query('h1')` → `count===1`, `text==='Hola'`, `style.color==='rgb(255, 0, 0)'`.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** con Worker desde `Blob`; el prólogo del worker borra `fetch, XMLHttpRequest, WebSocket, importScripts, indexedDB`; `setTimeout` de guardia en el hilo principal → `worker.terminate()`; el worker serializa resultados con `postMessage`.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: ejecutor de código en sandbox con timeout`.

---

### Task 4: Editor de código móvil-friendly

**Files:**
- Create: `src/js/31-editor.js`, `src/styles/30-editor.css`
- Test: `tests/editor.test.cjs`

**Interfaces:**
- Produces: `mountEditor(host: HTMLElement, opts: {value?:string, lang?:'js'|'html'|'css'|'py'|'sql', symbols?:string[], minLines?:number, onChange?:(v:string)=>void}) → {getValue():string, setValue(v:string):void, focus():void, destroy():void}`. Barra de símbolos por defecto: `Tab ( ) { } [ ] ; " ' = > < :`. Resaltado ligero por capa `<pre>` bajo un `<textarea>` transparente (palabras clave, cadenas, números, comentarios).

- [ ] **Step 1: Tests**: escribir `function f(` y pulsar Enter tras `{` mantiene indentación de 2 espacios y cierra `}` automáticamente; tecla Tab inserta 2 espacios y no cambia el foco; tocar el botón `)` de la barra inserta el carácter en el cursor; `getValue()` devuelve el texto; viewport 375×667: la barra de símbolos es visible y cada botón mide ≥ 44 px de alto.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** `mountEditor` (autoindentación, autocierre de `()[]{}""`, Tab, barra de símbolos, `scrollIntoView` al enfocar, `aria-label` en el textarea).
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: editor de código con barra de símbolos`.

---

### Task 5: Registro de beats, API de contenido y repaso unificado

**Files:**
- Create: `src/js/32-beats.js`
- Modify: `src/js/20-engine-v6.js` (`nextBeat`, `startLevel`, `runReview`, `finishRunner`), `src/js/00-core.js` (`TRACK_KEYS` pasa a mutable)
- Test: `tests/beats.test.cjs`

**Interfaces:**
- Produces:
  - `registerBeat(type: string, render: (beat: object, ctx: {body: HTMLElement, done: (r:{ok:boolean, firstTry:boolean, hintsUsed?:number}) => void}) => void): void`
  - `ACTIVITIES: Record<string, object>`, `addActivities(list: Array<{id:string, type:string, track:string, [k:string]:any}>): void` (rechaza ids duplicados con `throw`).
  - `addQuestions(list)` (añade a `ALL_QUESTIONS` y `QBY_ID`), `addLevels(list)` (añade a `LEVELS`), `addTrack(key:string, meta:{name,short,icon,color,desc}): void` (añade a `TRACKS`, `TRACK_KEYS`, `state.skills`, `state.lastPractice`, `state.rung`).
  - Nivel v7: `{id, track, title, icon, boss?:boolean, story?:string, steps: Array<{ref:string, minRung?:number, maxRung?:number}|{type:'q', id:string}>}`. `startLevel` usa `steps` si existe (resuelve `ref` en `ACTIVITIES`), si no el esquema antiguo `qids/block`. Se filtran `steps` por `state.rung[track]` (`minRung ≤ rung ≤ maxRung`).
  - `done(r)` alimenta `runner.results`, XP y SM-2: `updateSM2(beat.id, r.ok ? (r.hintsUsed?3:5) : 1)`. `runReview()` mezcla `dueCards()` de preguntas y de `ACTIVITIES` (tarjeta SM-2 con el mismo `id`).

- [ ] **Step 1: Tests**: registrar un beat de prueba `echo` con `registerBeat`, añadir un nivel `t1` con `steps:[{ref:'act_echo'}]`, ejecutar `startLevel('t1')` → aparece el contenido del beat; llamar `done({ok:true,firstTry:true})` → `state.progress.t1.done===true` y existe `state.sm2.act_echo`; `addActivities` con id duplicado lanza; `addTrack('zzz',{…})` → `TRACK_KEYS` incluye `zzz` y `renderMap()` añade una `section.island` más.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** el registro y adaptar `nextBeat` (el tipo `q` y `block` se registran con los renderers existentes, sin cambiar su UI).
- [ ] **Step 4: Ejecutar** `node --test tests/*.test.cjs` completo → PASS (los tests anteriores siguen verdes).
- [ ] **Step 5: Commit** `feat: registro de beats y API de contenido`.

---

### Task 6: Actividades de lectura: `example`, `predict`, `trace`

**Files:**
- Create: `src/js/40-act-read.js`
- Test: `tests/act-read.test.cjs`

**Interfaces:**
- Produces beats (registrados con `registerBeat`):
  - `{type:'example', id, track, title, lines:string[], notes:Array<{line:number, text:string}>, check:{q:string, opts:string[], correct:number}}`: muestra el código línea a línea (toque para revelar la nota de la línea) y una pregunta de autoexplicación al final.
  - `{type:'predict', id, track, code:string, opts:string[], correct:number, why:string}`: "¿qué muestra?"; tras responder muestra la salida real calculada con `runJS`.
  - `{type:'trace', id, track, lines:string[], vars:string[], steps:Array<Record<string,string>>}`: el jugador pulsa "Siguiente paso" y rellena/elige el valor de cada variable por línea; tabla de variables que cambia.

- [ ] **Step 1: Tests** con un beat de cada tipo: `example` exige revelar todas las notas antes de habilitar la pregunta; `predict` respuesta correcta → `done({ok:true,firstTry:true})` y muestra la salida real; falla → `firstTry:false` y explica; `trace` respuesta errónea en una celda marca la celda y no avanza hasta corregir.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** los tres renderers reutilizando clases del runner (`.q-code`, `.opts`).
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: actividades example, predict y trace`.

---

### Task 7: Parsons con código real

**Files:**
- Create: `src/js/41-act-parsons.js`
- Test: `tests/parsons.test.cjs`

**Interfaces:**
- Produces beat `{type:'parsons', id, track, goal:string, lines:Array<{t:string, indent:number}>, distractors?:string[], hint?:string}`; `lines` está en el orden **correcto**; el renderer baraja `lines + distractors`. El jugador toca para colocar en la zona de solución y usa ◀ ▶ para cambiar sangría. Comprobar: compara orden e indentación; marca la primera línea mal colocada. Teclado: flechas y Enter (accesible).

- [ ] **Step 1: Tests**: solución correcta → `ok`; orden correcto pero indentación errónea → falla y señala la línea; incluir un distractor en la solución → falla; segundo intento correcto → `ok:true, firstTry:false`.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: actividad parsons con indentación`.

---

### Task 8: Cazabugs y completar huecos (`bug`, `fill`)

**Files:**
- Create: `src/js/42-act-fix.js`
- Test: `tests/act-fix.test.cjs`

**Interfaces:**
- Produces beats:
  - `{type:'bug', id, track, lines:string[], bugLine:number, fixes:string[], correctFix:number, why:string}`: tocar la línea con el error (0-based `bugLine`), luego elegir la corrección entre `fixes`.
  - `{type:'fill', id, track, template:string, blanks:Array<{accept:string[], hint?:string}>, tests?:Array<{call:string, want:any}>}`: `template` usa `___` por hueco; se valida por `accept` (comparación sin espacios ni mayúsculas) y, si hay `tests`, ejecutando el código completo con `runJS`.

- [ ] **Step 1: Tests**: `bug` con línea equivocada → mensaje "no es esa línea" sin gastar el intento de arreglo; `fill` con respuesta vacía o solo espacios → no cuenta como intento; `fill` con `tests` y respuesta aceptada por texto pero que falla el test → falla; doble clic en Comprobar → un solo `done`.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: cazabugs y completar huecos`.

---

### Task 9: Misiones de código (`code`, `webcode`) con escalera de pistas

**Files:**
- Create: `src/js/43-act-code.js`
- Test: `tests/act-code.test.cjs`

**Interfaces:**
- Consumes: `mountEditor`, `runJS`, `runHTML`, `registerBeat`.
- Produces beats:
  - `{type:'code', id, track, prompt:string, starter:string, tests:Array<{name,call,want,hidden?}>, hints:[string,string,string], solution:string}`
  - `{type:'webcode', id, track, prompt:string, starterHTML:string, starterCSS:string, checks:Array<{desc:string, selector:string, count?:number, text?:string, style?:Record<string,string>}>, hints:[string,string,string], solution:{html:string, css:string}}`
  - Comportamiento: botón "Probar" ejecuta tests visibles y muestra cada resultado en lenguaje humano (esperado/obtenido); "Pista" revela las pistas en orden (cada una reduce estrellas del beat, nunca XP base); tras 3 fallos se ofrece "Ver solución" (cuenta como `ok:false`). El botón se deshabilita mientras corre (anti doble clic). Tests `hidden` solo muestran "Falló un caso oculto" sin revelar valores.

- [ ] **Step 1: Tests**: starter `function sumar(a,b){ }` + solución correcta → `done({ok:true,firstTry:true})`; código vacío → mensaje "Escribe algo primero" sin intento; `while(true){}` → mensaje de tiempo agotado y el editor sigue editable; test oculto fallido no filtra `want`; `webcode` con `h1` correcto y `color:red` → pasa los `checks`; pulsar Pista 3 veces → `hintsUsed===3`.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: misiones de código y web con pistas`.

---

### Task 10: Mundo vivo (robot programable)

**Files:**
- Create: `src/js/44-world.js`, `src/styles/40-world.css`
- Test: `tests/world.test.cjs`

**Interfaces:**
- Consumes: `runJS`, `mountEditor`, `registerBeat`.
- Produces: `simulateWorld(def: WorldDef, code: string) → Promise<{ok:boolean, steps:Array<{x:number,y:number,dir:0|1|2|3,collected:number}>, reachedGoal:boolean, error:string|null, collisions:number}>` y beat `{type:'world', id, track:'world', def, hints:[string,string,string], par:number}`. `WorldDef = {w:number, h:number, start:{x,y,dir}, goal:{x,y}, walls:Array<{x,y}>, gems:Array<{x,y}>, api:string[], maxSteps:number}`. API expuesta al código del jugador (Worker): `avanzar()`, `girar_izq()`, `girar_der()`, `recoger()`, `hay_pared()` (bool delante), `en_meta()`. El worker registra las acciones y la animación las reproduce en un `<canvas>` o cuadrícula DOM con la mascota. `maxSteps` evita robots eternos.

- [ ] **Step 1: Tests** de `simulateWorld`: mapa 5×1 sin paredes, `for(let i=0;i<4;i++) avanzar();` → `reachedGoal===true`, `steps.length===4`; chocar con pared → `collisions>0` y no avanza; `while(!en_meta()) avanzar();` con meta alcanzable → termina; `while(true){}` → `error` de tiempo; más acciones que `maxSteps` → `ok:false`. Test de UI: ejecutar nivel y ver la animación terminar con `#worldStatus` = "¡Meta!".
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**; un estado `par` (nº de líneas) otorga ⭐ extra si el código es corto.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: mundo vivo con robot programable`.

---

### Task 11: Minijuegos (`bugblitz`, `syntaxsprint`, `towers`)

**Files:**
- Create: `src/js/50-games.js`, `src/styles/50-games.css`
- Modify: `src/js/20-engine-v6.js` (`renderPlay` añade tarjetas "Minijuegos")
- Test: `tests/games.test.cjs`

**Interfaces:**
- Produces: `startMiniGame(id: 'bugblitz'|'syntaxsprint'|'towers', opts?: {track?: string}) → void`; cada partida usa actividades `bug`/`fill` de `ACTIVITIES` filtradas por pista y devuelve XP vía `addXP`, `addGems`, y un récord en `state.log.mini[id]`.
  - **bugblitz**: 60 s, hasta N bugs, +tiempo por acierto, combo ×2 a 3 seguidos.
  - **syntaxsprint**: 10 huecos seguidos con barra de tiempo que se acorta por racha.
  - **towers**: 4 vidas de la base; cada oleada es un `fill`; acierto = la torre dispara y el enemigo cae, fallo = el enemigo avanza; 3 enemigos que llegan = fin.
  - Si hay < 8 actividades `bug`/`fill` disponibles para la pista, el minijuego se muestra bloqueado con "Aún no hay suficiente contenido".

- [ ] **Step 1: Tests**: con 10 actividades de prueba, `startMiniGame('bugblitz')` termina por tiempo (reloj simulado con `page.clock`) y suma XP > 0; `towers` termina con 3 fallos seguidos y no suma XP negativo; con menos de 8 actividades la tarjeta está deshabilitada; con `state.settings.motion=true` (movimiento reducido) la partida funciona sin animaciones.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: minijuegos bugblitz, syntaxsprint y towers`.

---

### Task 12: Jefes de isla

**Files:**
- Create: `src/js/51-boss.js`
- Test: `tests/boss.test.cjs`

**Interfaces:**
- Produces beat `{type:'boss', id, track, name:string, hp:number, rounds:Array<{ref:string, dmg:number}>, story:string}`: mezcla actividades por ronda; acierto resta `dmg` al jefe, fallo cuesta un corazón al jugador (3 corazones); al terminar, `done({ok: bossHp<=0, firstTry: heartsLeft===3})`. Un nodo `boss:true` en `LEVELS` puede usar este beat como único paso.

- [ ] **Step 1: Tests**: derrotar al jefe con todas correctas → `ok:true`; 3 fallos → derrota, sin perder XP del nodo ya ganado; barra de vida del jefe decrece exactamente `dmg` por acierto.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: jefes de isla`.

---

### Task 13: Motivación sana: dificultad adaptativa, Hora extra, cofres y descanso

**Files:**
- Create: `src/js/60-engagement.js`, `src/styles/60-engagement.css`
- Modify: `src/js/00-core.js` (`addXP` aplica `bonusMultiplier()`, `rollover` reinicia `state.bonus`), `src/js/20-engine-v6.js` (`finishRunner` llama `adaptRung` y `rollChest`)
- Test: `tests/engagement.test.cjs`

**Interfaces:**
- Produces:
  - `adaptRung(track: string, ok: boolean, firstTry: boolean): number` → 3 fallos seguidos bajan `state.rung[track]` en 1 (mín. 1); 4 aciertos a la primera seguidos suben 1 (máx. 8); devuelve el nuevo valor.
  - `bonusMultiplier(): number` → `1.25` si `state.bonus.open`, si no `1`.
  - `openBonusHour(): void` → se invoca al alcanzar la meta diaria (`goalHit`); abre un banner en el mapa "⏳ Hora extra: +25 % XP" con misiones de repaso y cofres; se puede ignorar sin consecuencia.
  - `rollChest(): {kind:'small'|'medium'|'big', xp:number, gems:number}` → probabilidades 70/25/5 %; `state.chestPity` fuerza un cofre `medium` si pasan 3 nodos sin cofre; máximo 12 cofres por día (`state.bonus.chests`).
  - `breakReminder(): void` → tras 50 min de actividad continua (`state.sessionStart`) muestra una hoja amable "Descansa 5 min" con botón "Seguir" (no más de una vez cada 50 min, `state.lastBreakAt`).
  - Efecto "meta cercana": en la barra de progreso de isla, cuando falta ≤ 1 nodo, la etiqueta dice "¡Te falta 1!".

- [ ] **Step 1: Tests**: `adaptRung` con 3 fallos seguidos baja de 3 a 2; con 4 aciertos seguidos sube a 4; nunca < 1 ni > 8; 1000 llamadas a `rollChest()` con `Math.random` sembrado dan 70 ± 5 % `small`; tras 3 nodos sin cofre el siguiente es ≥ `medium`; con `bonus.open` `addXP(100)` suma 125; al cruzar medianoche (simular con `page.clock`) `state.bonus` se reinicia y no se duplican cofres; `breakReminder` aparece una vez a los 50 min simulados y no vuelve a los 51; la hoja se cierra con Escape.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**; todo texto sin culpa ni cuenta atrás de pérdida.
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `feat: dificultad adaptativa, hora extra, cofres y descanso`.

---

### Task 14: Estilo caricaturesco y mascota "Bit"

**Files:**
- Create: `src/js/61-mascot.js`, `src/styles/05-tokens.css`, `src/styles/20-cartoon.css`
- Modify: `src/styles/10-base.css` (tokens → variables nuevas), `src/js/20-engine-v6.js` (feedback con mascota)
- Test: `tests/visual.test.cjs`

**Interfaces:**
- Produces: `mascotSVG(mood: 'happy'|'think'|'cheer'|'oops'|'sleep', size?: number) → string` (SVG inline con `role="img"` y `aria-label`); `mascotSay(mood, text): void` muestra un globo breve. Tokens CSS: contornos de 3 px `--ink`, sombras planas (`box-shadow: 0 4px 0 var(--ink)`), paleta viva con pares texto/fondo ≥ 4.5:1.
- Reglas: `prefers-reduced-motion` o `state.settings.motion` desactivan toda animación de la mascota/confeti; sonidos extra (`pop`, `chest`, `levelup`) sintetizados en WebAudio dentro de `SFX`.

- [ ] **Step 1: Tests**: script que recorre 8 elementos de texto clave (HUD, título de nodo, botón primario, pregunta, opciones, toast, pista, texto tenue) en tema oscuro y claro y comprueba contraste ≥ 4.5:1; ningún texto < 11 px; todos los botones ≥ 44×44 en 375×667; con `emulateMedia({reducedMotion:'reduce'})` ninguna `animation-name` distinta de `none` en `.mascot`; `mascotSVG('cheer')` contiene `aria-label`.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar** (diseño de la mascota: cubo robot simpático con ojos grandes; 5 estados).
- [ ] **Step 4: Ejecutar** → PASS; capturar capturas de pantalla (móvil y escritorio) del mapa, un reto de código y el Mundo vivo con `deviceScaleFactor: 2` y revisarlas a ojo.
- [ ] **Step 5: Commit** `feat: estilo caricatura y mascota`.

---

### Task 15: Paquete de contenido A — núcleo y JavaScript (isla `core`, `js`)

**Files:**
- Create: `src/js/70-content-core-js.js`
- Test: `tests/content.test.cjs` (se crea aquí, ver Interfaces)

**Interfaces:**
- Produces `tests/content.test.cjs` — validador global reutilizado por Tasks 16-19: carga la app y comprueba (a) ids únicos en `ALL_QUESTIONS` + `ACTIVITIES`; (b) cada `ref`/`qid`/`block` de cada nivel existe; (c) cada actividad `code` pasa **todos** sus tests con su `solution` (`runJS`) y falla con su `starter`; (d) cada `bug`: `lines[bugLine]` ≠ `fixes[correctFix]`; (e) cada `parsons`: ids de líneas únicas; (f) cada `world`: `simulateWorld(def, solutionCode)` alcanza la meta si el beat trae `solutionCode`; (g) cada pista no vacía. Fallos listan el id culpable.
- Contenido mínimo: +30 preguntas `core`/`js` nuevas (`addQuestions`), ≥ 8 niveles nuevos con `steps` que sigan la **escalera**: `example → predict/trace → parsons → bug → fill → code`, y al menos un `code` por isla con ≥ 3 tests (1 oculto). Cubrir: variables, tipos, operadores, condicionales, bucles, funciones, arrays (`map/filter/reduce`), objetos, strings, `this`, async básico.

- [ ] **Step 1: Escribir `tests/content.test.cjs`** y ejecutarlo → PASS vacío con el contenido actual (sirve de red de seguridad).
- [ ] **Step 2: Autoría** del paquete en `src/js/70-content-core-js.js` usando solo `addQuestions`, `addActivities`, `addLevels`.
- [ ] **Step 3: Ejecutar** `node build.mjs && node --test tests/content.test.cjs` → PASS; añadir al test una aserción `ALL_QUESTIONS.length >= 154`.
- [ ] **Step 4: Jugada completa**: un test que juega el primer nivel nuevo end-to-end (resolviendo cada beat con su solución) y acaba con `state.progress[<id>].done===true`.
- [ ] **Step 5: Commit** `content: paquete core y js`.

---

### Task 16: Paquete de contenido B — Python (`py`) y Datos (`data`)

**Files:**
- Create: `src/js/71-content-py-data.js`
- Test: `tests/content.test.cjs` (sin cambios; debe seguir pasando)

**Interfaces:** consume `addQuestions/addActivities/addLevels`. Python y SQL **no se ejecutan**: usan `example`, `predict`, `trace`, `parsons`, `bug`, `fill` (con `accept`, sin `tests`). Mínimo +40 preguntas, ≥ 8 niveles con escalera sin `code`, jefe por isla con `boss`.

- [ ] **Step 1: Autoría** del paquete (listas, dicts, comprensiones, funciones, clases; SELECT, WHERE, GROUP BY, JOIN, claves).
- [ ] **Step 2: Ejecutar** `node build.mjs && node --test tests/content.test.cjs` → PASS; subir la aserción de preguntas a `>= 194`.
- [ ] **Step 3: Commit** `content: paquete python y datos`.

---

### Task 17: Paquete de contenido C — HTML, CSS y APIs (`html`, `css`, `api`)

**Files:**
- Create: `src/js/72-content-web.js`
- Test: `tests/content.test.cjs`

**Interfaces:** nueva pista `html` vía `addTrack('html', {name:'HTML y DOM', short:'HTML', icon:'🧱', color:'#ff9f43', desc:'La estructura de la web'})`. Usa `webcode` (HTML/CSS reales con `checks`) además de la escalera. `api`: `predict`/`bug`/`fill` sobre HTTP, REST, JSON, `fetch` (sin red real). Mínimo +45 preguntas, ≥ 10 niveles, ≥ 5 `webcode`.

- [ ] **Step 1: Autoría**.
- [ ] **Step 2: Ejecutar** validador → PASS (aserción `>= 239`). Añadir al validador: cada `webcode` pasa sus `checks` con `solution` en `runHTML`.
- [ ] **Step 3: Commit** `content: paquete web y apis`.

---

### Task 18: Paquete de contenido D — POO, Depuración y Algoritmos (`oop`, `dbg`, `algo`)

**Files:**
- Create: `src/js/73-content-oop-dbg-algo.js`
- Test: `tests/content.test.cjs`

**Interfaces:** `addTrack('dbg', {name:'Depuración', short:'BUG', icon:'🐞', color:'#ff5d7e', desc:'Encuentra y arregla errores'})` y `addTrack('algo', {name:'Lógica y algoritmos', short:'ALG', icon:'🧠', color:'#7c5cff', desc:'Pensar antes de teclear'})`. `dbg` es 100 % `bug` + `trace` + `code` de arreglar funciones rotas; `algo` mezcla `parsons` y `code` (búsqueda, orden, recursión simple, contar, acumular). Mínimo +45 preguntas, ≥ 12 niveles, `code` con tests ocultos.

- [ ] **Step 1: Autoría**.
- [ ] **Step 2: Ejecutar** validador → PASS (aserción `>= 284`).
- [ ] **Step 3: Commit** `content: paquete poo, depuracion y algoritmos`.

---

### Task 19: Paquete de contenido E — Mundo vivo (`world`) y Proyectos (`lab`)

**Files:**
- Create: `src/js/74-content-world-lab.js`
- Test: `tests/content.test.cjs` y `tests/world-levels.test.cjs`

**Interfaces:**
- `addTrack('world', {name:'Mundo vivo', short:'MUN', icon:'🤖', color:'#2ee6a8', desc:'Programa a Bit para llegar a la meta'})` con ≥ 14 niveles `world` en rampa: secuencias → bucle `for` → `while` → condicionales con `hay_pared()` → funciones propias; cada beat trae `solutionCode`.
- `addTrack('lab', {name:'Laboratorio', short:'LAB', icon:'🧪', color:'#38e0ff', desc:'Mini-proyectos que sí puedes enseñar'})` con ≥ 6 proyectos (`type:'project'` = secuencia de 3–5 `code`/`webcode` encadenados sobre un mismo archivo, p. ej. tarjeta de presentación HTML/CSS, calculadora de propinas, adivina el número con tests, bot de saludos, lista de tareas pura, conversor de unidades). Beat `project`: `{type:'project', id, track:'lab', title, parts:Array<{ref:string}>, badge:string}`; al terminar permite "Descargar mi proyecto" (`Blob` con HTML) y marca `state.projects[id].done`.
- Mínimo +40 preguntas entre ambas.

- [ ] **Step 1: Tests** `world-levels.test.cjs`: cada nivel `world` se resuelve con su `solutionCode`; ninguno se resuelve con código vacío.
- [ ] **Step 2: Autoría** y ejecutar validador → PASS (aserción `>= 400` preguntas+actividades de práctica; `TRACK_KEYS.length === 12`).
- [ ] **Step 3: Commit** `content: mundo vivo y laboratorio`.

---

### Task 20: Mapa, narrativa, perfil y jugar con el contenido nuevo

**Files:**
- Modify: `src/js/20-engine-v6.js` (`renderMap`, `renderPlay`, `renderProfile`, `checkBadges`), `src/js/10-content-v6.js` (`BADGES`)
- Test: `tests/ui-flow.test.cjs`

**Interfaces:** `renderMap` muestra 12 islas con `story` breve al abrir la isla por primera vez (`state.log.storySeen[track]`); `renderPlay` incorpora "Minijuegos", "Mundo vivo" y "Laboratorio" como accesos; Perfil muestra fortalezas por isla (`state.skills`) y el escalón actual (`state.rung`); ≥ 12 insignias nuevas (primera misión de código, 10 bugs, 3 jefes, proyecto terminado, 7 días, racha de escudo…).

- [ ] **Step 1: Tests** (viewport 375×667 y 1280×800): la app carga con 12 `section.island`; abrir el primer nodo de `world`, resolverlo y volver al mapa con ⭐ guardadas; `renderProfile()` no lanza con estado V6 migrado; 0 errores de consola durante todo el flujo; ningún desbordamiento horizontal (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar**.
- [ ] **Step 4: Ejecutar** `node --test tests/*.test.cjs` completo → PASS.
- [ ] **Step 5: Commit** `feat: mapa de 12 islas, minijuegos y perfil`.

---

### Task 21: PWA, documentación y entrega

**Files:**
- Modify: `sw.js`, `manifest.json` (nombre y versión), `README.md`, `ANALISIS.md` (sección "V7")
- Create: `dist/codequest-v7.zip`
- Test: `tests/pwa.test.cjs`

**Interfaces:** `sw.js` cachea `index.html`, `manifest.json`, iconos; `CACHE` cambia con el hash de build.

- [ ] **Step 1: Tests**: con service worker registrado y `context.setOffline(true)` la app recarga y el mapa se ve; `manifest.json` tiene `name`, `icons`, `start_url`; `index.html` pesa < 1.5 MB y no contiene `http://`/`https://` externos (grep de recursos: solo enlaces permitidos a `localhost`/ninguno).
- [ ] **Step 2: Ejecutar** → FAIL, implementar, ejecutar → PASS.
- [ ] **Step 3: Pasada final**: `node build.mjs && node --test tests/*.test.cjs` (todo en verde), 0 errores de consola en el recorrido completo (mapa → código → mundo → minijuego → jefe → perfil), capturas finales a `deviceScaleFactor: 2`.
- [ ] **Step 4: Empaquetar** `dist/codequest-v7.zip` con `index.html`, `sw.js`, `manifest.json`, iconos, README.
- [ ] **Step 5: Commit** `release: CodeQuest V7`.


---

## Adenda V8 — Tasks 22-30 (ejecutar tras la Task 20; la Task 21 de release va al final)

**Spec:** además del diseño V7, `docs/superpowers/specs/2026-12-08-cqr-rating.md` y la adenda V8 del diseño. Ordenadas por impacto simulado (`sim/RESULTADOS_V8.md`).

### Task 22: Motor CQR (puntos 1–1000)

**Files:** Create `src/js/62-cqr.js`, `tests/cqr.test.cjs`. Modify `src/js/00-core.js` (`freshState`: `cqr:{peak:number}`, `concepts:{[id]:{rec:number, prod:number, stab:number, last:string|null}}`), `src/js/20-engine-v6.js` (HUD y Perfil muestran CQR).
**Interfaces:**
- Produces: `CONCEPTS: Array<{id:string, track:string, w:number}>` (160; los 40 primeros `w=2.8`, el resto `w=7.4`), `conceptMastery(id): number` = `0.35·rec + 0.65·prod`, `recordEvidence(conceptId:string, kind:'rec'|'prod', ok:boolean, difficulty:number /*1-1000*/): void`, `computeCQR(today?:string): number` (1–1000, entero), `cqrBand(cqr:number): {name:string, min:number, max:number}`, `nextMilestone(): {at:number, etaHours:number|null}`, `HITOS = {100:'proyecto web + juego', 250:..., 450:..., 700:..., 900:...}` y techo del tramo mientras falte el hito (99, 249, 449, 699, 899).
- Fórmula por concepto: `w × min(1, M/0.70) × (0.70 + 0.30·exp(−días/estabilidad))`.
- [ ] **Step 1: Tests** — estado vacío → `computeCQR()===1`; 40 conceptos núcleo con `rec=prod=0.72` y hitos 100 hechos → `>=100`; mismos conceptos sin hito → `99`; sin repasar 30 días baja pero nunca por debajo del 70 % de los puntos; `recordEvidence(...,'prod',true,800)` sube más que `'rec'` de dificultad 100; `cqrBand(100).name==='Constructor'`.
- [ ] **Step 2:** FAIL → **Step 3:** implementar y conectar `finishRunner` (cada beat con `concept` llama `recordEvidence`; contenido existente se mapea por pista) → **Step 4:** PASS → **Step 5:** commit `feat: motor CQR 1-1000`.

### Task 23: Bloques de tiempo repartidos y Modo Intensivo opcional

**Files:** Create `src/js/63-blocks.js`, `tests/blocks.test.cjs`. Modify `src/js/00-core.js` (contador de tiempo suma todas las sesiones del día), `src/js/20-engine-v6.js` (mapa muestra "Hoy: 25/60 min").
**Interfaces:** `dailyGoalMinutes(): 60|180` (según `state.settings.intensive`), `startBlock(minutes:number=20): void` (bloque con sesión guiada + descanso activo de 3-5 min con mini-actividad física/estiramientos en texto), `blockSummary(): {minutesToday:number, blocksToday:number, nextSuggested:string}`, `burnoutGuard(): 'ok'|'warn'|'stop'` (avisa a las 3 h seguidas, `stop` a las 4 h con recomendación de parar; nunca bloquea). Los 60 min diarios cuentan sumando bloques separados.
- [ ] **Step 1: Tests** — 3 bloques de 20 min en el mismo día suman 60 y activan la Hora extra una sola vez; con `intensive` la meta es 180; a 240 min `burnoutGuard()==='stop'` y la UI sigue usable; cambio de medianoche reinicia el contador; Escape cierra el aviso.
- [ ] **Steps 2-5:** FAIL → implementar → PASS → commit `feat: bloques de tiempo y modo intensivo opcional`.

### Task 24: Test de colocación y ruta enfocada

**Files:** Create `src/js/64-placement.js`, `tests/placement.test.cjs`. Modify `src/js/20-engine-v6.js` (`nextLevel`).
**Interfaces:** `runPlacement(): void` (8 min, 16 beats adaptativos de distintas pistas del núcleo; fija `state.concepts[*]` de lo ya dominado y `state.rung`), `focusedPath(goal:'cqr100'|'cqr300'): string[]` (ids de nivel en orden mínimo, saltando lo dominado), `nextLevel()` usa la ruta enfocada si `state.settings.focus!==false`.
- [ ] **Step 1: Tests** — alguien que acierta todo el bloque de variables salta esos nodos; `focusedPath('cqr100')` no incluye nodos de pistas fuera del núcleo; la colocación se puede omitir y repetir.
- [ ] **Steps 2-5.** Commit `feat: colocación y ruta enfocada`.

### Task 25: Tutor local de feedback por error

**Files:** Create `src/js/65-tutor.js`, `tests/tutor.test.cjs`. Modify `src/js/43-act-code.js`, `src/js/42-act-fix.js`.
**Interfaces:** `explainError(ctx:{code:string, error:string|null, results:Array<{name:string,pass:boolean,got:any,want:any}>, lang:string}): {title:string, why:string, tryThis:string}` — clasificador por reglas: falta `return`, desfase de 1 (off-by-one), variable no definida, `=` en vez de `===`, paréntesis/llaves sin cerrar, bucle sin salida, tipo equivocado (cadena vs número), función sin llamar; si nada coincide, pista genérica según el peldaño. Cada actividad puede traer `errorNotes` propios que tienen prioridad.
- [ ] **Step 1: Tests** — al menos 10 casos de código erróneo con su explicación esperada; código correcto → `null`; texto sin culpa (no contiene "mal"/"error tuyo").
- [ ] **Steps 2-5.** Commit `feat: tutor local de errores`.

### Task 26: Escuadrón, duelos asíncronos y cohorte

**Files:** Create `src/js/66-squad.js`, `tests/squad.test.cjs`. Modify `src/js/20-engine-v6.js` (Arena).
**Interfaces:** sin servidor: `squadCode(): string` (código de 6 caracteres que fija el compañero en la misma máquina/BroadcastChannel o intercambiado por enlace), `exportGhost(): string` y `importGhost(text:string): boolean` (una partida grabada se puede enviar por mensaje y jugarse "contra el fantasma" en cualquier momento), `weeklyLeague(): Array<{name,cqr}>` con fantasmas importados, `cohortInvite(): string` (texto + `.ics` semanal para una sesión en directo con mentor/amigos, creada en el calendario del jugador). El mentor humano queda fuera del alcance del código: solo se facilita la cita.
- [ ] **Step 1: Tests** — exportar e importar un fantasma devuelve las mismas respuestas; importar texto corrupto devuelve `false` sin lanzar; el `.ics` generado es válido (`BEGIN:VCALENDAR`, `RRULE:FREQ=WEEKLY`).
- [ ] **Steps 2-5.** Commit `feat: escuadron, fantasmas y cohorte`.

### Task 27: Hábito, recordatorios y compromiso opcional

**Files:** Create `src/js/67-habit.js`, `tests/habit.test.cjs`. Modify `src/js/00-core.js`, `sw.js`.
**Interfaces:** `planHabit(when:{days:number[], time:string}, where:string): void` (intenciones de implementación "cuándo y dónde"), `scheduleReminders(): Promise<'granted'|'denied'|'unsupported'>` (Notification API local, opt-in), `exportCalendar(): string` (`.ics` diario/semanal), `pledge(text:string, friend?:string): void` (promesa pública compartible; sin dinero ni depósitos en la app), `welcomeBack(daysAway:number): {msg:string, bonus:number}` (retorno sin culpa).
- [ ] **Step 1: Tests** — con permiso denegado la app no lanza y muestra alternativa; `welcomeBack(5)` nunca contiene culpa y da `bonus>0`; `.ics` válido.
- [ ] **Steps 2-5.** Commit `feat: habito, recordatorios y compromiso opcional`.

### Task 28: Intercalado, ejemplos que se desvanecen y portafolio

**Files:** Create `src/js/68-learning.js`, `tests/learning.test.cjs`. Modify `src/js/20-engine-v6.js` (`startLevel`, `runReview`).
**Interfaces:** `interleavedReview(n:number): Array<beat>` (mezcla conceptos de varias islas, prioriza lo más olvidado), `fadeLevel(concept:string): 0|1|2|3` (cuántos pasos del ejemplo resuelto se ocultan según dominio), `portfolio(): Array<{id,title,html}>` + `exportPortfolio(): string` (HTML autocontenido con los proyectos hechos, para mostrar).
- [ ] **Step 1: Tests** — con un concepto dominado `fadeLevel` sube y el ejemplo oculta pasos; `interleavedReview(6)` incluye ≥ 3 pistas distintas si existen; el portafolio exportado abre sin errores en un iframe `sandbox`.
- [ ] **Steps 2-5.** Commit `feat: intercalado, desvanecido y portafolio`.

### Task 29: Medición de producto (aburrimiento, abandono y hora diaria)

**Files:** Create `src/js/69-metrics.js`, `tests/metrics.test.cjs`.
**Interfaces:** `trackSessionEnd(info:{minutes:number, reason:'goal'|'tired'|'bored'|'life'|'unknown', funSignal:number})`: registra por día en `state.log.sessions`; `boredomSignals(): {fastWrong:number, skips:number, quickExits:number, level:0|1|2}` (aciertos al azar muy rápidos, saltos, salidas rápidas) y, si `level>=1`, sugiere cambiar de actividad (`suggestVariety()`); `weeklyReport(): {minutes:number, daysWithGoal:number, cqrDelta:number, reasonsShort:Record<string,number>}`; todo local, sin red. Exportable para validar el modelo (`exportMetrics()` → JSON).
- [ ] **Step 1: Tests** — sesión de 12 min con razón `bored` cuenta como "no cumplió por aburrimiento"; 4 respuestas muy rápidas y erróneas seguidas suben `level` y disparan la sugerencia de variedad una sola vez; `exportMetrics()` no incluye datos personales.
- [ ] **Steps 2-5.** Commit `feat: metricas de aburrimiento y hora diaria`.

### Task 30: Contenido ×3 (hasta ~1200 ítems) y proyectos 100/300

**Files:** Create `src/js/75-content-100-core.js`, `src/js/76-content-300.js`, `tests/content-v8.test.cjs`.
**Interfaces:** el validador de la Task 15 debe seguir en verde. Contenido mínimo: cada uno de los 40 conceptos del núcleo (CQR 100) con ≥ 12 ítems repartidos en toda la escalera (≥ 3 de producción) y los 2 proyectos del hito (web interactiva y juego jugable con el Mundo/canvas simple); conceptos 41-100 (hasta CQR ~300) con ≥ 8 ítems cada uno; todos con `concept` para alimentar el CQR. Total `ALL_QUESTIONS.length + Object.keys(ACTIVITIES).length >= 1200`.
- [ ] **Step 1: Tests** — validador global en verde; cada concepto tiene los ítems mínimos; los 2 proyectos del hito se resuelven con su solución.
- [ ] **Steps 2-5.** Autoría por paquetes (cada paquete = un subagente), commit por paquete `content: ...`.
