# Simulación CodeQuest: 1000 simulaciones × 50 jugadores × 7 días

Modelo Monte Carlo por agentes (`node sim/sim.mjs`, ~15 s; resumen: `node sim/show.mjs`).
Cada simulación sortea los supuestos inciertos (tasa de aprendizaje, olvido, eficacia por actividad,
fuerza de los ganchos, beneficio de la Arena…) y hace jugar a los MISMOS 50 jugadores sintéticos
(60 % perfil TDAH) en cada versión del juego. 50 000 jugadores por versión. La Arena está incluida:
cada noche se emparejan jugadores que quieren duelo y practican sus conceptos más flojos.

**Aviso:** es un modelo con supuestos propios (`PRIORS`/`ACT` en `sim.mjs`), no datos de personas reales.
Sirve para comparar versiones y ver qué palancas pesan; los números absolutos no son una predicción.
Hay que validarlo con jugadores de verdad.

Dominio = % del currículo de 60 conceptos dominado al día 7 (mezcla 50/50 de comprensión y producción de código).

| Versión | Dominio | Comprensión | Producir código | min/día | Días jugados /7 | >60 min algún día | Juega el día 7 | Diversión |
|---|---|---|---|---|---|---|---|---|
| Leer docs / vídeo | 10.8 | 15.7 | 5.9 | 5.8 | 2.2 | 0 % | 13 % | 0.00 |
| V6 | 10.4 | 15.1 | 5.7 | 12.5 | 3.6 | 7 % | 35 % | 0.29 |
| **V7** | **14.4** | 17.6 | **11.1** | 28.6 | 5.3 | 16 % | 78 % | 0.75 |
| V7+ (hipótesis) | 15.1 | 18.2 | 12.0 | 33.7 | 6.4 | 17 % | 94 % | 0.74 |

V7 vs V6: +4.0 puntos de dominio (IC 90 %: +1.9 a +6.4), mejor en el 100 % de las 1000 simulaciones.
Producir código casi se duplica (5.7 → 11.1); la comprensión sube poco (15.1 → 17.6).

## Qué aporta cada pieza de V7 (V7 completo menos la variante sin esa pieza)
| Pieza | Aporte (puntos de dominio) | IC 90 % |
|---|---|---|
| Dificultad adaptativa | +0.83 | +0.19 a +1.69 |
| Misiones de código y Mundo vivo | +0.55 | −0.13 a +1.30 |
| Mascota y feedback | +0.49 | 0.00 a +1.10 |
| Ganchos (Hora extra, cofres, meta cercana) | +0.27 | −0.31 a +0.96 |
| Arena | +0.15 | −0.44 a +0.73 |

Lectura: lo que más pesa es mantener la dificultad en la zona de flujo y obligar a producir código.
Los ganchos y la Arena ayudan sobre todo a volver más días y jugar más minutos, no a aprender más por minuto.
La Arena actual no es una gran palanca por sí sola.

## Palancas probadas en V7+ (solo hipótesis)
Escuadrón de 2 (compañero fijo, más duelos) y micro-sesión de 3 min los días flojos: sube a 6.4 días jugados
(94 % juega el día 7) y +0.7 de dominio. Es la apuesta más prometedora, pero es solo modelo: hay que probarla.

## Límite del modelo
En 7 días el dominio absoluto sigue siendo bajo (≈14 % del currículo de 60 conceptos): es un modelo de pocos
minutos al día. Para "mucho más" en una semana hace falta subir el tiempo y la frecuencia, no solo la eficacia.
