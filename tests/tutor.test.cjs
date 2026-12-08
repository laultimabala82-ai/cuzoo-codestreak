const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openApp } = require('./helpers.cjs');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '65-tutor.js'), 'utf8');
function load(state) {
  const ctx = { window: {}, state };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.window.explainError;
}
const explain = load({ rung: { core: 3 } });
const R = (name, got, want, pass = false, extra = {}) => Object.assign({ name, pass, got, want }, extra);
const FORBIDDEN = /mal|error tuyo|incorrecto|fallaste|culpa|torpe/i;

const CASES = [
  { id: 'return', code: 'function sumar(a,b){ a+b; }', results: [R('sumar(1,2)', null, 3)], title: /return/i },
  { id: 'off1', code: 'function dbl(a){ return a*2+1; }', results: [R('dbl(2)', 5, 4)], title: /uno/i },
  { id: 'off1list', code: 'function r(n){ return [1,2,3]; }', results: [R('r(4)', [1, 2, 3], [1, 2, 3, 4])], title: /uno/i },
  { id: 'undef', code: 'function f(){ return cuenta; }', error: 'cuenta is not defined', results: [], title: /no existe/i, why: /cuenta/ },
  { id: 'eq', code: 'function esCero(n){ if (n = 0) { return true; } return false; }', results: [R('esCero(5)', true, false)], title: /=== |igualdad|comparar/i },
  { id: 'brace', code: 'function f(){ return 1;', error: 'Unexpected end of input', results: [], title: /sin cerrar/i },
  { id: 'paren', code: 'console.log((1+2);', error: "missing ) after argument list", results: [], title: /sin cerrar/i },
  { id: 'loop', code: 'function f(){ while(true){} }', error: 'timeout', results: [], title: /bucle/i },
  { id: 'type', code: "function f(){ return 1+'2'; }", results: [R('f()', '12', 3)], title: /tipo/i },
  { id: 'type2', code: 'function f(){ return 3; }', results: [R('f()', 3, '3')], title: /tipo/i },
  { id: 'notcalled', code: 'function saludar(){ console.log("Hola"); }', results: [R('salida', '', 'Hola')], title: /sin llamar|llama/i },
  { id: 'null', code: 'let a; a.x;', error: "Cannot read properties of undefined (reading 'x')", results: [], title: /vacío|undefined|null/i },
  { id: 'const', code: 'const a=1; a=2;', error: 'Assignment to constant variable.', results: [], title: /const/i },
  { id: 'notfn', code: 'let a=1; a();', error: 'a is not a function', results: [], title: /función/i },
  { id: 'case', code: 'function f(){ return "hola"; }', results: [R('f()', 'hola', 'Hola')], title: /mayúsc/i },
  { id: 'space', code: 'function f(){ return "hola "; }', results: [R('f()', 'hola ', 'hola')], title: /espacio/i },
  { id: 'rev', code: 'function f(a){ return a; }', results: [R('f([1,2,3])', [3, 2, 1], [1, 2, 3])], title: /orden/i },
  { id: 'strarr', code: 'function f(){ return "abc"; }', results: [R('f()', 'abc', ['a', 'b', 'c'])], title: /texto|lista/i },
  { id: 'consolelog', code: 'function f(){ return console.log(3); }', results: [R('f()', null, 3)], title: /console\.log/i },
];

for (const c of CASES) {
  test('tutor: ' + c.id, () => {
    const r = explain({ code: c.code, error: c.error || null, results: c.results, lang: 'js' });
    assert.ok(r, 'devuelve explicación');
    assert.match(r.title, c.title);
    if (c.why) assert.match(r.why, c.why);
    assert.ok(r.why.length <= 160 && r.tryThis.length <= 160, 'longitud');
    assert.ok(r.why && r.tryThis && r.title);
  });
}

test('tutor: código correcto -> null', () => {
  assert.strictEqual(explain({ code: 'function f(){return 1}', error: null, results: [R('f()', 1, 1, true)], lang: 'js' }), null);
  assert.strictEqual(explain({ code: '', error: null, results: [], lang: 'js' }), null);
});

test('tutor: sin palabras de culpa en ningún texto', () => {
  const outs = [];
  for (const c of CASES) outs.push(explain({ code: c.code, error: c.error || null, results: c.results, lang: 'js' }));
  for (const rung of [1, 3, 5, 8]) {
    const ex = load({ rung: { core: rung } });
    outs.push(ex({ code: 'function f(){ return 2; }', error: null, results: [R('f()', 2, 5)], lang: 'js', track: 'core' }));
    outs.push(ex({ code: 'x', error: null, results: [R('h', 2, 5, false, { hidden: true })], lang: 'js', track: 'core' }));
    outs.push(ex({ code: 'x', error: 'algo raro', results: [], lang: 'js', track: 'core' }));
  }
  for (const o of outs) { assert.ok(o); assert.doesNotMatch(o.title + ' ' + o.why + ' ' + o.tryThis, FORBIDDEN); }
});

