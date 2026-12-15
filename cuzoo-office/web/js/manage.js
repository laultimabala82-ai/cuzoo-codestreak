// Paneles de gestión de CUZOO: bandeja, tablero, proyectos, clientes, finanzas, objetivos, riesgos, reuniones,
// decisiones, reportes y ajustes. Todo se lee y escribe en el núcleo (/api/state y POST /api/*); aquí no se guarda nada.
// Los formularios se generan desde el esquema del servidor: añadir un campo o una entidad no toca este archivo.
const $ = (id) => document.getElementById(id);
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v;
    else if (k === "value") e.value = v ?? ""; else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(2).filter((x) => x != null && x !== false));
  return e;
};
export async function api(path, body) {
  const r = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json", "X-CUZOO": "1" }, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `error ${r.status}`);
  return d;
}

const TABS = [["inbox", "Bandeja"], ["board", "Tablero"], ["project", "Proyectos"], ["client", "Clientes"], ["finance", "Finanzas"], ["goal", "Objetivos"],
  ["risk", "Riesgos"], ["meeting", "Reuniones"], ["decision", "Decisiones"], ["report", "Reportes"], ["settings", "Ajustes"]];
const COLS = ["proposed", "backlog", "ready", "running", "review", "done", "blocked"];
const STATUS = { proposed: "Propuestas", backlog: "Pendientes", ready: "Listas", running: "En ejecución", review: "En revisión", done: "Terminadas", blocked: "Bloqueadas", cancelled: "Canceladas",
  pending: "Pendiente", approved: "Aprobada", rejected: "Rechazada" };
const SETTINGS = { autopilot: "Piloto automático (la cola ejecuta sola las tareas listas)", max_parallel: "Agentes en paralelo (1–8)", daily_budget_usd: "Límite de gasto diario en USD (0 = sin límite)",
  max_attempts: "Intentos por tarea antes de bloquearla", task_timeout_min: "Minutos máximos por ejecución", model: "Modelo (vacío = el predeterminado)", allowed_tools: "Herramientas permitidas a los agentes" };

let S = null, tab = "inbox", sig = "", filter = "", days = 7, rep = null, panel, body, dlg, onNavigate = () => {};
const emp = (id) => S.employees.find((e) => e.id === id);
const item = (id) => Object.values(S.items).flat().find((i) => i.id === id);
function label(id) {
  if (!id) return "—";
  const e = emp(id); if (e) return `${e.name} (${id})`;
  const i = item(id); return i ? `${id} ${i[S.schema[i.kind].title] ?? ""}` : id;
}
const show = (f, v) => v == null || v === "" || (Array.isArray(v) && !v.length) ? "—" : f?.ref ? label(v) : f?.refs ? v.map(label).join(", ") : f?.bool ? (v ? "sí" : "no") : STATUS[v] ?? String(v);
const fail = (e) => { const t = $("mgerr"); t.textContent = e.message ?? String(e); t.hidden = false; setTimeout(() => { t.hidden = true; }, 6000); };
const act = (fn) => async (...a) => { try { await fn(...a); await load(true); } catch (e) { fail(e); } };

