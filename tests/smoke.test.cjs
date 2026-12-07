const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('la app arranca sin errores y con el contenido V6', async () => {
  const app = await openApp();
  try {
    assert.deepStrictEqual(app.errors, []);
    assert.strictEqual(await app.page.evaluate(() => document.querySelectorAll('.map-node').length), 35);
    assert.strictEqual(await app.page.evaluate(() => ALL_QUESTIONS.length), 124);
    assert.strictEqual(await app.page.evaluate(() => state.xp), 0);
  } finally {
    await app.close();
  }
});
