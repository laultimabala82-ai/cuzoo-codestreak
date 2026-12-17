// Controlador: une datos, simulación, render e interfaz. La oficina es la interfaz principal.
import { initManage } from "./manage.js";
import { layout, validateDef } from "./building.js";
import { createStore } from "./store.js";
import { deriveAll, simulate, makeClock, hourOf, dayOf, WORKING } from "./sim.js";
import { makeLooks, BODIES, FACES, MARKS, HATS } from "./appearance.js";
import { buildIndex, search } from "./search.js";
import { createRenderer, STATE_COLOR } from "./render.js";
import { openGallery, closeGallery } from "./gallery.js";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const fetchJson = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
const hhmmss = (ms) => new Date(ms).toLocaleTimeString("es", { hour12: false });
const LABEL = { working: "Trabajando", collaborating: "Colaborando", meeting: "En reunión", researching: "Investigando", waiting: "Esperando asignación", inactive: "Inactivo (temporal)", resting: "Descansando", disconnected: "Desconectado", unavailable: "No disponible", unknown: "Desconocido", outdated: "Desactualizado" };
const PROV = { verified: "verificado", registered: "registrado", simulated: "simulado", historical: "histórico", estimated: "estimado", unknown: "desconocido" };
const badge = (p) => el("span", `badge ${p}`, PROV[p] ?? p);

