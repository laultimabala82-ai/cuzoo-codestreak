# Simulador V10 — informe (capa 1 real + capa 2 modelo)

Scripts: `tools/sim/` (`lib.cjs`, `oracle.cjs`, `personas.cjs`, `features.cjs`, `analyze.cjs`, `model.mjs`, `run-model.mjs`). Resultados: `tools/sim/out/*.json`.
Convención: **[MEDIDO]** = observado en `index.html` real con Playwright. **[SUPUESTO]** = parámetro del modelo, no observado en personas reales.

## 1. Veredicto honesto
- **La app funciona de punta a punta [MEDIDO]**: el bot oráculo completó los 241/241 niveles por la UI (JUGAR/nextLevel), 2193 beats (1682 no-arcade + 511 arcade), 0 perdidos, todos los tipos de beat conducibles, proyectos descargables, CQR final 757. Sin errores JS propios (solo `Not allowed to load local resource` de logo.png/foto.jpg/etc. en previews de webcode por `file://`, benigno).
- **Había fricción seria que los tests no veían** (bugs B1–B4 abajo). B1 afectaba al 100% de los bots.
- **Las metas compuestas NO se alcanzan y, con estos supuestos, no son realistas** (sección 4). Lo que sí se midió: el contenido hasta CQR 100 son ~555 beats no-arcade (~10 h de juego humano supuesto) y hasta CQR 300 ~1575 beats (~30 h). En 3 semanas a 1 h/día (21 h máx. con adherencia perfecta) CQR 300 en 5 semanas exige ~1 h todos los días sin fallar.

## 2. Datos capa 1 [MEDIDO]
- Oráculo ruta (nextLevel, arcade on): 241/241 niveles. Oráculo en shards (startLevel directo): 2 niveles de mundo marcados "no hechos" en la 1ª tanda eran timeouts del bot (animación 250 ms/paso con timeout 9 s), no bugs de completado (el bot ahora espera 45 s; la animación se acortó, ver B3). No re-ejecuté el shard completo (riesgo anotado).
- Personas (6 perfiles: motivado, TDAH, rápido, con dificultad, impaciente, vuelve tras 7 días; extras: taller 4 plantillas, recordatorios, meta diaria, descanso por bloque, placement, 7 arcades): baseline 36 bots / 326 sesiones / 2190 beats; build ronda 3: 12 bots / 101 sesiones / 2681 beats. Más oráculo: >5000 beats conducidos en total, >60 sesiones de bot.
- Extras OK: taller (4 plantillas corren), meta diaria (650 XP abre bonus), recordatorios guardan plan, bloque muestra descanso, placement termina (16 pasos), arcades arrancan/cierran, tope XP arcade respetado (240/día), hoja de bienvenida tras 9 días fuera.
- Tiempo por beat humano = SUPUESTO del bot (BEAT_SEC), clics/beat medidos: ejemplo 5.0, parsons 4.9/8.7 (oráculo), trace 5, q 2.2, block 10.1, boss 12.2, proyecto 11.8; primer arranque ~8 clics hasta jugar.
- Curva CQR vs beats [MEDIDO, oráculo, build final]: CQR≥10 en el beat 226, ≥50 en 411, 100 en 555, 300 en 1575. **Los primeros ~210 beats (pista `cero`, calentamiento) dan CQR ≈ 1**: un bot motivado con 241 beats seguía en CQR 1.0 (bots rápidos 15, con dificultad 17 tras 119–391 beats). Para el usuario la barra "no se mueve" durante ~4 h. (Hallazgo no arreglado, ver siguientes mejoras.)

