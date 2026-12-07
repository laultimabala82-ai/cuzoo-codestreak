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
