const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 30000 };
async function seed(app, nBug = 10, nFill = 10) {
  await app.page.evaluate(([nb, nf]) => {
    // hermético: el contenido real (paquetes de contenido) no debe contar para los pools de los mini-juegos
    Object.keys(ACTIVITIES).forEach((k) => { if (!k.startsWith('t11-')) delete ACTIVITIES[k]; });
    const list = [];
    for (let i = 0; i < nb; i++) list.push({ id: 't11-b' + i, type: 'bug', track: 'core', lines: ['let a = 1;', 'let b = a +* 2;', 'log(b);'], bugLine: 1, fixes: ['let b = a + 2;', 'let b = a;', 'let b = 2;'], correctFix: 0 });
    for (let i = 0; i < nf; i++) list.push({ id: 't11-f' + i, type: 'fill', track: 'core', template: 'let x = ___;', blanks: [{ accept: ['5'] }] });
    addActivities(list);
  }, [nBug, nFill]);
}
const solveBug = async (page) => {
  const a = await page.evaluate(() => miniGame.cur);
  await page.click('.mg-line[data-i="' + a.bugLine + '"]');
  await page.click('.mg-fix[data-k="' + a.correctFix + '"]');
};
const answerFill = async (page, val) => { await page.fill('.mg-in', val); await page.click('#mgCheck'); };

test('games: bugblitz termina por tiempo y da XP', T, async () => {
  const app = await openApp();
  try {
    await seed(app);
    await app.page.clock.install();
    const xp0 = await app.page.evaluate(() => state.xp);
    await app.page.evaluate(() => startMiniGame('bugblitz'));
    await solveBug(app.page);
    await solveBug(app.page);
    await app.page.clock.runFor(130000);
    await app.page.waitForSelector('#mgResults');
    assert.ok(await app.page.evaluate(() => state.xp) > xp0);
    const rec = await app.page.evaluate(() => state.log.mini.bugblitz);
    assert.ok(rec.best > 0); assert.strictEqual(rec.plays, 1);
    await app.page.click('#mgBack');
    assert.strictEqual(await app.page.locator('#miniGame').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('games: towers termina con 3 fallos, XP no negativo', T, async () => {
  const app = await openApp();
  try {
    await seed(app);
    const xp0 = await app.page.evaluate(() => state.xp);
    await app.page.evaluate(() => startMiniGame('towers'));
    for (let i = 0; i < 3; i++) await answerFill(app.page, 'zzz');
    await app.page.waitForSelector('#mgResults');
    assert.ok(await app.page.evaluate(() => state.xp) >= xp0);
    assert.strictEqual(await app.page.evaluate(() => state.log.mini.towers.plays), 1);
  } finally { await app.close(); }
});

test('games: syntaxsprint 10 huecos y record', T, async () => {
  const app = await openApp();
  try {
    await seed(app);
    await app.page.evaluate(() => startMiniGame('syntaxsprint'));
    for (let i = 0; i < 10; i++) await answerFill(app.page, '5');
    await app.page.waitForSelector('#mgResults');
    assert.ok(await app.page.evaluate(() => state.log.mini.syntaxsprint.best) > 0);
    await app.page.click('#mgAgain');
    await app.page.waitForSelector('.mg-in');
    await app.page.click('#mgQuit');
    assert.strictEqual(await app.page.locator('#miniGame').count(), 0);
  } finally { await app.close(); }
});

test('games: con menos de 8 actividades la tarjeta esta deshabilitada', T, async () => {
  const app = await openApp();
  try {
    await seed(app, 3, 3);
    await app.page.evaluate(() => { go('play'); });
    const card = app.page.locator('#miniList .mg-card[data-game="bugblitz"]');
    assert.strictEqual(await card.isDisabled(), true);
    assert.match(await card.innerText(), /Aún no hay suficiente contenido/);
    await app.page.evaluate(() => startMiniGame('bugblitz'));
    assert.strictEqual(await app.page.locator('#miniGame').count(), 0);
  } finally { await app.close(); }
});

test('games: movimiento reducido funciona sin animaciones', T, async () => {
  const app = await openApp();
  try {
    await seed(app);
    await app.page.evaluate(() => { state.settings.motion = true; startMiniGame('towers'); });
    assert.strictEqual(await app.page.locator('#miniGame .mg-anim').count(), 0);
    for (let i = 0; i < 3; i++) await answerFill(app.page, 'zzz');
    await app.page.waitForSelector('#mgResults');
    assert.strictEqual(await app.page.locator('#miniGame .mg-anim').count(), 0);
    await app.page.evaluate(() => { state.settings.motion = false; });
  } finally { await app.close(); }
});
