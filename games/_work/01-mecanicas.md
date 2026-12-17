# CLAWD Dash - Mecánicas (EN-018 Ciro Valenzuela)
Unidades: px lógicos, segundos, y hacia arriba = positivo. Mundo 800x300, suelo en y=0. Todo con dt (clamp dt<=1/30).

## Jugador
- Sprite 44x44; HITBOX 30x30 centrada (permisiva). x fijo = 120. Un solo salto, sin doble salto.
- Gravedad g = 2400 px/s2. Caída: vy_max_caída = -1200.
- Salto: al pulsar en suelo, vy = 900 (altura máx 168 px, aire 0.75 s).
- Salto variable: si se suelta mientras vy > 540, vy = 540 (altura mín ~61 px, aire ~0.45 s). Mantener = salto completo.
- Coyote 0.08 s (puede saltar tras salir del suelo); buffer 0.10 s (pulsación previa al aterrizar salta).

## Velocidad (scroll del mundo)
- v(t) = min(400 + 12*t, 900) px/s, t = segundos vivos. Tope a los ~42 s. Reinicia en 400.

## Obstáculos (un bloque rectangular, sin apilar ni aéreos)
- Ancho w aleatorio entero 24..50; alto h aleatorio entero 30..80. Hitbox = rect reducido 4 px por lado.
- Intervalo: hueco borde-a-borde = v * T, con T aleatorio uniforme 0.90..1.50 s (T nunca < 0.90).
- Garantía de saltabilidad (peor caso v=900, w=50, h=80): tiempo sobre h=80 con salto completo = 0.54 s = 490 px de recorrido; se necesitan solo w+30 = 80 px. Con salto mínimo (61 px) se salvan h<=50 (suficiente margen en v<=900 para w<=50: ~0.2 s sobre h=50). Salto completo salva cualquier obstáculo con margen >=6x.
- T >= 0.90 > aire 0.75 + 0.15 s de reacción: tras aterrizar siempre hay >=0.15 s antes del siguiente obstáculo.
- Spawn fuera de pantalla a x = 800 + w. Se elimina al salir por x < -w.

## Chispas
- Radio visual 10; radio de recogida 22 (permisivo, círculo vs centro de hitbox).
- 1 chispa por hueco con prob. 0.7, en el centro del hueco (entre obstáculos). Altura (centro) elegida al azar: 30, 90 o 140 px (todas alcanzables con salto <=168 sin tocar obstáculo, pues están a >=v*0.45 s del borde).
- Puntos: base 10 * multiplicador. Racha = chispas seguidas recogidas; falla = una chispa sale por la izquierda sin recogerse -> racha = 0. Chocar = fin.
- Multiplicador = min(1 + floor(racha/3), 5): racha 0-2 x1, 3-5 x2, 6-8 x3, 9-11 x4, 12+ x5.
- Distancia: +1 punto cada 20 px recorridos (20/s al inicio, 45/s al tope). Chispas a x5 rinden ~40/s, así que arriesgarse por ellas importa pero no domina.

## Fin y récord
- Colisión hitbox jugador vs hitbox obstáculo = game over. Score entero (floor). Récord: localStorage clave "clawddash_best" (guardar solo si score > actual; try/catch, si falla usar 0).

## Pendiente de validar (honesto)
- Cifras calculadas a mano (cinemática), NO simuladas ni playtesteadas. Si el salto mínimo se siente corto o la rampa de velocidad brusca, ajustar solo 540 y 12. Viabilidad de implementación: pendiente de EN-006.
