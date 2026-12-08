const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 30000 };
async function setup(app, rounds, hp) {
  await app.page.evaluate(([rounds, hp]) => {
    const acts = [];
    for (let i = 0; i < 6; i++) acts.push({ id: 't12-p' + i, type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2'], correct: 0 });
    acts.push({ id: 't12-boss', type: 'boss', track: 'core', name: 'Rey <b>Bug</b>', hp, rounds, story: 'Historia <i>x</i>' });
    addActivities(acts);
    addLevels([{ id: 't12-node', track: 'core', title: 'Jefe', icon: '👹', boss: true, steps: [{ ref: 't12-boss' }] }]);
    startLevel('t12-node');
  }, [rounds, hp]);
}
// responde la ronda actual: correcta (opt 0) o no (opt 1) y pulsa continuar
async function answer(page, good) {
  await page.click('.boss-act .opt[data-i="' + (good ? 0 : 1) + '"]');
  await page.click('#actContinue');
}
const hp = (page) => page.evaluate(() => +document.getElementById('bossHp').getAttribute('aria-valuenow'));
const R = (n, dmg = 10) => Array.from({ length: n }, (_, i) => ({ ref: 't12-p' + i, dmg }));

test('boss: todas correctas derrota al jefe, ok y firstTry', T, async () => {
  const app = await openApp();
  try {
    await setup(app, R(3), 30);
    await app.page.waitForSelector('#bossHp');
    assert.strictEqual(await app.page.textContent('.boss-name'), '👹 Rey <b>Bug</b>');
    for (let i = 0; i < 3; i++) await answer(app.page, true);
    await app.page.waitForSelector('#bossEnd.win');
    assert.ok((await app.page.textContent('#bossEnd')).includes('Historia <i>x</i>'));
    await app.page.click('#bossContinue');
    const r = await app.page.evaluate(() => runner.results[0]);
    assert.deepStrictEqual([r.ok, r.first], [true, true]);
    assert.strictEqual(await app.page.evaluate(() => state.progress['t12-node'].done), true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('boss: 3 fallos = derrota, la derrota no toca el XP', T, async () => {
  const app = await openApp();
  try {
    await setup(app, R(5), 50);
    await app.page.waitForSelector('#bossHp');
    const xp0 = await app.page.evaluate(() => state.xp);
    for (let i = 0; i < 3; i++) await answer(app.page, false);
    await app.page.waitForSelector('#bossEnd.lose');
    assert.strictEqual(await app.page.evaluate(() => state.xp), xp0);
    assert.strictEqual(await hp(app.page), 50);
    await app.page.click('#bossContinue');
    const r = await app.page.evaluate(() => runner.results[0]);
    assert.strictEqual(r.ok, false);
    assert.ok(await app.page.evaluate(() => state.xp) >= xp0);
  } finally { await app.close(); }
});

test('boss: la barra baja exactamente dmg por acierto y fallo no la toca', T, async () => {
  const app = await openApp();
  try {
    await setup(app, [{ ref: 't12-p0', dmg: 7 }, { ref: 't12-p1', dmg: 13 }, { ref: 't12-p2', dmg: 5 }, { ref: 't12-p3', dmg: 5 }], 100);
    await app.page.waitForSelector('#bossHp');
    assert.strictEqual(await hp(app.page), 100);
    await answer(app.page, true);
    assert.strictEqual(await hp(app.page), 93);
    assert.strictEqual(await app.page.evaluate(() => document.querySelector('#bossHp i').style.width), '93%');
    await answer(app.page, false);
    assert.strictEqual(await hp(app.page), 93);
    assert.strictEqual(await app.page.getAttribute('#bossHearts', 'data-hearts'), '2');
    await answer(app.page, true);
    assert.strictEqual(await hp(app.page), 88);
    assert.strictEqual(await app.page.getAttribute('#bossHp', 'role'), 'progressbar');
  } finally { await app.close(); }
});

test('boss: termina antes si hp llega a 0 y no pasa de 0', T, async () => {
  const app = await openApp();
  try {
    await setup(app, [{ ref: 't12-p0', dmg: 60 }, { ref: 't12-p1', dmg: 60 }, { ref: 't12-p2', dmg: 60 }], 100);
    await app.page.waitForSelector('#bossHp');
    await answer(app.page, true);
    await answer(app.page, true);
    await app.page.waitForSelector('#bossEnd.win');
    assert.strictEqual(await hp(app.page), 0);
  } finally { await app.close(); }
});

test('boss: ronda con ref inexistente se omite; rondas agotadas = derrota', T, async () => {
  const app = await openApp();
  try {
    await setup(app, [{ ref: 'no-existe', dmg: 50 }, { ref: 't12-p0', dmg: 10 }], 50);
    await app.page.waitForSelector('#bossHp');
    await answer(app.page, true);
    await app.page.waitForSelector('#bossEnd.lose');
    assert.strictEqual(await hp(app.page), 40);
    assert.strictEqual(await app.page.evaluate(() => document.querySelector('.boss-hearts').dataset.hearts), '3');
  } finally { await app.close(); }
});
