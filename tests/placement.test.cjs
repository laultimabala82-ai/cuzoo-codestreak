const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 30000 };
const NON_FEEDER = ['py', 'data', 'oop', 'world', 'lab', 'algo'];

test('placement: acertar el bloque de variables sube el dominio y salta esos nodos', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const lvl = levelById('n7-core-vars');
      const beats = levelBeats(lvl);
      const ids = Array.from(new Set(beats.map(b => conceptForBeat(b.type === 'q' ? { type: 'q', q: b.q, id: b.q.id, track: b.q.track } : b))));
      const before = { path: focusedPath('cqr100'), m: ids.map(conceptMastery), xp: state.xp, quizzes: state.totalQuizzes };
      const out = applyPlacement(beats.map(b => ({ beat: b.type === 'q' ? { type: 'q', q: b.q, id: b.q.id, track: b.q.track } : b, ok: true })));
      return {
        before, ids, out,
        after: { path: focusedPath('cqr100'), m: ids.map(conceptMastery) },
        done: !!(state.progress['n7-core-vars'] || {}).done, xp: state.xp, quizzes: state.totalQuizzes,
        pl: state.placement
      };
    });
    assert.ok(r.before.path.includes('n7-core-vars'), 'antes de colocar, el nodo está en la ruta');
    assert.ok(r.before.m.every(m => m === 0));
    assert.ok(r.after.m.every(m => m >= 0.7), 'dominio >= 0.70: ' + r.after.m);
    assert.ok(!r.after.path.includes('n7-core-vars'), 'el nodo se salta');
    assert.strictEqual(r.done, false, 'la colocación no completa niveles');
    assert.strictEqual(r.xp, r.before.xp, 'sin XP');
    assert.strictEqual(r.quizzes, r.before.quizzes);
    assert.ok(r.pl && r.pl.done === true && r.pl.score === 100 && typeof r.pl.at === 'string');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('placement: la colocación no da más del 70 % de los puntos de la práctica real', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const id = 'core.variables';
      applyPlacement([{ beat: { type: 'predict', track: 'core', concept: id }, ok: true }]);
      const placed = cqrPoints();
      // práctica real equivalente: dominio completo en el mismo concepto
      state.concepts[id] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
      const real = cqrPoints();
      return { placed, real };
    });
    assert.ok(r.placed > 0 && r.placed <= r.real * 0.72, JSON.stringify(r));
  } finally { await app.close(); }
});

test('placement: focusedPath cqr100 solo trae pistas que alimentan el Constructor', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const p100 = focusedPath('cqr100'), p300 = focusedPath('cqr300');
      return { p100: p100.map(id => levelById(id).track), n100: p100.length, p300: p300.map(id => levelById(id).track), n300: p300.length, dup: new Set(p300).size !== p300.length, starts: p300.slice(0, p100.filter(id => levelById(id).track !== 'lab').length).join() === p100.filter(id => levelById(id).track !== 'lab').join() };
    });
    assert.ok(r.n100 > 0);
    r.p100.forEach(t => assert.ok(t === 'lab' || !NON_FEEDER.includes(t), 'pista fuera del núcleo: ' + t));   // lab: los proyectos del hito 100 (V10)
    assert.ok(r.n300 >= r.n100 && !r.dup && r.starts);
    assert.ok(r.p300.some(t => NON_FEEDER.includes(t)));
  } finally { await app.close(); }
});

test('placement: runPlacement se puede omitir y repetir sin error', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.evaluate(() => runPlacement());
    await p.click('#plSkip');
    let s = await p.evaluate(() => ({ pl: state.placement, open: document.querySelector('#overlay').classList.contains('on'), xp: state.xp }));
    assert.ok(!s.open); assert.ok(s.pl && s.pl.done === false && s.pl.skipped === true);
    // completar: 16 beats adaptativos, todos acertados
    const r = await p.evaluate(() => {
      runPlacement();
      const types = [], tracks = [];
      let guard = 0;
      while (placementInfo().active && guard++ < 40) { const c = placementInfo(); types.push(c.type); tracks.push(c.track); placementAnswer(true); }
      return { types, tracks, n: types.length, pl: state.placement, text: document.querySelector('#sheet').textContent, xp: state.xp, rung: Object.assign({}, state.rung), nconc: Object.keys(state.concepts).length };
    });
    assert.strictEqual(r.n, 16);
    assert.ok(new Set(r.tracks).size >= 5, 'varias pistas: ' + r.tracks);
    assert.ok(r.pl.done === true && r.pl.skipped !== true && r.pl.score === 100);
    assert.ok(/Ya dominas/.test(r.text) && /empezaremos en/i.test(r.text));
    assert.ok(!/mal|error|fallaste|incorrecto/i.test(r.text));
    assert.strictEqual(r.xp, s.xp);
    assert.ok(r.nconc > 0);
    // repetir: todo fallado esta vez; no lanza y no baja lo ya demostrado
    const r2 = await p.evaluate(() => {
      const before = JSON.stringify(Object.keys(state.concepts).map(k => conceptMastery(k)));
      runPlacement();
      let g = 0; while (placementInfo().active && g++ < 40) placementAnswer(false);
      const after = JSON.stringify(Object.keys(state.concepts).map(k => conceptMastery(k)));
      return { same: before === after, pl: state.placement, text: document.querySelector('#sheet').textContent };
    });
    assert.ok(r2.same); assert.ok(r2.pl.done === true && r2.pl.score === 0);
    assert.ok(!/mal|error|fallaste|incorrecto/i.test(r2.text));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('placement: la dificultad es adaptativa (sube con aciertos, baja con fallos)', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      runPlacement();
      const up = []; for (let i = 0; i < 6; i++) { up.push(placementInfo().rung); placementAnswer(true); }
      runPlacement();
      const dn = []; for (let i = 0; i < 6; i++) { dn.push(placementInfo().rung); placementAnswer(false); }
      closeSheet();
      return { up, dn };
    });
    assert.strictEqual(r.up[0], 4); assert.strictEqual(r.dn[0], 4);
    assert.ok(r.up[5] >= r.up[0], r.up.join());
    assert.ok(r.dn[5] <= r.dn[0], r.dn.join());
  } finally { await app.close(); }
});