async function boot() {
  const def = await fetchJson("data/building.json");
  const errs = validateDef(def); if (errs.length) return fatal("building.json inválido: " + errs.join("; "));
  let store, R;
  const clock = makeClock({ mode: "real" });
  store = createStore({ fetchJson, storage: localStorage, onChange: (c) => onData(c) });
  const first = await store.tick(); // primer ciclo: registro + eventos
  if (!store.st.registry) return fatal(`Sin conexión con el registro de CUZOO y sin datos guardados.\n${store.st.error}`);

  let reg = store.st.registry, B, looks, index, states = {}, sig = "", nav = [{ type: "building" }], card = null;
  const prefs = store.st.prefs;

  function setup() {
    reg = store.st.registry;
    B = layout(def, reg, store.st.seats);
    store.st.seats = Object.fromEntries(B.rooms.flatMap((r) => (r.desks ?? []).map((d) => [d.id, { room: d.room, i: d.i }])));
    looks = makeLooks(reg.employees, def, store.st.look); store.st.look = looks; store.persist();
    index = buildIndex({ registry: reg, building: B, events: store.st.feed });
  }
  setup();

  const canvas = $("cv");
  function mkRenderer() {
    R?.stop();
    R = createRenderer(canvas, { building: B, def, looks, getState: (id) => states[id], getEmp: () => reg.employees, simFlag: () => clock.isSim(), nowMs: () => clock.now() });
    R.start(); refresh(true);
  }
  mkRenderer();

  // ---------- estados ----------
  function refresh(force = false) {
    const now = clock.now();
    let r;
    if (clock.isSim()) { const s = simulate(reg.employees, now); r = s.states; } else r = deriveAll(store.st.model, reg.employees, now);
    const s2 = reg.employees.map((e) => `${r[e.id].state}|${r[e.id].room ?? ""}`).join(",");
    states = r; R.hour = hourOf(now);
    if (s2 !== sig || force) { sig = s2; R.setStates(states); renderOverview(); if (card) renderCard(card); }
    $("time").textContent = clock.isSim() ? `SIM ${String(Math.floor(hourOf(now))).padStart(2, "0")}:${String(Math.floor((hourOf(now) % 1) * 60)).padStart(2, "0")} · día ${dayOf(now) % 1000}` : new Date().toLocaleTimeString("es", { hour12: false });
    renderSync();
  }
  function onData(c) {
    if (!R) return;
    if (c.kind === "registry") { setup(); mkRenderer(); renderRail(); }
    else if (c.kind === "events") refresh(true);
  }
  setInterval(() => refresh(), 1000);
  (async function poll() { let n = 1; for (;;) { const wait = await store.tick(n++ % 20 === 0); await new Promise((r) => setTimeout(r, wait)); } })();

  // ---------- sincronización ----------
  function renderSync() {
    const s = store.st, e = $("sync"), age = s.lastOkAt ? Date.now() - s.lastOkAt : null;
    if (s.status === "live" && age < 10000) { e.className = "ok"; e.textContent = `● sincronizado ${hhmmss(s.lastOkAt)}`; }
    else if (s.status === "live") { e.className = "warn"; e.textContent = `desactualizado · última sync ${hhmmss(s.lastOkAt)}`; }
    else { e.className = "bad"; e.textContent = `⚠ sin conexión · mostrando datos de ${s.lastOkAt ? hhmmss(s.lastOkAt) : "—"} · reintentando`; }
    e.title = s.error ?? "";
  }

  // ---------- navegación (con pila: siempre se puede volver) ----------
  const floorOf = (rid) => B.floors.find((f) => f.rooms.some((r) => r.id === rid));
  function apply(v) {
    if (v.type === "building") R.showBuilding(); else if (v.type === "floor") R.showFloor(v.id); else if (v.type === "room") R.showRoom(v.id); else if (v.type === "desk") { R.showDesk(v.emp); }
    if (v.type !== "desk" && !card) R.select(null);
    renderCrumbs(); renderRail();
  }
  const same = (a, b) => a.type === b.type && a.id === b.id && a.emp === b.emp;
  function go(v) { if (same(v, nav[nav.length - 1])) return apply(v); nav.push(v); apply(v); }
  function back() { if (nav.length > 1) { nav.pop(); apply(nav[nav.length - 1]); } else if (card) closeCard(); }
  function jump(v) { nav = v.type === "building" ? [v] : [{ type: "building" }, ...(v.type === "floor" ? [] : [{ type: "floor", id: floorOf(v.type === "room" ? v.id : v.room).id }]), ...(v.type === "desk" ? [{ type: "room", id: v.room }] : []), v].filter((x, i, a) => !(i && a[i - 1] && x.type === "floor" && a[i - 1].type === "floor")); apply(nav[nav.length - 1]); }
  function renderCrumbs() {
    const c = $("crumbs"); c.textContent = "";
    nav.forEach((v, i) => {
      const lab = v.type === "building" ? "Edificio" : v.type === "floor" ? B.floors.find((f) => f.id === v.id).name : v.type === "room" ? B.room(v.id).name : reg.employees.find((e) => e.id === v.emp).name;
      if (i) c.append(el("span", null, "›"));
      const b = el("button", null, lab); b.onclick = () => { nav = nav.slice(0, i + 1); apply(nav[i]); }; c.append(b);
    });
    $("back").disabled = nav.length < 2 && !card;
  }
  function renderRail() {
    const r = $("rail"); r.textContent = "";
    const cur = nav[nav.length - 1], curFloor = cur.type === "floor" ? cur.id : cur.type === "room" ? floorOf(cur.id).id : cur.type === "desk" ? floorOf(cur.room).id : null;
    const mk = (txt, color, fn, on) => { const b = el("button", on ? "on" : "", txt); b.style.setProperty("--c", color); b.onclick = fn; r.append(b); };
    mk("🏢 Edificio", "#888", () => jump({ type: "building" }), cur.type === "building");
    for (const f of B.floors) mk(f.name, def.themes[f.theme].accent, () => jump({ type: "floor", id: f.id }), curFloor === f.id);
  }

  // ---------- ficha de empleado ----------
  const kv = (box, k, v, prov) => { const r = el("div", "row"); r.append(el("span", null, k)); const s = el("span"); if (v == null || v === "") { s.append(el("span", "nd", "sin datos")); } else s.append(document.createTextNode(String(v))); if (prov) s.append(" ", badge(prov)); r.append(s); box.append(r); };
  function renderCard(id) {
    const e = reg.employees.find((x) => x.id === id), box = $("card"), st = states[id] ?? { state: "unknown", provenance: "unknown" };
    box.textContent = ""; const x = el("button", "x", "✕"); x.onclick = closeCard; box.append(x);
    box.append(el("h3", null, e.name), el("div", "nd", `${e.id} · ${e.role}`));
    box.append(el("h4", null, "Estado operativo"));
    const row = el("div", "row"); row.append(el("span", null, "Estado")); const sv = el("span"); const dot = el("i"); dot.style.cssText = `display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;background:${STATE_COLOR[st.state]}`; sv.append(dot, LABEL[st.state] + " ", badge(st.provenance)); row.append(sv); box.append(row);
    if (st.since) kv(box, "Desde", clock.isSim() ? "(reloj simulado)" : hhmmss(st.since), st.provenance);
    if (st.task) kv(box, "Tarea", st.task, st.provenance); if (st.detail) kv(box, "Detalle", st.detail, st.provenance);
    box.append(el("h4", null, "Identidad"));
    kv(box, "División", e.division, "registered"); kv(box, "Departamento", e.dept, "registered"); kv(box, "Reporta a", e.reports, "registered"); kv(box, "Nivel", e.level?.replace(/^Nivel:\s*/, ""), e.level ? "registered" : null);
    kv(box, "Especialización", e.spec, "registered");
    box.append(el("h4", null, "Responsabilidades (registradas)"));
    if (e.responsibilities?.length) { const u = el("ul", "plain"); e.responsibilities.forEach((t) => u.append(el("li", null, t))); box.append(u); } else box.append(el("div", "nd", "sin datos"));
    box.append(el("h4", null, "Skills y herramientas candidatas")); kv(box, "", e.skills, e.skills ? "registered" : null);
    box.append(el("h4", null, "Personalidad")); kv(box, "", e.personality, e.personality ? "registered" : null);
    box.append(el("h4", null, "Proyectos y tareas"));
    kv(box, "Proyectos", e.assignedProjects == null ? null : e.assignedProjects.length ? e.assignedProjects.join(", ") : "ninguno asignado", e.assignedProjects == null ? null : "registered");
    kv(box, "Tareas", e.assignedTasks?.length ? e.assignedTasks.join(", ") : "ninguna asignada", "registered");
    box.append(el("h4", null, "Actividad reciente verificada"));
    const acts = store.st.feed.filter((v) => v.id === id && (v.ev === "assign" || v.ev === "done")).slice(-5).reverse();
    if (!acts.length) box.append(el("div", "nd", "sin actividad registrada")); else acts.forEach((v) => kv(box, hhmmss(v.t), v.ev === "assign" ? `asignado: ${v.task ?? ""}` : `terminó${v.summary ? ": " + v.summary : ""}`, "verified"));
    const mates = new Set(); const sess = store.st.model.byId[id]?.session; if (sess) for (const [k, o] of Object.entries(store.st.model.byId)) if (k !== id && o.session === sess) mates.add(k);
    box.append(el("h4", null, "Colaboraciones")); kv(box, "Misma sesión", mates.size ? [...mates].map((m) => reg.employees.find((q) => q.id === m)?.name ?? m).join(", ") : null, mates.size ? "verified" : null);
    box.append(el("h4", null, "Rendimiento")); box.append(el("div", "nd", "sin datos"));
    box.append(el("h4", null, "Apariencia (persistente)"));
    const cu = el("div", "cust"), cyc = (key, list) => { const b = el("button", null, key); b.onclick = () => { const a = looks[id]; a[key] = list[(list.indexOf(a[key]) + 1) % list.length]; store.st.look = looks; store.persist(); R.rebuild?.(); }; cu.append(b); };
    cyc("body", BODIES); cyc("hat", HATS); cyc("face", FACES); cyc("mark", MARKS); box.append(cu);
    box.hidden = false;
  }
  function openCard(id) { card = id; R.select(id); renderCard(id); renderCrumbs(); }
  function closeCard() { card = null; $("card").hidden = true; R.select(null); renderCrumbs(); }

  // ---------- resumen ----------
  function renderOverview() {
    const box = $("overview"); if (box.hidden) return; box.textContent = "";
    const E = reg.employees, act = E.filter((e) => WORKING.has(states[e.id]?.state)).length, T = reg.tasks, P = reg.projects;
    box.append(el("h3", null, "Resumen"), el("div", "nd", clock.isSim() ? "Estados simulados (reloj simulado)" : "Datos del registro y eventos verificados"));
    kv(box, "Empleados", `${E.length}${reg.meta.countsOk ? "" : " ⚠ no coincide con 128"}`, "registered");
    for (const d of ["HEPHA", "CREW", "ENTERTAINMENT"]) kv(box, "· " + d, `${E.filter((e) => e.division === d).length}${reg.meta.expected?.[d] !== undefined && reg.meta.counts[d] !== reg.meta.expected[d] ? ` (esperado ${reg.meta.expected[d]})` : ""}`, "registered");
    kv(box, "Trabajando ahora", act, clock.isSim() ? "simulated" : "verified");
    kv(box, "Desconocido (sin datos)", E.filter((e) => states[e.id]?.state === "unknown").length, "unknown");
    kv(box, "Proyectos en curso", P.filter((p) => /development|testing|approved/i.test(p.status)).length, "registered");
    kv(box, "Proyectos bloqueados/pausados", P.filter((p) => /paused|blocked/i.test(p.status)).length, "registered");
    kv(box, "Tareas pendientes", T.filter((t) => !/completed|cancelled/i.test(t.status)).length, "registered");
    kv(box, "Tareas bloqueadas", T.filter((t) => /blocked/i.test(t.status)).length, "registered");
    kv(box, "Entregables recientes", T.filter((t) => /completed/i.test(t.status)).length, "registered");
    box.append(el("h4", null, "Alertas"));
    const al = [];
    if (!reg.meta.countsOk) al.push("El registro no coincide con 53/47/28 = 128; no se corrigió.");
    P.filter((p) => /pending/i.test(p.status)).forEach((p) => al.push(`${p.id} pendiente de clasificación`));
    if (B.unseated.length) al.push(`${B.unseated.length} empleado(s) sin sala`);
    if (B.orphanRooms.length) al.push(`Salas sin empleados en el registro: ${B.orphanRooms.join(", ")}`);
    if (store.st.status !== "live") al.push("Sin conexión: datos de la última sincronización");
    if (!al.length) box.append(el("div", "nd", "sin alertas")); else { const u = el("ul", "plain"); al.forEach((t) => u.append(el("li", null, t))); box.append(u); }
    kv(box, "Última sync", store.st.lastOkAt ? hhmmss(store.st.lastOkAt) : null, "verified");
  }
  $("ovbtn").onclick = () => { const b = $("overview"); b.hidden = !b.hidden; prefs.overview = !b.hidden; store.persist(); renderOverview(); };

  // ---------- búsqueda global ----------
  const q = $("q"), res = $("results"); let hits = [], sel = 0;
  const run = () => { hits = search(index, q.value); res.textContent = ""; res.hidden = !hits.length; sel = 0; hits.forEach((h, i) => { const li = el("li", i === 0 ? "on" : ""); li.append(el("em", null, h.type), el("span", null, h.label), el("small", null, h.sub)); li.onmousedown = (ev) => { ev.preventDefault(); pick(h); }; res.append(li); }); };
  function pick(h) { res.hidden = true; q.value = ""; q.blur(); navTo(h.target); }
  function navTo(t) {
    if (t.emp) { jump({ type: "desk", emp: t.emp, room: t.room }); openCard(t.emp); }
    else if (t.room) jump({ type: "room", id: t.room }); else if (t.floor) jump({ type: "floor", id: t.floor });
  }
  q.oninput = run;
  q.onkeydown = (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { sel = (sel + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(1, hits.length); [...res.children].forEach((c, i) => c.classList.toggle("on", i === sel)); e.preventDefault(); } else if (e.key === "Enter" && hits[sel]) pick(hits[sel]); else if (e.key === "Escape") { q.value = ""; res.hidden = true; q.blur(); } e.stopPropagation(); };

  // ---------- reloj ----------
  function syncClockUI() { document.body.classList.toggle("sim", clock.isSim()); $("mode").textContent = clock.isSim() ? "SIMULADO" : "REAL"; $("hourbox").hidden = $("speed").hidden = !clock.isSim(); }
  function toggleSim(on) { clock.setMode(on ?? !clock.isSim() ? "sim" : "real"); if (clock.isSim()) { clock.setHour(+$("hour").value); clock.setSpeed(+$("speed").value); } prefs.sim = clock.isSim(); store.persist(); syncClockUI(); refresh(true); }
  $("mode").onclick = () => toggleSim(); $("hour").oninput = (e) => { clock.setHour(+e.target.value); refresh(true); }; $("speed").onchange = (e) => clock.setSpeed(+e.target.value);

  // ---------- ratón / teclado ----------
  const tip = $("tip"); let down = null;
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => {
    if (down) { const dx = e.movementX, dy = e.movementY; if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 4) { down.moved = true; canvas.classList.add("drag"); R.setDragging(true); } if (down.moved) R.pan(dx, dy); return; }
    const [sx, sy] = pt(e), w = R.toWorld(sx, sy), id = R.empAt(w.x, w.y); R.setHover(id); canvas.classList.toggle("hand", !!id || !!R.roomAt(w.x, w.y));
    if (id) { const em = reg.employees.find((x) => x.id === id), st = states[id]; tip.hidden = false; tip.textContent = `${em.name} · ${em.role} — ${LABEL[st.state]} (${PROV[st.provenance]})`; tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 14 + "px"; } else tip.hidden = true;
  };
  canvas.onpointerup = (e) => {
    const moved = down?.moved; down = null; canvas.classList.remove("drag"); R.setDragging(false); if (moved) return;
    const [sx, sy] = pt(e), w = R.toWorld(sx, sy), id = R.empAt(w.x, w.y), room = R.roomAt(w.x, w.y), cur = nav[nav.length - 1];
    if (id) { const d = B.desk(id); R.poke(id); if (cur.type === "building") jump({ type: "floor", id: floorOf(d.room).id }); openCard(id); return; }
    if (room && room.type !== "elevator") { if (cur.type === "building") go({ type: "floor", id: room.floor }); else if (cur.type === "floor") go({ type: "room", id: room.id }); }
  };
  canvas.onwheel = (e) => { e.preventDefault(); const [sx, sy] = pt(e); R.zoomAt(sx, sy, e.deltaY < 0 ? 1.18 : 1 / 1.18); };
  canvas.ondblclick = (e) => { const [sx, sy] = pt(e), w = R.toWorld(sx, sy), room = R.roomAt(w.x, w.y); if (room && room.type !== "elevator") go({ type: "room", id: room.id }); };
  $("back").onclick = back;
  window.onkeydown = (e) => { if (e.target.closest?.("input,textarea,select,dialog,#manage")) return; if (e.key === "Escape" || e.key === "Backspace") { if (card && e.key === "Escape") closeCard(); else back(); } else if (e.key === "/") { e.preventDefault(); q.focus(); } else if (e.key === "i") $("ovbtn").click(); else if (e.key === "s") toggleSim(); else if (e.key === "g") { const g = $("gallery"); if (g.hidden) openGallery(g, looks[Object.keys(looks)[0]]); else closeGallery(g); } };
  window.onresize = () => { R.resize(); apply(nav[nav.length - 1]); };

  // ---------- leyenda ----------
  const lg = $("legend"); for (const [k, c] of Object.entries(STATE_COLOR)) { const s = el("span"); const i = el("i"); i.style.background = c; s.append(i, LABEL[k]); lg.append(s); }
  lg.append(el("span", null, "● relleno = verificado/registrado · ○ hueco = simulado · ? = sin datos"));

  // ---------- inicio ----------
  if (prefs.overview) { $("overview").hidden = false; }
  const urlSim = new URLSearchParams(location.search).get("sim");
  syncClockUI(); renderRail(); renderCrumbs(); apply(nav[0]);
  if (urlSim === "1" || (prefs.sim && urlSim !== "0")) toggleSim(true);
  renderOverview();
  // API de inspección (lectura) para pruebas y depuración
  initManage({ navigate: (id) => navTo({ room: B.desk(id)?.room, emp: id }) });
  window.__office = { nav: () => structuredClone(nav), go: jump, back, search: (s) => search(index, s), openCard, closeCard, cardOpen: () => card, states: () => states, stats: R.stats, building: () => B, reg: () => reg, looks: () => looks, store, clock, toggleSim, renderer: () => R, mkRenderer, rooms: () => B.rooms.map((r) => r.id), floors: () => B.floors.map((f) => f.id), screenOf: (id) => R.screenOf(id), refresh };
  window.__officeReady = true;
}
function fatal(msg) { const f = $("fatal"); f.hidden = false; f.textContent = msg; }
boot().catch((e) => fatal(String(e.stack ?? e)));
