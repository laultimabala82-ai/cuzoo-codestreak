// Búsqueda global: empleados, proyectos, tareas, departamentos, divisiones, salas, skills y actividad. Sin DOM.
import { norm } from "./building.js";

export function buildIndex({ registry, building, events = [] }) {
  const docs = [], add = (d) => docs.push({ ...d, hay: norm(d.text) });
  for (const e of registry.employees) {
    const d = building.desk(e.id);
    add({ type: "employee", id: e.id, label: e.name, sub: `${e.id} · ${e.role}`, text: `${e.name} ${e.id} ${e.role} ${e.dept} ${e.division} ${e.spec ?? ""}`, target: { room: d?.room, emp: e.id } });
    for (const sk of (e.skills ?? "").split(/[:;.,]/).map((x) => x.trim()).filter((x) => x.length > 3 && x.length < 60))
      add({ type: "skill", id: e.id, label: sk, sub: `skill (registrada) · ${e.name}`, text: sk, target: { room: d?.room, emp: e.id } });
  }
  for (const r of building.rooms) if (r.type !== "elevator") add({ type: r.type === "dept" ? "department" : "room", id: r.id, label: r.name, sub: r.dept ? `${r.division} · ${r.dept}` : "sala", text: `${r.name} ${r.dept ?? ""} ${r.division ?? ""}`, target: { room: r.id } });
  for (const f of building.floors) if (f.division) add({ type: "division", id: f.division, label: f.division, sub: `división · planta ${f.name}`, text: `${f.division} division`, target: { floor: f.id } });
  const home = (div) => building.rooms.find((r) => r.id.endsWith("meet") && r.division === div)?.id ?? "corp-admin";
  for (const p of registry.projects) add({ type: "project", id: p.id, label: `${p.id} ${p.name}`, sub: `proyecto · ${p.status}`, text: `${p.id} ${p.name} ${p.division} ${p.status}`, target: { room: home(p.division.toUpperCase()) } });
  for (const t of registry.tasks) add({ type: "task", id: t.id, label: `${t.id} ${t.title}`, sub: `tarea · ${t.status}`, text: `${t.id} ${t.title} ${t.owner} ${t.status}`, target: { room: "operations" } });
  for (const ev of events) if (ev.ev === "assign" || ev.ev === "done") {
    const emp = registry.employees.find((e) => e.id === ev.id);
    if (emp) add({ type: "activity", id: `${ev.id}#${ev.n ?? ev.t}`, label: ev.task ?? ev.summary ?? ev.ev, sub: `actividad verificada · ${emp.name}`, text: `${ev.task ?? ""} ${ev.summary ?? ""} ${emp.name}`, target: { room: building.desk(emp.id)?.room, emp: emp.id } });
  }
  return docs;
}

const RANK = { employee: 0, department: 1, division: 1, room: 2, project: 3, task: 3, skill: 4, activity: 5 };
export function search(index, q, limit = 30) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  return index.map((d) => {
    if (!toks.every((t) => d.hay.includes(t))) return null;
    const label = norm(d.label), exact = toks.every((t) => label.includes(t)) ? 0 : 1, start = label.startsWith(toks[0]) ? 0 : 1;
    return { d, k: [exact, start, RANK[d.type], d.label.length] };
  }).filter(Boolean).sort((a, b) => { for (let i = 0; i < 4; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; })
    .slice(0, limit).map(({ d }) => ({ type: d.type, id: d.id, label: d.label, sub: d.sub, target: d.target }));
}
