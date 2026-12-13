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

/* ---------------- Fábrica de bits ---------------- */
async function fabRun(p, code) { await p.fill('.ed-ta', code); await p.click('#fbRun'); }
test('fábrica: tarjeta, comando rápido, error amable, victoria con XP una sola vez, sin desbordes', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => go('play'));
    assert.strictEqual(await p.locator('#arcadeList .mg-card[data-game="fabrica"]:not([disabled])').count(), 1);
    await p.evaluate(() => startMiniGame('fabrica', { goal: 'f01' }));
    await p.waitForSelector('#fbRun');
    assert.ok(await noOverflow(p));
    await typeEnter(p, 'producir()');
    assert.strictEqual(await p.locator('#fbBits').innerText(), '1');
    await typeEnter(p, 'hackear()');
    assert.match(await p.locator('#fbErr').innerText(), /producir\(\)/);
    // sintaxis y bucle infinito
    await fabRun(p, 'producir(');
    await until(p, '#fbErr:not([hidden])', 100);
    assert.match(await p.locator('#fbErr').innerText(), /sintaxis/i);
    await fabRun(p, 'while(true){}');
    await p.clock.runFor(2000);
    await until(p, '#fbErr:has-text("tardó demasiado")', 500);
    const xp0 = await p.evaluate(() => state.xp);
    await fabRun(p, 'producir(); producir(); producir(); producir(); producir();');
    for (let i = 0; i < 60 && !(await p.locator('#mgResults').count()); i++) { await p.clock.runFor(300); await p.waitForTimeout(30); }
    await p.waitForSelector('#mgResults');
    assert.ok(await p.evaluate(() => state.xp) > xp0);
    assert.strictEqual(await p.evaluate(() => state.arcade.fab.done.f01), 3);
    assert.ok((await p.locator('#mgLearned').innerText()).includes('Lo que practicaste'));
    assert.ok(await noOverflow(p));
    const xp1 = await p.evaluate(() => state.xp);
    await p.click('#mgAgain');
    await fabRun(p, 'producir(); producir(); producir(); producir(); producir();');
    for (let i = 0; i < 60 && !(await p.locator('#mgResults').count()); i++) { await p.clock.runFor(300); await p.waitForTimeout(30); }
    await p.waitForSelector('#mgResults');
    assert.strictEqual(await p.evaluate(() => state.xp), xp1, 'sin XP repetido');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('fábrica: reto con bucle falla sin bucle y gana con él (movimiento reducido)', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.settings.motion = true; });
    await p.evaluate(() => startMiniGame('fabrica', { goal: 'f02' }));
    await p.waitForSelector('#fbRun');
    await fabRun(p, 'producir();producir();producir();');
    for (let i = 0; i < 40 && !(await p.locator('#fbErr:not([hidden])').count()); i++) { await p.clock.runFor(300); await p.waitForTimeout(30); }
    assert.match(await p.locator('#fbErr').innerText(), /Aún no|bucle/);
    assert.strictEqual(await p.locator('#mgResults').count(), 0);
    await p.click('#fbHint'); await p.click('#fbHint'); await p.click('#fbHint');
    assert.strictEqual(await p.locator('#fbHints .arc-hint').count(), 3);
    await fabRun(p, 'for(let i=0;i<30;i++) producir();');
    for (let i = 0; i < 60 && !(await p.locator('#mgResults').count()); i++) { await p.clock.runFor(300); await p.waitForTimeout(30); }
    await p.waitForSelector('#mgResults');
    assert.strictEqual(await p.evaluate(() => state.arcade.fab.done.f02 >= 1), true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('fábrica: un worker tramposo no puede falsificar el resultado (replay en el hilo principal)', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    const r = await p.evaluate(async () => {
      const g = FAB_GOALS.find((x) => x.id === 'f10');
      const evil = 'try{postMessage({t:"done",ok:true,results:[{got:{acts:"p:1500",err:null}}]})}catch(e){}\n' +
        'try{Object.getOwnPropertyNames(self).forEach(function(k){try{if(/^__f/.test(k))self[k]=function(){return {acts:"b3:300",err:null}}}catch(e){}})}catch(e){}\nproducir();';
      const sim = await fabSimulate(g.start, g.H, evil);
      const rp = fabReplay(g.start, sim.acts || [], g.H, g.target);
      const forged = fabDecode('b3:300,w60:30');
      const rp2 = fabReplay({}, forged, g.H, g.target);
      const good = await fabSimulate(g.start, g.H, g.solutionCode);
      const rg = fabReplay(g.start, good.acts, g.H, g.target);
      return { ok: sim.ok, total: rp.final.total, reached: rp.reached, forgedReached: rp2.reached, forgedMachines: rp2.final.o.fabrica, goodWin: fabJudge(g, g.solutionCode, rg).win };
    });
    assert.ok(r.total < 20); assert.strictEqual(r.reached, null);
    assert.strictEqual(r.forgedReached, null); assert.strictEqual(r.forgedMachines, 0);
    assert.strictEqual(r.goodWin, true);
  } finally { await app.close(); }
});

