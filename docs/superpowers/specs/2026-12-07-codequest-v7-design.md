# CodeQuest V7 — Diseño

Aprobado por el usuario el 2026-12-07 (enfoque, juegos, psicología, estilo y modo híbrido de escritura).

## Intención
Convertir CodeQuest V6 (PWA de un solo `index.html`, sin dependencias, offline) en un juego que enseñe a programar de verdad y que dé ganas de seguir jugando más allá de la hora mínima diaria. Público: gente con mente dispersa (perfil TDAH) que se aburre con teoría y sintaxis en seco.

## Metas
- Más contenido: de 124 preguntas / 7 islas a ~400 / 12 islas (JS básico e intermedio, HTML/CSS, Python conceptual).
- Aprendizaje real: que el jugador acabe sabiendo escribir y leer código, no solo reconocer respuestas.
- Más de una hora de juego sin aburrir: variedad de actividades, objetivos cortos encadenados, razones para volver.
- Estilo caricaturesco moderno: mascota, contornos gruesos, colores vivos, animaciones SVG/CSS.

## No-metas
- Backend, cuentas, ranking online.
- Reescribir la V6 desde cero.
- Python ejecutable con Pyodide (queda como extensión futura opcional; ver Pendiente).

## Anti-metas (fracaso aunque "funcione")
- Patrones oscuros: culpa, manipulación para no irse, castigos por faltar.
- Contenido que se memoriza sin entender.
- Juegos de relleno que no enseñan nada.

## Restricciones
- Un solo `index.html`, JS/CSS/HTML puro, sin librerías ni CDN, funciona offline (PWA).
- Estado en `localStorage`; migrar el estado V6 sin perder progreso.
- Ejecutar código del jugador solo dentro de un sandbox (iframe `sandbox` sin `allow-same-origin` + Worker/timeout contra bucles infinitos).
- Accesibilidad de la V6: contraste AA, `prefers-reduced-motion`, objetivos táctiles grandes, foco en modales.

## Enfoques considerados
1. **Ampliar la V6 en el mismo archivo** (elegido): conserva todo lo verificado, entrega rápida. Contra: archivo grande; se mitiga con secciones claras y datos de contenido separados dentro del script.
2. Dividir en varios archivos con build: más ordenado, pero rompe "un archivo" y complica el offline.
3. Reescribir con framework: más trabajo, riesgo de regresiones, sin ventaja para el jugador.

## Cómo se aprende a programar (el núcleo nuevo)
Escalera de andamiaje, de menos a más escritura. Cada concepto sube por ella (fading de ejemplos resueltos):

| Peldaño | Actividad | Qué entrena | Escritura |
|---|---|---|---|
| 1 | **Ejemplo resuelto + autoexplicación**: ver código comentado paso a paso, elegir qué hace cada línea | Leer código | Ninguna |
| 2 | **Predice la salida** / **Rastreador de variables**: ejecutar mentalmente, ver una tabla de variables que cambia | Modelo mental correcto | Ninguna |
| 3 | **Bloques Parsons** (ordenar líneas reales, con distractores e indentación) | Estructura y orden | Ninguna |
| 4 | **Cazabugs**: tocar la línea con el error y arreglarla | Depurar | Mínima |
| 5 | **Completa el hueco**: una palabra o expresión en el código | Sintaxis activa | Poca |
| 6 | **Misión de código**: escribir una función; se ejecuta contra tests visibles y ocultos con mensajes útiles | Producir código | Total |
| 7 | **Mundo vivo (sandbox visual)**: el código mueve un personaje, dibuja o resuelve un laberinto (estilo Karel/tortuga) | Código con efecto inmediato | Total |
| 8 | **Mini-proyectos por isla**: juntar lo aprendido en algo que se ve y se comparte (p. ej. calculadora de propinas, bot de chat, tarjeta HTML) | Transferencia | Total |

Principios pedagógicos: práctica de recuperación (SM-2 ya existe), intercalado (repasos mezclan islas), errores como pista (no regaño), andamiaje que se retira, predecir antes de ejecutar, autoexplicación.

