1. Concepto: "CLAWD Dash", mini juego de reflejos en el que CLAWD, la mascota naranja, esquiva obstáculos y recoge chispas para sumar puntos y racha, con récord guardado en localStorage.
2. Bucle de juego: requestAnimationFrame con delta-time; CLAWD corre en automático, los obstáculos aparecen a velocidad creciente, un choque lleva a Game Over y se reinicia al instante.
3. Controles: Espacio, flecha arriba o toque/clic en el canvas para saltar (salto variable según duración de la pulsación); P pausa; Enter o toque reinicia.
4. Estilo visual: todo dibujado con canvas 2D, sin imágenes ni librerías; CLAWD naranja de formas simples sobre fondo oscuro, paleta corta, HUD con puntos y récord, canvas escalable a móvil y escritorio.
5. Criterio de terminado: un único games/clawd-dash.html que abre sin errores de consola ni dependencias, jugable de inicio a Game Over y reinicio, 60 fps estables y colisiones justas, probado en un navegador de escritorio y uno móvil.
