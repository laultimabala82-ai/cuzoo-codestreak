// Edificio dirigido por datos: lee building.json + registro y calcula la geometría. Sin DOM.
// Añadir una sala = añadir una entrada a building.json; este motor no cambia.
export const DESK = { w: 42, h: 38 }, PAD = 10, HEAD = 16, SLAB = 6, MAXCOLS = 5, SKY = 40, GROUND = 24;

export const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Reglas de mesa: cada empleado recibe hasta 2 objetos según cargo/especialización. Determinista. */
export function propsFor(emp, rules) {
  const text = norm(`${emp.role} ${emp.spec} ${emp.dept}`), out = [];
  for (const r of rules) if (r.match.some((w) => text.includes(norm(w))) && !out.includes(r.prop)) out.push(r.prop);
  return out.slice(0, 2).concat(out.length < 2 ? ["mug"] : []).slice(0, 2);
}

export function layout(def, registry, seats = {}) {
  const emps = registry.employees, placed = new Set(), floors = [];
  const byRoom = (r) => emps.filter((e) => e.division === r.division && e.dept === r.dept);
  let y = SKY;
  let width = 0;
  for (const f of def.floors) {
    const rooms = f.rooms.map((r) => {
      const list = r.type === "dept" ? byRoom(r) : [];
      const cols = Math.max(1, Math.min(MAXCOLS, list.length)), rows = Math.max(1, Math.ceil(list.length / MAXCOLS));
      const decor = [...(def.roomTypes[r.type]?.decor ?? []), ...(r.decor ?? [])];
      const extra = 22 * Math.min(2, decor.filter((d) => d !== "window").length); // hueco para muebles al fondo de la sala
      return { ...r, theme: f.theme, floor: f.id, list, cols, rows, decor, w: r.w ?? Math.max(96, cols * DESK.w + 2 * PAD + extra), unlinked: r.type === "dept" && list.length === 0 };
    });
    const h = Math.max(120, ...rooms.map((r) => HEAD + r.rows * DESK.h + 2 * PAD + 14));
    let x = 0;
    for (const r of rooms) {
      r.x = x; r.y = y; r.h = h; x += r.w;
      r.desks = r.list.map((e, i) => {
        // el asiento persistido manda; los nuevos empleados ocupan el primer hueco libre
        const idx = seats[e.id]?.room === r.id && seats[e.id].i < r.cols * r.rows ? seats[e.id].i : null;
        return { e, i: idx ?? i };
      });
      const used = new Set(), fixed = r.desks.filter((d) => d.i !== null);
      r.desks.forEach((d) => { if (!used.has(d.i)) used.add(d.i); else d.i = null; });
      let next = 0;
      for (const d of r.desks) { if (d.i === null || r.desks.some((o) => o !== d && o.i === d.i && o.e.id < d.e.id)) { while (used.has(next)) next++; d.i = next; used.add(next); } }
      for (const d of r.desks) {
        const c = d.i % r.cols, row = Math.floor(d.i / r.cols);
        d.x = r.x + PAD + c * DESK.w; d.y = r.y + HEAD + PAD + row * DESK.h; d.room = r.id; d.id = d.e.id; d.props = propsFor(d.e, def.deskProps);
        placed.add(d.e.id);
      }
    }
    width = Math.max(width, x);
    floors.push({ id: f.id, name: f.name, theme: f.theme, division: f.division ?? null, x: 0, y, w: x, h, rooms });
    y += h + SLAB;
  }
  const all = floors.flatMap((f) => f.rooms);
  return {
    floors, rooms: all, width, height: y + GROUND, sky: SKY,
    room: (id) => all.find((r) => r.id === id),
    desk: (id) => all.flatMap((r) => r.desks ?? []).find((d) => d.id === id),
    unseated: emps.filter((e) => !placed.has(e.id)),             // empleados sin sala: se marcan, no se inventa sala
    orphanRooms: all.filter((r) => r.unlinked).map((r) => r.id), // salas de departamento sin empleados en el registro
    extraDuplicates: emps.length - new Set(emps.map((e) => e.id)).size,
  };
}

export function validateDef(def) {
  const errs = [], ids = new Set();
  for (const f of def.floors ?? []) for (const r of f.rooms) {
    if (!r.id || ids.has(r.id)) errs.push(`id de sala repetido o ausente: ${r.id}`);
    ids.add(r.id);
    if (!def.roomTypes[r.type]) errs.push(`tipo desconocido ${r.type} en ${r.id}`);
    if (r.type === "dept" && !(r.division && r.dept)) errs.push(`sala dept sin division/dept: ${r.id}`);
  }
  return errs;
}
