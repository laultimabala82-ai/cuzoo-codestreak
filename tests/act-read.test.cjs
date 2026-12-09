const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function setup(app) {
  await app.page.evaluate(() => {
    addActivities([
      { id: 't6-ex1', type: 'example', track: 'core', title: 'Suma', lines: ['let a = 1;', 'let b = 2;', 'console.log(a + b);'],
        notes: [{ line: 0, text: 'NOTA-A' }, { line: 2, text: 'NOTA-C' }], check: { q: '¿Qué imprime?', opts: ['2', '3', '12'], correct: 1 } },
      { id: 't6-ex2', type: 'example', track: 'core', title: 'Dos', lines: ['x', 'y'], notes: [{ line: 1, text: 'N' }], check: { q: 'q', opts: ['a', 'b'], correct: 0 } },
      { id: 't6-ex3', type: 'example', track: 'core', title: 'Tres', lines: ['z'], notes: [{ line: 0, text: 'N' }], check: { q: 'q', opts: ['a', 'b'], correct: 1 } },
      { id: 't6-pr1', type: 'predict', track: 'core', code: 'console.log(1 + 2);', opts: ['12', '3', 'NaN'], correct: 1, why: 'Suma numérica.' },
      { id: 't6-pr2', type: 'predict', track: 'core', code: 'console.log("a" + 1);', opts: ['a1', '1', 'NaN'], correct: 0, why: 'Concatena.' },
      { id: 't6-pr3', type: 'predict', track: 'core', code: 'console.log([1,2].length);', opts: ['1', '2', '3'], correct: 1, why: 'Dos elementos.' },
      { id: 't6-tr1', type: 'trace', track: 'core', lines: ['let a = 1;', 'let b = a + 1;', 'a = b * 2;'], vars: ['a', 'b'],
        steps: [{ a: '1', b: '' }, { a: '1', b: '2' }, { a: '4', b: '2' }] },
      { id: 't6-tr2', type: 'trace', track: 'core', lines: ['x', 'y'], vars: ['v'], steps: [{ v: '1' }, { v: '2' }] },
      { id: 't6-tr3', type: 'trace', track: 'core', lines: ['x', 'y', 'z'], vars: ['v'], steps: [{ v: '1', __line: 0 }, { v: '5', __line: 2 }] },
    ]);
    addLevels([
      { id: 't6a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't6-ex1' }] },
      { id: 't6b', track: 'core', title: 'B', icon: 'B', steps: [{ ref: 't6-pr1' }] },
      { id: 't6c', track: 'core', title: 'C', icon: 'C', steps: [{ ref: 't6-pr1' }] },
      { id: 't6d', track: 'core', title: 'D', icon: 'D', steps: [{ ref: 't6-tr1' }] },
      { id: 't6e', track: 'core', title: 'E', icon: 'E', steps: [{ ref: 't6-tr3' }] },
    ]);
  });
}
const last = (app) => app.page.evaluate(() => runner.results[runner.results.length - 1]);

test('example: la pregunta exige revelar todas las notas', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6a'));
    const opts = '#rBody .opts .opt';
    assert.ok(await app.page.locator(opts).first().isDisabled());
    await app.page.locator('#rBody .ex-line').nth(0).click();
    assert.match(await app.page.textContent('#rBody'), /NOTA-A/);
    assert.doesNotMatch(await app.page.textContent('#rBody'), /NOTA-C/);
    assert.ok(await app.page.locator(opts).first().isDisabled());
    await app.page.locator('#rBody .ex-line').nth(2).focus();
    await app.page.keyboard.press('Enter');
    assert.match(await app.page.textContent('#rBody'), /NOTA-C/);
    assert.ok(!(await app.page.locator(opts).first().isDisabled()));
    await app.page.locator(opts + '[data-i="1"]').dblclick();
    assert.deepStrictEqual(await app.page.evaluate(() => runner.results.length), 1);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('example: respuesta errónea -> ok false tras Continuar', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6a'));
    for (const i of [0, 2]) await app.page.locator('#rBody .ex-line').nth(i).click();
    await app.page.locator('#rBody .opts .opt[data-i="0"]').click();
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 0);
    assert.ok(await app.page.locator('#rBody .opts .opt.good').count() === 1);
    await app.page.locator('#actContinue').click();
    assert.strictEqual((await last(app)).ok, false);
  } finally { await app.close(); }
});

test('predict: correcta -> ok/firstTry y salida real', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6b'));
    assert.ok(await app.page.$('#rBody .q-code'));
    await app.page.locator('#rBody .opts .opt[data-i="1"]').dblclick();
    await app.page.waitForSelector('#rBody .act-real');
    assert.match(await app.page.textContent('#rBody .act-real'), /Salida real:\s*3/);
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 0);
    await app.page.locator('#actContinue').dblclick();
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 1);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('predict: errónea -> firstTry false y explica', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6c'));
    await app.page.locator('#rBody .opts .opt[data-i="0"]').click();
    await app.page.waitForSelector('#rBody .act-real');
    const t = await app.page.textContent('#rBody');
    assert.match(t, /Suma numérica/); assert.match(t, /Salida real:\s*3/);
    await app.page.locator('#actContinue').click();
    const r = await last(app);
    assert.strictEqual(r.ok, false); assert.strictEqual(r.first, false);
  } finally { await app.close(); }
});

test('trace: celda errónea se marca y no avanza hasta corregir', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6d'));
    const next = app.page.locator('#trNext');
    assert.match(await app.page.textContent('#rBody'), /Siguiente paso/);
    await next.click();
    assert.strictEqual(await app.page.locator('#rBody .tr-line.cur').count(), 1);
    // paso 0: a=1 (b vacío no se pide)
    const inputs = app.page.locator('#rBody input.tr-in');
    assert.strictEqual(await inputs.count(), 1);
    await inputs.first().fill('9');
    await inputs.first().press('Enter');
    assert.strictEqual(await app.page.locator('#rBody input.tr-in.bad').count(), 1);
    assert.ok(await next.isDisabled());
    await inputs.first().fill(' 1 ');
    await inputs.first().press('Enter');
    assert.ok(!(await next.isDisabled()));
    await next.click();
    assert.strictEqual(await app.page.locator('#rBody input.tr-in').count(), 1);
    await app.page.locator('#rBody input.tr-in').first().fill('2');
    await app.page.keyboard.press('Enter');
    await next.dblclick();
    await app.page.locator('#rBody input.tr-in').first().fill('4');
    await app.page.keyboard.press('Enter');
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 0);
    await app.page.locator('#trNext').click(); // "Terminar"
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 1);
    const r = await last(app);
    assert.strictEqual(r.ok, false); assert.strictEqual(r.first, false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('trace: sin errores -> ok/firstTry; soporta __line', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t6e'));
    await app.page.locator('#trNext').click();
    assert.match(await app.page.getAttribute('#rBody .tr-line.cur', 'data-i'), /^0$/);
    await app.page.locator('#rBody input.tr-in').first().fill('1');
    await app.page.keyboard.press('Enter');
    await app.page.locator('#trNext').click();
    assert.match(await app.page.getAttribute('#rBody .tr-line.cur', 'data-i'), /^2$/);
    await app.page.locator('#rBody input.tr-in').first().fill('5');
    await app.page.keyboard.press('Enter');
    await app.page.locator('#trNext').click();
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
  } finally { await app.close(); }
});
