// Capa de datos: adaptador HTTP (archivos locales hoy, API mañana), caché, backoff y estado de sincronización.
// Nunca fabrica datos: si la fuente cae, conserva el último dato válido con su hora de sincronización.
import { model, applyEvent } from "./sim.js";

const KEY = "cuzoo-office:v1";
export const memoryStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

export function createStore({ fetchJson, storage = memoryStorage(), now = Date.now, onChange = () => {} }) {
  const saved = JSON.parse(storage.getItem(KEY) || "{}");
  const st = { registry: saved.registry ?? null, registryAt: saved.registryAt ?? null, lastOkAt: saved.lastOkAt ?? null,
    status: saved.registry ? "cached" : "connecting", error: null, fails: 0, model: saved.model ?? model(), feed: [], prefs: saved.prefs ?? {}, seats: saved.seats ?? {}, look: saved.look ?? {} };
  let regSig = st.registry ? JSON.stringify(st.registry.employees) + JSON.stringify(st.registry.projects) + JSON.stringify(st.registry.tasks) : "";
  const persist = () => storage.setItem(KEY, JSON.stringify({ registry: st.registry, registryAt: st.registryAt, lastOkAt: st.lastOkAt, model: st.model, prefs: st.prefs, seats: st.seats, look: st.look }));

  async function syncRegistry() {
    const r = await fetchJson("/api/registry");
    const sig = JSON.stringify(r.employees) + JSON.stringify(r.projects) + JSON.stringify(r.tasks);
    st.registryAt = r.meta.syncedAt;
    if (sig !== regSig) { regSig = sig; st.registry = r; onChange({ kind: "registry" }); } else st.registry = { ...st.registry, meta: r.meta };
  }
  async function syncEvents() {
    let d = await fetchJson(`/api/events?after=${st.model.n}`);
    if (d.total < st.model.n || (st.model.gen && d.gen && d.gen !== st.model.gen)) { st.model = model(); d = await fetchJson("/api/events?after=0"); } // el registro rotó
    const ids = new Set();
    for (const ev of d.events) { for (const id of applyEvent(st.model, ev, now())) ids.add(id); st.feed.push(ev); }
    st.model.n = Math.max(st.model.n, d.total); st.model.gen = d.gen ?? st.model.gen;
    if (st.feed.length > 500) st.feed.splice(0, st.feed.length - 500);
    if (ids.size) onChange({ kind: "events", ids: [...ids] });
  }
  /** Un ciclo de sincronización. Devuelve el ms hasta el siguiente (backoff exponencial si falla). */
  async function tick(withRegistry = true) {
    try {
      if (withRegistry || !st.registry) await syncRegistry();
      await syncEvents();
      st.status = "live"; st.error = null; st.fails = 0; st.lastOkAt = now(); persist();
      onChange({ kind: "status" });
      return 1500;
    } catch (e) {
      st.fails++; st.status = st.registry ? "offline" : "error"; st.error = String(e.message ?? e);
      onChange({ kind: "status" });
      return Math.min(30000, 1000 * 2 ** st.fails);
    }
  }
  return { st, tick, persist, syncRegistry };
}
