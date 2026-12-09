const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 60000 };
async function withApp(opts, fn) {
  const app = await openApp(opts || {});
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}

test('estado vacio -> CQR 1', T, () => withApp({}, async ({ page }) => {
  assert.strictEqual(await page.evaluate(() => computeCQR()), 1);
}));

test('160 conceptos, 40 de nucleo con w 2.8, nombres y pistas validas', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => ({
    n: CONCEPTS.length, core: CONCEPTS.filter(c => c.w === 2.8).length, first: CONCEPTS.slice(0, 40).every(c => c.w === 2.8),
    ids: new Set(CONCEPTS.map(c => c.id)).size, names: CONCEPTS.every(c => c.name && c.name.length > 2),
    tracks: CONCEPTS.every(c => TRACKS[c.track]), all12: new Set(CONCEPTS.map(c => c.track)).size,
    coreTracks: [...new Set(CONCEPTS.slice(0, 40).map(c => c.track))].sort(),
    total: Math.round(CONCEPTS.reduce((a, c) => a + c.w, 0))
  }));
  assert.strictEqual(r.n, 160); assert.strictEqual(r.core, 40); assert.ok(r.first);
  assert.strictEqual(r.ids, 160); assert.ok(r.names); assert.ok(r.tracks);
  assert.strictEqual(r.all12, 12); assert.strictEqual(r.total, 1000);
  assert.deepStrictEqual(r.coreTracks, ['api', 'core', 'css', 'dbg', 'html', 'js']);
}));

test('nucleo dominado: con hito >=100, sin hito exactamente 99', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    state.concepts = {};
    CONCEPTS.slice(0, 40).forEach(c => { state.concepts[c.id] = { rec: 0.72, prod: 0.72, stab: 5, last: todayStr() }; });
    const sin = computeCQR();
    state.cqr.hitos[100] = true;
    return { sin, con: computeCQR() };
  });
  assert.strictEqual(r.sin, 99);
  assert.ok(r.con >= 100, 'con hito: ' + r.con);
}));

test('30 dias sin repasar baja, nunca por debajo del 70%', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    state.cqr.hitos[100] = true;
    state.concepts = {};
    CONCEPTS.slice(0, 40).forEach(c => { state.concepts[c.id] = { rec: 0.72, prod: 0.72, stab: 2, last: '2026-01-01' }; });
    const fresh = computeCQR('2026-01-01'), later = computeCQR('2026-01-31'), far = computeCQR('2030-01-01');
    return { fresh, later, far };
  });
  assert.ok(r.later < r.fresh, JSON.stringify(r));
  assert.ok(r.later >= Math.floor(r.fresh * 0.7), JSON.stringify(r));
  assert.ok(r.far >= Math.floor(r.fresh * 0.7) - 1 && r.far >= 1, JSON.stringify(r));
}));

test('evidencia: producir dificil sube mas que reconocer facil', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const a = CONCEPTS[0].id, b = CONCEPTS[1].id;
    recordEvidence(a, 'prod', true, 800); recordEvidence(b, 'rec', true, 100);
    return { a: conceptMastery(a), b: conceptMastery(b), fail: (recordEvidence(a, 'prod', false, 500), conceptMastery(a)) };
  });
  assert.ok(r.a > r.b && r.b > 0);
  assert.ok(r.fail < r.a);
}));

test('bandas y bordes', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => [1, 99, 100, 101, 249, 250, 449, 450, 699, 700, 899, 900, 1000].map(n => cqrBand(n).name));
  assert.deepStrictEqual(r, ['Aprendiz', 'Aprendiz', 'Constructor', 'Junior', 'Junior', 'Desarrollador', 'Desarrollador',
    'Desarrollador sólido', 'Desarrollador sólido', 'Senior', 'Senior', 'Ingeniero de sistemas', 'Ingeniero de sistemas']);
  const b = await page.evaluate(() => cqrBand(100)); assert.strictEqual(b.min, 100); assert.strictEqual(b.max, 100);
}));