Los peldaños 6–8 usan un editor propio sencillo (textarea con resaltado básico, autoindentación, atajos de móvil: teclas `( ) { } ; "`) y un ejecutor en sandbox. Solo JavaScript se ejecuta; HTML/CSS se previsualiza en iframe sandbox; Python va en modo lectura/rastreo/Parsons/completar (sin ejecución real).

## Juegos dentro del juego
- **Cazabugs relámpago** (30–60 s, encontrar bugs en código).
- **Carrera de sintaxis** (completar huecos contra reloj, bonus por racha).
- **Defensa de torres con funciones** (escribir/ordenar la función que dispara; dificultad creciente).
- **Mundo vivo** (robot/laberinto programable, niveles en cuadrícula).
- **Jefes de isla** (combate por rondas mezclando actividades; el jefe "cae" con conceptos de la isla).
- **Arena** (ya existe; se mantiene y se barajan opciones).

## Psicología y retención (con límites sanos)
- Objetivos cortos encadenados (lecciones de 3–5 min) y barra de progreso con efecto de meta cercana.
- **Hora extra**: al cumplir la meta diaria, se abre un tramo con multiplicador de XP, misiones sin terminar (efecto Zeigarnik) y cofres sorpresa (recompensa variable). Nunca bloquea ni culpa si no se usa.
- Dificultad adaptativa (zona de flujo): si falla mucho, baja a un peldaño con más andamio; si acierta rápido, sube.
- Escudos de racha (ya existen), sin castigos al faltar; mensajes de bienvenida cálidos.
- Narrativa corta por isla y mascota con reacciones.
- Avisos de descanso y recomendación de parar tras mucho tiempo continuo (ética anti-adicción).
- Metas propias: el jugador elige un proyecto final que desbloquea piezas.

## Estilo visual
Mascota SVG con estados (feliz, pensando, celebrando, ánimo); contornos gruesos, sombras planas, paleta viva con alto contraste; animaciones CSS cortas con alternativa si el sistema pide reducir movimiento; sonidos sintetizados con WebAudio (sin archivos).

## Contenido (objetivo)
12 islas aprox.: 1 Variables y tipos · 2 Operadores · 3 Condicionales · 4 Bucles · 5 Funciones · 6 Arrays · 7 Objetos · 8 Strings · 9 Depuración · 10 HTML · 11 CSS · 12 Python y SQL conceptual. Cada isla: 3–5 nodos, 1 jefe, 1 mini-proyecto.

## Qué queda al implementador
Elección del tamaño exacto de cada isla, textos de narrativa, afinado de balance de XP, diseño fino de cada nivel del Mundo vivo, detalles de animación.

## Pendiente / extensiones futuras
Python ejecutable con Pyodide (carga opcional y descarga cuando hay red), compartir proyectos, ranking con servidor.

## Verificación esperada
Pruebas en navegador (Playwright) de: migración de estado, cada tipo de actividad, ejecución en sandbox con bucle infinito, 0 errores de consola, contraste y móvil.


## Adenda V8 (2026-12-08): objetivos aspiracionales y CQR
Sistema de puntos CQR 1–1000: ver `docs/superpowers/specs/2026-12-08-cqr-rating.md`.
**Objetivos de producto (mínimo al que se apunta, no techo; se reportan los números reales aunque queden por debajo):**
- 80 % de quienes empiezan llega a CQR 100 en 2–5 semanas.
- 40 % llega a CQR 300 en 5 semanas.
- Más de 3 h/día de práctica con atención para quien lo quiera (Modo Intensivo, opcional), y CQR 300 en ~1.5 semanas.
- Medir y mostrar: abandono por aburrimiento, abandono por otros motivos y quién no cumple la hora diaria.
Simulación de referencia (`sim/RESULTADOS_V8.md`): V8 nominal 72 % a CQR 100 y 28 % a CQR 300 a 35 días; los objetivos solo se alcanzan con efectos optimistas, así que el diseño prioriza las palancas de mayor impacto simulado (bloques repartidos, ruta enfocada, tutor con feedback por error, contenido ×3, cohorte/mentor).
