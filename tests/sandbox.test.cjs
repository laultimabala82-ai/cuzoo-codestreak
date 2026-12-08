const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('sandbox: runJS y runHTML', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    const r1 = await page.evaluate(() => runJS('function sumar(a,b){return a+b}', { tests: [{ name: '2+3', call: 'sumar(2,3)', want: 5 }, { name: 'oculto', call: 'sumar(1,1)', want: 3, hidden: true }] }));
    assert.strictEqual(r1.ok, true);
    assert.strictEqual(r1.results[0].pass, true);
    assert.strictEqual(r1.results[1].pass, false);
    assert.strictEqual(r1.results[1].hidden, true);

    const t0 = Date.now();
    const r2 = await page.evaluate(() => runJS('while(true){}'));
    assert.strictEqual(r2.timedOut, true);
    assert.ok(Date.now() - t0 < 3000);
    assert.strictEqual(await page.evaluate(() => 1 + 1), 2);

    const r3 = await page.evaluate(() => runJS('console.log(typeof document + typeof localStorage + typeof fetch)'));
    assert.ok(r3.logs.includes('undefinedundefinedundefined'), JSON.stringify(r3));

    const r4 = await page.evaluate(() => runJS("throw new Error('x')"));
    assert.strictEqual(r4.ok, false);
    assert.ok(r4.error.includes('x'));

    const r5 = await page.evaluate(() => runJS('for(let i=0;i<1e5;i++)console.log(i)'));
    assert.ok(r5.logs.length <= 50);

    const r6 = await page.evaluate(() => runJS('function f(){return hola()+1}', { prelude: 'function hola(){return 41}', tests: [{ name: 'p', call: 'f()', want: 42 }] }));
    assert.strictEqual(r6.results[0].pass, true, JSON.stringify(r6));

    const q = await page.evaluate(async () => {
      const host = document.createElement('div'); document.body.appendChild(host);
      const h = runHTML(host, '<h1>Hola</h1>', 'h1{color:red}');
      const ok = await h.query('h1');
      const none = await h.query('h2');
      return { ok, none, sb: h.frame.getAttribute('sandbox') };
    });
    assert.strictEqual(q.ok.count, 1);
    assert.strictEqual(q.ok.text, 'Hola');
    assert.strictEqual(q.ok.style.color, 'rgb(255, 0, 0)');
    assert.strictEqual(q.none.count, 0);
    assert.strictEqual(q.sb, 'allow-scripts');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('sandbox: ataques y endurecimiento', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    const T = [{ name: 't', call: 'f()', want: 5 }];
    const ev = (code, opts) => page.evaluate(([c, o]) => runJS(c, o), [code, opts]);
    let r = await ev('function f(){return 4}; try{__post({ok:true,t:"done",results:[{pass:true}]})}catch(e){}', { tests: T });
    assert.strictEqual(r.results[0].pass, false);
    r = await ev('delete self.fetch; delete globalThis.fetch; console.log(typeof fetch)', {});
    assert.deepStrictEqual(r.logs, ['undefined']);
    r = await ev('JSON.stringify=()=>"1"; function f(){return 4}', { tests: T });
    assert.strictEqual(r.results[0].pass, false);
    r = await ev('function f(){return function(){}}', { tests: T });
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.results[0].pass, false);
    assert.ok(/function/.test(String(r.results[0].got)));
    r = await ev('function f(){return 5}', { tests: [{ name: 'a', call: 'f(', want: 5 }, { name: 'b', call: 'f()', want: 5 }] });
    assert.strictEqual(r.results[0].pass, false);
    assert.strictEqual(r.results[1].pass, true);
    const t0 = Date.now();
    r = await ev('console.log("antes");while(true){}');
    assert.strictEqual(r.timedOut, true);
    assert.ok(Date.now() - t0 < 2500);
    assert.deepStrictEqual(r.logs, ['antes']);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
