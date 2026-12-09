const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 90000 };
async function withApp(opts, fn) {
  const app = await openApp(opts || {});
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}
const dayStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- 1. Colocación y desbloqueo ---------- */
test('colocacion: nodos dominados cuentan como superados para desbloquear sin marcar progreso', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const ls = trackLevels('core'), a = levelById('c1'), b = levelById('c2');
    const idx = ls.indexOf(a), after = ls[idx + 1];
    const before = { prog: JSON.stringify(state.progress), xp: state.xp, gems: state.gems, stars: JSON.stringify(Object.values(state.progress).map(p => p.stars)) };
    const lockedBefore = !isUnlocked(after, a) && !isUnlocked(ls[idx + 2], after);
    [a, b].forEach(l => applyPlacement(levelBeats(l).map(x => ({ beat: x.type === 'q' ? { type: 'q', q: x.q, id: x.q.id, track: x.q.track } : x, ok: true }))));
    const path = focusedPath('cqr100');
    const first = levelById(path[0]);
    const nxt = focusedNextLevel();
    renderMap();
    const node = (id) => document.querySelector('.map-node[data-level="' + id + '"]');
    const nA = node(a.id);
    return {
      lockedBefore, opsLevelUnlocked: isUnlocked(after, a), nextOfOps: isUnlocked(ls[idx + 2], after),
      skipped: !path.includes(a.id) && !path.includes(b.id),
      firstUnlocked: _levelUnlocked(first), firstTrack: first.track, firstId: first.id,
      nxtId: nxt && nxt.level.id,
      progUnchanged: JSON.stringify(state.progress) === before.prog, xp: state.xp === before.xp, gems: state.gems === before.gems,
      mapDone: nA.classList.contains('done'), mapLocked: nA.classList.contains('locked'),
      mapMarked: /Dominado ✓/.test(nA.closest('.map-step').textContent),
      starsHidden: !nA.closest('.map-step').querySelector('.stars i.on'),
      playable: !!document.querySelector('.map-node[data-level="' + a.id + '"]:not(.locked)')
    };
  });
  assert.ok(r.lockedBefore, 'antes, el siguiente nodo esta bloqueado');
  assert.ok(r.opsLevelUnlocked && r.nextOfOps, JSON.stringify(r));
  assert.ok(r.skipped, 'la ruta salta los dominados');
  assert.ok(r.firstUnlocked, 'el primer nodo de la ruta es jugable: ' + r.firstId);
  assert.strictEqual(r.nxtId, r.firstId);
  assert.ok(r.progUnchanged && r.xp && r.gems, 'sin tocar progreso/XP/gemas');
  assert.ok(!r.mapDone && !r.mapLocked && r.mapMarked && r.starsHidden && r.playable, JSON.stringify(r));
}));

test('colocacion: el primer nodo de la ruta es de la misma pista que otros saltados y esta desbloqueado', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    // Domina los nodos 1-4 del nucleo para que el siguiente (el jefe c5) sea el prerrequisito real
    ['c1', 'c2', 'c3', 'c4'].forEach(id => levelBeats(levelById(id)).forEach(b => {
      const cid = conceptForBeat(b.type === 'q' ? { type: 'q', q: b.q, id: b.q.id, track: b.q.track } : b);
      state.concepts[cid] = Object.assign(state.concepts[cid] || { rec: 0, prod: 0, stab: 1, last: null }, { pl: 0.7, plAt: todayStr() });
    }));
    const path = focusedPath('cqr100');
    const ls = trackLevels('core');
    return { path0: path[0], unlocked4: isUnlocked(ls[4], ls[3]), c5path: path.includes('c5'), coreAfter: isUnlocked(ls[5], ls[4]) };
  });
  assert.ok(r.unlocked4, 'c5 (jefe) se desbloquea porque c4 esta dominado');
  assert.strictEqual(r.coreAfter, false, 'el nodo tras el jefe sigue bloqueado: el jefe exige completarse');
}));

