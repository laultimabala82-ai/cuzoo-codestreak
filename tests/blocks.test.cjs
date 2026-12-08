const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 30000 };

/* Simula un bloque: lo arranca, "trabaja" N minutos y termina el runner. */
const doBlock = (page, min) => page.evaluate((m) => {
  startBlock(m);
  creditSeconds(m * 60);
  runner.i = runner.beats.length; nextBeat();
  return blockSummary();
}, min);

test('blocks: 3 bloques de 20 min suman 60 y la Hora extra salta una sola vez', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    const s1 = await doBlock(p, 20);
    assert.strictEqual(s1.minutesToday, 20); assert.strictEqual(s1.blocksToday, 1);
    assert.strictEqual(await p.evaluate(() => state.counts.bonus), 0);
    await p.click('#bbSkip'); await p.click('#bbMore');
    await p.evaluate(() => { runner.i = runner.beats.length; creditSeconds(1200); nextBeat(); });
    const s2 = await p.evaluate(() => blockSummary());
    assert.strictEqual(s2.minutesToday, 40); assert.strictEqual(s2.blocksToday, 2);
    await p.click('#bbSkip'); await p.click('#bbMore');
    await p.evaluate(() => { runner.i = runner.beats.length; creditSeconds(1200); nextBeat(); });
    const r = await p.evaluate(() => { const s = blockSummary(); creditSeconds(600); return { s, bonus: state.counts.bonus, open: state.bonus.open, goal: dailyGoalMinutes() }; });
    assert.strictEqual(r.s.minutesToday, 60); assert.strictEqual(r.s.blocksToday, 3);
    assert.strictEqual(r.bonus, 1); assert.ok(r.open); assert.strictEqual(r.goal, 60);
    assert.ok(/Bloque de 20 min|Meta cumplida/.test(r.s.nextSuggested));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: con Modo Intensivo la meta es 180 y la Hora extra salta a los 180, no a los 60', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    const r = await p.evaluate(() => {
      const o = { def: state.settings.intensive, g0: dailyGoalMinutes() };
      state.settings.intensive = true; save();
      o.g1 = dailyGoalMinutes();
      creditSeconds(61 * 60); o.at61 = state.counts.bonus;
      creditSeconds(118 * 60); o.at179 = state.counts.bonus;
      creditSeconds(2 * 60); o.at181 = state.counts.bonus;
      creditSeconds(30 * 60); o.later = state.counts.bonus;
      return o;
    });
    assert.strictEqual(r.def, false); assert.strictEqual(r.g0, 60); assert.strictEqual(r.g1, 180);
    assert.strictEqual(r.at61, 0); assert.strictEqual(r.at179, 0); assert.strictEqual(r.at181, 1); assert.strictEqual(r.later, 1);
    // el interruptor de Ajustes lo activa y explica que es opcional
    await p.evaluate(() => { state.settings.intensive = false; go('settings'); });
    const txt = await p.locator('#swIntensive').locator('xpath=ancestor::div[contains(@class,"set-row")]').textContent();
    assert.ok(/opcional/i.test(txt) && /nunca es obligatorio/i.test(txt));
    await p.click('#swIntensive');
    assert.strictEqual(await p.evaluate(() => state.settings.intensive), true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: ajuste intensive tolerante en partidas viejas', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem(APP) || '{}');
      delete raw.settings; delete raw.blocks;
      localStorage.setItem(APP, JSON.stringify(Object.assign(raw, { settings: { sound: false } })));
      load();
      return { i: state.settings.intensive, b: state.blocks.count, g: dailyGoalMinutes() };
    });
    assert.strictEqual(r.i, false); assert.strictEqual(r.b, 0); assert.strictEqual(r.g, 60);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: a 180 min seguidos warn, a 240 stop; la UI sigue usable y Escape cierra el aviso', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => startEngagement());
    assert.strictEqual(await p.evaluate(() => burnoutGuard()), 'ok');
    await p.evaluate(() => { state.sessionStart = Date.now() - 181 * 60000; state.lastBreakAt = Date.now(); });
    assert.strictEqual(await p.evaluate(() => burnoutGuard()), 'warn');
    await p.clock.runFor(31000);
    assert.strictEqual(await p.locator('#guardSheet').count(), 1);
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.locator('#guardSheet').count(), 0);
    // una vez por nivel: no vuelve
    await p.clock.runFor(61000);
    assert.strictEqual(await p.locator('#guardSheet').count(), 0);
    // cruce a stop: aparece de nuevo, sin bloquear
    await p.evaluate(() => { state.sessionStart = Date.now() - 241 * 60000; state.lastBreakAt = Date.now(); });
    assert.strictEqual(await p.evaluate(() => burnoutGuard()), 'stop');
    await p.clock.runFor(31000);
    assert.strictEqual(await p.locator('#guardSheet').count(), 1);
    assert.ok(/parar por hoy/i.test(await p.locator('#guardSheet').textContent()));
    await p.evaluate(() => document.querySelector('#mapIslands .map-node:not(.locked)').click());
    await p.clock.runFor(500);
    assert.strictEqual(await p.evaluate(() => document.querySelector('#overlay').classList.contains('on')), true);
    assert.strictEqual(await p.locator('#guardSheet').count(), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: la medianoche reinicia el contador y los bloques del dia', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    const d = await p.evaluate(() => { const n = new Date(); return [n.getFullYear(), n.getMonth(), n.getDate()]; });
    await p.clock.install({ time: new Date(d[0], d[1], d[2], 23, 59, 0) });
    await p.evaluate(() => { startEngagement(); creditSeconds(1500); state.blocks = { date: todayStr(), count: 2, workSec: 1500 }; });
    assert.strictEqual(await p.evaluate(() => blockSummary().minutesToday), 25);
    await p.clock.runFor(2 * 60000);
    const s = await p.evaluate(() => blockSummary());
    assert.strictEqual(s.minutesToday, 0); assert.strictEqual(s.blocksToday, 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: el mapa muestra "Hoy: X/60 min" y no desborda a 375px', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 700 } });
  try {
    const p = app.page;
    await p.evaluate(() => { creditSeconds(25 * 60); go('map'); renderAll(); });
    assert.ok((await p.locator('#blockToday').textContent()).includes('Hoy: 25/60 min'));
    await p.evaluate(() => { state.settings.intensive = true; renderAll(); });
    assert.ok((await p.locator('#blockToday').textContent()).includes('Hoy: 25/180 min'));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(ov <= 0, 'overflow ' + ov);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('blocks: el descanso activo es solo texto, rota, se puede saltar y ofrece Otro bloque / Terminar', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { startBlock(20); creditSeconds(1200); runner.i = runner.beats.length; nextBeat(); });
    assert.strictEqual(await p.locator('#blockBreak').count(), 1);
    const a1 = await p.locator('#bbAct').textContent();
    assert.ok(a1.length > 10);
    assert.strictEqual(await p.locator('#blockBreak img, #blockBreak svg, #blockBreak video').count(), 0);
    await p.clock.runFor(46000);
    const a2 = await p.locator('#bbAct').textContent();
    assert.notStrictEqual(a1, a2);
    // el tiempo de descanso no suma al total del dia
    const m0 = await p.evaluate(() => blockSummary().minutesToday);
    await p.clock.runFor(60000);
    assert.strictEqual(await p.evaluate(() => blockSummary().minutesToday), m0);
    await p.click('#bbSkip');
    assert.ok(await p.locator('#bbMore').isVisible() && await p.locator('#bbEnd').isVisible());
    await p.click('#bbEnd');
    assert.strictEqual(await p.locator('#blockBreak').count(), 0);
    // Escape tambien lo salta
    await p.evaluate(() => showBlockBreak(20, 180));
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.locator('#bbMore').count(), 1);
    await p.keyboard.press('Escape');
    // cuenta atras completa -> ofrece opciones
    await p.evaluate(() => showBlockBreak(20, 3));
    await p.clock.runFor(4000);
    assert.strictEqual(await p.locator('#bbMore').count(), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
