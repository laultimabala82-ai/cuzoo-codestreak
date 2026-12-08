/* Paquete E: cada beat world se resuelve con su solutionCode (llega a la meta y recoge todas las gemas)
   y ninguno se resuelve con código vacío. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('world: cada nivel se resuelve con solutionCode y ninguno con código vacío', { timeout: 120000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(async () => {
      const out = { fails: [], n: 0 };
      const solved = (def, res) => res.ok && res.reachedGoal && res.steps.length > 0 && res.steps[res.steps.length - 1].collected === def.gems.length;
      const worlds = Object.values(ACTIVITIES).filter((a) => a.type === 'world' && /^n7-world-/.test(a.id));
      for (const a of worlds) {
        out.n++;
        if (typeof a.solutionCode !== 'string' || !a.solutionCode.trim()) { out.fails.push(a.id + ': sin solutionCode'); continue; }
        if (a.solution !== a.solutionCode) out.fails.push(a.id + ': solution y solutionCode difieren');
        if (!a.hints || a.hints.length !== 3) out.fails.push(a.id + ': 3 hints');
        if (a.def.start.x === a.def.goal.x && a.def.start.y === a.def.goal.y) out.fails.push(a.id + ': salida = meta');
        const s = await simulateWorld(a.def, a.solutionCode);
        if (!solved(a.def, s)) out.fails.push(a.id + ': solutionCode no resuelve (' + (s.error || 'ok=' + s.ok + ' meta=' + s.reachedGoal) + ')');
        if (s.steps.length > a.def.maxSteps) out.fails.push(a.id + ': pasos > maxSteps');
        if (a.def.maxSteps < 3 * s.steps.length) out.fails.push(a.id + ': maxSteps poco generoso (' + a.def.maxSteps + ' vs ' + s.steps.length + ')');
        const e = await simulateWorld(a.def, '');
        if (solved(a.def, e)) out.fails.push(a.id + ': el código vacío lo resuelve');
        const st = await simulateWorld(a.def, a.starter);
        if (solved(a.def, st)) out.fails.push(a.id + ': el starter lo resuelve');
      }
      return out;
    });
    assert.deepStrictEqual(r.fails, []);
    assert.ok(r.n >= 14, 'al menos 14 niveles world: ' + r.n);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('world: rampa gradual de api y pista world registrada', async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      if (!TRACKS.world || TRACKS.world.name !== 'Mundo vivo') out.push('pista world');
      if (!TRACKS.lab || TRACKS.lab.name !== 'Laboratorio') out.push('pista lab');
      const ls = LEVELS.filter((l) => l.track === 'world' && !l.boss);
      const apis = ls.map((l) => {
        const set = new Set();
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'world').forEach((s) => ACTIVITIES[s.ref].def.api.forEach((x) => set.add(x)));
        return set;
      }).filter((s) => s.size);
      if (apis[0].size !== 1 || !apis[0].has('avanzar')) out.push('el primer nivel solo debe tener avanzar()');
      if (!apis.some((s) => !s.has('hay_pared'))) out.push('hay_pared debe aparecer más tarde');
      const kinds = ['for', 'while', 'if (', 'function'];
      kinds.forEach((k) => { if (!Object.values(ACTIVITIES).some((a) => a.type === 'world' && a.solutionCode.indexOf(k) >= 0)) out.push('ninguna solución usa ' + k); });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});
