# CLAWD Dash - Arte pixel (EN-024)

## Paleta (hex)
| Uso | Hex |
|---|---|
| Fondo | `#14121C` |
| Suelo | `#2A2638` |
| Línea de suelo | `#3D3752` |
| CLAWD naranja | `#FF7A1A` |
| CLAWD luz | `#FFA94D` |
| CLAWD sombra | `#C4540A` |
| Contorno | `#2B1A12` |
| Ojo blanco / pupila | `#FFFFFF` / `#1B1B1F` |
| Obstáculo | `#8A5CFF` |
| Obstáculo luz / sombra | `#B79CFF` / `#5B35C9` |
| Chispa | `#FFE14D` |
| Chispa núcleo | `#FFFFFF` |
| HUD texto | `#F2EEF9` |

Nota: obstáculo violeta frente a CLAWD naranja = contraste de tono (complementarios aprox.) y legible en móvil. Chispa amarilla se distingue del naranja por luminosidad.

## Código pegable
```js
const PAL = {
  bg:'#14121C', ground:'#2A2638', groundLine:'#3D3752', hud:'#F2EEF9',
  // claves de los sprites -> color ('.' = transparente)
  K:'#2B1A12', O:'#FF7A1A', L:'#FFA94D', D:'#C4540A', W:'#FFFFFF', P:'#1B1B1F',
  X:'#8A5CFF', H:'#B79CFF', S:'#5B35C9', Y:'#FFE14D'
};

// CLAWD 16x16, mira a la derecha. Pies en la fila 14 (fila 15 vacía).
const CLAWD_RUN_A = [
"................",
"................",
"....KKKKKKKK....",
"...KOOOOOOOOK...",
"..KOLLOOOOOOOK..",
"..KOOOOOOOOOOK..",
"..KOOWWOOWWOOK..",
"..KOOWPOOWPOOK..",
"..KOOOOOOOOOOK..",
"..KODOOOOOODOK..",
"...KOOOOOOOOK...",
"....KDDDDDDK....",
"....KK....KK....",
"...KOK....KOK...",
"...KKK....KKK...",
"................"];

const CLAWD_RUN_B = [
"................",
"................",
"....KKKKKKKK....",
"...KOOOOOOOOK...",
"..KOLLOOOOOOOK..",
"..KOOOOOOOOOOK..",
"..KOOWWOOWWOOK..",
"..KOOWPOOWPOOK..",
"..KOOOOOOOOOOK..",
"..KODOOOOOODOK..",
"...KOOOOOOOOK...",
"....KDDDDDDK....",
".....KK..KK.....",
".....KOK.KOK....",
".....KKK.KKK....",
"................"];

const CLAWD_JUMP = [
"................",
"................",
"....KKKKKKKK....",
"...KOOOOOOOOK...",
"..KOLLOOOOOOOK..",
"..KOOOOOOOOOOK..",
"..KOOWWOOWWOOK..",
"..KOOWPOOWPOOK..",
"..KOOOOOOOOOOK..",
"..KODOOOOOODOK..",
"...KOOOOOOOOK...",
"....KDDDDDDK....",
"..KOK......KOK..",
"..KKK......KKK..",
"................",
"................"];

// Obstáculo (pincho) 8x8
const OBSTACLE = [
"...XX...",
"...XX...",
"..XHXX..",
"..XHXX..",
".XXHXXX.",
".XSSSSX.",
"XXXXXXXX",
"SSSSSSSS"];

// Chispa 8x8
const SPARK = [
"...YY...",
"...YY...",
"..YWWY..",
"YYWWWWYY",
"YYWWWWYY",
"..YWWY..",
"...YY...",
"...YY..."];

// Dibujo: sin suavizado, escala entera (ej. s=3 -> CLAWD 48px).
function drawSprite(ctx, spr, x, y, s){
  for (let r=0; r<spr.length; r++)
    for (let c=0; c<spr[r].length; c++){
      const k = spr[r][c];
      if (k !== '.'){ ctx.fillStyle = PAL[k]; ctx.fillRect(Math.round(x+c*s), Math.round(y+r*s), s, s); }
    }
}
```

## Notas de uso
- Animar carrera alternando RUN_A / RUN_B cada ~120 ms; en el aire usar JUMP.
- Prerrenderizar cada sprite a un canvas offscreen una vez (opcional) y `drawImage` con `imageSmoothingEnabled=false`.
- Hitbox sugerida de CLAWD (justa, más pequeña que el dibujo): columnas 3-12, filas 3-14 del sprite. Obstáculo: columnas 1-6, filas 1-7. Chispa: círculo radio ~4 px sprite (generoso).
- Los pies de CLAWD están en la fila 14 (13 en JUMP); alinear con la línea de suelo en la fila 15.
