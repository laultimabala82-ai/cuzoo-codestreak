const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');
const T = { timeout: 60000 };
const PHONE = { viewport: { width: 375, height: 667 } };
const seed = { codequest_ux_off: '1' };

async function turnOn(page, interest) {
  await page.evaluate(() => go('settings'));
  await page.click('#swHiper');
  await page.click('[data-hfint="' + (interest || 'hacker') + '"]');
  await page.waitForSelector('#overlay.runner');          // calentamiento: una pregunta fácil
}
/* Recargar con localStorage de Chromium a veces pierde la última escritura (flaky conocido): se reabre sembrando el almacenamiento. */
async function reopen(app) {
  const seed = await app.page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  await app.close();
  const n = await openApp(Object.assign({ seed }, PHONE));
  app.page = n.page; app.errors = n.errors; app.close = n.close;
}
const quitRunner = (page) => page.evaluate(() => { $('#overlay').classList.remove('on', 'runner'); $('#sheet').innerHTML = ''; });

test('hiperfoco: interruptor, interés y persistencia (migración segura)', T, async () => {
  const app = await openApp(PHONE);
  try {
    let page = app.page;
    assert.strictEqual(await page.evaluate(() => hiperState().on), false);
    await turnOn(page, 'hacker');
    assert.strictEqual(await page.evaluate(() => document.documentElement.getAttribute('data-hf')), 'on');
    assert.strictEqual(await page.getAttribute('#swHiper', 'aria-checked'), 'true');
    await reopen(app); page = app.page;
    assert.deepStrictEqual(await page.evaluate(() => [state.hiper.on, state.hiper.interest, document.documentElement.getAttribute('data-hf')]), [true, 'hacker', 'on']);
    assert.ok(await page.locator('#hfRing[aria-label*="Meta: 3 retos en 10 min"]').count());
    // datos viejos o corruptos se sanean
    await page.evaluate(() => { state.hiper = {on: 'sí', interest: 'zzz', notes: [{t: 5}, {t: 'x'}], goal: {n: 99}}; hiperState(); });
    assert.deepStrictEqual(await page.evaluate(() => [state.hiper.on, state.hiper.interest, state.hiper.notes.length, state.hiper.goal.n]), [false, null, 1, 3]);
    await page.evaluate(() => { delete state.hiper; save(); });
    await reopen(app); page = app.page;
    assert.strictEqual(await page.evaluate(() => state.hiper.on), false);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('hiperfoco: encadena retos y juegos (nunca >2 preguntas seguidas), 3 s auto y cancelar', T, async () => {
  const app = await openApp(PHONE);
  try {
    const { page } = app;
    await turnOn(page);
    await page.clock.install();
    await quitRunner(page);
    await page.evaluate(() => { hf.S.q = 0; });
    const fin = () => page.evaluate(() => { runSession([], {title: 'x'}); });   // sin beats: termina al instante
    await fin();
    assert.strictEqual(await page.evaluate(() => hf.S.nx.kind), 'mission');
    assert.ok(await page.locator('#hfNext').isVisible());
    await fin();
    assert.strictEqual(await page.evaluate(() => hf.S.nx.kind), 'game', 'tras 2 misiones toca juego');
    // cancelar frena la cuenta atrás
    await page.click('#hfStay');
    await page.clock.runFor(5000);
    assert.strictEqual(await page.locator('#miniGame').count(), 0);
    // un toque en Siguiente abre el juego sin menús
    await page.click('#hfNext');
    await page.waitForSelector('#miniGame');
    assert.strictEqual(await page.evaluate(() => hf.S.nx), null);
    // al terminar el juego: siguiente es misión y arranca solo a los 3 s
    await page.evaluate(() => { window.closeMiniGame(); hfAfter('game'); });
    assert.strictEqual(await page.evaluate(() => hf.S.nx.kind), 'mission');
    await page.clock.runFor(3500);
    await page.waitForSelector('#overlay.runner');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('hiperfoco: libreta de pensamientos en 1 toque, persiste y se revisa', T, async () => {
  const app = await openApp(PHONE);
  try {
    let page = app.page;
    await turnOn(page);
    await page.click('#hfPark');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'hfParkIn');
    await page.keyboard.type('mirar el tráiler');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.evaluate(() => state.hiper.notes[0].t), 'mirar el tráiler');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'hfPark', 'el foco vuelve');
    await page.click('#hfPark'); await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#hfParkIn').count(), 0);
    await reopen(app); page = app.page;
    assert.strictEqual(await page.evaluate(() => state.hiper.notes.length), 1);
    await page.evaluate(() => hfSummary());
    assert.ok(await page.locator('.hf-notes-list li', {hasText: 'mirar el tráiler'}).count());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally { await app.close(); }
});

test('hiperfoco: avisos diferidos a pausas, nunca a mitad de reto ni modales', T, async () => {
  const app = await openApp(PHONE);
  try {
    const { page } = app;
    await turnOn(page);                                   // reto en curso
    await page.evaluate(() => { sessionActiveSec = BREAK_SEC + 10; lastBreakActiveSec = null; engagementTick(); });
    assert.strictEqual(await page.locator('#breakSheet').count(), 0, 'sin descanso a mitad de reto');
    assert.strictEqual(await page.evaluate(() => hfGate('guard')), 'wait');
    await page.evaluate(() => { hf.S.windAt = Date.now() - 1; hf.tick(); });
    assert.strictEqual(await page.locator('.hf-note').count(), 0, 'ni cierre de sesión a mitad de reto');
    await quitRunner(page);                                // pausa natural
    await page.evaluate(() => engagementTick());
    assert.strictEqual(await page.locator('#breakSheet').count(), 0, 'nunca modal en hiperfoco');
    assert.ok(await page.locator('.hf-note', {hasText: 'estirarte'}).count(), 'aviso suave en la pausa');
    await page.evaluate(() => { hf.S.windAt = Date.now() - 1; hf.tick(); });
    await page.click('.hf-note button:has-text("Seguir")');
    assert.ok(await page.evaluate(() => hf.S.windAt > Date.now()));
    // sin hiperfoco, el aviso clásico sigue igual
    await page.evaluate(() => { hf.set(false); sessionActiveSec = BREAK_SEC * 3; engagementTick(); });
    assert.strictEqual(await page.locator('#breakSheet').count(), 1);
  } finally { await app.close(); }
});