// ---------- formulario genérico ----------
function field(kind, k, f, v) {
  const id = `f_${k}`;
  let inp;
  if (f.enum) inp = h("select", { id }, f.req || f.default ? null : h("option", { value: "", text: "—" }), f.enum.map((o) => h("option", { value: o, text: STATUS[o] ?? o })));
  else if (f.ref === "employee" || f.refs === "employee") {
    inp = h("select", { id, multiple: !!f.refs, size: f.refs ? 6 : null }, f.refs ? null : h("option", { value: "", text: "—" }),
      ["HEPHA", "CREW", "ENTERTAINMENT"].map((d) => h("optgroup", { label: d }, S.employees.filter((e) => e.division === d).map((e) => h("option", { value: e.id, text: `${e.id} · ${e.name} · ${e.role}` })))));
  } else if (f.ref || f.refs) inp = h("select", { id, multiple: !!f.refs, size: f.refs ? 5 : null }, f.refs ? null : h("option", { value: "", text: "—" }),
    S.items[f.ref ?? f.refs].map((i) => h("option", { value: i.id, text: label(i.id) })));
  else if (f.long) inp = h("textarea", { id, rows: 3 });
  else inp = h("input", { id, type: f.bool ? "checkbox" : f.num ? "number" : f.date ? "date" : f.datetime ? "datetime-local" : "text", step: f.num ? "any" : null });
  if (f.refs) for (const o of inp.options) o.selected = (v ?? []).includes(o.value);
  else if (f.bool) inp.checked = !!v; else inp.value = v ?? f.default ?? "";
  inp.dataset.k = k;
  return h("label", { class: f.long || f.refs ? "wide" : "" }, h("span", { text: (f.label ?? k) + (f.req ? " *" : "") }), inp);
}
function openForm(kind, it = null, preset = {}) {
  const sc = S.schema[kind], data = it ?? preset;
  const form = h("form", { method: "dialog", class: "mgform" });
  const read = () => Object.fromEntries([...form.querySelectorAll("[data-k]")].map((i) => [i.dataset.k, i.multiple ? [...i.selectedOptions].map((o) => o.value) : i.type === "checkbox" ? i.checked : i.value]));
  const close = () => { dlg.close(); render(true); };
  const run = it && kind === "task" && S.running[it.id];
  form.append(h("h3", { text: it ? `${it.id} · ${sc.label}` : `Nuevo · ${sc.label}` }),
    h("div", { class: "grid" }, Object.entries(sc.fields).filter(([, f]) => !f.ro).map(([k, f]) => field(kind, k, f, data[k]))),
    it ? Object.entries(sc.fields).filter(([k, f]) => f.ro && f.label && it[k]).map(([k, f]) => h("div", { class: "ro" }, h("span", { text: f.label }), h("pre", { text: String(it[k]) }))) : null,
    h("p", { id: "ferr", class: "err", hidden: true }),
    h("div", { class: "row" },
      h("button", { type: "submit", class: "pri", text: "Guardar" }), h("button", { type: "button", text: "Cancelar", onclick: close }),
      it && kind === "task" && !run && !["done", "cancelled"].includes(it.status) ? h("button", { type: "button", text: "▶ Ejecutar ahora", title: "Lanza al responsable como agente real de Claude (gasta tokens)", onclick: act(async () => { await api("/api/run", { id: it.id }); dlg.close(); }) }) : null,
      run ? h("button", { type: "button", text: "■ Detener", onclick: act(async () => { await api("/api/stop", { id: it.id }); dlg.close(); }) }) : null,
      it && kind === "project" ? h("button", { type: "button", text: "✦ Planificar con el responsable", title: "El responsable propone las tareas; tú apruebas el plan", onclick: act(async () => { await api("/api/plan", { id: it.id }); dlg.close(); tab = "board"; }) }) : null,
      it && !sc.system ? h("button", { type: "button", class: "danger", text: "Borrar", onclick: act(async () => { if (confirm(`¿Borrar ${it.id}?`)) { await api("/api/delete", { id: it.id }); dlg.close(); } }) }) : null));
  form.onsubmit = async (e) => {
    e.preventDefault();
    try { await (it ? api("/api/update", { id: it.id, patch: read() }) : api("/api/create", { kind, data: read() })); dlg.close(); await load(true); }
    catch (err) { const p = form.querySelector("#ferr"); p.textContent = err.message; p.hidden = false; }
  };
  dlg.replaceChildren(form); dlg.showModal();
}

