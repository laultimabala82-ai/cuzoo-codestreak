// Estados, reloj y simulación. Sin DOM, sin red, sin modelo. Cada estado lleva su procedencia.
export const STATES = ["working", "collaborating", "meeting", "researching", "waiting", "inactive", "resting", "disconnected", "unavailable", "unknown", "outdated"];
export const EXPLICIT = new Set(["waiting", "inactive", "resting", "disconnected", "unavailable"]); // los puede declarar un evento "status"
export const WINDOW_MS = 180_000, RESEARCH = new Set(["WebSearch", "WebFetch", "Grep", "Glob", "Read"]);
export const WORKING = new Set(["working", "collaborating", "researching"]);

const ACT = [[/music|audio|compos|sound/, "music"], [/program|engineer|software|backend|frontend|dev|qa|test|secur/, "code"],
  [/graphic|design|art|ilustra|brand/, "draw"], [/market|content|copy|social|seo/, "write"], [/customer|cliente|support/, "talk"],
  [/consult|review/, "review"], [/manage|gerente/, "plan"], [/creativ|idea|narrat|story/, "sketch"]];
/** Actividad visual propia del cargo: un programador no produce música. */
export function activityOf(emp) {
  const t = `${emp.dept} ${emp.role}`.toLowerCase();
  return (ACT.find(([re]) => re.test(t)) ?? [0, "plan"])[1];
}

/** Animación según estado + cargo. Los estados sin evidencia o desconectados jamás animan trabajo. */
export function animationFor(emp, state) {
  if (WORKING.has(state)) return state === "collaborating" ? "talk" : state === "researching" ? "read" : activityOf(emp);
  if (state === "meeting") return "talk";
  if (state === "resting") return "rest";
  if (state === "waiting") return "idle";
  return "none"; // unknown, outdated, inactive, disconnected, unavailable: solo parpadeo local o nada
}

export const model = () => ({ byId: {}, meetings: [], n: 0 });

/** Aplica UN evento tocando solo lo que afecta. Devuelve los ids afectados. */
export function applyEvent(m, ev, now = Date.now()) {
  if (!ev || typeof ev.t !== "number" || ev.t > now + 5000) return []; // nunca se aceptan marcas futuras o inventadas
  m.n = Math.max(m.n, ev.n ?? 0);
  if (ev.ev === "meeting" && Array.isArray(ev.ids) && typeof ev.until === "number") {
    m.meetings.push({ ids: ev.ids, room: ev.room ?? null, title: String(ev.title ?? "Reunión"), t: ev.t, until: ev.until });
    return ev.ids;
  }
  if (!ev.id) return [];
  const s = (m.byId[ev.id] ??= { open: false, lastT: 0, tool: null, session: null, doneAt: null, task: null, status: null, summary: null });
  if (ev.ev === "status" && EXPLICIT.has(ev.state)) s.status = { state: ev.state, t: ev.t, until: ev.until ?? null };
  else if (ev.ev === "assign" || ev.ev === "start") { s.open = true; s.task = ev.task ?? s.task; s.tool = null; s.session = ev.session ?? s.session; }
  else if (ev.ev === "tool") { s.open = true; s.tool = ev.tool; s.session = ev.session ?? s.session; }
  else if (ev.ev === "done") { s.open = false; s.doneAt = ev.t; s.summary = ev.summary ?? null; s.tool = null; }
  else return [];
  s.lastT = Math.max(s.lastT, ev.t);
  return [ev.id];
}

