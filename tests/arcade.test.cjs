const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 60000 };
const noOverflow = (page) => page.evaluate(() => {
  const s = document.querySelector('#miniGame .mg-sheet');
  return document.documentElement.scrollWidth <= window.innerWidth + 1 && (!s || s.scrollWidth <= s.clientWidth + 1);
});
async function until(p, sel) {
  for (let i = 0; i < 40; i++) {
    if (await p.locator(sel).count()) return;
    await p.clock.runFor(400);
    await p.waitForTimeout(60);
  }
  throw new Error('no apareció ' + sel);
}
const typeEnter = async (page, v) => { await page.fill('.arc-in', v); await page.press('.arc-in', 'Enter'); };
async function rushFirst(page) {
  for (let i = 0; i < 20; i++) {
    const c = await page.evaluate(() => miniGame.r.enemies.filter((e) => !e.dead).map((e) => e.snip.code)[0] || null);
    if (c) return c;
    await page.clock.runFor(500);
  }
  throw new Error('sin enemigos');
}

test('arcade: tarjetas en Jugar, bloqueo si falta contenido', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    await app.page.evaluate(() => go('play'));
    for (const id of ['comandorush', 'batalla', 'bitrunner']) assert.strictEqual(await app.page.locator('#arcadeList .mg-card[data-game="' + id + '"]:not([disabled])').count(), 1);
    await app.page.evaluate(() => { window.__o = ARC_OBSTACLES.splice(0, ARC_OBSTACLES.length - 3); renderArcadeCards(); });
    assert.strictEqual(await app.page.locator('#arcadeList .mg-card[data-game="bitrunner"][disabled]').count(), 1);
    await app.page.evaluate(() => { ARC_OBSTACLES.unshift(...window.__o); renderArcadeCards(); });
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('rush: teclear mata, fallar no mata, fin por vidas con XP >= 0, sin desbordes', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    const xp0 = await p.evaluate(() => state.xp);
    await p.evaluate(() => startMiniGame('comandorush'));
    const c = await rushFirst(p);
    assert.ok(await noOverflow(p));
    await typeEnter(p, 'zzz');
    assert.strictEqual(await p.evaluate(() => miniGame.r.kills), 0);
    assert.strictEqual(await p.evaluate(() => miniGame.r.enemies.filter((e) => !e.dead).length) > 0, true);
    await typeEnter(p, '  ' + c + ' ');
    assert.strictEqual(await p.evaluate(() => miniGame.r.kills), 1);
    assert.ok(await p.evaluate(() => miniGame.r.score) > 0);
    assert.ok((await p.locator('#arcWhy').innerText()).includes('Qué hace'));
    assert.ok(await noOverflow(p));
    await p.clock.runFor(400000);
    await p.waitForSelector('#mgResults');
    assert.ok(await p.evaluate(() => state.xp) >= xp0);
    assert.ok(await noOverflow(p));
    const rec = await p.evaluate(() => state.log.mini.comandorush);
    assert.strictEqual(rec.plays, 1); assert.ok(rec.kills >= 1);
    assert.ok((await p.locator('#mgLearned').innerText()).includes('Lo que practicaste'));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('rush: pausa detiene todo, salir limpia temporizadores', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => startMiniGame('comandorush'));
    await rushFirst(p);
    await p.click('#mgPause');
    const t0 = await p.evaluate(() => JSON.stringify(miniGame.r.enemies.map((e) => e.t)));
    await p.clock.runFor(8000);
    assert.strictEqual(await p.evaluate(() => JSON.stringify(miniGame.r.enemies.map((e) => e.t))), t0);
    await p.click('#arcResume');
    await p.clock.runFor(2000);
    assert.notStrictEqual(await p.evaluate(() => JSON.stringify(miniGame.r.enemies.map((e) => e.t))), t0);
    await p.evaluate(() => { window.__g = miniGame; });
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.locator('#arcQuit').count(), 1);
    await p.click('#arcQuitYes');
    assert.strictEqual(await p.locator('#miniGame').count(), 0);
    assert.deepStrictEqual(await p.evaluate(() => [miniGame, window.__g.dead]), [null, true]);
    await p.clock.runFor(30000);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('rush: movimiento reducido funciona sin sacudidas', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { state.settings.motion = true; });
    await p.evaluate(() => startMiniGame('comandorush'));
    const c = await rushFirst(p);
    await typeEnter(p, 'zzz');
    assert.strictEqual(await p.locator('.arc-shake').count(), 0);
    await typeEnter(p, c);
    assert.strictEqual(await p.evaluate(() => miniGame.r.kills), 1);
    await p.clock.runFor(400000);
    await p.waitForSelector('#mgResults');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('cqr: la evidencia del arcade respeta el tope diario', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => startMiniGame('comandorush'));
    const c = await rushFirst(p);
    await typeEnter(p, c);
    assert.strictEqual((await p.evaluate(() => arcadeToday())).ev, 1);
    await p.evaluate(() => { state.arcade.ev = 12; });
    await p.evaluate(() => closeMiniGame());
    const before = await p.evaluate(() => JSON.stringify(state.concepts));
    await p.evaluate(() => startMiniGame('comandorush'));
    for (let i = 0; i < 3; i++) { const cc = await rushFirst(p); await typeEnter(p, cc); await p.clock.runFor(100); }
    assert.strictEqual(await p.evaluate(() => JSON.stringify(state.concepts)), before);
    assert.strictEqual((await p.evaluate(() => arcadeToday())).ev, 12);
    // tope de XP: con 240 ya ganados no se suma más
    await p.evaluate(() => { state.arcade.xp = 240; window.__x = state.xp; });
    await p.clock.runFor(400000);
    await p.waitForSelector('#mgResults');
    assert.strictEqual(await p.evaluate(() => state.xp), await p.evaluate(() => window.__x));
  } finally { await app.close(); }
});

