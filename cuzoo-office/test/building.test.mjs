import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layout, validateDef } from "../web/js/building.js";
const def = JSON.parse(readFileSync(new URL("../web/data/building.json", import.meta.url)));
const roster = JSON.parse(readFileSync(new URL("../../cuzoo/data/roster.json", import.meta.url)));
const reg = { employees: roster.map((e) => ({ ...e })) };

test("definición válida y cubre a los 128 empleados", () => {
  assert.deepEqual(validateDef(def), []);
  const b = layout(def, reg);
  assert.equal(b.unseated.length, 0);
  assert.deepEqual(b.orphanRooms, []);
  const seated = b.rooms.flatMap((r) => r.desks ?? []);
  assert.equal(seated.length, 128);
  assert.equal(new Set(seated.map((d) => `${d.room}:${d.i}`)).size, 128, "sin mesas duplicadas");
});
test("añadir una sala solo requiere datos", () => {
  const d2 = structuredClone(def);
  d2.floors[4].rooms.push({ id: "nueva", type: "meeting", name: "Nueva", w: 100 });
  const b = layout(d2, reg);
  assert.ok(b.room("nueva") && b.room("nueva").w === 100);
});
test("los asientos persistidos se respetan y no chocan", () => {
  const b0 = layout(def, reg), d = b0.desk("HP-014");
  const b1 = layout(def, reg, { "HP-014": { room: d.room, i: 7 } });
  assert.equal(b1.desk("HP-014").i, 7);
  assert.equal(new Set(b1.rooms.flatMap((r) => r.desks ?? []).map((x) => `${x.room}:${x.i}`)).size, 128);
});
test("un departamento sin sala deja empleados sin asiento (se marca, no se inventa)", () => {
  const d2 = structuredClone(def); d2.floors[1].rooms = d2.floors[1].rooms.filter((r) => r.id !== "ent-art");
  assert.equal(layout(d2, reg).unseated.length, 6);
});