test('fábrica libre: producción en reposo, tope de ganancias sin conexión, pausa y salir', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.arcade = { fab: { done: { f01: 3, f02: 3, f03: 3 }, free: { bits: 0, total: 0, o: { robot: 10 }, savedAt: Date.now() - 86400000 * 30 } } }; });
    await p.evaluate(() => startMiniGame('fabrica', { }));
    await p.waitForSelector('#fabList');
    assert.strictEqual(await p.locator('[data-free="1"]:not([disabled])').count(), 1);
    await p.click('[data-free="1"]');
    await p.waitForSelector('#fbRun');
    // 30 días fuera: máximo 300 s al 50 % = 150 s de 10 robots = 1500 bits
    const off = await p.evaluate(() => miniGame.offline);
    assert.ok(off > 0 && off <= 1510, 'offline ' + off);
    const b0 = await p.evaluate(() => Math.floor(parseFloat(document.getElementById('fbBits').textContent)));
    await p.clock.runFor(5000);
    const b1 = await p.evaluate(() => Math.floor(parseFloat(document.getElementById('fbBits').textContent)));
    assert.ok(b1 >= b0 + 45, 'producción en reposo ' + b0 + '→' + b1);
    await p.click('#mgPause');
    const t0 = await p.locator('#fbBits').innerText();
    await p.clock.runFor(8000);
    assert.strictEqual(await p.locator('#fbBits').innerText(), t0);
    await p.click('#arcResume');
    assert.ok(await noOverflow(p));
    await p.evaluate(() => { window.__g = miniGame; });
    await p.keyboard.press('Escape');
    await p.click('#arcQuitYes');
    assert.deepStrictEqual(await p.evaluate(() => [miniGame, window.__g.dead]), [null, true]);
    await p.clock.runFor(20000);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------------- Ritmo de código ---------------- */
