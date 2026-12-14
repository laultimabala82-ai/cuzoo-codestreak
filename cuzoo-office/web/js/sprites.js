// Arte pixel procedural: CLAWD, mobiliario, objetos de mesa y pantallas. Sin imágenes externas.
import { SHIRT } from "./appearance.js";
export const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
export function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const k = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`; }
const DARK = "#2a1d2e";

// ---------- CLAWD (16×20) ----------
const HAT = {
  crown: (c) => { R(c, 4, 4, 8, 2, "#ffcf3f"); R(c, 4, 3, 1, 1, "#ffcf3f"); R(c, 7, 2, 2, 2, "#ffcf3f"); R(c, 11, 3, 1, 1, "#ffcf3f"); R(c, 7, 4, 2, 1, "#e63946"); },
  monocle: (c) => { R(c, 9, 8, 4, 1, "#d4af37"); R(c, 9, 12, 4, 1, "#d4af37"); R(c, 9, 8, 1, 5, "#d4af37"); R(c, 12, 8, 1, 5, "#d4af37"); R(c, 13, 12, 1, 3, "#d4af37"); },
  headphones: (c) => { R(c, 3, 5, 10, 1, "#222"); R(c, 2, 8, 2, 5, "#ff4d6d"); R(c, 12, 8, 2, 5, "#ff4d6d"); R(c, 2, 6, 1, 2, "#222"); R(c, 13, 6, 1, 2, "#222"); },
  "headphones-slim": (c) => { R(c, 3, 5, 10, 1, "#333"); R(c, 2, 8, 1, 4, "#9aa5b1"); R(c, 13, 8, 1, 4, "#9aa5b1"); },
  beret: (c) => { R(c, 4, 4, 8, 2, "#d62839"); R(c, 3, 5, 10, 1, "#d62839"); R(c, 7, 3, 2, 1, "#8d0f1c"); },
  cap: (c) => { R(c, 4, 4, 8, 2, "#2ec4b6"); R(c, 9, 6, 5, 1, "#1b8f84"); },
  headset: (c) => { R(c, 3, 5, 10, 1, "#444"); R(c, 2, 8, 2, 4, "#555"); R(c, 12, 8, 2, 4, "#555"); R(c, 12, 12, 1, 2, "#555"); R(c, 10, 14, 3, 1, "#555"); },
  "bulb-antenna": (c) => { R(c, 8, 3, 1, 3, "#888"); R(c, 7, 0, 3, 3, "#ffe066"); R(c, 8, 1, 1, 1, "#fff6c4"); },
  hardhat: (c) => { R(c, 4, 4, 8, 3, "#ffb703"); R(c, 3, 6, 10, 1, "#e09f00"); },
};
const MARK = {
  freckles: (c) => { R(c, 4, 11, 1, 1, "#8a3b2a"); R(c, 11, 11, 1, 1, "#8a3b2a"); R(c, 6, 12, 1, 1, "#8a3b2a"); },
  stripe: (c, a) => R(c, 3, 9, 10, 1, shade(a.body, 0.8)),
  spot: (c, a) => R(c, 9, 7, 3, 2, shade(a.body, 1.2)),
  belly: (c, a) => R(c, 6, 10, 4, 2, shade(a.body, 1.18)),
};
const FACE = {
  neutral: (c, b) => { R(c, 5, b ? 10 : 9, 1, b ? 1 : 2, DARK); R(c, 10, b ? 10 : 9, 1, b ? 1 : 2, DARK); },
  happy: (c, b) => { if (b) { R(c, 4, 10, 3, 1, DARK); R(c, 9, 10, 3, 1, DARK); } else { R(c, 4, 10, 1, 1, DARK); R(c, 5, 9, 1, 1, DARK); R(c, 6, 10, 1, 1, DARK); R(c, 9, 10, 1, 1, DARK); R(c, 10, 9, 1, 1, DARK); R(c, 11, 10, 1, 1, DARK); } R(c, 7, 12, 2, 1, DARK); },
  focused: (c, b) => { R(c, 4, 8, 3, 1, DARK); R(c, 9, 8, 3, 1, DARK); R(c, 5, b ? 10 : 9, 1, b ? 1 : 2, DARK); R(c, 10, b ? 10 : 9, 1, b ? 1 : 2, DARK); },
  calm: (c) => { R(c, 4, 10, 3, 1, DARK); R(c, 9, 10, 3, 1, DARK); },
};
const cache = new Map();
/** pose: sit|stand|walk · frame 0..3 · blink bool · anim: tipo de actividad (mueve brazos) */
export function clawd(a, pose, frame = 0, blink = false, anim = "none") {
  const k = `${a.division}${a.body}${a.hat}${a.face}${a.mark}${a.accent}|${pose}|${frame}|${blink}|${anim}`;
  let hit = cache.get(k); if (hit) return hit;
  const [cv, c] = mk(16, 20); hit = cv; cache.set(k, cv);
  const body = a.body, dk = shade(body, 0.78), shirt = SHIRT[a.division] ?? "#888";
  R(c, 4, 6, 8, 1, body); R(c, 3, 7, 10, 5, body);                 // cuerpo
  R(c, 3, 12, 10, 4, shirt); R(c, 6, 12, 4, 1, a.accent);          // camiseta + solapa de acento
  MARK[a.mark]?.(c, a);
  FACE[a.face](c, blink);
  const typing = anim !== "none" && pose === "sit", up = typing ? frame % 2 : 0;
  R(c, 1, 10 + up, 2, 3, dk); R(c, 13, 10 + (typing ? 1 - up : 0), 2, 3, dk); // pinzas
  R(c, 1, 10 + up, 1, 1, shade(body, 1.2)); R(c, 14, 10 + (typing ? 1 - up : 0), 1, 1, shade(body, 1.2));
  if (pose !== "sit") { const s = pose === "walk" ? frame % 2 : 0; R(c, 4, 16, 3, 3 + s, "#3a2a3a"); R(c, 9, 16, 3, 4 - s, "#3a2a3a"); }
  HAT[a.hat]?.(c, a);
  if (anim === "sleep" || anim === "rest") R(c, 4, 10, 3, 1, DARK);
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
