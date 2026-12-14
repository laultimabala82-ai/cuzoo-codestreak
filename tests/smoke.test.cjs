const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('la app arranca sin errores y con el contenido V6', async () => {
  const app = await openApp();
  try {
    assert.deepStrictEqual(app.errors, []);
    assert.strictEqual(await app.page.evaluate(() => document.querySelectorAll('.map-node').length), 35 + 9 + 14 + 16 + 16 + 27 + 14 + 13 + 13 + 30 + 14 + 2 + 13 + 25); // V10: +17 niveles de Primeros pasos 2 (cz2) y +8 de conceptos con pocos retos (v10); V9: +13 niveles de Primeros pasos (cero); V8-E: 14 niveles (1 api + 4 dbg + 8 py + 1 data) + 2 hitos (hitos); + 14 (V8-A) + 13 (V8-B) + 13 (V8-C) + 30 (V8-D); 35 de V6 + 9 (A) + 14 (B) + 16 (C) + 16 (D: 6 oop + 5 dbg + 5 algo) + 27 (E: 15 world + 12 lab)
    assert.ok(await app.page.evaluate(() => ALL_QUESTIONS.length) >= 341 + 28);
    assert.strictEqual(await app.page.evaluate(() => state.xp), 0);
  } finally {
    await app.close();
  }
});
