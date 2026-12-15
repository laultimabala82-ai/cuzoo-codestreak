// Apariencia persistente de cada CLAWD: determinista por id, única entre los 128 y personalizable.
export const BODIES = ["#d97757", "#e8744f", "#f0a05a", "#ff8a65", "#e0885f", "#ef6f6c", "#f2b27a", "#ffa94d", "#e86a92", "#f08a5d", "#4cc9b0", "#6c9bff", "#b388ff", "#9ccc65"];
export const FACES = ["neutral", "happy", "focused", "calm"];
export const MARKS = ["none", "freckles", "stripe", "spot", "belly"];
export const HATS = ["none", "crown", "monocle", "headphones", "headphones-slim", "beret", "cap", "headset", "bulb-antenna", "hardhat", "propeller"];
export const SHIRT = { HEPHA: "#4f8cff", CREW: "#b06cff", ENTERTAINMENT: "#ffb02e" };

export function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const keyOf = (a) => `${a.division}|${a.body}|${a.hat}|${a.face}|${a.mark}|${a.accent}`;

function hatFor(emp, def) {
  if (emp.kind === "manager") return def.hats.Management;
  if (emp.kind === "consultant") return def.hats.Consultants;
  return def.hats[emp.dept] ?? "none";
}
export const ACCENTS = ["#ffffff", "#ffd166", "#06d6a0", "#ef476f", "#118ab2", "#8338ec", "#ff9f1c", "#2ec4b6"];

/** Asigna apariencia determinista y garantiza que no haya dos CLAWD con la misma combinación. */
export function makeLooks(emps, def, saved = {}) {
  const used = new Set(), out = {};
  const pending = [];
  for (const e of emps) if (saved[e.id]) { out[e.id] = { ...saved[e.id] }; used.add(keyOf(out[e.id])); } else pending.push(e);
  for (const e of pending) {
    const h = hash(e.id);
    const a = { division: e.division, body: BODIES[h % BODIES.length], hat: hatFor(e, def), face: FACES[(h >>> 4) % FACES.length], mark: MARKS[(h >>> 8) % MARKS.length], accent: ACCENTS[(h >>> 12) % ACCENTS.length] };
    for (let k = 0; used.has(keyOf(a)); k++) { const g = hash(e.id + k); a.body = BODIES[g % BODIES.length]; a.mark = MARKS[(g >>> 8) % MARKS.length]; a.accent = ACCENTS[(g >>> 12) % ACCENTS.length]; a.face = FACES[(g >>> 4) % FACES.length]; }
    used.add(keyOf(a)); out[e.id] = a;
  }
  return out;
}
