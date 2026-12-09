const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 90000 };
const noOverflow = (page) => page.evaluate(() => {
  const s = document.querySelector('#miniGame .mg-sheet');
  return document.documentElement.scrollWidth <= window.innerWidth + 1 && (!s || s.scrollWidth <= s.clientWidth + 1);
});
async function until(p, sel, step = 400) {
  for (let i = 0; i < 60; i++) {
    if (await p.locator(sel).count()) return;
    await p.clock.runFor(step);
    await p.waitForTimeout(40);
  }
  throw new Error('no apareció ' + sel);
}
const typeEnter = async (page, v) => { await page.fill('.arc-in', v); await page.press('.arc-in', 'Enter'); };

/* ---------------- Café Code ---------------- */
async function cafeWait(p) {
  for (let i = 0; i < 30; i++) {
    if (await p.evaluate(() => miniGame.r.orders.length)) return;
    await p.clock.runFor(500);
  }
  throw new Error('sin clientes');
}
const cafeOrder = (p) => p.evaluate(() => { const o = miniGame.r.orders[0]; return o && { id: o.def.id, kind: o.def.kind, show: o.def.show || null, ref: o.def.ref || null, tier: o.def.tier }; });

test('café: tarjeta en Jugar, atender, fallar amablemente, premio y sin desbordes', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => go('play'));
    assert.strictEqual(await p.locator('#arcadeList .mg-card[data-game="cafe"]:not([disabled])').count(), 1);
    const xp0 = await p.evaluate(() => state.xp);
    await p.evaluate(() => startMiniGame('cafe'));
    await cafeWait(p);
    assert.ok(await noOverflow(p));
    assert.ok(await p.locator('.arc-sym button').count() >= 10, 'barra de símbolos');
    for (const c of ['{', '}', '(', ')', ';', '"', "'", '[', ']', '=', '<', '>', ',']) assert.ok(await p.locator('.arc-sym button[data-sym="' + CSS_ESC(c) + '"]').count() === 1, 'símbolo ' + c);
    const o = await cafeOrder(p);
    assert.strictEqual(o.kind, 'call');
    await typeEnter(p, 'zzz(');
    assert.strictEqual(await p.evaluate(() => miniGame.r.served), 0);
    assert.match(await p.locator('#arcMsg').innerText(), /Casi|Vas bien/);
    await typeEnter(p, ' ' + o.show + ' ');
    assert.strictEqual(await p.evaluate(() => miniGame.r.served), 1);
    assert.ok((await p.locator('#arcWhy').innerText()).includes('Qué hace'));
    assert.ok(await p.evaluate(() => miniGame.r.coins) > 0);
    // el símbolo de la barra se escribe en el campo
    await p.click('.arc-sym button[data-sym="("]');
    assert.strictEqual(await p.inputValue('.arc-in'), '(');
    // pegar no está permitido
    await p.evaluate(() => { document.querySelector('.arc-in').value = ''; });
    await p.clock.runFor(95000);
    await p.waitForSelector('#mgResults');
    assert.match(await p.locator('#mgResults h3').innerText(), /Día 1/);
    assert.ok((await p.locator('#mgLearned').innerText()).includes('Lo que practicaste'));
    assert.ok(await noOverflow(p));
    assert.ok(await p.evaluate(() => state.xp) > xp0);
    const st = await p.evaluate(() => ({ plays: state.log.mini.cafe.plays, coins: state.arcade.cafe.coins, day: state.arcade.cafe.day }));
    assert.strictEqual(st.plays, 1); assert.ok(st.coins > 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
function CSS_ESC(c) { return c.replace(/(["'\\])/g, '\\$1'); }

test('café: expresiones, funciones (receta) y bucles se validan ejecutando; el cliente con prisa usa la receta', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.arcade = { cafe: { day: 4 } }; });
    await p.evaluate(() => startMiniGame('cafe'));
    await p.clock.runFor(500);
    // inyectamos pedidos concretos (los datos reales) en la cola
    const give = (q) => p.evaluate((q) => { const r = miniGame.r; const def = CAFE_ORDERS.find((o) => o.say.includes(q)); r.orders.length = 0; r.orders.push({ id: ++r.nid, def, who: '🐻', left: 90000, total: 90000, wrong: '' }); r.sel = r.nid; return !!def; }, q);
    const served = () => p.evaluate(() => miniGame.r.served);
    await give('precio y cantidad'); await p.clock.runFor(100);
    await typeEnter(p, '12');
    await p.waitForFunction(() => /Escribe la cuenta|esperaba|operadores/.test(document.querySelector('#arcMsg').textContent), null, { timeout: 5000 }).catch(() => {});
    assert.strictEqual(await served(), 0);
    await typeEnter(p, 'precio * cantidad');
    await until(p, '#arcMsg:has-text("Servido")', 100);
    assert.strictEqual(await served(), 1);
    // receta
    await give('crea doble(n)'); await p.clock.runFor(100);
    await typeEnter(p, 'function doble(n){ return 7 }');
    await until(p, '#arcMsg:has-text("esperaba")', 100);
    assert.match(await p.locator('#arcMsg').innerText(), /doble\(3\).*6/);
    await typeEnter(p, 'const doble = n => n * 2');
    await until(p, '#arcMsg:has-text("Receta guardada")', 100);
    assert.strictEqual(await p.evaluate(() => state.arcade.cafe.recipes.doble), 1);
    await give('Usa tu receta doble()'.replace('Usa', '¡Usa').replace('doble()', 'doble()!')); await p.clock.runFor(100);
    assert.ok(await p.evaluate(() => miniGame.r.orders[0] && miniGame.r.orders[0].def.rush));
    await typeEnter(p, 'doble(7)');
    await until(p, '#arcMsg:has-text("Receta usada")', 100);
    // bucle: sin bucle no vale; bucle infinito no cuelga
    await give('Hornea 3 bandejas'); await p.clock.runFor(100);
    await typeEnter(p, 'hornear(); hornear(); hornear()');
    await until(p, '#arcMsg:has-text("for (let")', 100);
    await typeEnter(p, 'while(true){}');
    await until(p, '#arcMsg:has-text("tardó demasiado")', 2000);
    await typeEnter(p, 'for (let i = 0; i < 3; i++) hornear()');
    await until(p, '#arcMsg:has-text("Servido")', 100);
    assert.strictEqual(await served(), 4);
    assert.ok(await noOverflow(p));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('café: pausa congela, salir limpia temporizadores, movimiento reducido', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.settings.motion = true; });
    await p.evaluate(() => startMiniGame('cafe'));
    await cafeWait(p);
    await p.click('#mgPause');
    const t0 = await p.evaluate(() => [miniGame.r.t, miniGame.r.orders[0].left]);
    await p.clock.runFor(10000);
    assert.deepStrictEqual(await p.evaluate(() => [miniGame.r.t, miniGame.r.orders[0].left]), t0);
    await p.click('#arcResume');
    await p.clock.runFor(1000);
    assert.ok(await p.evaluate(() => miniGame.r.t) > t0[0]);
    await p.evaluate(() => { window.__g = miniGame; });
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.locator('#arcQuit').count(), 1);
    await p.click('#arcQuitNo');
    await p.keyboard.press('Escape');
    await p.click('#arcQuitYes');
    assert.deepStrictEqual(await p.evaluate(() => [miniGame, window.__g.dead]), [null, true]);
    await p.clock.runFor(60000);
    assert.strictEqual(await p.locator('.cf-shake, .arc-shake').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('café: tienda guarda mejoras, migración tolerante de state.arcade y XP con tope', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    // estado corrupto o antiguo no rompe
    await p.evaluate(() => { state.arcade = { day: todayStr(), ev: 'x', xp: null, cafe: [1, 2], adv: 5 }; });
    await p.evaluate(() => startMiniGame('cafe'));
    await cafeWait(p);
    assert.strictEqual(await p.evaluate(() => typeof state.arcade.cafe.coins), 'number');
    await p.evaluate(() => { state.arcade.cafe.coins = 200; state.arcade.xp = 240; window.__x = state.xp; });
    await p.clock.runFor(95000);
    await p.waitForSelector('#mgResults');
    assert.strictEqual(await p.evaluate(() => state.xp), await p.evaluate(() => window.__x), 'tope diario de XP');
    await p.click('#mgExtra');
    await p.waitForSelector('#cfShop');
    assert.ok(await noOverflow(p));
    const before = await p.evaluate(() => state.arcade.cafe.coins);
    await p.click('.cf-buy >> nth=0');
    const after = await p.evaluate(() => ({ c: state.arcade.cafe.coins, u: JSON.stringify(state.arcade.cafe.ups) }));
    assert.ok(after.c < before); assert.match(after.u, /:1/);
    await p.click('#cfPlay');
    await cafeWait(p);
    assert.strictEqual(await p.locator('.cf-scene').count(), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
