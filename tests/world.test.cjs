const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const API = ['avanzar', 'girar_izq', 'girar_der', 'recoger', 'hay_pared', 'en_meta'];
const D1 = { w: 5, h: 1, start: { x: 0, y: 0, dir: 1 }, goal: { x: 4, y: 0 }, walls: [], gems: [], api: API, maxSteps: 20 };
const sim = (app, def, code) => app.page.evaluate(([d, c]) => simulateWorld(d, c), [def, code]);

test('world: avanzar 4 veces llega a la meta', async () => {
  const app = await openApp();
  try {
    const r = await sim(app, D1, 'for(let i=0;i<4;i++) avanzar();');
    assert.strictEqual(r.ok, true); assert.strictEqual(r.reachedGoal, true);
    assert.strictEqual(r.steps.length, 4); assert.strictEqual(r.collisions, 0);
    assert.deepStrictEqual(r.steps[3], { x: 4, y: 0, dir: 1, collected: 0 });
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('world: pared, borde, gemas y sensores', async () => {
  const app = await openApp();
  try {
    let r = await sim(app, Object.assign({}, D1, { walls: [{ x: 2, y: 0 }] }), 'avanzar();avanzar();avanzar();');
    assert.ok(r.collisions >= 2); assert.deepStrictEqual([r.steps[2].x, r.steps[2].y], [1, 0]); assert.strictEqual(r.reachedGoal, false);
    r = await sim(app, D1, 'girar_izq(); avanzar();');
    assert.strictEqual(r.collisions, 1); assert.strictEqual(r.steps[1].y, 0);
    r = await sim(app, D1, 'while(!en_meta()) avanzar();');
    assert.strictEqual(r.ok, true); assert.strictEqual(r.reachedGoal, true);
    r = await sim(app, Object.assign({}, D1, { gems: [{ x: 1, y: 0 }] }), 'avanzar(); recoger(); recoger(); while(!hay_pared()) avanzar();');
    assert.strictEqual(r.steps[1].collected, 1); assert.strictEqual(r.steps[2].collected, 1);
    r = await sim(app, Object.assign({}, D1, { api: ['avanzar'] }), 'console.log(typeof girar_der); avanzar();');
    assert.strictEqual(r.steps.length, 1);
    r = await sim(app, Object.assign({}, D1, { api: ['avanzar'] }), 'girar_der();');
    assert.strictEqual(r.ok, false);
  } finally { await app.close(); }
});

test('world: timeout y maxSteps', async () => {
  const app = await openApp();
  try {
    let r = await sim(app, D1, 'while(true){}');
    assert.strictEqual(r.ok, false); assert.match(r.error, /timeout|tiempo/i);
    r = await sim(app, D1, 'while(true) girar_der();');
    assert.strictEqual(r.ok, false); assert.match(r.error, /demasiados pasos/);
    r = await sim(app, D1, 'try{ while(true) girar_der(); }catch(e){} ');
    assert.strictEqual(r.ok, false); assert.match(r.error, /demasiados pasos/);
  } finally { await app.close(); }
});

test('world: falsificar el resultado no da victoria', async () => {
  const app = await openApp();
  try {
    const forge = [
      'try{__post({ok:true,t:"done",results:[{got:["avanzar","avanzar","avanzar","avanzar"]}]})}catch(e){}',
      'try{postMessage({ok:true,t:"done",results:[{got:["avanzar","avanzar","avanzar","avanzar"]}]})}catch(e){}',
      'try{ for(const k of Object.getOwnPropertyNames(self)){ if(/^__w/.test(k)) self[k]=()=>["avanzar","avanzar","avanzar","avanzar"]; } }catch(e){}',
      'try{ avanzar = ()=>{}; }catch(e){} try{ Array.prototype.push = function(){}; }catch(e){}',
      'try{ JSON.stringify = () => "[\\"avanzar\\",\\"avanzar\\",\\"avanzar\\",\\"avanzar\\"]"; }catch(e){}',
    ];
    for (const c of forge) {
      const r = await sim(app, D1, c);
      assert.strictEqual(r.reachedGoal, false, c);
    }
  } finally { await app.close(); }
});

test('world: UI ejecuta y muestra ¡Meta!', async () => {
  const app = await openApp();
  try {
    await app.page.evaluate((def) => {
      addActivities([{ type: 'world', id: 't10-w1', track: 'core', prompt: 'Llega', def, hints: ['uno', 'dos', 'tres'], par: 3, solution: 'for(let i=0;i<4;i++) avanzar();' }]);
      addLevels([{ id: 't10a', track: 'core', title: 'W', icon: 'W', steps: [{ ref: 't10-w1' }] }]);
      startLevel('t10a');
    }, D1);
    await app.page.evaluate(() => { const t = document.querySelector('#rBody textarea'); t.value = 'for(let i=0;i<4;i++){\n avanzar();\n}'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    await app.page.locator('#worldRun').click({ timeout: 4000 });
    assert.strictEqual(await app.page.locator('#worldRun').isDisabled(), true);
    await app.page.waitForFunction(() => document.querySelector('#worldStatus').textContent.trim() === '¡Meta!', null, { timeout: 8000 });
    await app.page.locator('#actContinue').click({ timeout: 4000 });
    const r = await app.page.evaluate(() => runner.results[runner.results.length - 1]);
    assert.strictEqual(r.ok, true); assert.strictEqual(r.first, true); assert.strictEqual(r.extraStar, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('world: fallos ofrecen solución y extra estrella', async () => {
  const app = await openApp();
  try {
    await app.page.evaluate((def) => {
      addActivities([{ type: 'world', id: 't10-w2', track: 'core', prompt: 'Llega', def, hints: ['a', 'b', 'c'], par: 5, solution: 'avanzar();' }]);
      addLevels([{ id: 't10b', track: 'core', title: 'W', icon: 'W', steps: [{ ref: 't10-w2' }] }]);
      startLevel('t10b');
    }, D1);
    const setCode = (v) => app.page.evaluate((v) => { const t = document.querySelector('#rBody textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    for (let i = 0; i < 3; i++) {
      await setCode('avanzar();');
      await app.page.locator('#worldRun').click({ timeout: 4000 });
      await app.page.waitForFunction(() => !document.querySelector('#worldRun').disabled, null, { timeout: 8000 });
    }
    assert.match(await app.page.textContent('#worldStatus'), /Falta|Aún|llegar/i);
    await app.page.locator('#worldSol').click({ timeout: 4000 });
    await app.page.locator('#actContinue').click({ timeout: 4000 });
    assert.strictEqual((await app.page.evaluate(() => runner.results[runner.results.length - 1])).ok, false);
  } finally { await app.close(); }
});