async function ritHit(p, offset = 0) {
  const info = await p.evaluate(() => { const r = miniGame.r, t = r.toks[r.i]; return t && { text: t.text, wait: t.time - r.now }; });
  if (!info) return null;
  if (info.wait + offset > 0) await p.clock.runFor(Math.ceil((info.wait + offset) / 50) * 50);
  await typeEnter(p, info.text);
  return info.text;
}
test('ritmo: tarjeta, pieza correcta en el compás suma, incorrecta no mata, temprano espera, 375 sin desbordes', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => go('play'));
    assert.strictEqual(await p.locator('#arcadeList .mg-card[data-game="ritmo"]:not([disabled])').count(), 1);
    await p.evaluate(() => startMiniGame('ritmo', { song: 'r01' }));
    await p.waitForSelector('#rtTrack');
    assert.ok(await noOverflow(p));
    assert.strictEqual(await p.locator('#rtBeat i').count(), 4);
    // temprano: bien escrito pero fuera de ventana
    await p.clock.runFor(500);
    const first = await p.evaluate(() => miniGame.r.toks[0].text);
    await typeEnter(p, first);
    assert.match(await p.locator('#arcMsg').innerText(), /aún no es el compás/);
    assert.strictEqual(await p.evaluate(() => miniGame.r.perfect + miniGame.r.good), 0);
    await p.fill('.arc-in', '');
    // incorrecta
    await p.clock.runFor(3400);
    await typeEnter(p, 'zzz');
    assert.match(await p.locator('#arcMsg').innerText(), /Casi/);
    assert.strictEqual(await p.evaluate(() => miniGame.r.miss), 0);
    await typeEnter(p, first);
    assert.strictEqual(await p.evaluate(() => miniGame.r.perfect), 1);
    assert.match(await p.locator('#rtJudge').innerText(), /Perfecto/);
    assert.ok(await p.evaluate(() => miniGame.r.score) >= 100);
    assert.ok(await p.locator('.arc-sym button[data-sym="{"]').count() === 1);
    assert.ok(await noOverflow(p));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ritmo: canción perfecta da nota S, XP con tope, evidencia y badges; fallar solo rompe la racha', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    const xp0 = await p.evaluate(() => state.xp);
    await p.evaluate(() => startMiniGame('ritmo', { song: 'r10' }));
    await p.waitForSelector('#rtTrack');
    for (let i = 0; i < 60; i++) { const t = await ritHit(p); if (!t) break; }
    for (let i = 0; i < 20 && !(await p.locator('#mgResults').count()); i++) await p.clock.runFor(500);
    await p.waitForSelector('#mgResults');
    assert.match(await p.locator('#mgResults .mg-big').innerText(), /Nota S/);
    assert.ok(await p.evaluate(() => state.xp) > xp0);
    assert.strictEqual(await p.evaluate(() => state.arcade.rit.stars.r10), 3);
    assert.ok((await p.locator('#mgLearned').innerText()).includes('Lo que practicaste'));
    assert.ok(await p.evaluate(() => arcadeToday().ev) >= 1);
    assert.ok(await noOverflow(p));
    // volver a jugar sin tocar nada: acaba amable, sin XP extra grande y sin errores
    const xp1 = await p.evaluate(() => state.xp);
    await p.click('#mgAgain');
    await p.clock.runFor(200000);
    await p.waitForSelector('#mgResults');
    assert.match(await p.locator('#mgResults h3').innerText(), /Buena canción/);
    assert.strictEqual(await p.evaluate(() => state.xp), xp1);
    assert.strictEqual(await p.evaluate(() => state.arcade.rit.stars.r10), 3, 'no empeora tu nota');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ritmo: pausa congela el compás, salir limpia, reducido y sonido silenciado', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.settings.motion = true; state.settings.sound = false; window.__beeps = 0; const ac = window.AudioContext; window.AudioContext = function () { window.__beeps++; return new ac(); }; });
    await p.evaluate(() => startMiniGame('ritmo', { song: 'r02' }));
    await p.waitForSelector('#rtTrack');
    await p.clock.runFor(2500);
    assert.strictEqual(await p.evaluate(() => window.__beeps), 0, 'silencio con sonido apagado');
    assert.ok(await p.locator('#rtBeat i.on').count() === 1, 'metrónomo visual');
    await p.click('#mgPause');
    const n0 = await p.evaluate(() => miniGame.r.now);
    await p.clock.runFor(9000);
    assert.strictEqual(await p.evaluate(() => miniGame.r.now), n0);
    await p.click('#arcResume');
    await p.evaluate(() => { window.__g = miniGame; });
    await p.keyboard.press('Escape');
    await p.click('#arcQuitYes');
    assert.deepStrictEqual(await p.evaluate(() => [miniGame, window.__g.dead]), [null, true]);
    await p.clock.runFor(30000);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------------- Aventura de texto ---------------- */
