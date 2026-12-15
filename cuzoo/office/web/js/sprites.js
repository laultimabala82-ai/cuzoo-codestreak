// Arte pixel procedural: CLAWD, mobiliario, objetos de mesa y pantallas. Sin imágenes externas.
import { SHIRT } from "./appearance.js";
export const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
export function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const k = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`; }
const DARK = "#2a1d2e";

// ---------- CLAWD: la mascota (cuerpo cuadrado, brazos laterales, dos ojos cuadrados, cuatro patas) ----------
// Lienzo 28×34 px, 1 unidad de diseño = 2 px. Cuerpo en (6..22, 16..28); y relativas a OY=16.
export const CW = 28, CH = 34, OY = 16;
const INK = "#141414";
const HAT = {
  crown: (c) => { R(c, 8, OY - 4, 12, 4, "#ffcf3f"); R(c, 8, OY - 7, 2, 3, "#ffcf3f"); R(c, 13, OY - 8, 2, 4, "#ffcf3f"); R(c, 18, OY - 7, 2, 3, "#ffcf3f"); R(c, 13, OY - 3, 2, 2, "#e63946"); },
  monocle: (c) => { R(c, 16, OY, 6, 1, "#d4af37"); R(c, 16, OY + 5, 6, 1, "#d4af37"); R(c, 16, OY, 1, 6, "#d4af37"); R(c, 21, OY, 1, 6, "#d4af37"); R(c, 21, OY + 6, 1, 8, "#d4af37"); },
  headphones: (c) => { R(c, 6, OY - 3, 16, 2, "#2b2d42"); R(c, 4, OY - 1, 2, 3, "#2b2d42"); R(c, 22, OY - 1, 2, 3, "#2b2d42"); R(c, 3, OY + 2, 3, 7, "#ff4d6d"); R(c, 22, OY + 2, 3, 7, "#ff4d6d"); },
  "headphones-slim": (c) => { R(c, 6, OY - 2, 16, 1, "#333"); R(c, 4, OY - 1, 1, 3, "#333"); R(c, 23, OY - 1, 1, 3, "#333"); R(c, 3, OY + 2, 2, 5, "#9aa5b1"); R(c, 23, OY + 2, 2, 5, "#9aa5b1"); },
  beret: (c) => { R(c, 8, OY - 4, 12, 3, "#d62839"); R(c, 6, OY - 2, 16, 2, "#d62839"); R(c, 13, OY - 6, 2, 2, "#8d0f1c"); },
  cap: (c) => { R(c, 7, OY - 5, 14, 5, "#2ec4b6"); R(c, 15, OY - 1, 11, 2, "#1b8f84"); R(c, 13, OY - 6, 2, 1, "#ffd166"); },
  headset: (c) => { R(c, 6, OY - 2, 16, 1, "#444"); R(c, 3, OY + 2, 3, 6, "#666"); R(c, 22, OY + 2, 3, 6, "#666"); R(c, 22, OY + 8, 1, 4, "#666"); R(c, 17, OY + 11, 6, 1, "#666"); R(c, 16, OY + 10, 2, 2, "#ff4d6d"); },
  "bulb-antenna": (c) => { R(c, 13, OY - 5, 2, 5, "#888"); R(c, 10, OY - 12, 8, 7, "#ffe066"); R(c, 12, OY - 11, 3, 3, "#fff6c4"); R(c, 12, OY - 5, 4, 1, "#aaa"); },
  hardhat: (c) => { R(c, 7, OY - 6, 14, 6, "#ffb703"); R(c, 4, OY - 1, 20, 2, "#e09f00"); R(c, 13, OY - 8, 2, 2, "#ffb703"); R(c, 13, OY - 5, 2, 4, "#ffd166"); },
  propeller: (c) => { R(c, 8, OY - 4, 12, 4, "#4dabf7"); R(c, 13, OY - 7, 2, 3, "#555"); R(c, 7, OY - 8, 14, 1, "#ef476f"); },
};
const MARK = {
  freckles: (c) => { R(c, 8, OY + 7, 1, 1, "#8a3b2a"); R(c, 19, OY + 7, 1, 1, "#8a3b2a"); R(c, 10, OY + 8, 1, 1, "#8a3b2a"); R(c, 17, OY + 8, 1, 1, "#8a3b2a"); },
  stripe: (c, a) => R(c, 6, OY + 7, 16, 1, shade(a.body, 0.82)),
  spot: (c, a) => R(c, 15, OY + 6, 5, 3, shade(a.body, 1.15)),
  belly: (c, a) => R(c, 10, OY + 6, 8, 3, shade(a.body, 1.12)),
};
const EYE = {
  open: (c, dx = 0, dy = 0) => { R(c, 8 + dx, OY + 2 + dy, 2, 2, INK); R(c, 18 + dx, OY + 2 + dy, 2, 2, INK); },
  closed: (c) => { R(c, 8, OY + 3, 2, 1, INK); R(c, 18, OY + 3, 2, 1, INK); },
  happy: (c) => { R(c, 7, OY + 3, 1, 1, INK); R(c, 8, OY + 2, 2, 1, INK); R(c, 10, OY + 3, 1, 1, INK); R(c, 17, OY + 3, 1, 1, INK); R(c, 18, OY + 2, 2, 1, INK); R(c, 20, OY + 3, 1, 1, INK); },
  wide: (c) => { R(c, 8, OY + 1, 2, 3, INK); R(c, 18, OY + 1, 2, 3, INK); },
  dizzy: (c) => { for (const x of [8, 18]) { R(c, x - 1, OY + 3, 4, 1, "#ffd43b"); R(c, x + 1 - 1 + 0, OY + 2, 1, 3, "#ffd43b"); } },
  heart: (c) => { for (const x of [7, 17]) { R(c, x, OY + 1, 2, 1, "#ff4d6d"); R(c, x + 3, OY + 1, 2, 1, "#ff4d6d"); R(c, x, OY + 2, 5, 2, "#ff4d6d"); R(c, x + 1, OY + 4, 3, 1, "#ff4d6d"); } },
};
const MOUTH = {
  smile: (c) => { R(c, 12, OY + 7, 4, 1, INK); R(c, 11, OY + 6, 1, 1, INK); R(c, 16, OY + 6, 1, 1, INK); },
  open: (c) => { R(c, 12, OY + 6, 4, 4, INK); R(c, 13, OY + 9, 2, 1, "#ff8fa3"); },
  o: (c) => R(c, 13, OY + 6, 2, 3, INK),
  flat: (c) => R(c, 12, OY + 7, 4, 1, INK),
};
const ARMS = { // [x, y, w, h] por brazo; "front" se dibuja sobre el cuerpo
  L: { down: [2, 4, 4, 4], half: [2, 2, 4, 4], up: [2, -2, 4, 8], out: [0, 4, 6, 4], type1: [6, 8, 7, 3, 1], type2: [6, 10, 7, 3, 1], mouth: [8, 6, 5, 3, 1], chin: [8, 6, 5, 3, 1], sweep0: [0, 3, 6, 4], sweep1: [0, 5, 6, 4], sweep2: [0, 7, 6, 4] },
  R: { down: [22, 4, 4, 4], half: [22, 2, 4, 4], up: [22, -2, 4, 8], out: [22, 4, 6, 4], type1: [15, 8, 7, 3, 1], type2: [15, 10, 7, 3, 1], mouth: [14, 6, 6, 3, 1], chin: [14, 6, 6, 3, 1], sweep0: [22, 3, 6, 4], sweep1: [22, 5, 6, 4], sweep2: [22, 7, 6, 4] },
};
const cache = new Map();
/** p: pose de anims.js. pose: sit|stand — sentado se ven solo cuerpo y brazos (las patas quedan bajo la mesa). */
export function clawd(a, p, stand = false) {
  const k = `${a.body}|${a.hat}|${a.face}|${a.mark}|${a.accent}|${a.division}|${JSON.stringify(p)}|${stand}`;
  let hit = cache.get(k); if (hit) return hit;
  if (cache.size > 3500) cache.clear();
  const [cv, c] = mk(CW, CH); hit = cv; cache.set(k, cv);
  const body = a.body, hi = shade(body, 1.12), lo = shade(body, 0.84), shirt = SHIRT[a.division] ?? "#888", lift = p.lift, dy = p.dy - lift, dx = p.dx;
  const at = (x, y, w, h, col) => R(c, x + dx, y + dy, w, h, col);
  c.save(); c.translate(0, 0);
  // patas (4): fijas al suelo salvo al levantar el pie
  for (const [i, x] of [6, 10, 16, 20].entries()) { const up = p.legs[i]; R(c, x + dx, OY + 12 - lift, 2, 4 - up, lo); R(c, x + dx, OY + 15 - lift - up, 2, 1, shade(body, 0.62)); }
  // brazos que quedan detrás del cuerpo
  const arm = (side, mode) => { const [x, y, w, h, front] = ARMS[side][mode] ?? ARMS[side].down; return { x, y, w, h, front }; };
  const aL = arm("L", p.armL), aR = arm("R", p.armR);
  for (const q of [aL, aR]) if (!q.front) { at(q.x, OY + q.y, q.w, q.h, body); at(q.x, OY + q.y, q.w, 1, hi); }
  at(6, OY, 16, 12, body); at(6, OY, 16, 1, hi); at(6, OY + 11, 16, 1, lo);                  // cuerpo
  at(7, OY + 9, 14, 2, shirt); at(13, OY + 9, 2, 2, a.accent);                                // bufanda de división
  MARK[a.mark]?.(c, a);
  c.translate(dx, dy);
  const eyeFn = p.eyes === "left" ? () => EYE.open(c, -1) : p.eyes === "right" ? () => EYE.open(c, 1) : p.eyes === "down" ? () => EYE.open(c, 0, 1) : p.eyes === "up" ? () => EYE.open(c, 0, -1) : EYE[p.eyes] ?? EYE.open;
  eyeFn(c); MOUTH[p.mouth]?.(c);
  if (p.cheeks) { R(c, 7, OY + 5, 2, 1, "#ff8fa3"); R(c, 19, OY + 5, 2, 1, "#ff8fa3"); }
  if (a.face === "focused" && p.eyes === "open") { R(c, 7, OY + 1, 4, 1, INK); R(c, 17, OY + 1, 4, 1, INK); }
  if (a.face === "happy" && !p.cheeks) { R(c, 7, OY + 5, 2, 1, "#ffb3c1"); R(c, 19, OY + 5, 2, 1, "#ffb3c1"); }
  c.translate(-dx, -dy);
  for (const q of [aL, aR]) if (q.front) { at(q.x, OY + q.y, q.w, q.h, body); at(q.x, OY + q.y, q.w, 1, hi); }
  if (p.armR === "mouth") { at(20, OY + 3, 5, 5, "#fff"); at(21, OY + 4, 3, 1, "#7b4a2b"); at(25, OY + 5, 1, 2, "#fff"); } // taza
  c.translate(dx, dy); HAT[a.hat]?.(c, a);
  c.restore();
  return hit;
}

// ---------- Pantalla del monitor (11×8) por actividad ----------
const LINE = ["#7ee787", "#79c0ff", "#ffa657", "#d2a8ff"];
export function screen(c, x, y, mode, act, f) {
  if (mode === "off") { R(c, x, y, 11, 8, "#0c0d12"); return; }
  if (mode === "dim") { R(c, x, y, 11, 8, "#1b2030"); R(c, x + 2, y + 6, 3 + (f >> 1) % 2 * 4, 1, "#445"); return; }
  if (mode === "unk") { R(c, x, y, 11, 8, "#1b2030"); ["01110", "10001", "00001", "00110", "00100", "00000", "00100"].forEach((row, ry) => [...row].forEach((v, rx) => v === "1" && R(c, x + 3 + rx, y + ry, 1, 1, "#7b869e"))); return; }
  R(c, x, y, 11, 8, "#0d1117");
  if (act === "code") for (let i = 0; i < 5; i++) R(c, x + 1 + ((i + f) % 3), y + 1 + i + (i > 3 ? 0 : 0), 3 + ((i * 3 + f) % 5), 1, LINE[(i + (f >> 1)) % 4]);
  else if (act === "music") for (let i = 0; i < 5; i++) { const h = 1 + Math.abs(Math.sin((f + i * 1.7) * 0.9)) * 5 | 0; R(c, x + 1 + i * 2, y + 7 - h, 1, h, i % 2 ? "#ff4d6d" : "#ffd166"); }
  else if (act === "draw") { R(c, x + 1 + (f % 4), y + 2, 3, 3, "#ff6b6b"); R(c, x + 5, y + 1 + (f % 3), 4, 3, "#4dabf7"); R(c, x + 3, y + 5, 5, 2, "#ffd43b"); }
  else if (act === "write" || act === "review") for (let i = 0; i < 4; i++) { R(c, x + 1, y + 1 + i * 2, 9 - ((i + f) % 3) * 2, 1, "#c9d1d9"); if (act === "review") R(c, x + 9, y + 1 + i * 2, 1, 1, i < (f % 5) ? "#7ee787" : "#444"); }
  else if (act === "talk" || act === "read") { R(c, x + 1, y + 1, 6, 2, "#4dabf7"); R(c, x + 4, y + 4, 6, 2, "#7ee787"); R(c, x + 1 + (f % 3), y + 7, 1, 1, "#fff"); }
  else if (act === "plan") for (let k = 0; k < 3; k++) { R(c, x + 1 + k * 3, y + 1, 2, 6, "#30363d"); R(c, x + 1 + k * 3, y + 1 + ((f + k) % 4), 2, 2, LINE[k]); }
  else R(c, x + 2, y + 2, 7, 3, "#ffe066"); // sketch / idea
}

// ---------- Objetos de mesa (8×6) ----------
export const PROPS = {
  mug: (c, x, y) => { R(c, x + 2, y + 1, 3, 4, "#f1f1f1"); R(c, x + 5, y + 2, 1, 2, "#f1f1f1"); R(c, x + 2, y + 1, 3, 1, "#6b4226"); },
  "keyboard-piano": (c, x, y) => { R(c, x, y + 1, 8, 4, "#f5f5f5"); for (const k of [1, 3, 5]) R(c, x + k, y + 1, 1, 2, "#111"); },
  shield: (c, x, y) => { R(c, x + 2, y, 4, 4, "#3b82f6"); R(c, x + 3, y + 4, 2, 1, "#3b82f6"); R(c, x + 3, y + 1, 2, 2, "#cfe3ff"); },
  bug: (c, x, y) => { R(c, x + 2, y + 1, 4, 3, "#2f9e44"); R(c, x + 1, y + 2, 1, 1, "#2f9e44"); R(c, x + 6, y + 2, 1, 1, "#2f9e44"); R(c, x + 3, y, 2, 1, "#2f9e44"); R(c, x + 3, y + 2, 1, 1, "#111"); },
  palette: (c, x, y) => { R(c, x, y + 1, 8, 4, "#d9a066"); R(c, x + 1, y + 2, 1, 1, "#e63946"); R(c, x + 3, y + 2, 1, 1, "#4dabf7"); R(c, x + 5, y + 3, 1, 1, "#ffd43b"); },
  terminal: (c, x, y) => { R(c, x, y, 8, 5, "#111"); R(c, x + 1, y + 1, 2, 1, "#7ee787"); R(c, x + 1, y + 3, 4, 1, "#7ee787"); },
  megaphone: (c, x, y) => { R(c, x + 1, y + 2, 2, 2, "#ffb703"); R(c, x + 3, y + 1, 2, 4, "#fb8500"); R(c, x + 5, y, 2, 6, "#ffb703"); },
  headset: (c, x, y) => { R(c, x + 1, y, 6, 1, "#555"); R(c, x, y + 1, 2, 3, "#777"); R(c, x + 6, y + 1, 2, 3, "#777"); },
  books: (c, x, y) => { R(c, x, y + 3, 7, 2, "#e63946"); R(c, x + 1, y + 1, 6, 2, "#457b9d"); R(c, x, y, 5, 1, "#2a9d8f"); },
  controller: (c, x, y) => { R(c, x, y + 1, 8, 3, "#8d99ae"); R(c, x + 1, y + 2, 2, 1, "#222"); R(c, x + 5, y + 2, 1, 1, "#e63946"); R(c, x + 6, y + 1, 1, 1, "#2ec4b6"); },
  chart: (c, x, y) => { R(c, x, y + 4, 8, 1, "#aaa"); R(c, x + 1, y + 2, 1, 2, "#4dabf7"); R(c, x + 3, y, 1, 4, "#7ee787"); R(c, x + 5, y + 1, 1, 3, "#ffd43b"); },
  diagram: (c, x, y) => { R(c, x, y, 3, 2, "#c9d1d9"); R(c, x + 5, y, 3, 2, "#c9d1d9"); R(c, x + 2, y + 4, 4, 2, "#c9d1d9"); R(c, x + 1, y + 2, 1, 2, "#888"); R(c, x + 6, y + 2, 1, 2, "#888"); },
  clipboard: (c, x, y) => { R(c, x + 1, y, 6, 5, "#c9a66b"); R(c, x + 2, y + 1, 4, 4, "#fff"); R(c, x + 3, y, 2, 1, "#555"); },
  magnifier: (c, x, y) => { R(c, x + 1, y, 4, 4, "#cfe8ff"); R(c, x + 2, y + 1, 2, 2, "#fff"); R(c, x + 5, y + 4, 2, 1, "#6b4226"); },
  bulb: (c, x, y) => { R(c, x + 2, y, 4, 4, "#ffe066"); R(c, x + 3, y + 4, 2, 1, "#888"); },
};

// ---------- Mobiliario (se dibuja con la base a y) ----------
export const DECOR = {
  plant: [10, 16, (c, x, y) => { R(c, x + 3, y - 5, 4, 5, "#8d5524"); R(c, x + 1, y - 12, 3, 7, "#2f9e44"); R(c, x + 6, y - 14, 3, 9, "#37b24d"); R(c, x + 3, y - 16, 3, 11, "#2b8a3e"); }],
  table: [76, 14, (c, x, y) => { R(c, x, y - 12, 76, 4, "#a8744a"); R(c, x + 4, y - 8, 4, 8, "#6b4226"); R(c, x + 68, y - 8, 4, 8, "#6b4226"); }],
  whiteboard: [30, 22, (c, x, y) => { R(c, x, y - 22, 30, 18, "#6b7280"); R(c, x + 1, y - 21, 28, 16, "#f8fafc"); R(c, x + 4, y - 17, 12, 1, "#3b82f6"); R(c, x + 4, y - 13, 18, 1, "#e63946"); R(c, x + 4, y - 9, 9, 1, "#2f9e44"); }],
  sofa: [34, 14, (c, x, y) => { R(c, x, y - 12, 34, 8, "#7c5fb0"); R(c, x + 2, y - 14, 30, 4, "#8f73c4"); R(c, x, y - 4, 34, 4, "#5b4690"); }],
  coffee: [12, 18, (c, x, y) => { R(c, x, y - 18, 12, 18, "#37474f"); R(c, x + 2, y - 15, 8, 5, "#90a4ae"); R(c, x + 3, y - 7, 6, 3, "#f1f1f1"); R(c, x + 4, y - 9, 1, 1, "#ff7043"); }],
  server: [14, 28, (c, x, y) => { R(c, x, y - 28, 14, 28, "#1f2933"); for (let i = 0; i < 5; i++) { R(c, x + 2, y - 25 + i * 5, 10, 3, "#323f4b"); R(c, x + 3, y - 24 + i * 5, 1, 1, i % 2 ? "#7ee787" : "#ffd43b"); } }],
  beaker: [10, 14, (c, x, y) => { R(c, x + 2, y - 14, 6, 2, "#cfe8ff"); R(c, x + 1, y - 12, 8, 10, "#9ad1f5"); R(c, x + 1, y - 7, 8, 5, "#7ee787"); }],
  bookshelf: [26, 30, (c, x, y) => { R(c, x, y - 30, 26, 30, "#6b4226"); for (let r = 0; r < 3; r++) { R(c, x + 1, y - 28 + r * 9, 24, 8, "#3b2a1a"); for (let i = 0; i < 7; i++) R(c, x + 2 + i * 3, y - 27 + r * 9, 2, 7, ["#e63946", "#457b9d", "#f4a261", "#2a9d8f", "#9b5de5"][(i + r) % 5]); } }],
  "desk-big": [40, 22, (c, x, y) => { R(c, x, y - 12, 40, 5, "#5a3d2b"); R(c, x + 2, y - 7, 4, 7, "#3b2a1a"); R(c, x + 34, y - 7, 4, 7, "#3b2a1a"); R(c, x + 14, y - 20, 12, 8, "#0d1117"); R(c, x + 15, y - 19, 10, 6, "#4f8cff"); }],
  reception: [44, 20, (c, x, y) => { R(c, x, y - 14, 44, 14, "#35595f"); R(c, x, y - 16, 44, 3, "#d4af37"); R(c, x + 16, y - 24, 12, 8, "#0d1117"); }],
  arcade: [16, 30, (c, x, y) => { R(c, x, y - 30, 16, 30, "#5b21b6"); R(c, x + 2, y - 26, 12, 10, "#0d1117"); R(c, x + 4, y - 24, 3, 3, "#7ee787"); R(c, x + 8, y - 21, 3, 3, "#ff4d6d"); R(c, x + 3, y - 12, 10, 3, "#ffd43b"); }],
  easel: [18, 26, (c, x, y) => { R(c, x + 2, y - 26, 14, 16, "#fffdf5"); R(c, x + 4, y - 23, 5, 5, "#ff6b6b"); R(c, x + 9, y - 19, 5, 5, "#4dabf7"); R(c, x + 1, y - 10, 2, 10, "#8d5524"); R(c, x + 15, y - 10, 2, 10, "#8d5524"); }],
  piano: [40, 22, (c, x, y) => { R(c, x, y - 22, 40, 14, "#15151c"); R(c, x, y - 8, 40, 8, "#f5f5f5"); for (let i = 0; i < 12; i++) R(c, x + 2 + i * 3, y - 8, 1, 5, "#111"); }],
  speakers: [12, 24, (c, x, y) => { R(c, x, y - 24, 12, 24, "#202530"); R(c, x + 3, y - 20, 6, 6, "#4b5563"); R(c, x + 2, y - 11, 8, 8, "#4b5563"); }],
  "chart-board": [30, 22, (c, x, y) => { R(c, x, y - 22, 30, 18, "#f8fafc"); R(c, x + 3, y - 8, 4, 3, "#4dabf7"); R(c, x + 10, y - 13, 4, 8, "#7ee787"); R(c, x + 17, y - 17, 4, 12, "#ffd43b"); }],
  "task-board": [30, 22, (c, x, y) => { R(c, x, y - 22, 30, 18, "#f8fafc"); for (let k = 0; k < 3; k++) { R(c, x + 2 + k * 9, y - 20, 8, 14, "#e2e8f0"); R(c, x + 3 + k * 9, y - 18, 6, 3, ["#fbbf24", "#60a5fa", "#34d399"][k]); } }],
  "map-board": [30, 22, (c, x, y) => { R(c, x, y - 22, 30, 18, "#dbeafe"); R(c, x + 4, y - 18, 8, 5, "#86efac"); R(c, x + 16, y - 12, 9, 6, "#86efac"); R(c, x + 10, y - 9, 12, 1, "#ef4444"); }],
  "phone-board": [24, 22, (c, x, y) => { R(c, x, y - 22, 24, 18, "#1e293b"); R(c, x + 3, y - 18, 18, 3, "#22c55e"); R(c, x + 3, y - 12, 12, 3, "#f59e0b"); }],
};

// ---------- Mobiliario extra, colorido (los dinámicos —acuario, reloj, lava, globos— los anima render.js) ----------
Object.assign(DECOR, {
  poster: [18, 24, (c, x, y) => { R(c, x, y - 24, 18, 20, "#fff4d6"); R(c, x + 2, y - 22, 14, 16, ["#ff6b6b", "#4dabf7", "#ffd43b", "#51cf66"][(x >> 3) % 4]); R(c, x + 5, y - 19, 8, 6, "#fff"); R(c, x + 4, y - 11, 10, 2, "#2b2d42"); }],
  beanbag: [22, 14, (c, x, y) => { R(c, x + 2, y - 12, 18, 10, "#ff6bd6"); R(c, x, y - 8, 22, 6, "#ff6bd6"); R(c, x + 4, y - 11, 6, 2, "#ffb3ec"); }],
  trophy: [14, 20, (c, x, y) => { R(c, x + 3, y - 18, 8, 8, "#ffd43b"); R(c, x + 1, y - 17, 2, 4, "#ffd43b"); R(c, x + 11, y - 17, 2, 4, "#ffd43b"); R(c, x + 6, y - 10, 2, 5, "#e0a800"); R(c, x + 3, y - 5, 8, 3, "#8d5524"); }],
  vending: [18, 30, (c, x, y) => { R(c, x, y - 30, 18, 30, "#e63946"); R(c, x + 2, y - 27, 11, 18, "#1d3557"); for (let i = 0; i < 6; i++) R(c, x + 3 + (i % 3) * 3, y - 25 + ((i / 3) | 0) * 7, 2, 4, ["#ffd43b", "#51cf66", "#ff9f1c"][i % 3]); R(c, x + 14, y - 26, 3, 8, "#aaa"); }],
  bunting: [0, 0, () => {}], clock: [0, 0, () => {}], fishtank: [28, 22, (c, x, y) => { R(c, x, y - 22, 28, 22, "#0d1b2a"); R(c, x + 1, y - 21, 26, 18, "#2ec4f1"); R(c, x + 1, y - 6, 26, 3, "#f4d58d"); }],
  lavalamp: [8, 20, (c, x, y) => { R(c, x + 1, y - 20, 6, 3, "#555"); R(c, x, y - 17, 8, 14, "#7b2cbf"); R(c, x + 1, y - 3, 6, 3, "#555"); }],
  balloons: [0, 0, () => {}],
});
export const DYN_DECOR = new Set(["bunting", "clock", "fishtank", "lavalamp", "balloons"]);