## 3. Rondas (un commit por ronda)
| Ronda | Cambio en la app real | Delta MEDIDO (capa 1) | Delta MODELADO (supuestos) |
|---|---|---|---|
| Base | — | `click-covered` (tarjeta "¿Cómo estuvo?" tapa JUGAR a 375x667) en **36/36 bots, 306 veces**; 35 de 188 parsons abandonados; mundo: editor en y=629/671/705 de 667 (bajo el pliegue), runs 10–25 s sin saltar; CQR100 solo a beat 1682/1682; Tab escapa del reto 27/36 bots | CQR100 ≤3 sem 0%, ≤5 sem 0.3%; CQR300 5 sem 0.3%; ret. día-30 46% (TDAH 41%); aburrimiento 0.2% |
| R1 (05336ff) | Tarjeta de sesión compacta; parsons/bug/trace con "Ver solución/valores" tras 3 fallos; mundo: animación ≤5 s y rejilla/editor visibles | `click-covered` 306 → **0**; bots completan 241 beats/bot (motivado) vs 79; la salida se usa (rusher 38 vs 12 abandonos/bot, TDAH 6.0 vs 1.8, con dificultad 10 vs 4.5: nada queda atascado) | n/d (el modelo ya incluía "atasco" ~10%/beat en parsons/bug/trace; sin re-medir por separado) |
| R2 (36fe63b) | Ruta enfocada (`focusedPath`) añade los niveles de los 2 proyectos hito tras p100, en vez de recorrer ~14 pistas | CQR 100 a beat **555 (antes 1682)**; CQR 300 beat 1575 (antes no alcanzado) | CQR100 ≤3 sem **0 → 3.5%**, ≤5 sem **0.3 → 14.4%** (1 h/día); con 3 h/día 12.5% a 3 sem y 27.3% a 5 sem; CQR300 5 sem 0.2% (3.8% con 3 h) |
| R3 (este commit) | `src/js/83-a11y.js`: con el reto abierto el resto de la página queda `inert` (foco atrapado), se restaura al cerrar; test en `simfixes.test.cjs` | `focus-escapes-modal` 27 bots → **0**; issues restantes: `cqr-flat` (calentamiento), `hiperfoco-chain-dead` ×1 bot, 1 timeout de bot en `bug:cz-read-bug` | sin efecto (accesibilidad, no entra en el modelo) |

## 4. Meta compuesta (modelo, perfil mixto 35% TDAH, 1 h/día, N=5000, REP=3) — estado final [SUPUESTO + curvas MEDIDAS]
| Meta | Objetivo | Resultado | ¿Alcanzada? |
|---|---|---|---|
| CQR100 en ≤3 sem | ≥80% | 3.5% (TDAH 2.7%) | No |
| CQR300 en 5 sem | ≥40% | 0.2% | No |
| Retención día-30 | ≥45% (TDAH ≥35%) | 46% (TDAH 43%) | Sí, pero **depende de `mDecay` supuesto** |
| Abandono por aburrimiento | <15% | 0.2% | Sí, pero el modelo apenas genera aburrimiento (V8 también 0%, igual sospechoso) |

Por qué no llegan CQR100/300: el modelo da 41 min por día activo y ~46% de días activos a día 30; es decir, unas 8–12 h de juego en 3 semanas frente a ~10 h MEDIDAS (humano supuesto) necesarias para CQR100 solo si no se pierde ningún día. Con 3 h/día CQR100 a 5 sem pasa a 27%. **Meta alcanzable propuesta**: CQR100 ≥25% a 5 semanas a 1 h/día y ≥60% con 2 h/día; CQR300 ≥10% a 8 semanas. 80%/40% exigiría o 2–3× menos contenido hasta CQR100 o una retención muy superior a la de cualquier app de aprendizaje.
**Sensibilidad (tornado, SUPUESTO)**: la retención día-30 oscila 11%–78% solo con `mDecay` (0.05–0.015) y 13%–68% con `mLevel`: **el 46% no es una predicción**, está anclado a retención típica de apps, no a datos de CodeQuest. A/B: Hiperfoco off → TDAH día-30 42.5 → 36.6%, CQR100 TDAH 3 sem 2.7 → 0.5%; arcade off → TDAH día-30 41 → 25.5% y aburrimiento sube (en pob. solo TDAH 8.5%); recordatorios off −4 pts; racha off −7 pts. Los efectos de Hiperfoco/arcade/racha son *supuestos* (`hfAdopt`, `arcadeRelief`, `mStreak`), el simulador no puede validarlos sin usuarios reales.

## 5. Comparación con V8 (`sim/RESULTADOS_V8.md`)
V8: 72% CQR100 / 28% CQR300 a día 35, 1 h/día, 0% aburrimiento (ya marcado sospechoso). V10: 14% CQR100 / 0.2% CQR300 a 5 sem. Diferencias: V10 usa la curva CQR(beats) **medida** con la app real (V8 usaba un contenido/ritmo supuesto), ve la fricción de B1–B4 y no regala retención. V10 no es "más pesimista por moda": los 555/1575 beats y los tiempos de beat son la causa. Aun así, el valor absoluto depende de `BEAT_SEC` supuesto (±40% cambia el resultado casi proporcionalmente).

