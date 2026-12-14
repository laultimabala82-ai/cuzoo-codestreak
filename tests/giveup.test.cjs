/* V10 (simulador): parsons, bug y trace ofrecen «Ver solución / Ver los valores» tras 3 fallos (antes no había salida salvo ✕). */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');
const T = { timeout: 40000 };

async function start(page, act) {
  await page.evaluate((act) => {
    addActivities([act]);
    addLevels([{ id: 'gu-node', track: 'core', title: 'Salida', icon: '🧪', steps: [{ ref: act.id }] }]);
    startLevel('gu-node');
  }, act);
}

test('parsons: tras 3 fallos aparece Ver solución y se puede seguir', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await start(p, { id: 'gu-p', type: 'parsons', track: 'core', goal: 'Ordena', lines: [{ t: 'a = 1', indent: 0 }, { t: 'print(a)', indent: 0 }] });
    await p.waitForSelector('#pzCheck');
    for (let i = 0; i < 3; i++) {
      await p.locator('#rBody .pz-pool .pz-line').first().click();   // una línea sola: faltan líneas
      await p.click('#pzCheck');
      await p.locator('#rBody .pz-sol .pz-line').first().click();
    }
    await p.locator('#rBody .pz-pool .pz-line').first().click();
    await p.click('#pzCheck');
    await p.click('#pzSol2');
    await p.click('#actContinue');
    await p.waitForFunction(() => runner.i >= 1 || !document.querySelector('#overlay.runner'));
    assert.strictEqual(await p.evaluate(() => runner.results[0].ok), false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('bug: tras 3 fallos aparece Ver solución y se puede seguir', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await start(p, { id: 'gu-b', type: 'bug', track: 'core', goal: 'Bug', lines: ['x = 1', 'y = 2', 'z = x +'], bugLine: 2, fixes: ['z = x + y', 'z = x', 'z = y'], correctFix: 0 });
    await p.waitForSelector('.bug-line');
    for (const i of [0, 1, 0]) await p.click('.bug-line[data-i="' + i + '"]');
    await p.click('#bugSol');
    await p.click('#actContinue');
    await p.waitForFunction(() => runner.i >= 1 || !document.querySelector('#overlay.runner'));
    assert.strictEqual(await p.evaluate(() => runner.results[0].ok), false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('trace: tras 3 fallos aparece Ver los valores y se avanza', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await start(p, { id: 'gu-t', type: 'trace', track: 'core', lines: ['x = 1', 'x = x + 1'], vars: ['x'], steps: [{ x: 1 }, { x: 2 }] });
    await p.waitForSelector('#trNext');
    await p.click('#trNext');
    const inp = p.locator('#trRow input').first();
    for (let i = 0; i < 3; i++) { await inp.fill('9' + i); await inp.press('Enter'); }
    await p.click('#trReveal');
    assert.strictEqual(await p.locator('#trRow input').first().inputValue(), '1');
    await p.click('#trNext');
    const i2 = p.locator('#trRow input').first(); await i2.fill('2'); await i2.press('Enter');
    await p.click('#trNext');
    await p.waitForFunction(() => runner.i >= 1 || !document.querySelector('#overlay.runner'));
    assert.strictEqual(await p.evaluate(() => runner.results[0].ok), false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