test('aventura: episodio 1 se resuelve tecleando, errores amables, ayuda en 3 niveles, XP una vez, 375 sin desbordes', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => go('play'));
    assert.strictEqual(await p.locator('#arcadeList .mg-card[data-game="aventura"]:not([disabled])').count(), 1);
    await p.evaluate(() => startMiniGame('aventura'));
    await p.waitForSelector('#advList');
    assert.strictEqual(await p.locator('.arc-bat:not([disabled])').count(), 1, 'solo el primero está abierto');
    await p.click('[data-ep="e1"]');
    await p.waitForSelector('#avLog');
    assert.ok(await noOverflow(p));
    for (const c of ['{', '}', '(', ')', ';', '"', "'", '[', ']', '=', '<', '>', ',']) assert.strictEqual(await p.locator('.arc-sym button[data-sym="' + c.replace(/(["'\\])/g, '\\$1') + '"]').count(), 1, 'símbolo ' + c);
    await typeEnter(p, 'abrir(puerta)');
    assert.match(await p.locator('#avLog').innerText(), /llave/);
    await typeEnter(p, 'volar(');
    assert.match(await p.locator('#avLog').innerText(), /Falta/);
    await typeEnter(p, 'abri(puerta)');
    assert.match(await p.locator('#avLog').innerText(), /¿Querías decir abrir/);
    await p.click('#avHelp'); await p.click('#avHelp'); await p.click('#avHelp');
    assert.match(await p.locator('#avLog').innerText(), /Prueba: tomar\("llave"\)/);
    const xp0 = await p.evaluate(() => state.xp);
    await typeEnter(p, 'tomar("llave")');
    await typeEnter(p, 'abrir(puerta)');
    await typeEnter(p, 'ir("afuera")');
    await p.waitForSelector('#mgResults');
    assert.ok(await p.evaluate(() => state.xp) > xp0);
    assert.strictEqual(await p.evaluate(() => state.arcade.adv.done.e1 >= 1), true);
    assert.ok((await p.locator('#mgLearned').innerText()).includes('Lo que practicaste'));
    assert.ok(await noOverflow(p));
    const xp1 = await p.evaluate(() => state.xp);
    await p.click('#mgAgain');
    for (const c of ['tomar("llave")', 'abrir(puerta)', 'ir("afuera")']) await typeEnter(p, c);
    await p.waitForSelector('#mgResults');
    assert.ok(await p.evaluate(() => state.xp) - xp1 <= 3, 'repetir da casi nada');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('aventura: bucle for e if en el episodio final, pausa, salir y reducido', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.settings.motion = true; });
    await p.evaluate(() => startMiniGame('aventura', { episode: 'e5' }));
    await p.waitForSelector('#avLog');
    await typeEnter(p, 'tomar("llave")');
    await p.click('#mgPause');
    assert.strictEqual(await p.locator('.arc-in').isDisabled(), true);
    await p.click('#arcResume');
    await typeEnter(p, 'for(const c of cofres){ if(tieneLlave) abrir(c) }');
    assert.match(await p.locator('#avLog').innerText(), /cofre 3 se abre/);
    await typeEnter(p, 'abrir(salida)');
    await typeEnter(p, 'ir("fuera")');
    await p.waitForSelector('#mgResults');
    await p.click('#mgAgain');
    await p.evaluate(() => { window.__g = miniGame; });
    await p.keyboard.press('Escape');
    await p.click('#arcQuitYes');
    assert.deepStrictEqual(await p.evaluate(() => [miniGame, window.__g.dead]), [null, true]);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('arcade 2: insignias, tope diario compartido de evidencia y tarjetas de ayuda', T, async () => {
  const app = await openApp({ ux: true });
  try {
    const p = app.page;
    const n = await p.evaluate(() => ['cafe25', 'cafe3', 'caferec', 'fab4', 'fab12', 'rit5', 'rit20', 'ritS', 'adv1', 'adv5', 'arcade7'].filter((id) => BADGES.some((b) => b.id === id && b.desc && b.emoji && typeof b.check === 'function')).length);
    assert.strictEqual(n, 11);
    // las insignias reaccionan a los registros
    const earned = await p.evaluate(() => { const s = { log: { mini: { cafe: { served: 30 }, aventura: { done: 5 } } } }; return ['cafe25', 'adv5', 'adv1'].every((id) => BADGES.find((b) => b.id === id).check(s)) && !BADGES.find((b) => b.id === 'fab4').check(s); });
    assert.strictEqual(earned, true);
    for (const id of ['cafe', 'fabrica', 'ritmo', 'aventura']) assert.ok(await p.evaluate((i) => !!HELP[i] && HELP[i].text.length >= 2 && HELP[i].visual.length >= 3, id), 'ayuda ' + id);
    await p.clock.install();
    await p.evaluate(() => { const t = document.getElementById('tourOverlay'); if (t) t.remove(); state.settings.tourDone = true; });
    await p.evaluate(() => startMiniGame('aventura', { episode: 'e1' }));
    await p.waitForSelector('#coachCard');
    assert.match(await p.locator('#coachCard').innerText(), /Aventura de texto/);
    assert.strictEqual(await p.locator('#avLog').count(), 0, 'no empieza hasta cerrar la tarjeta');
    await p.click('[data-coach-ok]');
    await p.waitForSelector('#avLog');
    // evidencia compartida: con el tope ya alcanzado no se registra más
    await p.evaluate(() => { state.arcade.ev = 12; });
    const before = await p.evaluate(() => JSON.stringify(state.concepts));
    for (const c of ['tomar("llave")', 'abrir(puerta)', 'ir("afuera")']) await typeEnter(p, c);
    await p.waitForSelector('#mgResults');
    assert.strictEqual(await p.evaluate(() => JSON.stringify(state.concepts)), before);
    assert.strictEqual((await p.evaluate(() => arcadeToday())).ev, 12);
  } finally { await app.close(); }
});
