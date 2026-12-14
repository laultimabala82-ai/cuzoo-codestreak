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