## 6. Bugs
Arreglados (con test): **B1** tarjeta de sesión tapaba JUGAR (36/36 bots), **B2** parsons/bug/trace sin salida tras fallar (`tests/giveup.test.cjs`), **B3** mundo: editor fuera de pantalla + animación larga (`tests/simfixes.test.cjs`), **B4** ruta enfocada a CQR100 daba ~1000 beats de rodeo (`tests/hito-route.test.cjs`), **B5** Tab escapaba del reto (`tests/simfixes.test.cjs`). Repro B1: `startLevel` hasta terminar nivel a 375x667, comprobar `elementFromPoint` sobre JUGAR.
Sin arreglar / dudosos: `hiperfoco-chain-dead` (1 bot TDAH, 9 eventos, estado `nx:null` con overlay abierto en pantalla final; puede ser artefacto del bot); `cannot-leave-runner` ×1 en baseline (no reaparece); timeout de bot en `bug:cz-read-bug` (probable bug del bot al envolver líneas); CQR plano ~210 beats de calentamiento.

## 7. Siguientes mejoras (prioridad, efecto estimado, confianza)
1. Dar progreso visible/CQR parcial en `cero` o ofrecer placement al primer arranque para saltar calentamiento (efecto: −3–4 h hasta primer CQR>10; confianza media, medida la forma de la curva; el efecto en retención es supuesto).
2. Acortar tiempo hasta CQR100 (555 beats): menos pasos "Why" y clics por beat (ejemplo 5 clics, parsons 5–9) — efecto casi proporcional en CQR100 3 sem (+1–2 pts por −10% tiempo); confianza media.
3. Bajar fracción arcade (23% de beats) solo para no-TDAH; no tocar para TDAH (modelo: −15 pts retención sin arcade); confianza baja (supuesto).
4. Medir de verdad: retención/abandono con usuarios reales para sustituir `mDecay`/`mLevel`; confianza alta de que es lo que más reduce la incertidumbre.
5. Revisar `hiperfoco-chain-dead` a mano.

## 8. Qué NO sabe el modelo
Motivación real, abandono, efecto de Hiperfoco/arcade/racha/recordatorios (solo supuestos), tiempo humano por beat, aprendizaje real (CQR mide evidencia de respuestas, no comprensión), móviles reales/touch/otros navegadores (solo Chromium headless 375x667).

---

## 9. Ronda 4 — progreso visible al empezar y menos tiempo hasta CQR 100
Baseline = build de la ronda 3 (HEAD antes de esta ronda). Misma metodología: oráculo en la app real (`oracle.cjs path`), 12 bots con personalidad (6 personas × 2, `PER=2`), modelo de población con `features-r3.json` / `features-r4.json` (mismos seeds, N=5000, REP=3). Archivos: `out/oracle-path-r3.json` (antes) y `out/oracle-path.json` (ahora), `out/layer1-r3.json` / `layer1-r4.json`, `out/model-r3m.json` / `model-r4m.json`, `out/oracle-path-pl80*.json`. Los tiempos de beat son SUPUESTOS (`BEAT_SEC`, no medidos con humanos); el oráculo acierta siempre a la primera, así que es el mejor caso.

