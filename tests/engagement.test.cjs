const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 30000 };
const seedRandom = (page, seed) => page.evaluate((s) => {
  let x = s >>> 0;
  Math.random = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
}, seed);

test('engagement: 3 fallos bajan rung 3->2, 4 aciertos a la primera suben 3->4, limites', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = {};
      state.rung.core = 3;
      adaptRung('core', false, false); adaptRung('core', false, false);
      out.two = state.rung.core;
      out.three = adaptRung('core', false, false);
      state.rung.core = 3;
      for (let i = 0; i < 3; i++) adaptRung('core', true, true);
      out.threeOk = state.rung.core;
      out.four = adaptRung('core', true, true);
      state.rung.core = 1; for (let i = 0; i < 12; i++) adaptRung('core', false, false);
      out.min = state.rung.core;
      state.rung.core = 8; for (let i = 0; i < 20; i++) adaptRung('core', true, true);
      out.max = state.rung.core;
      state.rung.core = 3;
      adaptRung('core', false, false); adaptRung('core', false, false); adaptRung('core', true, true);
      adaptRung('core', false, false); out.broken = state.rung.core;
      out.persist = JSON.parse(localStorage.getItem(APP) || '{}').rungStreak !== undefined || (save(), JSON.parse(localStorage.getItem(APP)).rungStreak !== undefined);
      return out;
    });
    assert.strictEqual(r.two, 3); assert.strictEqual(r.three, 2);
    assert.strictEqual(r.threeOk, 3); assert.strictEqual(r.four, 4);
    assert.strictEqual(r.min, 1); assert.strictEqual(r.max, 8);
    assert.strictEqual(r.broken, 3);
    assert.ok(r.persist);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('engagement: rollChest 70/25/5 con Math.random sembrado', T, async () => {
  const app = await openApp();
  try {
    await seedRandom(app.page, 12345);
    const c = await app.page.evaluate(() => {
      const n = { small: 0, medium: 0, big: 0, none: 0 };
      for (let i = 0; i < 1000; i++) {
        state.chestPity = 0; state.bonus.chests = 0;
        const ch = rollChest();
        if (!ch) { n.none++; continue; }
        n[ch.kind]++;
        if (!(ch.xp > 0) || !(ch.gems >= 0)) n.bad = 1;
      }
      return n;
    });
    const got = c.small + c.medium + c.big;
    assert.ok(got > 300);
    assert.ok(!c.bad);
    const pct = c.small / got * 100;
    assert.ok(Math.abs(pct - 70) <= 5, 'small% ' + pct);
    assert.ok(c.big > 0 && c.medium > c.big);
  } finally { await app.close(); }
});

test('engagement: pity fuerza >= medium tras 3 nodos sin cofre y max 12 al dia', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = {};
      const seq = [0.99, 0.99, 0.99]; // sin cofre x3
      const orig = Math.random;
      let i = 0; Math.random = () => (i < seq.length ? seq[i++] : 0);
      state.chestPity = 0; state.bonus.chests = 0;
      out.n = [rollChest(), rollChest(), rollChest()];
      out.pity = state.chestPity;
      const ch = rollChest(); // drop=0 -> cofre; kind roll=0 -> small, forzado
      out.kind = ch && ch.kind; out.pityAfter = state.chestPity;
      Math.random = orig;
      state.chestPity = 0; state.bonus.chests = 0;
      Math.random = () => 0; // siempre cofre
      let got = 0; for (let k = 0; k < 30; k++) if (rollChest()) got++;
      out.got = got; out.chests = state.bonus.chests;
      Math.random = orig;
      return out;
    });
    assert.deepStrictEqual(r.n, [null, null, null]);
    assert.strictEqual(r.pity, 3);
    assert.ok(r.kind === 'medium' || r.kind === 'big');
    assert.strictEqual(r.pityAfter, 0);
    assert.strictEqual(r.got, 12); assert.strictEqual(r.chests, 12);
  } finally { await app.close(); }
});

test('engagement: con hora extra addXP(100) suma 125', T, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const x0 = state.xp; addXP(100); const a = state.xp - x0;
      openBonusHour();
      const x1 = state.xp; addXP(100); const b = state.xp - x1;
      return { a, b, mult: bonusMultiplier(), banner: (document.querySelector('#bonusBanner') || {}).textContent || '' };
    });
    assert.strictEqual(r.a, 100); assert.strictEqual(r.b, 125); assert.strictEqual(r.mult, 1.25);
    assert.ok(r.banner.includes('Hora extra: +25 % XP'));
    assert.ok(!/pierd|acaba en|\d+:\d\d/i.test(r.banner));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('engagement: medianoche reinicia bonus sin duplicar cofres', T, async () => {
  const app = await openApp();
  try {
    const d = await app.page.evaluate(() => { const n = new Date(); return [n.getFullYear(), n.getMonth(), n.getDate()]; });
    await app.page.clock.install({ time: new Date(d[0], d[1], d[2], 23, 59, 0) });
    await app.page.evaluate(() => {
      state.bonus = { date: todayStr(), open: true, chests: 7, xpEarned: 0 };
      startEngagement();
    });
    await app.page.clock.runFor(2 * 60000);
    const r = await app.page.evaluate(() => ({ open: state.bonus.open, chests: state.bonus.chests, mult: bonusMultiplier(), today: state.todayDate === todayStr() }));
    assert.strictEqual(r.open, false); assert.strictEqual(r.chests, 0);
    assert.strictEqual(r.mult, 1); assert.ok(r.today);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('engagement: descanso aparece una vez a los 50 min, no a los 51, Escape cierra', T, async () => {
  const app = await openApp();
  try {
    await app.page.clock.install();
    await app.page.evaluate(() => { startTicker(); startEngagement(); });
    // El descanso cuenta tiempo ACTIVO: se simula actividad del usuario cada 30 s.
    const active = async (ms) => { for (let t = 0; t < ms; t += 30000) { await app.page.keyboard.press('Shift'); await app.page.clock.runFor(30000); } };
    await active(49 * 60000);
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 0);
    await active(2 * 60000);
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 1);
    assert.ok((await app.page.locator('#breakSheet').textContent()).includes('Descansa 5 min'));
    await app.page.keyboard.press('Escape');
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 0);
    await app.page.clock.runFor(60000);
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 0);
    // Boton Seguir tambien cierra, y no vuelve en 50 min
    await app.page.evaluate(() => { lastBreakActiveSec = null; sessionActiveSec = 51 * 60; });
    await app.page.clock.runFor(31000);
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 1);
    await app.page.clock.runFor(600);
    const h = { height: await app.page.evaluate(() => document.querySelector('#breakGo').offsetHeight) };
    assert.ok(h.height >= 44, JSON.stringify(h));
    await app.page.click('#breakGo');
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 0);
    await app.page.clock.runFor(10 * 60000);
    assert.strictEqual(await app.page.locator('#breakSheet').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