test('placement: nextLevel devuelve un nodo de la ruta y nunca uno bloqueado', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const bad = [], seq = [];
      const check = () => {
        const n = nextLevel(); if (!n) return null;
        const ls = trackLevels(n.track), i = ls.indexOf(n.level);
        if (!isUnlocked(n.level, i ? ls[i - 1] : null)) bad.push(n.level.id);
        if ((state.progress[n.level.id] || {}).done) bad.push('done:' + n.level.id);
        return n;
      };
      // V9: 'Primeros pasos' (cero) se recomienda antes que la ruta enfocada; este test trata de la ruta, así que la damos por hecha.
      trackLevels('cero').forEach(l => { state.progress[l.id] = { done: true, stars: 3 }; });
      const first = check();
      const path0 = focusedPath('cqr100');
      // domina las 4 primeras unidades de core con la colocación: el primer nodo libre sigue desbloqueado
      ['n7-core-vars', 'n7-core-ops'].forEach(id => applyPlacement(levelBeats(levelById(id)).map(b => ({ beat: b.type === 'q' ? { type: 'q', q: b.q, id: b.q.id, track: b.q.track } : b, ok: true }))));
      check();
      for (let k = 0; k < 200; k++) {
        const n = check(); if (!n) break;
        seq.push(n.level.id);
        state.progress[n.level.id] = { done: true, stars: 3 };
      }
      return { bad, firstOnPath: path0.includes(first.level.id), n: seq.length };
    });
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.firstOnPath);
    assert.ok(r.n > 10);
  } finally { await app.close(); }
});

test('placement: con focus=false nextLevel vuelve al comportamiento anterior', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      applyPlacement(levelBeats(levelById('c1')).map(b => ({ beat: { type: 'q', q: b.q, id: b.q.id, track: b.q.track }, ok: true })));
      state.settings.focus = false;
      const n = nextLevel();
      let legacy = null;
      for (const t of TRACK_KEYS) { if (t === 'cero') continue; /* V9: cero solo se recomienda a quien empieza sin colocación */ const ls = trackLevels(t); const l = ls.find(x => !(state.progress[x.id] || {}).done); if (l) { legacy = l.id; break; } }
      state.settings.focus = true;
      const f = nextLevel();
      return { n: n.level.id, legacy, f: f.level.id };
    });
    assert.strictEqual(r.n, r.legacy);
    assert.strictEqual(r.legacy, 'c1');
  } finally { await app.close(); }
});

test('placement: migrar un guardado antiguo sin placement no lanza', T, async () => {
  const old = JSON.stringify({ schema: 7, xp: 120, progress: { c1: { done: true, stars: 2 } }, settings: { sound: true, theme: 'dark' } });
  const app = await openApp({ seed: { codequest_v7: old } });
  try {
    const r = await app.page.evaluate(() => {
      const n = nextLevel();
      renderMap();
      return { pl: state.placement || null, focus: state.settings.focus, n: n && n.level.id, banner: !!document.querySelector('#focusBanner'), sw: document.querySelector('#swFocus').getAttribute('aria-checked') };
    });
    assert.strictEqual(r.pl, null); assert.strictEqual(r.focus, true); assert.ok(r.n);
    assert.ok(r.banner); assert.strictEqual(r.sw, 'true');
    // el interruptor de Ajustes desactiva la ruta
    await app.page.evaluate(() => document.querySelector('#swFocus').click());
    assert.strictEqual(await app.page.evaluate(() => state.settings.focus), false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
