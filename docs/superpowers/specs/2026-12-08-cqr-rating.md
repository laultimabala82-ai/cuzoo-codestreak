# CodeQuest Rating (CQR) 1–1000

Medida única de "cuánto sabes programar". Se muestra en todo el juego (cabecera, perfil, Arena) y sustituye a "nivel por XP" como indicador de dominio. El XP se queda como moneda de recompensa; el CQR mide conocimiento.

## Escala y significado
| CQR | Nombre | Qué sabes hacer |
|---|---|---|
| 1–99 | Aprendiz | Fundamentos: variables, condiciones, bucles, funciones, HTML/CSS básico |
| **100** | **Constructor** | **Programar un juego sencillo y una web con interacción** (hito verificado con 2 proyectos) |
| 101–249 | Junior | JS a fondo, DOM, estado, Python básico, depurar con método |
| 250–449 | Desarrollador | APIs y servidores, SQL, POO, testing, Git |
| 450–699 | Desarrollador sólido | Arquitectura de apps, patrones, rendimiento, seguridad básica |
| 700–899 | Senior | Algoritmos y estructuras avanzadas, diseño de sistemas pequeños, concurrencia |
| 900–1000 | Ingeniero de sistemas | SO, redes, concurrencia, bases de datos internas, sistemas distribuidos, diseño a escala |

## Cómo se calcula
1. El currículo tiene **160 conceptos** con peso. Los **40 primeros (núcleo, Constructor)** suman **112 puntos** (2.8 c/u): fundamentos, web básica y juego. Los 120 restantes suman 888 (7.4 c/u). Total 1000.
2. Cada concepto tiene un **dominio** `M = 0.35·reconocer + 0.65·producir código` (0–1). Reconocer = preguntas/lectura; producir = Parsons avanzado, huecos, misiones de código, Mundo vivo y proyectos. Producir pesa más porque es lo que mide saber programar.
3. Puntos del concepto = `peso × min(1, M / 0.70) × (0.70 + 0.30 × frescura)`, con `frescura = exp(−días_sin_repasar / estabilidad)` (la estabilidad crece con repasos espaciados SM-2). Si no repasas pierdes hasta un 30 % de los puntos de ese concepto, nunca todos (los "cracked" se recuperan en un repaso).
4. `CQR = Σ puntos`, redondeado, entre 1 y 1000.

## Hitos verificados (no se saltan con puntos)
Cada hito exige un proyecto o examen en vivo (código del jugador ejecutado en el sandbox con tests ocultos):
- **100 Constructor:** proyecto web interactivo + un juego jugable : los proyectos "Mi página interactiva" (contador y lista, `v8-e-hito-web-proj`) y "Piedra, papel o tijera" (`v8-e-hito-juego-proj`), ambos terminados sin ayuda (clean). Sustituyen a Tarjeta de presentación y Adivina el número, que siguen siendo proyectos normales del laboratorio.
- 250: API sencilla + base de datos; 450: app con tests; 700: sistema con colas/concurrencia simulada; 900: diseño de sistema defendido ante un jefe de isla.
Hasta pasar el hito, el CQR queda en el techo del tramo (99, 249, 449, 699, 899) y muestra "Te falta el proyecto".

## Cómo se ve
- Medidor tipo velocímetro caricaturesco con la mascota; tramos con nombre y color.
- "Te faltan 38 puntos (~9 h) para Constructor": ETA calculada con tu ritmo real (meta cercana, sin presión).
- Frescura por concepto: los conceptos "agrietados" aparecen como misiones de repaso de 3 minutos.
- Arena: se compara el CQR, no el XP; los duelos entre CQR parecidos.

## Medición de ítems
Cada ítem trae una dificultad 1–1000 (calibrada con los datos de uso); acertar uno difícil sube más el dominio del concepto. Un test de colocación de 8 minutos al empezar fija un CQR inicial y salta lo que ya sabes.

## Antifraude y honestidad
Los puntos solo cuentan si el código corre en el sandbox y pasa los tests (incluidos ocultos). No hay puntos por tiempo conectado.
