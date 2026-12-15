// Catálogo de animaciones del CLAWD: funciones puras (tiempo → pose). Sin DOM. Autonomía visual local, sin modelo.
// Una animación nunca es evidencia de trabajo: el estado real decide cuál se elige (ver pickAnim).
const P = () => ({ dy: 0, dx: 0, lift: 0, eyes: "open", mouth: "none", armL: "down", armR: "down", legs: [0, 0, 0, 0], cheeks: false, fx: null });
const cyc = (s, a) => a[((s % a.length) + a.length) % a.length];

export const ANIMS = {
  idle: (s, seed) => ({ dy: (s + seed) % 14 < 7 ? 0 : 1, eyes: (s + seed * 5) % 30 === 0 ? "closed" : "open" }),
  blink: (s) => ({ eyes: s % 6 < 2 ? "closed" : "open" }),
  look: (s) => ({ eyes: cyc(s >> 1, ["left", "left", "open", "right", "right", "open"]) }),
  wiggle: (s) => ({ dx: cyc(s, [-1, 0, 1, 0]), legs: cyc(s, [[1, 0, 0, 1], [0, 1, 1, 0]]), mouth: "smile" }),
  wave: (s) => ({ armR: cyc(s, ["up", "half", "up", "half"]), mouth: "smile", cheeks: true, eyes: "happy" }),
  stretch: (s) => ({ armL: "up", armR: "up", mouth: "o", dy: cyc(s, [0, -1, -1, 0]), eyes: "closed" }),
  yawn: (s) => ({ mouth: "open", eyes: "closed", armR: s % 8 > 3 ? "half" : "down", dy: s % 8 > 3 ? -1 : 0 }),
  hop: (s) => ({ lift: cyc(s, [0, 2, 4, 2, 0, 0]), legs: [0, 0, 0, 0], eyes: "happy", mouth: "smile", armL: "half", armR: "half" }),
  happy: (s) => ({ lift: cyc(s, [0, 2, 0, 0]), eyes: "happy", mouth: "smile", cheeks: true, armL: cyc(s, ["half", "down"]), armR: cyc(s, ["down", "half"]), fx: "hearts" }),
  dance: (s) => ({ dx: cyc(s, [-2, 0, 2, 0]), lift: cyc(s, [0, 1, 0, 1]), armL: cyc(s, ["up", "half", "down", "half"]), armR: cyc(s, ["down", "half", "up", "half"]), legs: cyc(s, [[1, 0, 0, 1], [0, 1, 1, 0]]), eyes: "happy", mouth: "open", fx: "notes" }),
  sleep: (s) => ({ eyes: "closed", dy: cyc(s >> 1, [0, 0, 1, 1]), mouth: s % 16 > 11 ? "o" : "none", fx: "zzz" }),
  sip: (s) => ({ armR: s % 12 < 8 ? "mouth" : "down", eyes: s % 12 < 8 ? "closed" : "open", cheeks: true, fx: s % 12 < 8 ? "steam" : null }),
  think: (s) => ({ armR: "chin", eyes: cyc(s >> 2, ["left", "up", "right"]), mouth: "flat", fx: s % 24 > 14 ? "bulb" : null }),
  shy: (s) => ({ eyes: "down", cheeks: true, dx: cyc(s, [0, 1, 0, -1]) * (s % 2), mouth: "flat", fx: "sweat" }),
  headbang: (s) => ({ dy: cyc(s, [0, 2, 0, 2]), eyes: "closed", armL: cyc(s, ["half", "down"]), armR: cyc(s, ["down", "half"]), mouth: "open", fx: "notes" }),
  type: (s) => ({ armL: cyc(s, ["type1", "type2"]), armR: cyc(s, ["type2", "type1", "type1", "type2"]), eyes: cyc(s >> 2, ["open", "open", "left", "open"]), mouth: "flat", fx: "code" }),
  draw: (s) => ({ armR: cyc(s, ["sweep0", "sweep1", "sweep2", "sweep1"]), eyes: cyc(s >> 1, ["left", "open", "right", "open"]), mouth: "smile", fx: "sparkles" }),
  write: (s) => ({ armR: cyc(s >> 1, ["type1", "type2"]), eyes: "down", mouth: "flat", fx: s % 20 > 15 ? "sweat" : null }),
  talk: (s) => ({ armL: cyc(s >> 1, ["half", "down", "down", "half"]), armR: cyc(s >> 1, ["down", "half", "up", "down"]), mouth: cyc(s, ["open", "flat", "open", "o"]), fx: "chat" }),
  read: (s) => ({ eyes: cyc(s >> 2, ["down", "down", "left", "down"]), armL: "half", armR: "half", mouth: "flat", dy: 0 }),
  review: (s) => ({ eyes: cyc(s >> 1, ["left", "right", "left", "down"]), armR: "chin", mouth: "flat", fx: s % 18 > 12 ? "sparkles" : null }),
  plan: (s) => ({ armR: cyc(s >> 1, ["sweep0", "sweep1"]), eyes: cyc(s >> 2, ["left", "open", "right"]), mouth: "flat" }),
  sketch: (s) => ({ armR: cyc(s >> 1, ["half", "up"]), eyes: "up", mouth: "smile", fx: s % 16 > 8 ? "bulb" : "sparkles" }),
  celebrate: (s) => ({ lift: cyc(s, [0, 3, 5, 3, 0, 2]), armL: "up", armR: "up", eyes: "happy", mouth: "open", cheeks: true, fx: "confetti" }),
  walk: (s) => ({ legs: cyc(s, [[2, 0, 0, 2], [0, 2, 2, 0]]), dy: cyc(s, [0, 1]), armL: cyc(s, ["half", "down"]), armR: cyc(s, ["down", "half"]) }),
  sad: (s) => ({ dy: 1, eyes: "down", mouth: "flat", dx: 0, fx: s % 20 > 10 ? "sweat" : null }),
  dizzy: (s) => ({ dx: cyc(s, [-1, 0, 1, 0]), eyes: "dizzy", mouth: "o", fx: "sparkles" }),
  surprise: (s) => ({ lift: cyc(s, [0, 3, 2, 0]), eyes: "wide", mouth: "o", armL: "up", armR: "up" }),
  love: (s) => ({ eyes: "heart", cheeks: true, mouth: "smile", dy: cyc(s, [0, 1]), fx: "hearts" }),
};
export const ANIM_NAMES = Object.keys(ANIMS);
export const poseOf = (name, ts, seed = 0) => ({ ...P(), ...(ANIMS[name] ?? ANIMS.idle)(Math.floor(ts / 125), Math.floor(seed * 16)) });

