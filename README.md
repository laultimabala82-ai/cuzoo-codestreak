# CodeQuest V7

Juego web para **aprender a programar de verdad**, pensado para mentes dispersas (perfil TDAH). Ya no
se limita a reconocer código: escribes código en misiones con comprobación real, juegas minijuegos,
programas a un robot en el Mundo vivo y construyes proyectos. Tu nivel se mide con el **CQR (CodeQuest
Rating) de 1 a 1000**. Es una PWA: un único `index.html`, sin dependencias, funciona sin conexión y
guarda todo en tu navegador.

> Historia: fusión de CodeStreak V5.1 y V5.3 (V6, ver [ANALISIS.md](./ANALISIS.md)), ampliada en V7/V8.
> Los números de las simulaciones son supuestos de un modelo, no datos de jugadores reales.

---

## Qué hay dentro

- **Escalera de aprendizaje** — cada concepto se aprende en peldaños: ejemplo guiado → predecir/trazar
  → ordenar bloques (Parsons) → cazar el bug → completar huecos → escribir código. Un nodo es una
  sesión corta de pasos variados.
- **Actividades** — 11 tipos (ejemplo, predict, trace, parsons, bug, fill, code, webcode, world,
  project, boss) sobre ≈ 450 preguntas y ≈ 1070 actividades en 13 islas (Primeros pasos, Fundamentos, JavaScript,
  Python, CSS, Datos/SQL, APIs, POO, HTML y DOM, Depuración, Lógica y algoritmos, Mundo vivo,
  Laboratorio).
- **Para quien empieza de cero (V9)** — isla 🌱 **Primeros pasos** (13 niveles cortos: qué es un programa, variables,
  decisiones, bucles, funciones, errores…), **bienvenida** de 5 pasos con Bit (repetible desde Ajustes),
  tarjeta **❓ Cómo se juega** para cada tipo de reto (primera vez + botón fijo), **Diccionario** con 71 palabras
  y buscador (chips «¿?» dentro de las explicaciones), explicación previa en cada reto, «Qué tengo que hacer» /
  «Ejemplo de resultado» / «Paso a paso» en los retos de código y un único botón «Empieza aquí / Siguiente paso».
- **Misiones de código** — escribes JavaScript (y HTML/CSS en `webcode`) en un editor propio y se
  comprueba en un sandbox con tests visibles y ocultos.
- **Minijuegos** — Bug Blitz, Syntax Sprint y Towers, con contenido del propio currículo.
- **Jefes de isla** — rondas de retos contra la vida de un jefe; ganar da estrellas y recompensas.
- **Mundo vivo** — programas a Bit (un robot) con código real para llegar a la meta; niveles
  progresivos.
- **Laboratorio y proyectos** — mini-proyectos por partes (tarjeta web, juegos, utilidades) que
  puedes **descargar** como `.html`. Los hitos del CQR usan proyectos.
- **Dificultad adaptativa** — escalón por isla (Calentando / En ritmo / Retador / Experto) que sube y
  baja según tus aciertos; ni aburre ni abruma.
- **CQR 1–1000** — ver más abajo.
- **Hora extra con cuidado** — bonus de XP tras la meta diaria, con guardas de juego sano: avisa a
  las 3 h seguidas, recomienda parar a las 4 h y **nunca bloquea**. Descansos activos entre bloques.
- **Bloques de tiempo y Modo Intensivo** — los 60 min diarios se suman con bloques de ~20 min
  repartidos en el día; el Modo Intensivo (opcional) sube la meta a 180 min.
- **Prueba de colocación** — 8 min, 16 retos adaptativos; fija tu CQR inicial y salta lo que ya
  dominas. Se puede omitir y repetir. **Ruta enfocada** hacia CQR 100 / 300.
- **Tutor local** — feedback por tipo de error, sin IA ni red: explica qué pasó y da una pista.
- **Escuadrón y fantasmas** — compañero fijo y duelos asíncronos contra "fantasmas" (resultados
  guardados de otras personas/sesiones). Arena clásica entre pestañas del mismo navegador.
- **Hábito y recordatorios** — compromiso de hora, recordatorios y regreso sin culpa. Honestidad: son
  de mejor esfuerzo (ver límites).
- **Métricas** — "Tu semana" y **exportación de métricas anónimas** en JSON (minutos, motivos, CQR por
  fecha; sin nombre ni texto libre). Detecta señales de aburrimiento y propone cambiar de ritmo.
- **PWA sin conexión** — service worker con caché versionada por hash de build.
- Además: repetición espaciada SM-2, mapa de calor de 30 días, 15+ insignias, temas claro/oscuro,
  movimiento reducido, exportar/importar progreso.

## CQR (CodeQuest Rating) 1–1000

Medida de "cuánto sabes programar" (spec: `docs/superpowers/specs/2026-12-08-cqr-rating.md`).
160 conceptos con peso; dominio por concepto = 0.35·reconocer + 0.65·producir código, con
frescura (repasar evita perder puntos, hasta −30 % por concepto). El XP es solo recompensa.