### Cambios (un renglón por cambio, medido vs supuesto)
| # | Cambio en la app real | Delta MEDIDO (capa 1) | Delta MODELADO / SUPUESTO |
|---|---|---|---|
| R4-1 | **Medidor «Aventurero» (0–100)** en la pantalla de título/mapa (`#advMeter`, `62-cqr.js`): se llena con cada reto correcto de los 13 niveles base de «Primeros pasos»; hitos 25/50/75/100 con gemas (5/5/10/25) una sola vez; se oculta al llegar a 100 o si hay colocación. NO es CQR. | Se mueve desde el 1.er reto (1/82); 25 a los 21 beats (~14 min), 50 a los 41 (~31 min), 75 a los 62 (~51 min), 100 a los 82 (~72 min) [tiempos con BEAT_SEC supuesto]. Test: `round4.test.cjs`. | Efecto en retención: **no medible** (el modelo no tiene esa palanca; no se tocó `mDecay`/`mLevel` para fingirlo). |
| R4-2 | **Crédito parcial honesto de CQR en cero**: cada nivel `cz-*`/`cz2-*` apunta a su concepto del núcleo (variables, tipos, operadores, condicionales, bucles, funciones, arrays, objetos, strings, booleanos, E/S); dificultad baja (150, 90 con pista), solo aciertos, techo de dominio 0.35 por eje (rec/prod) — la práctica real lo supera sin límite. Máximo desde cero ≈ 16 CQR; los fallos no restan ni suman. Anti-gaming intacto: techos de hito, cap por concepto y repetir no infla (test). Los ejemplos de cero ya no se «desvanecen» (efecto colateral detectado por un test). | CQR al terminar los 13 niveles base: **1.0 → 8.0** (oráculo); CQR ≥5 en el beat **45 / 0.6 h** (antes 207 / 2.9 h); CQR ≥10 en beat **92 / 1.3 h** (antes 226 / 3.1 h). Bots: motivated CQR final 1.0 → 8.9, returning 1.0 → 6.0, fast 15.3 → 20.0; `cqr-flat` 8 bots → 2 (los 2 restantes: bot TDAH con 39 beats en cz-read). struggling 16.9 → 8.4 y adhd bajan: n=2 por persona, ruido de trayectoria (no es regresión atribuible). | — |
| R4-3 | **Ruta obligada = 13 niveles base** de cero (`ceroCoreLevels`); los 17 `cz2-*` (práctica con sabor a videojuegos/cocina…) pasan a opcionales (siguen en el mapa; dan crédito y recompensas si se juegan). | Beats obligatorios de cero **190 → 82** (~2.9 h → ~1.2 h con BEAT_SEC). El oráculo ya no pasa por 17 niveles (224 vs 241). | — |
| R4-4 | **Arcade menos denso** (`56-rebalance.js`): descanso tras ≥3 puzles seguidos o 4 pasos (antes 2 y 3); sigue siendo opcional («Saltar», no cuenta para estrellas/CQR). | Beats arcade por recorrido completo del oráculo **511 → 256**; antes de CQR 100: **165 → 78**. | Retención TDAH d30 43.1 → 40.7 % en el modelo (menos descansos; el efecto arcade es un SUPUESTO `arcadeRelief`, no validado). |
| R4-5 | **Ruta enfocada sin parsons** en niveles largos (≥9 retos) de la ruta hacia CQR 100 (`leanBeats`); con la ruta desactivada o fuera de ruta el nivel conserva todos los retos. Motivo: parsons rinde 0.0–0.1 CQR/beat y 65 s (medido: 10 parsons = 0.0 CQR en el tramo hasta 100). | Beats hasta CQR 100: 555 → **422** (con R4-1..3); con colocación: 322 → 311. | — |
| R4-6 | **Avance automático tras acertar a la primera** (`cqAutoNext`, `80-explain-ui.js`, q/example/predict/fill…): cuenta atrás de 2.4–4.6 s según longitud de la explicación, se cancela con cualquier toque/tecla, ajuste «Avanzar solo tras acertar» (Ajustes, por defecto activo). La explicación corta con «Ver más» ya existía. | Test `round4.test.cjs` (avanza solo; un toque lo detiene; el ajuste lo apaga). **NO medido en bots**: los bots clican «Entendido» en <1 s, así que su clics/beat no cambia. | Ahorro de ~1 toque/beat correcto a la 1.ª: **SUPUESTO**, no está en el modelo (`menuSec` sin tocar). |
| R4-7 | **Colocación**: ya saltaba cero entero (`ceroActive` falso si hay prueba). Sin cambios de código; se midió. | Oráculo con prueba (80 % de aciertos aleatorios, 8 min de prueba no incluidos): empieza en CQR 45; CQR 100 tras **322 → 311 beats, 5.52 h → 5.30 h** (BEAT_SEC, sin arcade). | — |

