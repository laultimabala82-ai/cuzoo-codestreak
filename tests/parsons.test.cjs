const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function setup(app) {
  await app.page.evaluate(() => {
    addActivities([
      { id: 't7-p1', type: 'parsons', track: 'core', goal: 'Cuenta <b>hasta</b> 3', hint: 'Primero el bucle',
        lines: [{ t: 'for (let i = 1; i <= 3; i++) {', indent: 0 }, { t: 'console.log(i);', indent: 1 }, { t: '}', indent: 0 }],
        distractors: ['while (true) {'] },
      { id: 't7-p2', type: 'parsons', track: 'core', goal: 'Dos llaves',
        lines: [{ t: 'if (a) {', indent: 0 }, { t: 'if (b) {', indent: 1 }, { t: 'x();', indent: 2 }, { t: '}', indent: 1 }, { t: '}', indent: 0 }] },
    ]);
    addLevels([
      { id: 't7a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't7-p1' }] },
      { id: 't7b', track: 'core', title: 'B', icon: 'B', steps: [{ ref: 't7-p2' }] },
    ]);
  });
}
const pool = (app, text) => app.page.locator('#rBody .pz-pool .pz-line', { hasText: text }).first();
const placed = (app) => app.page.locator('#rBody .pz-sol .pz-row');
async function place(app, texts) { for (const t of texts) await pool(app, t).click(); }
async function indent(app, row, n) {
  for (let k = 0; k < n; k++) await placed(app).nth(row).locator('.pz-r').click();
}
const last = (app) => app.page.evaluate(() => runner.results[runner.results.length - 1]);
const check = (app) => app.page.locator('#pzCheck').click();

async function solveP1(app) {
  await place(app, ['for (let', 'console.log', '}']);
  await indent(app, 1, 1);
}

test('parsons: solución correcta -> ok firstTry', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7a'));
    assert.doesNotMatch(await app.page.innerHTML('#rBody'), /<b>hasta<\/b>/);
    await solveP1(app);
    await app.page.locator('#pzCheck').dblclick();
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 1);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('parsons: orden correcto con sangría errónea falla y marca la línea', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7a'));
    await place(app, ['for (let', 'console.log', '}']);
    await check(app);
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 0);
    assert.ok(await placed(app).nth(1).evaluate(e => e.classList.contains('pz-bad')));
    assert.strictEqual(await app.page.locator('#rBody .pz-bad').count(), 1);
    assert.match(await app.page.textContent('#pzMsg'), /sangr/i);
  } finally { await app.close(); }
});

test('parsons: distractor en la solución falla; luego acierta -> firstTry false', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7a'));
    await place(app, ['while (true)', 'for (let', 'console.log', '}']);
    await check(app);
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 0);
    assert.ok(await placed(app).nth(0).evaluate(e => e.classList.contains('pz-bad')));
    // devolver el distractor
    await placed(app).nth(0).locator('.pz-line').click();
    await indent(app, 1, 1);
    await check(app);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, false);
  } finally { await app.close(); }
});

test('parsons: líneas con texto idéntico y Pista', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7b'));
    assert.strictEqual(await app.page.locator('#rBody .pz-pool .pz-line').count(), 5);
    assert.strictEqual(await app.page.locator('#pzHint').count(), 0);
    // colocar por índice: los dos '}' son botones distintos
    const order = ['if (a)', 'if (b)', 'x();'];
    await place(app, order);
    await app.page.locator('#rBody .pz-pool .pz-line', { hasText: '}' }).nth(0).click();
    await app.page.locator('#rBody .pz-pool .pz-line', { hasText: '}' }).nth(0).click();
    assert.strictEqual(await placed(app).count(), 5);
    await indent(app, 1, 1); await indent(app, 2, 2); await indent(app, 3, 1);
    await check(app);
    const r = await last(app);
    assert.strictEqual(r.ok, true);
  } finally { await app.close(); }
});

test('parsons: teclado reordena, sangra y devuelve', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7a'));
    await place(app, ['console.log', 'for (let']);
    const txt = () => app.page.locator('#rBody .pz-sol .pz-row .pz-line').allTextContents();
    await placed(app).nth(1).locator('.pz-line').focus();
    await app.page.keyboard.press('ArrowUp');
    const t = await txt();
    assert.match(t[0], /for \(let/); assert.match(t[1], /console/);
    await app.page.keyboard.press('ArrowRight');
    assert.ok(await placed(app).nth(0).evaluate(e => e.dataset.indent === '1'));
    await app.page.keyboard.press('ArrowLeft');
    assert.ok(await placed(app).nth(0).evaluate(e => e.dataset.indent === '0'));
    await app.page.keyboard.press('ArrowDown');
    assert.match((await txt())[1], /for \(let/);
    await app.page.keyboard.press('Enter');
    assert.strictEqual(await placed(app).count(), 1);
    assert.strictEqual(await app.page.locator('#rBody .pz-pool .pz-line').count(), 3);
  } finally { await app.close(); }
});

test('parsons: pista marca hintsUsed', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t7a'));
    await app.page.locator('#pzHint').click();
    await solveP1(app);
    await check(app);
    const r = await last(app);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(await app.page.evaluate(() => runner.xpEarned), 15);
  } finally { await app.close(); }
});
