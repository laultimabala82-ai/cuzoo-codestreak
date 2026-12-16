/* Ronda 4 del simulador: progreso visible al empezar (Aventurero + crédito parcial de CQR en cero) y menos fricción hasta CQR 100. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');
const T = { timeout: 60000 };

test('Aventurero: se llena desde el primer reto, da recompensas una sola vez y se oculta al llegar a 100', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    const r0 = await p.evaluate(() => ({ hidden: document.getElementById('advMeter').hidden, m: advMeter() }));
    assert.deepStrictEqual(r0, { hidden: false, m: 0 }, 'a quien empieza se le muestra el medidor vacío');
    const r = await p.evaluate(() => {
      const feed = (l) => l.steps.forEach((st) => { const id = st.ref || st.id; const a = ACTIVITIES[id]; cqrFromBeat(a ? Object.assign({}, a) : { type: 'q', q: QBY_ID[id], id, track: 'cero' }, true, false); });
      const lv = ceroCoreLevels(); const out = { first: 0, gems1: 0, shown: null };
      feed(lv[0]); out.first = advMeter(); out.shown = document.getElementById('advMeter').getAttribute('aria-valuenow') || document.querySelector('#advMeter [role=progressbar]').getAttribute('aria-valuenow');
      lv.forEach(feed); out.gems1 = state.gems; out.m = advMeter(); out.rew = Object.keys(state.adv.rew).length;
      lv.forEach(feed); out.gems2 = state.gems; out.hidden = document.getElementById('advMeter').hidden;
      return out;
    });
    assert.ok(r.first > 0 && r.first < 25, 'un solo nivel ya mueve el medidor: ' + r.first);
    assert.strictEqual(+r.shown, r.first);
    assert.strictEqual(r.m, 100); assert.strictEqual(r.rew, 4);
    assert.strictEqual(r.gems1, 45, '5+5+10+25 gemas');
    assert.strictEqual(r.gems2, r.gems1, 'repetir no repite recompensas');
    assert.ok(r.hidden, 'a 100 el medidor se oculta');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('cero: crédito parcial de CQR con techo 0.35, solo aciertos, sin inflar repitiendo', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const beat = (id) => { const a = ACTIVITIES[id]; return a ? Object.assign({}, a) : { type: 'q', q: QBY_ID[id], id, track: 'cero' }; };
      const lv = LEVELS.filter((l) => l.id === 'cz-var')[0], ids = lv.steps.map((s) => s.ref || s.id);
      const c0 = computeCQRPrecise();
      ids.forEach((id) => cqrFromBeat(beat(id), false, false));
      const afterFail = computeCQRPrecise();
      ids.forEach((id) => cqrFromBeat(beat(id), true, false));
      const c1 = computeCQRPrecise();
      for (let k = 0; k < 60; k++) ids.forEach((id) => cqrFromBeat(beat(id), true, false));
      const e = state.concepts['core.variables'];
      // evidencia real posterior supera el techo
      for (let k = 0; k < 30; k++) recordEvidence('core.variables', 'prod', true, 600);
      return { c0, afterFail, c1, rec: e.rec, prod: e.prod, c2: computeCQRPrecise(), other: Object.keys(state.concepts), prodReal: state.concepts['core.variables'].prod, cqrInt: computeCQR() };
    });
    assert.strictEqual(r.afterFail, r.c0, 'fallar en el calentamiento no suma ni resta');
    assert.ok(r.c1 > r.c0, 'acertar mueve el CQR desde el primer nivel que enseña variables');
    assert.deepStrictEqual(r.other, ['core.variables']);
    assert.ok(r.prodReal > 0.35 + 0.2, 'la práctica real supera el techo del calentamiento (' + r.prodReal + ')');
    assert.ok(r.c2 > r.c1);
  } finally { await app.close(); }
});

test('cero: ruta obligada = 13 niveles base; los cz2 son opcionales y el calentamiento no desvanece ejemplos', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = { act0: ceroActive(), core: ceroCoreLevels().length, all: trackLevels('cero').length };
      ceroCoreLevels().forEach((l) => { state.progress[l.id] = { done: true, stars: 3 }; });
      out.act1 = ceroActive(); out.next = nextLevel().track;
      state.concepts['core.variables'] = { rec: 0.9, prod: 0.9, stab: 5, last: todayStr() };
      out.fade = fadeForBeat({ type: 'example', track: 'cero', id: 'cz-var-ex' });
      return out;
    });
    assert.deepStrictEqual([r.act0, r.core, r.act1, r.fade], [true, 13, false, 0]);
    assert.ok(r.all > r.core); assert.notStrictEqual(r.next, 'cero');
  } finally { await app.close(); }
});

test('avance automático: tras acertar a la primera pasa solo; tocar la pantalla lo detiene; se apaga en Ajustes', { timeout: 90000 }, async () => {
  const app = await openApp({ pause: true });
  try {
    const p = app.page;
    const answer = async () => { await p.evaluate(() => { const b = runner.beats[runner.i]; const o = [...document.querySelectorAll('#rOpts .opt')].find((x) => x.textContent.slice(1) === b.q.opts[b.q.ans]); o.click(); }); };
    const toQ = async (on = true) => { await p.evaluate((on) => { state.settings.autoNext = on; startLevel('c1'); let g = 0; while (runner.beats[runner.i].type !== 'q' && g++ < 5) { runner.i++; nextBeat(); } }, on); };
    await toQ(); const i0 = await p.evaluate(() => runner.i);
    await answer();
    assert.ok(await p.locator('#rNext.auto-next').isVisible(), 'el botón muestra la cuenta atrás');
    await p.waitForFunction((i) => runner.i > i, i0, { timeout: 8000 });
    await p.evaluate(() => { closeSheet && closeSheet(); });
    await toQ(); const i1 = await p.evaluate(() => runner.i);
    await answer(); await p.mouse.click(5, 300);
    await p.waitForTimeout(5500);
    assert.strictEqual(await p.evaluate(() => runner.i), i1, 'un toque detiene el avance automático');
    await p.evaluate(() => { closeSheet && closeSheet(); });
    await toQ(false); const i2 = await p.evaluate(() => runner.i);
    await answer(); await p.waitForTimeout(5500);
    assert.strictEqual(await p.evaluate(() => runner.i), i2, 'con el ajuste apagado no avanza solo');
  } finally { await app.close(); }
});

test('ruta enfocada: los niveles largos de la ruta omiten los puzles de ordenar; con la ruta desactivada, no', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const cnt = () => runner.beats.filter((b) => b.type === 'parsons').length;
      const id = focusedPath('cqr100').find((x) => { const bs = levelBeatsRaw(levelById(x)); return bs.length >= 9 && bs.some((b) => b.type === 'parsons'); });
      const raw = levelBeatsRaw(levelById(id)).filter((b) => b.type === 'parsons').length;
      const onPath = focusedPath('cqr100').includes(id);
      startLevel(id); const withFocus = cnt(), n1 = runner.beats.length; closeSheet();
      state.settings.focus = false; startLevel(id); const noFocus = cnt(); closeSheet();
      return { raw, onPath, withFocus, noFocus, n1 };
    });
    assert.ok(r.onPath && r.raw >= 1);
    assert.strictEqual(r.withFocus, 0); assert.strictEqual(r.noFocus, r.raw);
  } finally { await app.close(); }
});
