const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('migra codequest_v6 a codequest_v7 rellenando campos nuevos', async () => {
  const seed = { codequest_v6: JSON.stringify({ xp: 1200, streak: 4, progress: { c1: { done: true, stars: 3 } } }) };
  const app = await openApp({ seed });
  try {
    const r = await app.page.evaluate(() => ({
      xp: state.xp, stars: state.progress.c1.stars, rung: state.rung.core, schema: state.schema,
      v7: localStorage.getItem('codequest_v7') !== null, bonus: state.bonus, pity: state.chestPity,
      projects: state.projects, wp: state.worldProgress, from: state.migratedFrom
    }));
    assert.strictEqual(r.xp, 1200);
    assert.strictEqual(r.stars, 3);
    assert.strictEqual(r.rung, 3);
    assert.strictEqual(r.schema, 7);
    assert.ok(r.v7);
    assert.deepStrictEqual(r.bonus, { date: null, open: false, chests: 0, xpEarned: 0 });
    assert.strictEqual(r.pity, 0);
    assert.deepStrictEqual(r.projects, {});
    assert.deepStrictEqual(r.wp, {});
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('JSON corrupto arranca limpio sin errores', async () => {
  const app = await openApp({ seed: { codequest_v6: '{rota' } });
  try {
    const r = await app.page.evaluate(() => ({ xp: state.xp, rung: state.rung.js }));
    assert.strictEqual(r.xp, 0);
    assert.strictEqual(r.rung, 3);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('migra desde codestreak_v4 si no hay v6/v7', async () => {
  const app = await openApp({ seed: { codestreak_v4: JSON.stringify({ xp: 77 }) } });
  try {
    const r = await app.page.evaluate(() => ({ xp: state.xp, rung: state.rung.py, from: state.migratedFrom }));
    assert.strictEqual(r.xp, 77);
    assert.strictEqual(r.rung, 3);
  } finally { await app.close(); }
});

test('localStorage que lanza al escribir no rompe la carga', async () => {
  const app = await openApp({ seed: { codequest_v6: JSON.stringify({ xp: 5 }) } });
  await app.close();
  const { chromium } = require('playwright');
  const { INDEX_URL } = require('./helpers.cjs');
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    await require('./helpers.cjs').muteUx(ctx);
    await ctx.addInitScript(() => { Storage.prototype.setItem = function () { throw new Error('quota'); }; });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e)));
    await page.goto(INDEX_URL);
    assert.ok(await page.locator('.map-node').count() > 0);
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); }
});
