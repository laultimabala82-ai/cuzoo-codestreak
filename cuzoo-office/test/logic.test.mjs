import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { layout } from "../web/js/building.js";
import { model, applyEvent, stateOf, deriveAll, animationFor, activityOf, simulate, makeClock, WINDOW_MS } from "../web/js/sim.js";
import { buildIndex, search } from "../web/js/search.js";
import { createStore } from "../web/js/store.js";
import { makeLooks, keyOf } from "../web/js/appearance.js";
const def = JSON.parse(readFileSync(new URL("../web/data/building.json", import.meta.url)));
const emps = JSON.parse(readFileSync(new URL("../../cuzoo/data/roster.json", import.meta.url)));
const reg = { employees: emps, projects: [{ id: "PRJ-001", name: "Repo previo", division: "Pendiente de clasificación", status: "Pending classification" }], tasks: [{ id: "TSK-005", title: "Probar el plugin", owner: "CEO", status: "Under review" }] };
const T = 1_000_000_000_000;

test("M3: sin datos → unknown; nunca 'inactive' ni 'resting' por falta de actividad", () => {
  const s = deriveAll(model(), emps, T);
  assert.ok(Object.values(s).every((x) => x.state === "unknown" && x.provenance === "unknown"));
});
test("M3: un empleado desconectado jamás anima trabajo", () => {
  const m = model(); applyEvent(m, { ev: "assign", id: "HP-022", t: T - 1000, task: "x", session: "s" }, T);
  applyEvent(m, { ev: "status", id: "HP-022", state: "disconnected", t: T - 500 }, T);
  const st = stateOf(m, "HP-022", T);
  assert.equal(st.state, "disconnected");
  assert.equal(animationFor(emps.find((e) => e.id === "HP-022"), st.state), "none");
});
test("M3: una prueba por estado y animación acorde al cargo", () => {
  const m = model(); const e = (id) => emps.find((x) => x.id === id);
  applyEvent(m, { ev: "assign", id: "HP-022", t: T - 1000, session: "a" }, T);
  assert.equal(stateOf(m, "HP-022", T).state, "working");
  applyEvent(m, { ev: "tool", id: "HP-022", tool: "WebSearch", t: T - 900, session: "a" }, T);
  assert.equal(stateOf(m, "HP-022", T).state, "researching");
  applyEvent(m, { ev: "assign", id: "HP-014", t: T - 800, session: "a" }, T);
  assert.equal(stateOf(m, "HP-014", T).state, "collaborating");
  assert.equal(stateOf(m, "HP-022", T + WINDOW_MS + 10).state, "outdated");
  applyEvent(m, { ev: "done", id: "HP-014", t: T - 100 }, T);
  assert.equal(stateOf(m, "HP-014", T).state, "unknown");
  for (const s of ["waiting", "resting", "unavailable", "inactive"]) { applyEvent(m, { ev: "status", id: "CR-004", state: s, t: T - 50 }, T); assert.equal(stateOf(m, "CR-004", T).state, s); }
  assert.equal(animationFor(e("CR-004"), "working"), "music");
  assert.notEqual(animationFor(e("HP-014"), "working"), "music");
  assert.equal(activityOf(e("CR-004")), "music");
});
test("M3/M4: reunión solo con evento registrado; eventos futuros se ignoran", () => {
  const m = model();
  assert.ok(Object.values(deriveAll(m, emps, T)).every((x) => x.state !== "meeting"));
  assert.deepEqual(applyEvent(m, { ev: "assign", id: "HP-001", t: T + 999999 }, T), []);
  applyEvent(m, { ev: "meeting", ids: ["HP-001", "HP-014"], room: "hep-meet", title: "Revisión", t: T - 10, until: T + 60000 }, T);
  assert.equal(stateOf(m, "HP-001", T).state, "meeting");
  assert.equal(stateOf(m, "HP-001", T).provenance, "registered");
  assert.equal(stateOf(m, "HP-022", T).state, "unknown");
  assert.notEqual(stateOf(m, "HP-001", T + 70000).state, "meeting");
});
test("M4: un evento actualiza solo lo que afecta", () => {
  const m = model(); const before = deriveAll(m, emps, T);
  const ids = applyEvent(m, { ev: "assign", id: "EN-003", t: T - 1, session: "z" }, T);
  const after = deriveAll(m, emps, T);
  assert.deepEqual(ids, ["EN-003"]);
  assert.deepEqual(Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k])), ["EN-003"]);
});
test("simulación: todo etiquetado 'simulated', determinista, sin desconectados trabajando", () => {
  const ms = Math.floor(T / 86400000) * 86400000 + 10 * 3600000, a = simulate(emps, ms), b = simulate(emps, ms);
  assert.deepEqual(a, b);
  assert.ok(Object.values(a.states).every((s) => s.provenance === "simulated"));
  assert.ok(Object.values(a.states).filter((s) => s.state === "working").length > 30);
  assert.ok(a.meetings.every((x) => x.simulated));
  const night = simulate(emps, ms + 12 * 3600000);
  assert.ok(Object.values(night.states).filter((s) => s.state === "working").length < 20);
});
test("reloj simulado se distingue y avanza más rápido que el real", () => {
  let r = T; const c = makeClock({ mode: "sim", speed: 600, real: () => r });
  const t0 = c.now(); r += 1000;
  assert.equal(c.now() - t0, 600000); assert.ok(c.isSim());
});
test("M5: buscar un empleado lleva a su escritorio; resultados de todos los tipos", () => {
  const b = layout(def, reg), idx = buildIndex({ registry: reg, building: b, events: [{ ev: "assign", id: "HP-022", t: T, task: "Casos límite de login", n: 1 }] });
  const r = search(idx, "sofia larranaga");
  assert.equal(r[0].type, "employee"); assert.equal(r[0].target.emp, "HP-022"); assert.equal(r[0].target.room, b.desk("HP-022").room);
  assert.equal(search(idx, "TSK-005")[0].type, "task");
  assert.equal(search(idx, "PRJ-001")[0].type, "project");
  assert.ok(search(idx, "estudio de musica").some((x) => x.type === "department"));
  assert.ok(search(idx, "login").some((x) => x.type === "activity"));
  assert.ok(search(idx, "entertainment").some((x) => x.type === "division"));
});
test("M2: apariencia determinista, persistente y distinta para los 128", () => {
  const a = makeLooks(emps, def), b = makeLooks(emps, def);
  assert.deepEqual(a, b);
  assert.ok(Object.values(a).every((x) => Object.values(x).every((v) => typeof v === "string" && v.length)), "sin campos indefinidos");
  assert.equal(new Set(Object.values(a).map(keyOf)).size, 128);
  const c = makeLooks(emps, def, { "HP-001": { ...a["HP-001"], body: "#000000" } });
  assert.equal(c["HP-001"].body, "#000000");
  assert.equal(c["HP-002"].body, a["HP-002"].body);
});
test("M4: fuente caída → último dato con su hora, reintento con backoff, sin inventar", async () => {
  let up = true, t = T;
  const data = { "/api/registry": { meta: { syncedAt: T }, employees: [{ id: "HP-001" }], projects: [], tasks: [] }, "/api/events?after=0": { events: [{ ev: "assign", id: "HP-001", t: T - 1, n: 1 }], total: 1 } };
  const fj = async (u) => { if (!up) throw new Error("caído"); return structuredClone(data[u.split("?")[0] + (u.includes("events") ? "?after=0" : "")] ?? data[u]); };
  const store = createStore({ fetchJson: async (u) => (up ? fj(u) : Promise.reject(new Error("caído"))), now: () => t });
  assert.equal(await store.tick(), 1500); assert.equal(store.st.status, "live");
  up = false; t += 5000;
  const w1 = await store.tick(), w2 = await store.tick();
  assert.equal(store.st.status, "offline"); assert.equal(store.st.lastOkAt, T);
  assert.ok(w2 > w1); assert.equal(store.st.registry.employees.length, 1);
});
test("M4: cero llamadas a modelos o servicios externos en el código", () => {
  const dir = new URL("../web/js/", import.meta.url);
  for (const f of readdirSync(dir)) { const src = readFileSync(new URL(f, dir), "utf8"); assert.doesNotMatch(src, /anthropic|openai|api\.claude|sk-ant|https?:\/\//i, f); }
});