| CQR | Nombre | Qué sabes hacer |
|---|---|---|
| 1–99 | Aprendiz | Fundamentos, HTML/CSS básico |
| **100** | **Constructor** | Un juego sencillo y una web interactiva (hito con 2 proyectos) |
| 101–249 | Junior | JS a fondo, DOM, estado, Python básico, depurar |
| 250–449 | Desarrollador | APIs, SQL, POO, testing, Git |
| 450–699 | Desarrollador sólido | Arquitectura, patrones, rendimiento, seguridad |
| 700–899 | Senior | Algoritmos y estructuras avanzadas, sistemas pequeños |
| 900–1000 | Ingeniero de sistemas | SO, redes, concurrencia, sistemas distribuidos |

Los hitos (100, 250, 450, 700, 900) exigen un proyecto o jefe; hasta pasarlo el CQR queda en el
techo del tramo (99, 249, …). Hoy el contenido cubre con profundidad el tramo hasta Constructor y
buena parte del siguiente; los hitos 250+ están aproximados (jefes + laboratorio).

## Compilar y probar

El juego se escribe en `src/` y se ensambla en un único `index.html`:

    node build.mjs                                   # genera index.html y actualiza la caché de sw.js
    node build.mjs && node --test tests/*.test.cjs   # build + toda la batería (Playwright, ~3 min)

Nunca edites `index.html` ni `sw.js` a mano: se regeneran. `build.mjs` calcula un hash del
`index.html` y lo pone en `CACHE = 'codequest-v7-<hash>'`, así los usuarios reciben cada versión nueva.
Las pruebas necesitan Node 20+ y Playwright con Chromium.

## Estructura

    src/template.html       plantilla (marcadores de estilo y script)
    src/styles/*.css        estilos, concatenados por orden de nombre
    src/js/00-core.js …     núcleo, motor, sandbox, editor, actividades, juegos, CQR, bloques,
                            colocación, tutor, escuadrón, hábito, métricas
    src/js/7x-content-*.js  contenido (preguntas, actividades, niveles)
    src/js/99-boot.js       arranque y registro del service worker
    build.mjs               ensamblador
    index.html, sw.js       generados
    manifest.json, icon*.svg  PWA
    tests/                  pruebas Playwright (*.test.cjs)
    sim/                    simulaciones y sus resultados (RESULTADOS*.md)
    docs/superpowers/       diseños y planes
    dist/codequest-v7.zip   paquete de entrega

## Añadir contenido

El contenido son datos: usa solo las funciones de registro (ver cualquier `src/js/7x-content-*.js`).

    addTrack('clave', {name, short, icon, color, desc})   // nueva isla (pista)
    addQuestions([{id, track, q, opts, ans, exp}])
    addActivities([{id, type:'code', track, prompt, starter, tests, hints, solution}, ...])
    addLevels([{id, track, title, icon, steps:[{ref:'id-de-actividad'}]}])   // un nodo del mapa

Reglas: ids únicos; cada `ref` debe existir; los `predict`/`fill` de JS se ejecutan en el
validador, así que su salida debe ser correcta; no escribas `</script>` literal en cadenas
(`<\/script>`). **Validador:** `tests/content.test.cjs` recorre todo el contenido y falla con el id
culpable (ids duplicados, referencias rotas, soluciones que no pasan sus tests, etc.); ejecútalo tras
cada paquete: `node --test tests/content.test.cjs`. Para los conceptos del CQR, ver
`src/js/62-cqr.js`.

## Uso

Los service workers requieren HTTPS o localhost:

    python3 -m http.server 8000

y abre <http://localhost:8000>. También funciona abriendo `index.html` directamente (sin caché
offline). Para publicar: GitHub Pages, Netlify o Vercel con los archivos del zip.

## Progreso y datos

Todo vive en el `localStorage` del navegador (clave `codequest_v6`, con migración desde V5 y V6).
**No hay servidor, no hay cuentas y nada sale de tu dispositivo.** Copias: **Ajustes → Exportar**;
recuperar: **Ajustes → Importar**.

## Límites honestos

- Python y SQL **no se ejecutan** en el navegador: sus ejercicios son de lectura/predicción/ordenar
  (salidas verificadas aparte con `python3`/`sqlite3`). Solo JavaScript, HTML y CSS se ejecutan.
- El sandbox del código del jugador (Worker + iframe) es de **mejor esfuerzo**: protege tu progreso y
  dificulta falsear resultados, pero no es una barrera de seguridad frente a código hostil.
- Los **recordatorios** dependen del navegador (permiso de notificaciones, disparadores
  programados no universales); si se bloquean, no hay aviso. No hay push de servidor.
- Los **fantasmas** y el código de escuadrón no están autenticados: son datos locales/compartidos
  por código, no cuentas.
- El contenido asíncrono (promesas, `fetch`) se practica con lógica pura; no hay red real.
- Las comprobaciones de `webcode` ignoran `@media`.
- Las simulaciones (`sim/RESULTADOS_V8.md`) son un modelo con supuestos; faltan datos de jugadores.

## Licencia

Uso personal y educativo libre.