// actividad del cargo → animación de trabajo
export const WORK_ANIM = { code: "type", music: "headbang", draw: "draw", write: "write", talk: "talk", review: "review", plan: "plan", sketch: "sketch", read: "read", rest: "sip", idle: "idle" };
const FLOUR_WORK = ["stretch", "sip", "look", "wiggle", "wave", "blink"];
const FLOUR_FREE = ["stretch", "yawn", "look", "wave", "wiggle", "hop", "dance", "love", "surprise"];
const FLOUR_UNK = ["look", "wiggle", "blink"]; // sin datos: solo gestos neutros, nada que parezca trabajo ni sueño

/**
 * Elige la animación. `base` viene de sim.animationFor (qué haría su cargo si trabajara).
 * Regla: sin evidencia de trabajo jamás se anima trabajo; el sueño solo con estado `resting` declarado.
 */
export function pickAnim({ base, state, ts, seed, walking, react, recentDone }) {
  if (react && ts < react.until) return react.anim;
  if (recentDone) return "celebrate";
  if (walking) return "walk";
  if (state === "disconnected") return "sad";
  if (state === "resting") return seed > 0.5 ? "sleep" : "sip";
  const working = base !== "none" && base !== "idle", cycle = 9000 + seed * 6000, t = ts + seed * 40000;
  const inWindow = t % cycle > cycle - 1900, n = Math.floor(t / cycle);
  const flour = state === "unknown" || state === "outdated" ? FLOUR_UNK : working ? FLOUR_WORK : FLOUR_FREE;
  if (inWindow) return flour[(n + Math.floor(seed * 97)) % flour.length];
  return working ? WORK_ANIM[base] ?? "idle" : "idle";
}