test('tutor: pista genérica según peldaño', () => {
  const ctx = { code: 'function f(){ return 2; }', error: null, results: [R('f()', 'x', 'y')], lang: 'js', track: 'core' };
  const low = load({ rung: { core: 1 } })(ctx), hi = load({ rung: { core: 7 } })(ctx);
  assert.match(low.tryThis, /esperado/i);
  assert.ok(hi.tryThis.length < low.tryThis.length);
});

test('tutor: resultados ocultos no filtran el valor esperado', () => {
  const r = explain({ code: 'function f(){ return 41; }', error: null, lang: 'js',
    results: [R('f()', 41, 42, false, { hidden: true })] });
  assert.ok(r);
  const t = JSON.stringify(r);
  assert.doesNotMatch(t, /42|41/);
  assert.doesNotMatch(r.title, /uno/i); // no clasifica por got/want ocultos
  const r2 = explain({ code: 'function f(){ return 41; }', error: null, lang: 'js', results: [{ name: 'h', pass: false, hidden: true }] });
  assert.ok(r2);
});

test('tutor: errorNotes de la actividad tienen prioridad', () => {
  const notes = [{ match: 'a\\+b', title: 'Nota propia', why: 'Porque sí.', tryThis: 'Haz esto.' }];
  const r = explain({ code: 'function sumar(a,b){ a+b; }', error: null, results: [R('sumar(1,2)', null, 3)], lang: 'js', errorNotes: notes });
  assert.strictEqual(r.title, 'Nota propia');
  const r2 = explain({ code: 'function sumar(a,b){ a+b; }', error: 'foo', results: [], lang: 'js', errorNotes: [{ match: '(', title: 'x', why: 'y', tryThis: 'z' }, { match: 'foo', title: 'Por error', why: 'w', tryThis: 't' }] });
  assert.strictEqual(r2.title, 'Por error'); // patrón inválido se ignora
  const big = 'a'.repeat(200000);
  const t0 = Date.now();
  explain({ code: big, error: null, results: [R('x', 1, 2)], lang: 'js', errorNotes: [{ match: '(a+)+$', title: 'x', why: 'y', tryThis: 'z' }] });
  assert.ok(Date.now() - t0 < 1000);
});

const T = { timeout: 4000 };
const setCode = (app, v) => app.page.evaluate((v) => { const t = document.querySelector('#rBody textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
async function setup(app) {
  await app.page.evaluate(() => {
    addActivities([{ id: 't25-c', type: 'code', track: 'core', prompt: 'Suma', starter: 'function sumar(a,b){ }',
      tests: [{ name: 'sumar(1,2)', call: 'sumar(1,2)', want: 3 }], hints: ['h1', 'h2'], solution: 'function sumar(a,b){ return a+b; }' }]);
    addLevels([{ id: 't25a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't25-c' }] }]);
    startLevel('t25a');
  });
}

test('UI code: fallo muestra pista del tutor sin gastar pistas; éxito no', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await setCode(app, 'function sumar(a,b){ a+b; }');
    await app.page.locator('#codeRun').click(T);
    await app.page.locator('#tutorBox').waitFor(T);
    assert.match(await app.page.textContent('#tutorBox'), /Pista del tutor/);
    assert.match(await app.page.textContent('#tutorBox'), /return/i);
    assert.strictEqual(await app.page.getAttribute('#tutorBox', 'aria-live'), 'polite');
    assert.strictEqual(await app.page.locator('.code-hint').count(), 0);
    await setCode(app, 'function sumar(a,b){ return a+b; }');
    await app.page.locator('#codeRun').click(T);
    await app.page.locator('#actContinue').waitFor(T);
    assert.strictEqual(await app.page.locator('#tutorBox').count(), 0);
    await app.page.locator('#actContinue').click(T);
    const r = await app.page.evaluate(() => runner.results[runner.results.length - 1]);
    assert.strictEqual(r.ok, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('UI code: error de sintaxis también muestra tutor', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await setCode(app, 'function sumar(a,b){ return a+b;');
    await app.page.locator('#codeRun').click(T);
    await app.page.locator('#tutorBox').waitFor(T);
    assert.match(await app.page.textContent('#tutorBox'), /sin cerrar/i);
  } finally { await app.close(); }
});