### Resultados agregados
| Métrica | R3 | R4 | Tipo |
|---|---|---|---|
| CQR ≥10 (beats / horas sin arcade) | 226 / 3.1 h | 92 / 1.3 h | MEDIDO (oráculo) + tiempo supuesto |
| CQR 100 sin colocación | 555 beats / 9.0 h | 422 beats / 7.0 h (−22 %) | idem |
| CQR 100 con colocación (p=0.8) | 322 / 5.5 h | 311 / 5.3 h (−4 %) | idem |
| CQR 300 | 1575 / 24.4 h | 1401 / 21.7 h | idem |
| Modelo 1 h/día: CQR100 a 3 sem / 5 sem | 3.5 % / 14.4 % | **11.5 % / 26.6 %** | MODELADO |
| Modelo 3 h/día: CQR100 3 / 5 sem | 12.5 % / 27.3 % | 24.7 % / 38.0 % | MODELADO |
| Modelo 2 h/día: CQR100 3 / 5 sem | 9.5 % / 24.0 % | 22.4 % / 36.9 % | MODELADO |
| Modelo 1 h/día: CQR300 5 sem | 0.2 % | 1.4 % | MODELADO |
| Retención día-30 (mixta / TDAH) | 46.2 % / 43.1 % | 45.2 % / 40.7 % | MODELADO (supuestos `mDecay`/`arcadeRelief`) |
| Aburrimiento | 0.2 % | 0.4 % | MODELADO |

Qué NO se consiguió: **el objetivo «CQR 100 en ≤ ~5 h para un principiante motivado con colocación» se queda en ~5.3 h** (oráculo, mejor caso, BEAT_SEC supuesto), y sin colocación en ~7 h. El grueso restante es evidencia real: cada concepto del núcleo pide ~8 respuestas de código correctas para llegar a dominio 0.70, y no se abarató el CQR (alfa, techos y hitos intactos). El modelo mejora ×3 el CQR100 a 3 semanas pero está lejos de 80 %. El modelo NO tiene colocación (la población empieza en 0), y no se calibró nada contra las metas.

### Metas realistas propuestas (actualizadas)
- CQR100 ≥25 % a 5 semanas a 1 h/día: **alcanzada en el modelo (26.6 %)**, frágil (depende de `BEAT_SEC` ±40 %). Proponer ≥35 % a 2 h/día (modelo 36.9 %). El 60 % a 2 h/día de la ronda 3 sigue sin alcanzarse.
- CQR100 a 3 semanas: ≥10 % a 1 h/día (11.5 %), no 80 %. Con colocación (no modelada) la meta de tiempo de juego es ~5 h, con arcade opcional aparte.
- CQR300 ≥10 % a 8 semanas (el modelo solo simula 6; a 5 sem 1.4 % con 1 h/día, 7.8 % con 2 h/día).
- Siguiente medición: tiempo humano real por beat y retención real con el medidor Aventurero (única forma de saber si ayuda a retener).

### Pendiente / no hecho
- Quitar más contenido redundante de la ruta (`v8-a-core-*` repite `n7-core-*`: +0.5–1.5 CQR por ~10 min cuando el concepto ya está dominado; la ruta incluye un nivel mientras tenga ≥1 concepto del núcleo sin dominar). Una regla «≥2 conceptos sin dominar» ahorraría ~30–40 min estimados, **no implementada ni medida**.
- Medir bots con el avance automático (necesitan esperar la cuenta atrás) y la colocación dentro de las personas.
- Cola de bots conocida: `beat-exception` en `bug:cz-read-bug` / `cz-err-bug1` (bug del bot, 2 bots: el «equivocarse» envuelve líneas en listas de 3), `hiperfoco-chain-dead` ×1 sin revisar.

### 9b. Sub-rondas b y c (a petición: subir los %)
Un cambio real por sub-ronda → oráculo + 12 bots → modelo. Archivos: `out/oracle-path-r4b.json`, `-r4c.json`, `-pl80-r4b/-r4c.json`, `out/layer1-r4b.json`, `out/model-r4bm.json`, `model-r4cm.json`, `features-r4b/-r4c.json`. Nota: en la sección 9 las cifras «CQR 100 con colocación» son el momento en que el oráculo para (CQR visible = 100, es decir, puntos ≥100 y hito de los 2 proyectos), correctas; el CQR de partida con colocación (45) está incluido.

