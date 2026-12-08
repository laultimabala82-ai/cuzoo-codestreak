const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function setup(app) {
  await app.page.evaluate(() => {
    addActivities([
      { id: 't9-c1', type: 'code', track: 'core', prompt: 'Suma', starter: 'function sumar(a,b){ }',
        tests: [{ name: 'sumar(1,2)', call: 'sumar(1,2)', want: 3 }, { name: 'h', call: 'sumar(40,2)', want: 42, hidden: true }],
        hints: ['h uno', 'h dos', 'h tres'], solution: 'function sumar(a,b){ return a+b; }' },
      { id: 't9-w1', type: 'webcode', track: 'core', prompt: 'Titulo rojo', starterHTML: '<p>hola</p>', starterCSS: '',
        checks: [{ desc: 'Hay un h1 con Hola', selector: 'h1', count: 1, text: 'hola' }, { desc: 'h1 rojo', selector: 'h1', style: { color: 'red' } }],
        hints: ['a', 'b', 'c'], solution: { html: '<h1>Hola</h1>', css: 'h1{color:red}' } },
    ]);
    addLevels([
      { id: 't9a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't9-c1' }] },
      { id: 't9b', track: 'core', title: 'B', icon: 'B', steps: [{ ref: 't9-w1' }] },
    ]);
  });
}
const last = (app) => app.page.evaluate(() => runner.results[runner.results.length - 1]);
const nres = (app) => app.page.evaluate(() => runner.results.length);
const T = { timeout: 4000 };
const setCode = (app, v, i = 0) => app.page.evaluate(([v, i]) => { const t = document.querySelectorAll('#rBody textarea')[i]; t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, [v, i]);

test('code: solución correcta a la primera', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9a'));
    await setCode(app, 'function sumar(a,b){ return a+b; }');
    await app.page.locator('#codeRun').dblclick(T);
    await app.page.locator('#actContinue').click(T);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('code: vacío no cuenta intento', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9a'));
    await setCode(app, '   \n ');
    for (let i = 0; i < 4; i++) await app.page.locator('#codeRun').click(T);
    assert.match(await app.page.textContent('#codeMsg'), /Escribe algo primero/);
    assert.strictEqual(await app.page.locator('#codeSol').count(), 0);
  } finally { await app.close(); }
});

test('code: timeout con mensaje y editor editable', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9a'));
    await setCode(app, 'function sumar(a,b){ while(true){} }');
    await app.page.locator('#codeRun').click(T);
    await app.page.waitForFunction(() => /Tiempo agotado/.test(document.querySelector('#codeMsg').textContent), null, { timeout: 6000 });
    assert.match(await app.page.textContent('#codeMsg'), /Tiempo agotado: tu código tardó demasiado/);
    assert.strictEqual(await app.page.locator('#rBody textarea').isEditable(), true);
    await app.page.waitForFunction(() => !document.querySelector('#codeRun').disabled, null, { timeout: 3000 });
  } finally { await app.close(); }
});

test('code: caso oculto no filtra want; 3 fallos ofrecen solución (ok:false)', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9a'));
    await setCode(app, 'function sumar(a,b){ return a===40 ? 0 : a+b; }');
    await app.page.locator('#codeRun').click(T);
    await app.page.waitForFunction(() => /oculto/.test(document.querySelector('#codeRes').textContent), null, { timeout: 5000 });
    const txt = await app.page.textContent('#codeRes');
    assert.match(txt, /Falló un caso oculto/);
    assert.doesNotMatch(txt, /42/);
    for (let i = 0; i < 2; i++) {
      await app.page.waitForFunction(() => !document.querySelector('#codeRun').disabled, null, { timeout: 4000 });
      await app.page.locator('#codeRun').click(T);
    }
    await app.page.locator('#codeSol').click({ timeout: 5000 });
    assert.match(await app.page.textContent('#rBody'), /return a\+b/);
    await app.page.locator('#actContinue').click(T);
    const r = await last(app);
    assert.strictEqual(r.ok, false);
  } finally { await app.close(); }
});

test('code: pista 3 veces -> hints 3 y no es perfecto', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9a'));
    for (let i = 0; i < 4; i++) { const b = app.page.locator('#codeHint'); if (await b.isEnabled()) await b.click(T); }
    assert.strictEqual(await app.page.locator('.code-hint').count(), 3);
    await setCode(app, 'function sumar(a,b){ return a+b; }');
    await app.page.locator('#codeRun').click(T);
    await app.page.locator('#actContinue').click(T);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.hints, 3); assert.strictEqual(r.first, false);
    assert.strictEqual(await app.page.evaluate(() => runner.perfect), 0);
  } finally { await app.close(); }
});

test('webcode: h1 y color:red pasan los checks; vista previa presente', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t9b'));
    assert.strictEqual(await app.page.locator('#codePrev iframe').count(), 1);
    await app.page.locator('#codeRun').click(T);
    assert.strictEqual(await app.page.locator('.code-bad').count(), 2);
    await setCode(app, '<h1>Hola</h1>', 0);
    await setCode(app, 'h1 { color: red; }', 1);
    await app.page.waitForFunction(() => !document.querySelector('#codeRun').disabled);
    await app.page.locator('#codeRun').click(T);
    assert.strictEqual(await app.page.locator('.code-ok').count(), 2);
    await app.page.locator('#actContinue').click(T);
    const r = await last(app);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
