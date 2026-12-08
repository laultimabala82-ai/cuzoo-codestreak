# CodeQuest V8 · simulación 1000 simulaciones × 1000 personas

Modelo en `sim/sim8.mjs` (resumen con `node sim/show8.mjs results8_main.json`). Mide el sistema CQR 1–1000
(`docs/superpowers/specs/2026-12-08-cqr-rating.md`), quién abandona por aburrimiento u otros motivos y quién no cumple la hora diaria.
Es un modelo con supuestos propios: los efectos de cada actualización V8 son hipótesis (se sortean ±50 % por simulación) y deben validarse con jugadores reales.

## Meta A: 80 % en CQR 100 y 40 % en CQR 300 a las 5 semanas (1 h/día)
| | CQR≥100 (día 35) | CQR≥300 (día 35) | CQR≥100 (día 42) | CQR≥300 (día 42) | Activos día 35 | Cumplen 1 h (≥80 % de los días) |
|---|---|---|---|---|---|---|
| V6 | 0 % | 0 % | 0 % | 0 % | 7 % | 0 % |
| V7 | 1 % | 0 % | 1 % | 0 % | 46 % | 0 % |
| **V8 (efectos nominales)** | **72 %** | **28 %** | 77 % | 39 % | 90 % | 15 % |
| V8 pesimista (efectos ×0.5) | 36 % | 5 % | 43 % | 10 % | 79 % | 0 % |
| V8 optimista (efectos ×1.5) | 92 % | 64 % | 94 % | 73 % | 96 % | 44 % |

Abandono a 35 días: V6 82 % por aburrimiento + 11 % otros; V7 17 % + 37 %; V8 0 % + 10 %.
El 0 % de abandono por aburrimiento en V8 es sospechoso: indica que el modelo es optimista con las palancas de variedad y adaptación.
Quien no cumple la hora diaria en V8 lo hace por vida o falta de tiempo (85 %), no por aburrimiento.

## Qué actualizaciones aportan más (V8 completo menos V8 sin ella, puntos porcentuales en CQR100 / CQR300 a 35 días)
Bloques repartidos por el día +34 / +28 · ruta enfocada +12 / +13 · tutor con feedback por error +10 / +12 · contenido de 1200 ítems +8 / +9 · mentor/cohorte +5 / +5 · intercalado, ejemplos que se desvanecen, CQR visible: +2 a +3 cada uno.
El resto (mascota extra, historia, compromiso, Arena asíncrona, micro-sesión, regreso sin culpa) pesa menos de 2 puntos cada una en este modelo.

## Meta B: ≥ 3 h/día y CQR 300 en 1.5 semanas (día 11)
| | Promedian ≥3 h/día | 3 h todos los días | CQR≥300 al día 11 | al día 14 | Abandono por agotamiento (14 d) |
|---|---|---|---|---|---|
| V8 (1 h) | 0 % | 0 % | 1.9 % | 4.6 % | 0 % |
| V8 modo intensivo 3 h | **0 %** | **0 %** | **8.7 %** | 14.5 % | 1.2 % |
| mismo, efectos ×1.5 | 0 % | 0 % | 30 % | 42 % | 1.2 % |
Aun dejando 35 % de la población con tiempo libre real (170 min/día), con descansos, cohorte y compromiso, nadie sostiene 3 h/día en el modelo: la atención cae y la carga alta provoca abandono. El 100 % es inalcanzable con cualquier diseño. Lo que sí sube con el modo intensivo es la velocidad de quien aguanta (CQR 300 a los 35 días: 31 % → 46 %).

## Escenario "todos cumplen" (sin abandono, nadie falla un día; ver `FORCE=60|180` en `sim/sim8.mjs`)
Cada persona hace exactamente la meta diaria (el modelo mantiene la fatiga de atención: más minutos no rinden lo mismo).
Efectos nominales de V8. 300 simulaciones × 1000 personas (1 h), 120 × 1000 (3 h).

**Todos hacen 1 h/día**
| | CQR≥100 día 14 | día 21 | día 28 | día 35 | día 42 | CQR≥300 día 35 | día 42 |
|---|---|---|---|---|---|---|---|
| V6 | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| V7 | 0 % | 2 % | 7 % | 16 % | 25 % | 0 % | 2 % |
| **V8** | **41 %** | 57 % | 68 % | **76 %** | 82 % | **33 %** | 45 % |
| V8 pesimista (efectos ×0.5) | 17 % | 31 % | 46 % | 57 % | 65 % | 13 % | 23 % |
Para llegar a 80 % en CQR 100 y 40 % en CQR 300 a los 35 días con 1 h/día hacen falta efectos ≈ ×1.15 de los nominales (83 % y 43 %).

**Todos hacen 3 h/día**
| | CQR≥100 día 14 | día 35 | CQR≥300 día 11 (1.5 semanas) | día 14 | día 35 |
|---|---|---|---|---|---|
| V6 | 0 % | 20 % | 0 % | 0 % | 0 % |
| V7 | 37 % | 91 % | 2 % | 5 % | 52 % |
| **V8** | **91 %** | 99 % | **62 %** | 71 % | 91 % |
| V8 modo intensivo (descansos + cohorte) | 91 % | 99 % | 64 % | 73 % | 92 % |
| V8 pesimista (efectos ×0.5) | 78 % | 97 % | 37 % | 47 % | 80 % |
Lectura: si todos cumplen 3 h/día, V8 supera el objetivo de 100 en 2 semanas (91 %) y deja a 62 % en CQR 300 en 1.5 semanas. El cuello de botella es la adherencia, no el contenido; con 1 h/día el objetivo es alcanzable pero ajustado.