/** Estado derivado de un empleado. Sin evidencia → unknown. */
export function stateOf(m, id, now) {
  const s = m.byId[id], meet = m.meetings.find((x) => x.ids.includes(id) && x.t <= now && now < x.until);
  if (s?.status && s.status.state === "disconnected" && (!s.status.until || now < s.status.until)) return { state: "disconnected", provenance: "registered", since: s.status.t };
  if (meet) return { state: "meeting", provenance: "registered", since: meet.t, room: meet.room, detail: meet.title };
  if (!s) return { state: "unknown", provenance: "unknown", since: null };
  if (s.status && (!s.status.until || now < s.status.until) && s.status.t >= s.lastT) return { state: s.status.state, provenance: "registered", since: s.status.t };
  if (s.open) {
    if (now - s.lastT > WINDOW_MS) return { state: "outdated", provenance: "historical", since: s.lastT, detail: `última señal hace ${Math.round((now - s.lastT) / 60000)} min`, task: s.task };
    const mates = Object.entries(m.byId).filter(([k, o]) => k !== id && o.open && o.session && o.session === s.session && now - o.lastT <= WINDOW_MS).length;
    const state = mates ? "collaborating" : RESEARCH.has(s.tool) && s.tool !== "Read" ? "researching" : "working";
    return { state, provenance: "verified", since: s.lastT, task: s.task, tool: s.tool };
  }
  return { state: "unknown", provenance: "historical", since: s.doneAt, detail: "terminó su última tarea registrada", task: s.task, summary: s.summary };
}

export function deriveAll(m, emps, now) {
  const out = {};
  for (const e of emps) out[e.id] = stateOf(m, e.id, now);
  return out;
}

// ---------- Simulación (siempre etiquetada "simulated") ----------
const hash = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
export const dayOf = (ms) => Math.floor(ms / 86400000), hourOf = (ms) => (ms % 86400000) / 3600000;
export const daylight = (h) => Math.max(0, Math.min(1, (Math.sin(((h - 6) / 24) * 2 * Math.PI) + 0.35) / 1.1));

/** Estados simulados: función pura de (empleado, día, hora, semilla). */
export function simulate(emps, ms, seed = "cuzoo") {
  const day = dayOf(ms), h = hourOf(ms), slot = Math.floor(h), states = {}, meetings = [];
  const r = (id, k) => hash(`${seed}|${day}|${id}|${k}`), rs = (id) => hash(`${seed}|${slot}|${day}|${id}`);
  for (const e of emps) {
    let state;
    const base = { provenance: "simulated", since: null }, x = rs(e.id);
    if (r(e.id, "dc") < 0.03) state = "disconnected";
    else if (r(e.id, "un") < 0.03) state = "unavailable";
    else if (h < 7 || h >= 20) state = x < 0.04 ? "working" : "inactive";
    else if (h < 9) state = "waiting";
    else if (h >= 13 && h < 14) state = x < 0.7 ? "resting" : "waiting";
    else if (h >= 18) state = x < 0.5 ? "waiting" : "inactive";
    else state = x < 0.62 ? "working" : x < 0.72 ? "researching" : x < 0.8 ? "collaborating" : "waiting";
    states[e.id] = { ...base, state };
  }
  for (const div of ["HEPHA", "CREW", "ENTERTAINMENT"]) { // una reunión simulada por división a las 10 y 15
    if (![10, 15].includes(slot)) break;
    const ids = emps.filter((e) => e.division === div && states[e.id].state === "working" && hash(`${seed}|${day}|${slot}|m|${e.id}`) < 0.12).slice(0, 5).map((e) => e.id);
    if (ids.length >= 2) { ids.forEach((id) => (states[id] = { provenance: "simulated", since: null, state: "meeting", room: `${div === "HEPHA" ? "hep" : div === "CREW" ? "crew" : "ent"}-meet`, detail: "Reunión simulada" })); meetings.push({ ids, division: div, simulated: true }); }
  }
  return { states, meetings };
}

// ---------- Reloj ----------
export function makeClock({ mode = "real", speed = 600, startHour = 9, real = Date.now } = {}) {
  let m = mode, sp = speed, rAnchor = real(), sAnchor = Math.floor(real() / 86400000) * 86400000 + startHour * 3600000;
  return {
    get mode() { return m; }, get speed() { return sp; },
    now: () => (m === "real" ? real() : sAnchor + (real() - rAnchor) * sp),
    setMode(x) { m = x; }, setSpeed(x) { sAnchor += (real() - rAnchor) * sp; rAnchor = real(); sp = x; },
    setHour(h) { sAnchor = Math.floor(sAnchor / 86400000) * 86400000 + h * 3600000; rAnchor = real(); },
    isSim: () => m === "sim",
  };
}