// ---------- vistas ----------
function listView(kind) {
  const sc = S.schema[kind], rows = S.items[kind];
  const out = [h("div", { class: "row" }, h("h2", { text: sc.label }), h("button", { class: "pri", text: "+ Nuevo", onclick: () => openForm(kind) }), csv(kind))];
  if (kind === "finance") {
    const tot = {}; for (const f of rows) { const t = (tot[f.currency || "USD"] ??= { i: 0, g: 0 }); t[f.flow === "Ingreso" ? "i" : "g"] += f.amount || 0; }
    out.push(h("div", { class: "stats" }, Object.entries(tot).flatMap(([c, t]) => [stat("Ingresos " + c, t.i.toFixed(2)), stat("Gastos " + c, t.g.toFixed(2)), stat("Resultado " + c, (t.i - t.g).toFixed(2))])));
  }
  if (!rows.length) return [...out, h("p", { class: "mu", text: "Sin registros. Aquí solo aparece lo que se registra de verdad." })];
  out.push(h("table", {}, h("thead", {}, h("tr", {}, h("th", { text: "ID" }), sc.cols.map((c) => h("th", { text: sc.fields[c].label ?? c })))),
    h("tbody", {}, [...rows].reverse().map((r) => h("tr", { onclick: () => openForm(kind, r) }, h("td", { text: r.id }), sc.cols.map((c) => h("td", { text: show(sc.fields[c], r[c]) })))))));
  if (kind === "goal") out.push(rows.filter((g) => g.target).map((g) => h("div", { class: "bar", title: g.title }, h("i", { style: `width:${Math.max(0, Math.min(100, 100 * (g.current || 0) / g.target))}%` }), h("span", { text: `${g.title}: ${g.current || 0} / ${g.target} ${g.unit || ""}` }))));
  return out;
}
const csv = (kind) => h("a", { class: "csv", href: `/api/export?kind=${kind}`, download: `cuzoo-${kind}.csv`, text: "Exportar CSV" });
const stat = (k, v) => h("div", { class: "stat" }, h("b", { text: String(v) }), h("span", { text: k }));
function board() {
  const tasks = S.items.task.filter((t) => !filter || t.project === filter), by = Object.fromEntries(S.items.task.map((t) => [t.id, t]));
  const card = (t) => {
    const wait = t.status === "ready" && (t.deps ?? []).some((d) => by[d]?.status !== "done"), lock = t.needs_approval && !t.approved, run = S.running[t.id];
    return h("div", { class: "tk p" + ["Baja", "Media", "Alta", "Crítica"].indexOf(t.priority), draggable: true, "data-id": t.id, ondragstart: (e) => e.dataTransfer.setData("text", t.id), onclick: () => openForm("task", t) },
      h("b", { text: t.id }), h("span", { text: " " + t.title }),
      h("small", { text: `${t.project} · ${t.owner ? emp(t.owner)?.name ?? t.owner : "sin responsable"}${t.type === "plan" ? " · plan" : ""}` }),
      run ? h("em", { class: "run", text: `▶ ${run.phase === "review" ? "revisa" : "trabaja"} ${emp(run.emp)?.name ?? run.emp}` }) : null,
      wait ? h("em", { text: "⏳ espera dependencias" }) : null, lock ? h("em", { text: "🔒 requiere aprobación" }) : null,
      t.status === "blocked" && t.blocked_reason ? h("em", { class: "bad", text: t.blocked_reason }) : null,
      t.owner ? h("a", { href: "#", text: "ver en la oficina", onclick: (e) => { e.stopPropagation(); e.preventDefault(); toggle(false); onNavigate(t.owner); } }) : null);
  };
  return [h("div", { class: "row" }, h("h2", { text: "Tablero" }),
    h("select", { "aria-label": "Proyecto", onchange: (e) => { filter = e.target.value; render(true); } }, h("option", { value: "", text: "Todos los proyectos" }), S.items.project.map((p) => h("option", { value: p.id, text: label(p.id), selected: p.id === filter }))),
    h("button", { class: "pri", text: "+ Tarea", onclick: () => openForm("task", null, filter ? { project: filter } : {}) }),
    csv("task"), h("span", { class: "mu", text: "Arrastra una tarjeta para cambiar su estado." })),
  h("div", { class: "board" }, COLS.map((c) => h("section", { ondragover: (e) => e.preventDefault(), ondrop: act(async (e) => { e.preventDefault(); const id = e.dataTransfer.getData("text"); if (id && by[id]?.status !== c) await api("/api/update", { id, patch: { status: c } }); }) },
    h("h4", { text: `${STATUS[c]} · ${tasks.filter((t) => t.status === c).length}` }), tasks.filter((t) => t.status === c).map(card))))];
}
function inbox() {
  const s = S.settings, pend = S.items.approval.filter((a) => a.status === "pending"), running = Object.keys(S.running).length;
  return [h("div", { class: "pilot" + (s.autopilot ? " on" : "") },
    h("button", { class: "pri", id: "pilotbtn", text: s.autopilot ? "⏸ Pausar piloto automático" : "▶ Encender piloto automático", onclick: act(() => api("/api/settings", { patch: { autopilot: !s.autopilot } })) }),
    h("span", { text: s.autopilot ? "La cola ejecuta sola las tareas listas, con sus dependencias y aprobaciones." : "Piloto apagado: nada se ejecuta solo. Puedes lanzar tareas una a una con «Ejecutar ahora»." }),
    h("div", { class: "stats" }, stat("en ejecución", running), stat("en cola", S.runnable.length), stat(`gastado hoy de ${s.daily_budget_usd || "∞"} USD`, S.spentToday.toFixed(2)))),
  S.queueProblem ? h("div", { class: "al bad", text: S.queueProblem }) : null,
  h("h2", { text: `Aprobaciones pendientes · ${pend.length}` }),
  pend.length ? pend.map((a) => { const note = h("input", { placeholder: "Nota (opcional)", "aria-label": "Nota" }); return h("div", { class: "apr" }, h("b", { text: `${a.id} · ${a.title}` }), a.detail ? h("pre", { text: a.detail }) : null,
    h("div", { class: "row" }, note, h("button", { class: "pri", text: "Aprobar", onclick: act(() => api("/api/decide", { id: a.id, approve: true, note: note.value })) }), h("button", { class: "danger", text: "Rechazar", onclick: act(() => api("/api/decide", { id: a.id, approve: false, note: note.value })) }))); })
    : h("p", { class: "mu", text: "Nada espera tu decisión." }),
  h("h2", { text: `Alertas · ${S.alerts.filter((a) => a.level !== "action").length}` }),
  S.alerts.filter((a) => a.level !== "action").map((a) => h("div", { class: "al " + a.level, text: a.text, onclick: () => { const i = item(a.id); if (i) openForm(i.kind, i); else if (a.id === "settings") { tab = "settings"; render(true); } } })),
  S.alerts.some((a) => a.level !== "action") ? null : h("p", { class: "mu", text: "Sin alertas." })];
}
function report() {
  if (!rep) return [h("p", { class: "mu", text: "Cargando…" })];
  const dur = (ms) => ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60000)} min`;
  return [h("div", { class: "row" }, h("h2", { text: "Reporte" }), h("select", { "aria-label": "Periodo", onchange: (e) => { days = +e.target.value; rep = null; loadReport(); } }, [[1, "Hoy"], [7, "7 días"], [30, "30 días"], [365, "Un año"]].map(([d, t]) => h("option", { value: d, text: t, selected: d === days }))),
    h("span", { class: "mu", text: "Derivado solo de registros reales. Sin registros, los totales son cero." })),
  h("div", { class: "stats" }, COLS.map((c) => stat(STATUS[c], rep.tasks[c])), stat("ejecuciones", rep.runs.count), stat("ejecuciones correctas", rep.runs.ok), stat("coste USD", rep.runs.cost.toFixed(2)),
    Object.entries(rep.finance).flatMap(([c, m]) => [stat("ingresos " + c, m.income.toFixed(2)), stat("gastos " + c, m.expense.toFixed(2))])),
  h("h3", { text: `Terminadas en el periodo · ${rep.done.length}` }), rep.done.map((t) => h("div", { class: "al", text: `${t.id} ${t.title} — ${label(t.owner)}` })),
  h("h3", { text: `Bloqueadas · ${rep.blocked.length}` }), rep.blocked.map((t) => h("div", { class: "al bad", text: `${t.id} ${t.title} — ${t.reason ?? "sin motivo"}` })),
  h("h3", { text: "Rendimiento por empleado (histórico)" }),
  Object.keys(rep.employees).length ? h("table", {}, h("thead", {}, h("tr", {}, ["Empleado", "Terminadas", "Abiertas", "Ejecuciones", "Correctas", "Revisiones", "Tiempo", "Coste USD"].map((t) => h("th", { text: t })))),
    h("tbody", {}, Object.entries(rep.employees).map(([id, e]) => h("tr", { onclick: () => { toggle(false); onNavigate(id); } }, [label(id), e.done ?? 0, e.open ?? 0, e.runs, e.runs ? `${Math.round(100 * e.ok / e.runs)} %` : "—", e.reviews, e.ms ? dur(e.ms) : "—", e.cost.toFixed(2)].map((v) => h("td", { text: String(v) }))))))
    : h("p", { class: "mu", text: "Sin datos: ningún empleado tiene tareas ni ejecuciones registradas." }),
  h("h3", { text: "Historial de cambios" }),
  rep.audit.length ? h("table", {}, h("tbody", {}, rep.audit.map((a) => h("tr", {}, [new Date(a.t).toLocaleString(), a.actor, a.action, a.id, a.diff.slice(0, 140)].map((v) => h("td", { text: v })))))) : h("p", { class: "mu", text: "Sin cambios en el periodo." })];
}
function settingsView() {
  const s = S.settings, form = h("form", { class: "mgform" });
  form.append(h("h2", { text: "Ajustes de la cola" }), h("div", { class: "grid" }, Object.entries(SETTINGS).map(([k, t]) => h("label", { class: "wide" }, h("span", { text: t }),
    typeof s[k] === "boolean" ? h("input", { type: "checkbox", "data-k": k, checked: s[k] }) : h("input", { type: typeof s[k] === "number" ? "number" : "text", step: "any", "data-k": k, value: s[k] })))),
  h("button", { class: "pri", type: "submit", text: "Guardar ajustes" }),
  h("p", { class: "mu", text: "Los agentes se ejecutan en tu equipo con tu sesión de Claude Code y consumen tu plan. El límite diario evita que la cola inicie tareas nuevas al alcanzarlo." }));
  form.onsubmit = act(async (e) => { e.preventDefault(); await api("/api/settings", { patch: Object.fromEntries([...form.querySelectorAll("[data-k]")].map((i) => [i.dataset.k, i.type === "checkbox" ? i.checked : i.value])) }); });
  return [form];
}

// ---------- ciclo ----------
function render(force = false) {
  if (!S || panel.hidden) return;
  const typing = body.contains(document.activeElement) && document.activeElement.matches("input,textarea,select");
  if (!force && (dlg.open || typing)) return; // no pisar lo que el CEO está escribiendo
  const pend = S.items.approval.filter((a) => a.status === "pending").length;
  $("mgtabs").replaceChildren(...TABS.map(([k, t]) => h("button", { class: k === tab ? "on" : "", "data-tab": k, text: k === "inbox" && pend ? `${t} (${pend})` : t, onclick: () => { tab = k; if (k === "report") { rep = null; loadReport(); } render(true); } })));
  const top = body.scrollTop;
  body.replaceChildren(...(tab === "inbox" ? inbox() : tab === "board" ? board() : tab === "report" ? report() : tab === "settings" ? settingsView() : listView(tab)).flat(3).filter(Boolean));
  body.scrollTop = top;
}
async function loadReport() { try { rep = await api(`/api/report?days=${days}`); render(); } catch (e) { fail(e); } }
async function load(force = false) {
  const d = await api("/api/state");
  const n = d.items.approval.filter((a) => a.status === "pending").length + d.alerts.filter((a) => a.level === "bad").length;
  const btn = $("mgbtn"); btn.textContent = n ? `Gestión (${n})` : "Gestión"; btn.classList.toggle("alert", n > 0);
  const s2 = JSON.stringify([d.items, d.settings, d.alerts, d.running, d.spentToday, d.queueProblem]);
  S = d; if (s2 === sig && !force) return; sig = s2;
  if (tab === "report" && !panel.hidden) loadReport();
  render(force);
}
export function toggle(on = panel.hidden) { panel.hidden = !on; if (on) load(true).catch(fail); }

export function initManage({ navigate } = {}) {
  onNavigate = navigate ?? onNavigate;
  panel = h("section", { id: "manage", hidden: true, "aria-label": "Gestión de CUZOO" }, h("nav", { id: "mgtabs" }), h("button", { id: "mgclose", text: "✕", title: "Cerrar (Esc)", onclick: () => toggle(false) }), h("p", { id: "mgerr", class: "err", hidden: true }), body = h("div", { id: "mgbody" }));
  dlg = h("dialog", { id: "mgdlg" });
  document.body.append(panel, dlg);
  $("mgbtn").onclick = () => toggle();
  window.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select,dialog")) return;
    if (e.key === "m") toggle(); else if (e.key === "Escape" && !panel.hidden) { toggle(false); e.stopImmediatePropagation(); }
  }, true);
  const loop = async () => { try { await load(); } catch { /* el indicador de sincronización de la Office ya avisa */ } setTimeout(loop, panel.hidden ? 8000 : 2000); };
  loop();
  window.__manage = { open: (t) => { if (t) tab = t; toggle(true); }, state: () => S, load: () => load(true) };
}