| Sub-ronda | Cambio en la app real (`64-placement.js`, `56-rebalance.js`) | Delta MEDIDO (oráculo, BEAT_SEC supuesto, sin arcade) |
|---|---|---|
| R4-b | **Ruta hacia CQR 100 solo con niveles que aportan ≥2 conceptos del núcleo sin dominar** (si no queda ninguno, vuelve al criterio de 1); en niveles de ruta largos se omiten los ejemplos guiados si ya dominas ≥ la mitad de sus conceptos (≥0.35, crédito de cero o colocación). No cambia ningún peso, techo ni hito de CQR: solo qué niveles se ofrecen antes. | CQR 100 sin colocación: 422 beats / 7.0 h → **265 / 4.0 h**. Con colocación (p=0.8): 311 / 5.3 h → **166 / 2.7 h**. CQR 50 en 199 beats / 2.6 h. Bots: `fast` CQR final (10 días) 20.0 → 43.2; resto, ruido n=2. |
| R4-c | **Tramo 100→300 con el mismo criterio**: primero niveles con ≥2 conceptos sin dominar; los que repasan un concepto suelto, al final (antes el oráculo pasaba por 12 niveles `v8-a-core-*` de 0.4–2 CQR por 9 min antes de llegar a JS, que rinde ~5). | CQR 200: 581 → **464** beats (6.2 h); CQR 300: 1388 / 21.5 h → **725 / 9.2 h**; CQR 500 a 1006 / 13.7 h. Total de contenido igual (1491 beats): solo cambia el orden. |

### Tabla antes/después (modelo, perfil mixto 35 % TDAH, N=5000, REP=3) — MODELADO
| Métrica | R3 (antes) | R4-a | R4-b | R4-c (final) |
|---|---|---|---|---|
| CQR100 a 2 sem, 1 h/día | 0.5 % | 3.4 % | 14.7 % | **15.6 %** |
| CQR100 a 3 sem, 1 h/día | 3.5 % | 11.5 % | 28.2 % | **29.5 %** (TDAH 2.7 → 25.9 %) |
| CQR100 a 5 sem, 1 h/día | 14.4 % | 26.6 % | 41.4 % | **43.3 %** |
| CQR100 a 3 / 5 sem, 2 h/día | 9.5 / 24.0 % | 22.4 / 36.9 % | 37.3 / 47.5 % | **39.2 / 49.4 %** |
| CQR300 a 5 sem, 1 h/día | 0.2 % | 1.4 % | 1.6 % | **16.8 %** (TDAH 13.7 %) |
| CQR300 a 5 sem, 2 h/día | 2.0 % | 7.8 % | 8.0 % | **28.6 %** |
| Retención día-30 (TDAH) | 46.2 % (43.1) | 45.2 % (40.7) | 51.1 % (45.9) | **50.9 % (47.6)** |
| Aburrimiento | 0.2 % | 0.4 % | 0.4 % | 0.3 % |

### Qué palanca aportó cuánto (CQR100 a 3 sem, 1 h/día; efecto marginal en el modelo)
- Cero más corto + crédito parcial + sin parsons + arcade menos denso (R4-a): 3.5 → 11.5 (+8.0 pts).
- Ruta sin niveles redundantes (R4-b): 11.5 → 28.2 (**+16.7**, la palanca mayor; mismo CQR, menos beats).
- Orden del tramo 100→300 (R4-c): +1.3 en CQR100 (casi nada) pero CQR300 a 5 sem 1.6 → **16.8** (+15).
- El Aventurero y el avance automático no están en el modelo (no hay parámetro medido): su efecto es 0 en estas tablas.
- La subida de retención día-30 (45.2 → 50.9) viene de que el modelo sube la motivación por nivel completado (`mLevel`, SUPUESTO) y R4-b hace que cada hora complete más niveles de valor; no se tocó ningún supuesto. Tómala como dirección, no como predicción (sensibilidad ±30 puntos con `mDecay`).

### Honestidad y límites
- No se bajó el listón: pesos, alfa de evidencia, techos de hito, cap 0.35 de cero y placement 70 % intactos. R4-b/c cambian el ORDEN/selección de niveles: un concepto sigue necesitando ~8 respuestas de código correctas para dominio 0.70. Riesgo pedagógico: la ruta enfocada salta repasos de conceptos ya dominados (para eso están SM-2 y el repaso).
- El oráculo acierta todo a la primera y BEAT_SEC es supuesto: un humano real tardará más (modelo: ±40 % de tiempo = casi proporcional en CQR100).
- Siguen sin medirse: avance automático con bots, efecto del Aventurero en retención, colocación dentro de los bots personas, retención real.
- Metas realistas actualizadas (modelo, 1 h/día): CQR100 ≥25 % a 3 sem (29.5 %) y ≥40 % a 5 sem (43.3 %); CQR300 ≥15 % a 5 sem (16.8 %). El 80 % a 3 semanas sigue sin alcanzarse en el modelo (ni a 3 h/día); a 2 h/día se logra ~49 % a 5 sem.