test('hitos: techo mientras falta, verifyHito y checkHitos con proyectos', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const out = { caps: Object.keys(HITOS).map(Number) };
    state.concepts = {};
    CONCEPTS.forEach(c => { state.concepts[c.id] = { rec: 1, prod: 1, stab: 50, last: todayStr() }; });
    out.cap = computeCQR();
    checkHitos(); out.noProj = !!state.cqr.hitos[100];
    state.projects['v8-e-hito-web-proj'] = { done: true, clean: true };
    state.projects['v8-e-hito-juego-proj'] = { done: true, clean: true };
    checkHitos(); out.proj = !!state.cqr.hitos[100];
    out.next = nextMilestone();
    verifyHito(250); out.v = state.cqr.hitos[250];
    return out;
  });
  assert.deepStrictEqual(r.caps, [100, 250, 450, 700, 900]);
  assert.strictEqual(r.cap, 99);
  assert.strictEqual(r.noProj, false); assert.strictEqual(r.proj, true); assert.strictEqual(r.v, true);
  assert.ok(r.next.at > 0);
}));

test('nextMilestone: sin datos etaHours null', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => nextMilestone());
  assert.strictEqual(r.at, 100); assert.strictEqual(r.etaHours, null);
}));

test('migracion desde un guardado sin concepts/cqr no lanza', T, () => withApp({
  seed: { codequest_v7: JSON.stringify({ xp: 500, schema: 7, progress: { c1: { done: true, stars: 3 } } }) }
}, async ({ page }) => {
  const r = await page.evaluate(() => ({ c: typeof state.concepts, p: state.cqr.peak, h: typeof state.cqr.hitos, cqr: computeCQR(), hud: document.querySelector('#hudCqr').textContent }));
  assert.strictEqual(r.c, 'object'); assert.strictEqual(r.p >= 0, true); assert.strictEqual(r.h, 'object');
  assert.strictEqual(r.cqr, 1); assert.strictEqual(r.hud, '1.0');
}));

test('todo enunciado y actividad mapea a un concepto valido de su pista', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const ids = new Set(CONCEPTS.map(c => c.id)); let bad = [], n = 0; const per = {};
    ALL_QUESTIONS.filter(q => !CQR_WARMUP_TRACKS[q.track]).forEach(q => { n++; const c = conceptForBeat({ type: 'q', q, id: q.id, track: q.track }); if (!ids.has(c) || c.split('.')[0] !== q.track) bad.push(q.id); per[c] = 1; });
    Object.values(ACTIVITIES).filter(a => !CQR_WARMUP_TRACKS[a.track]).forEach(a => { n++; const c = conceptForBeat(a); if (!ids.has(c) || c.split('.')[0] !== a.track) bad.push(a.id); per[c] = 1; });
    // V9: la isla 'cero' (Primeros pasos) es calentamiento: ningún nivel suyo toca conceptos del CQR
    LEVELS.filter(l => l.track === 'cero').forEach(l => { if (levelConcepts(l).length) bad.push('cero:' + l.id); });
    const exp = conceptForBeat({ type: 'code', concept: 'js.closures', track: 'py' });
    return { bad: bad.slice(0, 5), n, used: Object.keys(per).length, stable: conceptForBeat(ALL_QUESTIONS[3]) === conceptForBeat(ALL_QUESTIONS[3]), exp };
  });
  assert.deepStrictEqual(r.bad, []); assert.ok(r.n > 500); assert.ok(r.used > 100);
  assert.strictEqual(r.exp, 'js.closures');
}));

test('jugar niveles reales sube CQR y actualiza el HUD', { timeout: 90000 }, () => withApp({}, async ({ page }) => {
  for (const id of ['c1', 'c4', 'c1', 'c4']) {
    await page.evaluate((id) => { closeSheet(); startLevel(id); }, id);
    for (let i = 0; i < 12; i++) {
      const done = await page.evaluate(() => !!document.querySelector('#fMap'));
      if (done) break;
      await page.evaluate(() => {
        const q = runner.beats[runner.i] && runner.beats[runner.i].q;
        const opts = document.querySelectorAll('#rOpts .opt');
        if (q && opts.length) {
          const src = QBY_ID[q.id]; const want = src.opts[src.ans];
          [...opts].find(o => o.querySelector('.txt').textContent === want).click();
          const nx = document.querySelector('#rNext'); if (nx && !nx.classList.contains('hidden')) nx.click();
        }
      });
      await page.waitForTimeout(60);
    }
  }
  const r = await page.evaluate(() => ({ cqr: computeCQR(), hud: +document.querySelector('#hudCqr').textContent, precise: computeCQRPrecise(), touched: Object.keys(state.concepts).length, pts: cqrPoints() }));
  assert.ok(r.cqr > 1, JSON.stringify(r));
  assert.ok(Math.abs(r.hud - (r.cqr >= 20 ? r.cqr : r.precise)) < 0.06, JSON.stringify(r));
  assert.ok(r.touched >= 1);
}));