test('colocacion: los jefes no se saltan aunque sus conceptos esten dominados', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const ls = trackLevels('core'), boss = ls.find(l => l.boss), next = ls[ls.indexOf(boss) + 1];
    levelConcepts(boss).forEach(id => { state.concepts[id] = { rec: 0, prod: 0, stab: 1, last: null, pl: 0.7, plAt: todayStr() }; });
    const cs = levelConcepts(boss);
    return { n: cs.length, mastered: cs.every(id => conceptMastery(id) >= 0.7), unlockedAfterBoss: isUnlocked(next, boss), inPath: focusedPath('cqr300').includes(boss.id) };
  });
  assert.ok(r.n > 0 && r.mastered);
  assert.strictEqual(r.unlockedAfterBoss, false);
  // completado de verdad si desbloquea
  await page.evaluate(() => { const boss = trackLevels('core').find(l => l.boss); state.progress[boss.id] = { done: true, stars: 1 }; });
  assert.strictEqual(await page.evaluate(() => { const ls = trackLevels('core'), b = ls.find(l => l.boss); return isUnlocked(ls[ls.indexOf(b) + 1], b); }), true);
}));

/* ---------- 2. greet() con días fuera ---------- */
test('greet usa los dias fuera reales y el bonus de bienvenida se reclama una sola vez', T, async () => {
  const d5 = new Date(Date.now() - 5 * 86400000);
  const save = { xp: 100, schema: 7, levelsDone: 1, totalQuizzes: 3, progress: { c1: { done: true, stars: 3 } }, lastSeen: d5.getTime(), todayDate: dayStr(d5) };
  await withApp({ seed: { codequest_v7: JSON.stringify(save) } }, async ({ page }) => {
    await page.locator('#habitWelcome').waitFor();
    assert.match(await page.locator('#mapSub').textContent(), /Han pasado 5 días/);
    assert.strictEqual(await page.evaluate(() => prevSeenDays()), 5);
    const xp0 = await page.evaluate(() => state.xp);
    await page.locator('#habitClaim').click();
    const xp1 = await page.evaluate(() => state.xp);
    assert.ok(xp1 > xp0, 'reclamado');
    const again = await page.evaluate(() => claimWelcome(5));
    assert.strictEqual(again, 0);
    assert.strictEqual(await page.evaluate(() => state.xp), xp1);
    // el refresco periodico de greet() mantiene el mensaje
    await page.evaluate(() => greet());
    assert.match(await page.locator('#mapSub').textContent(), /Han pasado 5 días/);
  });
});

/* ---------- 3. CQR visible en las primeras partidas ---------- */
async function playQLevel(page, id) {
  await page.evaluate((id) => { closeSheet(); startLevel(id); }, id);
  for (let i = 0; i < 14; i++) {
    if (await page.evaluate(() => !!document.querySelector('#fMap'))) break;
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

test('computeCQRPrecise es fraccionario y computeCQR sigue entero', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const a = computeCQRPrecise(), i0 = computeCQR();
    recordEvidence('core.variables', 'rec', true, 300);
    const b = computeCQRPrecise(), i1 = computeCQR();
    return { a, i0, b, i1, int: Number.isInteger(i1), frac: b > a && b < i1 + 1 };
  });
  assert.strictEqual(r.a, 1); assert.strictEqual(r.i0, 1);
  assert.ok(r.int && r.b > 1 && r.b < 2 && r.frac, JSON.stringify(r));
}));

