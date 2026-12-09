const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('sandbox: NaN, Infinity y undefined se muestran tal cual en logs y en got', async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => runJS('console.log(NaN, Infinity, [NaN], undefined, {a:undefined}, -Infinity, 0, "x")'));
    assert.deepStrictEqual(r.logs, ['NaN Infinity [NaN] undefined {"a":undefined} -Infinity 0 x']);
    const t = await app.page.evaluate(() => runJS('function f(){return Number("abc")} function g(){}', { tests: [
      { name: 'f', call: 'f()', want: 1 }, { name: 'g', call: 'g()', want: 1 }, { name: 'h', call: '1/0', want: 1 }] }));
    assert.strictEqual(t.results[0].gotText, 'NaN');
    assert.strictEqual(t.results[1].gotText, 'undefined');
    assert.strictEqual(t.results[2].gotText, 'Infinity');
  } finally { await app.close(); }
});

test('fill: el mensaje de fallo muestra NaN y no null', async () => {
  const app = await openApp();
  try {
    await app.page.evaluate(() => {
      addActivities([{ id: 't-nan', type: 'fill', track: 'core', template: 'function f(){ return ___; }', blanks: [{ accept: ['Number("abc")'] }], tests: [{ call: 'f()', want: 1 }] }]);
      addLevels([{ id: 't-nanl', track: 'core', title: 'N', icon: 'N', steps: [{ ref: 't-nan' }] }]);
      startLevel('t-nanl');
    });
    await app.page.fill('.fill-in', 'Number("abc")');
    await app.page.click('#fillCheck');
    await app.page.waitForFunction(() => /obtuve/.test(document.querySelector('#fillMsg').textContent), null, { timeout: 4000 });
    assert.match(await app.page.textContent('#fillMsg'), /obtuve NaN/);
  } finally { await app.close(); }
});