test('runner: comando correcto supera, fallos y tiempo terminan con amabilidad', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => startMiniGame('bitrunner'));
    await p.clock.runFor(500);
    const show = await p.evaluate(() => miniGame.r.obst[0].def.show);
    await typeEnter(p, show);
    assert.strictEqual(await p.evaluate(() => miniGame.r.cleared), 1);
    assert.ok(await noOverflow(p));
    for (let i = 0; i < 3; i++) { await p.clock.runFor(600); await typeEnter(p, 'xxxxxxxx'); }
    await p.waitForSelector('#mgResults');
    assert.match(await p.locator('#mgResults h3').innerText(), /Casi/);
    assert.ok(await noOverflow(p));
    assert.strictEqual(await p.evaluate(() => state.log.mini.bitrunner.plays), 1);
    // por tiempo
    await p.click('#mgAgain');
    await p.clock.runFor(120000);
    await p.waitForSelector('#mgResults');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('batalla: victoria da estrellas una sola vez; errores y bucles infinitos no rompen', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => startMiniGame('batalla', { battle: 'b01' }));
    await p.fill('.ed-ta', 'while(true){}');
    await p.click('#batRun');
    await until(p, '#batErr:not([hidden])');
    await p.fill('.ed-ta', 'atacar(');
    await p.click('#batRun');
    await until(p, '#batErr:not([hidden])');
    assert.match(await p.locator('#batErr').innerText(), /sintaxis/i);
    await p.fill('.ed-ta', 'atacar();');
    const xp0 = await p.evaluate(() => state.xp);
    await p.click('#batRun');
    await until(p, '#mgResults');
    const xp1 = await p.evaluate(() => state.xp);
    assert.ok(xp1 > xp0);
    assert.strictEqual(await p.evaluate(() => state.log.mini.batalla.stars.b01), 3);
    assert.ok(await noOverflow(p));
    await p.click('#mgAgain');
    await p.fill('.ed-ta', 'atacar();');
    await p.click('#batRun');
    await until(p, '#mgResults');
    assert.strictEqual(await p.evaluate(() => state.xp), xp1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('batalla: código que intenta falsificar el resultado no gana', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    const r = await p.evaluate(async () => {
      const def = ARC_BATTLES.find((b) => b.id === 'b12');
      const evil = 'try{postMessage({t:"done",ok:true,results:[{got:{acts:Array(40).fill("atacar_0"),err:null}}]})}catch(e){}\n' +
        'try{Object.getOwnPropertyNames(self).forEach(function(k){try{if(typeof self[k]==="function"&&/^__b/.test(k))self[k]()}catch(e){}})}catch(e){}\n' +
        'try{self.onmessage=null;self.acts=["atacar"];window={}}catch(e){}\n';
      const s = await simulateBattle(def, evil);
      return { ok: s.ok, win: s.rp && s.rp.win };
    });
    assert.notStrictEqual(r.win, true);
    const good = await p.evaluate(async () => { const d = ARC_BATTLES.find((b) => b.id === 'b12'); const s = await simulateBattle(d, d.solutionCode); return s.ok && s.rp.win; });
    assert.strictEqual(good, true);
  } finally { await app.close(); }
});

test('arcade: tarjeta Cómo se juega sale antes de empezar (UX activo)', T, async () => {
  const app = await openApp({ ux: true });
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { const t = document.getElementById('tourOverlay'); if (t) t.remove(); state.settings.tourDone = true; });
    await p.evaluate(() => startMiniGame('comandorush'));
    await p.waitForSelector('#coachCard');
    assert.match(await p.locator('#coachCard').innerText(), /Comando Rush/);
    await p.clock.runFor(5000);
    assert.strictEqual(await p.evaluate(() => !!miniGame.r), false);
    await p.click('[data-coach-ok]');
    await p.clock.runFor(1000);
    assert.strictEqual(await p.evaluate(() => !!miniGame.r), true);
  } finally { await app.close(); }
});

test('arcade: insignias registradas', T, async () => {
  const app = await openApp();
  try {
    const n = await app.page.evaluate(() => ['rush25', 'rushboss', 'combo15', 'bots3', 'bots12', 'run300', 'arcade3'].filter((id) => BADGES.some((b) => b.id === id && b.desc && b.emoji && typeof b.check === 'function')).length);
    assert.strictEqual(n, 7);
  } finally { await app.close(); }
});