test('HUD y Perfil muestran un decimal por debajo de 20 y el porcentaje hacia Constructor', T, () => withApp({}, async ({ page }) => {
  const r0 = await page.evaluate(() => ({ hud: document.querySelector('#hudCqr').textContent }));
  assert.strictEqual(r0.hud, '1.0');
  const r = await page.evaluate(() => {
    recordEvidence('core.variables', 'rec', true, 300);
    const p = computeCQRPrecise();
    const card = document.querySelector('#cqrCard').textContent;
    const hud = document.querySelector('#hudCqr').textContent;
    // por encima de 20 se vuelve entero
    state.concepts['core.variables'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.tipos'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.operadores'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.condicionales'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.bucles'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.funciones'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.arrays'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    state.concepts['core.objetos'] = { rec: 1, prod: 1, stab: 1, last: todayStr() };
    updateCqr();
    return { p, card, hud, big: document.querySelector('#hudCqr').textContent, bigV: computeCQR() };
  });
  assert.match(r.hud, /^\d\.\d$/);
  assert.strictEqual(r.hud, r.p.toFixed(1));
  assert.match(r.card, /\d+ % hacia Constructor/);
  assert.ok(r.bigV >= 20 && r.big === String(r.bigV), JSON.stringify(r));
}));

test('la pantalla de resultados muestra +N.N CQR y cada nivel mueve el numero', T, () => withApp({}, async ({ page }) => {
  await playQLevel(page, 'c1');
  const t = await page.locator('#fCqr').textContent();
  assert.match(t, /^\+\d+\.\d CQR$/);
  const gain = parseFloat(t.slice(1));
  assert.ok(gain > 0, t);
  const hud = await page.evaluate(() => document.querySelector('#hudCqr').textContent);
  assert.strictEqual(hud, await page.evaluate(() => computeCQRPrecise().toFixed(1)));
  assert.ok(+hud > 1);
}));

/* ---------- 4. Tarjeta de variedad ---------- */
test('tarjeta de variedad no tapa los controles del reto a 375x667 y se puede descartar', T, () => withApp({ viewport: { width: 375, height: 667 } }, async ({ page }) => {
  await page.evaluate(() => {
    runSession(ALL_QUESTIONS.filter(q => q.opts).slice(0, 8).map((q) => ({ type: 'q', q, track: q.track })), { title: 'T' });
  });
  await page.evaluate(() => { metricsStart(); _msess.skips = 3; suggestVariety(); });
  await page.locator('#varCard').waitFor();
  const check = async (label) => {
    const bad = await page.evaluate(() => {
      const card = document.querySelector('#varCard');
      const sheet = document.querySelector('#sheet');
      const btns = [...sheet.querySelectorAll('button:not(#mvClose):not(#mvGame):not(#mvWorld):not(#mvReview), .opt')].filter(b => !card.contains(b) && b.offsetParent !== null);
      const out = [];
      btns.forEach(b => {
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const el = document.elementFromPoint(x, y);
        if (!(el && (b === el || b.contains(el)))) out.push((b.id || b.className) + '→' + (el && (el.id || el.className)));
      });
      return { n: btns.length, out, overflow: document.documentElement.scrollWidth > innerWidth, card: card.getBoundingClientRect().right <= innerWidth };
    });
    assert.ok(bad.n > 0, label + ': hay controles');
    assert.deepStrictEqual(bad.out, [], label);
    assert.ok(!bad.overflow && bad.card, label + ' overflow');
  };
  await check('pregunta');
  // responder y comprobar tambien el estado resuelto (boton Continuar)
  await page.evaluate(() => { const q = runner.beats[runner.i].q; [...document.querySelectorAll('#rOpts .opt')].find(o => o.querySelector('.txt').textContent === q.opts[q.ans]).click(); });
  await page.locator('#varCard').waitFor();
  await check('resuelto');
  await page.locator('#mvClose').click();
  assert.strictEqual(await page.locator('#varCard').count(), 0);
  // nunca durante un editor de codigo
  await page.evaluate(() => { closeSheet(); metricsStart(); _msess.skips = 3; });
  await page.evaluate(() => {
    const lvl = LEVELS.find(l => l.id === 'n7-core-vars');
    runSession([levelBeats(lvl).find(b => b.type === 'code')], { title: 'C' });
  });
  await page.locator('#sheet .ed').waitFor();
  assert.strictEqual(await page.evaluate(() => suggestVariety()), false);
  assert.strictEqual(await page.locator('#varCard').count(), 0);
}));
