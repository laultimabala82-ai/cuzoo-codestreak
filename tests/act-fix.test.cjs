const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function setup(app) {
  await app.page.evaluate(() => {
    addActivities([
      { id: 't8-b1', type: 'bug', track: 'core', lines: ['function suma(a, b) {', '  return a - b;', '}'], bugLine: 1,
        fixes: ['return a + b;', 'return a * b;', 'return <b>a</b>;'], correctFix: 0, why: 'Sumar usa <b>+</b>' },
      { id: 't8-f1', type: 'fill', track: 'core', template: 'function dbl(n) { return n ___ 2; }',
        blanks: [{ accept: ['*', 'x'], hint: 'Multiplicar' }],
        tests: [{ call: 'dbl(3)', want: 6 }] },
      { id: 't8-f2', type: 'fill', track: 'core', template: 'let x = ___;',
        blanks: [{ accept: ['5'] }] },
    ]);
    addLevels([
      { id: 't8a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't8-b1' }] },
      { id: 't8b', track: 'core', title: 'B', icon: 'B', steps: [{ ref: 't8-f1' }] },
      { id: 't8c', track: 'core', title: 'C', icon: 'C', steps: [{ ref: 't8-f2' }] },
    ]);
  });
}
const last = (app) => app.page.evaluate(() => runner.results[runner.results.length - 1]);
const nres = (app) => app.page.evaluate(() => runner.results.length);
const T = { timeout: 4000 };

test('bug: línea equivocada no gasta el intento de arreglo', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t8a'));
    await app.page.locator('#rBody .bug-line').nth(0).click(T);
    assert.match(await app.page.textContent('#bugMsg'), /no es esa línea/i);
    assert.strictEqual(await app.page.locator('#rBody .bug-fix').count(), 0);
    await app.page.locator('#rBody .bug-line').nth(1).click(T);
    assert.strictEqual(await app.page.locator('#rBody .bug-fix').count(), 3);
    assert.doesNotMatch(await app.page.innerHTML('#rBody'), /<b>a<\/b>/);
    await app.page.locator('#rBody .bug-fix[data-k="0"]').click(T);
    await app.page.locator('#actContinue').dblclick(T);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('bug: flujo correcto firstTry y muestra why; fix errónea permite reintento', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t8a'));
    await app.page.locator('#rBody .bug-line').nth(1).click(T);
    await app.page.locator('#rBody .bug-fix[data-k="1"]').click(T);
    assert.strictEqual(await nres(app), 0);
    assert.ok(await app.page.locator('#bugMsg').textContent());
    await app.page.locator('#rBody .bug-fix[data-k="0"]').click(T);
    assert.match(await app.page.textContent('#rBody'), /Sumar usa/);
    await app.page.locator('#actContinue').click(T);
    assert.strictEqual((await last(app)).first, false);
  } finally { await app.close(); }
});

test('bug: todo a la primera -> firstTry', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t8a'));
    await app.page.locator('#rBody .bug-line').nth(1).click(T);
    await app.page.locator('#rBody .bug-fix[data-k="0"]').click(T);
    await app.page.locator('#actContinue').dblclick(T);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
  } finally { await app.close(); }
});

test('fill: vacío o espacios no cuenta intento', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t8c'));
    await app.page.locator('#fillCheck').click(T);
    assert.match(await app.page.textContent('#fillMsg'), /rellena|completa/i);
    await app.page.locator('#rBody .fill-in').fill('   ');
    await app.page.locator('#fillCheck').click(T);
    assert.strictEqual(await nres(app), 0);
    await app.page.locator('#rBody .fill-in').fill('5');
    await app.page.locator('#fillCheck').click(T);
    await app.page.waitForFunction(() => runner.results.length === 1, null, T);
    assert.strictEqual((await last(app)).first, true);
  } finally { await app.close(); }
});

test('fill: aceptada por texto pero falla el test -> falla', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => { addActivities([{ id: 't8-f3', type: 'fill', track: 'core', template: 'function dbl(n) { return n ___ 2; }',
      blanks: [{ accept: ['+'] }], tests: [{ call: 'dbl(3)', want: 6 }] }]);
      addLevels([{ id: 't8d', track: 'core', title: 'D', icon: 'D', steps: [{ ref: 't8-f3' }] }]); });
    await app.page.evaluate(() => startLevel('t8d'));
    await app.page.locator('#rBody .fill-in').fill('+');
    await app.page.locator('#fillCheck').click(T);
    await app.page.waitForFunction(() => /dbl\(3\)/.test(document.querySelector('#fillMsg').textContent), null, T);
    assert.strictEqual(await nres(app), 0);
  } finally { await app.close(); }
});

test('fill: éxito con tests, pista y doble clic -> un solo done', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t8b'));
    await app.page.locator('#fillHint0').click(T);
    assert.match(await app.page.textContent('#fillMsg'), /Multiplicar/);
    await app.page.locator('#rBody .fill-in').fill(' * ');
    await app.page.locator('#fillCheck').dblclick();
    await app.page.waitForFunction(() => runner.results.length >= 1, null, T);
    await app.page.waitForTimeout(500);
    assert.strictEqual(await nres(app), 1);
    assert.strictEqual((await last(app)).ok, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
