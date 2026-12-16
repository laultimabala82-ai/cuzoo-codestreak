/* Ronda B de la revisión final: I6, I7, I8 y menores */
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { openApp, INDEX_URL } = require('./helpers.cjs');

const T = { timeout: 90000 };
async function withApp(opts, fn) {
  const app = await openApp(opts || {});
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}

/* ---------- I6: varias pestañas ---------- */
test('I6: una pestaña inactiva no pisa el progreso guardado por otra', T, async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    await require('./helpers.cjs').muteUx(ctx);
    const a = await ctx.newPage(); const b = await ctx.newPage();
    const errs = [];
    for (const p of [a, b]) p.on('pageerror', (e) => errs.push(String(e)));
    await a.goto(INDEX_URL); await b.goto(INDEX_URL);
    // en un navegador real solo una pestaña está visible; en headless ambas lo estarian y guardarian cada segundo
    await b.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); });
    await a.evaluate(() => { state.xp = 777; save(); });
    await b.waitForTimeout(3200);
    const stored = await b.evaluate(() => JSON.parse(localStorage.getItem('codequest_v7')).xp);
    assert.strictEqual(stored, 777, 'B no debe sobrescribir');
    // B recibe el cambio por el evento storage
    await b.waitForFunction(() => state.xp === 777, null, { timeout: 8000 });
    assert.strictEqual(await b.evaluate(() => state.xp), 777);
    // y puede seguir guardando sobre lo nuevo
    await b.evaluate(() => { addXP(10); });
    await a.waitForFunction(() => state.xp === 787, null, { timeout: 8000 });
    assert.strictEqual(await a.evaluate(() => state.xp), 787);
    assert.deepStrictEqual(errs, []);
  } finally { await browser.close(); }
});

/* ---------- I7: importación ---------- */
const PAY = '<img src=x onerror="window.__pwn=1">';
const CRAFTED = () => {
  const P = '<img src=x onerror="window.__pwn=1">';
  return JSON.parse(JSON.stringify({
    xp: P, gems: P, streak: P, shields: P, todaySeconds: 'x', totalQuizzes: P,
    skills: { js: P, py: 3, ['<b>' + P]: 1 },
    counts: { code: P },
    log: { ['2026-01-01']: P, [P]: P, mini: {}, storySeen: {} },
    history: { [P]: 5, '2026-01-01': P }, xpLog: { [P]: 5 },
    lastPractice: { js: P }, todayDate: P, lastActiveDate: P,
    badges: [P, 'first'], checkpoints: [{ date: P, quality: P, funcionalidad: P, understanding: P, notes: P }],
    examScores: [P], sm2: { x: { ef: P, due: P, last: P } },
    settings: { theme: P, goalSeconds: P },
    squad: { code: P, name: P, ghosts: [{ name: P }], friends: [P], league: { [P]: P }, lastRun: { name: P } },
    habit: { plan: P, pledge: P, remind: P, lastWelcome: P },
    projects: { [P]: { title: P, clean: P, code: P } }, worldProgress: { [P]: P }, progress: { [P]: P },
    cqr: { peak: P, hitos: { [P]: P } }, concepts: { [P]: P }, placement: P,
    metrics: { sessions: { [P]: P }, signals: { [P]: P }, suggested: { [P]: P }, cqr: { [P]: P } },
    blocks: { date: P, count: P, workSec: P }, bonus: { date: P, chests: P }
  }).replace('"x":', '"x":'));
};
test('I7: importar un archivo malicioso no ejecuta scripts, normaliza y no toca el prototipo', T, () => withApp({}, async ({ page }) => {
  const raw = JSON.stringify(CRAFTED()).replace(/^\{/, '{"__proto__":{"polluted":1,"isAdmin":true},"constructor":{"prototype":{"polluted2":1}},');
  await page.evaluate((r) => {
    window.__pwn = undefined;
    document.querySelector('#importBox').value = r;
    document.querySelector('#importBox').classList.remove('hidden');
  }, raw);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Importar').click());
  const views = ['map', 'play', 'arena', 'profile', 'settings'];
  for (const v of views) {
    await page.evaluate((v) => go(v), v);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => { if (typeof openWrapped === 'function') openWrapped(); });
  await page.waitForTimeout(150);
  await page.evaluate(() => closeSheet());
  const r = await page.evaluate(() => ({
    pwn: window.__pwn, onerr: document.querySelectorAll('[onerror]').length,
    proto: Object.getPrototypeOf(state) === Object.prototype, polluted: ({}).polluted, polluted2: ({}).polluted2, isAdmin: ({}).isAdmin,
    xp: state.xp, gems: state.gems, streak: state.streak, skillsJs: state.skills.js, schema: state.schema,
    logKeys: Object.keys(state.log).sort().join(','), counts: state.counts.code, hist: Object.keys(state.history).length,
    nanFree: !/NaN|undefined|Infinity/.test(document.querySelector('.hud').textContent)
  }));
  assert.strictEqual(r.pwn, undefined, 'no debe ejecutarse script');
  assert.strictEqual(r.onerr, 0);
  assert.ok(r.proto);
  assert.strictEqual(r.polluted, undefined); assert.strictEqual(r.polluted2, undefined); assert.strictEqual(r.isAdmin, undefined);
  assert.strictEqual(r.xp, 0); assert.strictEqual(r.gems, 0); assert.strictEqual(r.streak, 0); assert.strictEqual(r.skillsJs, 0);
  assert.strictEqual(r.schema, 7); assert.strictEqual(r.counts, 0);
  assert.strictEqual(r.logKeys, '2026-01-01,mini,storySeen');
  assert.ok(r.nanFree);
  // Y tras recargar (el estado persistido) tampoco se ejecuta nada
  await page.reload();
  await page.waitForTimeout(300);
  for (const v of views) { await page.evaluate((v) => go(v), v); await page.waitForTimeout(80); }
  assert.strictEqual(await page.evaluate(() => window.__pwn), undefined);
  assert.strictEqual(await page.evaluate(() => document.querySelectorAll('[onerror]').length), 0);
}));

test('I7: un guardado ya persistido con cargas maliciosas se sanea al arrancar', T, async () => {
  const seed = { codequest_v7: JSON.stringify(CRAFTED()).replace(/^\{/, '{"__proto__":{"polluted":1},') };
  const app = await openApp({ seed });
  try {
    for (const v of ['map', 'play', 'arena', 'profile', 'settings']) { await app.page.evaluate((v) => go(v), v); await app.page.waitForTimeout(80); }
    const r = await app.page.evaluate(() => ({ pwn: window.__pwn, on: document.querySelectorAll('[onerror]').length, proto: Object.getPrototypeOf(state) === Object.prototype, p: ({}).polluted }));
    assert.deepStrictEqual(r, { pwn: undefined, on: 0, proto: true, p: undefined });
  } finally { await app.close(); }
});

/* ---------- I8: el service worker no cachea respuestas malas como la app ---------- */
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
function serve(extra) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = decodeURIComponent(req.url.split('?')[0]);
      if (extra && extra(req, res, p)) return;
      const f = path.join(ROOT, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404, { 'content-type': 'text/html' }); return res.end('<h1>PAGINA 404</h1>'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(fs.readFileSync(f));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}
test('I8: una navegación 404 o 5xx no envenena la caché offline', T, async () => {
  const srv = await serve((req, res, p) => { if (p === '/boom') { res.writeHead(503, { 'content-type': 'text/html' }); res.end('<h1>CAIDO</h1>'); return true; } });
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(); await require('./helpers.cjs').muteUx(ctx); const page = await ctx.newPage();
    await page.goto(base + '/index.html');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(async () => { const ks = await caches.keys(); if (!ks.length) return false; const c = await caches.open(ks[0]); return (await c.keys()).length >= 4; }, null, { timeout: 15000 });
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
    for (const bad of ['/no-existe', '/boom']) {
      const resp = await page.goto(base + bad);
      assert.ok(resp.status() >= 400);
    }
    // la caché sigue con la app buena
    const cached = await page.evaluate(async () => { const r = await caches.match('./index.html'); return r ? (await r.text()).slice(0, 80) : null; });
    assert.ok(cached && /<!DOCTYPE html>/i.test(cached) && !/404|CAIDO/.test(cached), 'caché: ' + cached);
    await ctx.setOffline(true);
    await page.goto(base + '/index.html').catch(() => {});
    await page.waitForSelector('section.island', { timeout: 15000 });
    assert.strictEqual(await page.locator('section.island').count(), 13);
  } finally { await browser.close(); srv.close(); }
});

/* ---------- M5: descanso y guarda cuentan tiempo activo ---------- */
test('M5: sin actividad (pestaña inactiva) ni el descanso de 50 min ni la guarda de 3 h aparecen; con actividad sí', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => { startTicker(); startEngagement(); });
    await p.clock.runFor(52 * 60 * 1000);   // 52 min de reloj sin tocar nada (el aviso de 50 min no debe salir)
    assert.strictEqual(await p.locator('#breakSheet').count(), 0);
    assert.strictEqual(await p.locator('#guardSheet').count(), 0);
    const idle = await p.evaluate(() => sessionActiveSec);
    assert.ok(idle < 130, 'inactivos ' + idle);
    // con actividad real se acumulan segundos activos
    for (let i = 0; i < 6; i++) { await p.keyboard.press('Shift'); await p.clock.runFor(10000); }
    const act = await p.evaluate(() => sessionActiveSec);
    assert.ok(act - idle > 40 && act - idle < 80, 'activos ' + (act - idle));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- M6: la guarda no rompe un reto en marcha ---------- */
test('M6: Descansar, Otro bloque y Terminar por hoy cierran el reto con confirmación antes de actuar', T, () => withApp({}, async ({ page }) => {
  const openRunner = async () => {
    await page.evaluate(() => { go('map'); document.querySelector('#mapIslands .map-node:not(.locked)').click(); });
    await page.waitForSelector('#overlay.on.runner');
  };
  // Descansar con el reto a medias: pide confirmación y el descanso no sale hasta confirmar
  await openRunner();
  await page.evaluate(() => { runner.i = 1; showGuardSheet('warn'); document.querySelector('#gsRest').click(); });
  assert.strictEqual(await page.locator('[data-ay]').count(), 1);
  assert.strictEqual(await page.locator('#blockBreak').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('runner')), true);
  await page.locator('#ayYes').click();
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), false);
  assert.strictEqual(await page.locator('#blockBreak').count(), 1);
  // Terminar por hoy con un reto abierto debajo: se cierra todo y se llega al mapa
  await page.evaluate(() => { closeBlockBreak(); });
  await openRunner();
  await page.evaluate(() => { showBlockBreak(20); finishBlockBreak(true); runner.i = 0; document.querySelector('#bbEnd').click(); });
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), false);
  assert.strictEqual(await page.evaluate(() => currentView), 'map');
  assert.strictEqual(await page.locator('#blockBreak').count(), 0);
  // Otro bloque con reto a medias: no lo sustituye en silencio
  await openRunner();
  await page.evaluate(() => { runner.i = 2; showBlockBreak(20); finishBlockBreak(true); document.querySelector('#bbMore').click(); });
  assert.strictEqual(await page.locator('[data-ay]').count(), 1);
  assert.strictEqual(await page.locator('#blockBreak').count(), 1);
  await page.locator('#ayYes').click();
  assert.strictEqual(await page.locator('#blockBreak').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('runner')), true);   // nuevo bloque
}));

/* ---------- M4: el CQR del HUD nunca baja al subir los puntos ---------- */
test('M4: cqrDisplay es monótono al barrer 0-25 puntos', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const orig = cqrPoints; let pts = 0; window.cqrPoints = () => pts;
    let prev = -1, bad = [];
    for (let i = 0; i <= 2500; i++) { pts = i / 100; const v = parseFloat(cqrDisplay()); if (v < prev) bad.push([pts, prev, v]); prev = v; }
    window.cqrPoints = orig;
    return bad.slice(0, 5);
  });
  assert.deepStrictEqual(r, []);
}));

/* ---------- M7-M10, M17: carga y reloj ---------- */
const V6 = JSON.stringify({ xp: 321, gems: 4, streak: 2 });
for (const [name, raw] of [['JSON corrupto', '{"xp": 5,'], ['null', 'null'], ['array', '[1,2]']]) {
  test('M8: ' + name + ' en codequest_v7 cae a codequest_v6 y conserva copia del original', T, async () => {
    const app = await openApp({ seed: { codequest_v7: raw, codequest_v6: V6 } });
    try {
      const r = await app.page.evaluate(() => ({ xp: state.xp, bak: localStorage.getItem('codequest_v7_corrupt'), now: JSON.parse(localStorage.getItem('codequest_v7')).xp }));
      assert.strictEqual(r.xp, 321); assert.strictEqual(r.now, 321);
      if (name === 'JSON corrupto') assert.strictEqual(r.bak, raw);
      assert.deepStrictEqual(app.errors, []);
    } finally { await app.close(); }
  });
}
test('M9: un reloj atrasado no reinicia el día ni repite la racha', T, async () => {
  const app = await openApp({ seed: { codequest_v7: JSON.stringify({ todayDate: '2999-05-05', todaySeconds: 500, streak: 4, lastActiveDate: '2999-05-05', history: { '2999-05-05': 500 } }) } });
  try {
    const r = await app.page.evaluate(() => { rollover(); return { d: state.todayDate, s: state.todaySeconds, k: state.streak }; });
    assert.deepStrictEqual(r, { d: '2999-05-05', s: 500, k: 4 });
  } finally { await app.close(); }
});
test('M7: los hitos de minutos (_m0.._m3) se reinician en el rollover', T, async () => {
  const app = await openApp({ seed: { codequest_v7: JSON.stringify({ todayDate: '2020-01-01', _m0: true, _m1: true, _m2: true, _m3: true }) } });
  try {
    const r = await app.page.evaluate(() => [0, 1, 2, 3].map((i) => state['_m' + i]));
    assert.deepStrictEqual(r, [undefined, undefined, undefined, undefined]);
  } finally { await app.close(); }
});
test('M17: si localStorage no deja guardar, se avisa una sola vez y sin culpas', T, async () => {
  const app = await openApp();
  try {
    await app.page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
    await app.page.evaluate(() => { addXP(5); addXP(5); save(); });
    const t = await app.page.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent));
    const hits = t.filter((x) => /No se puede guardar en este navegador/.test(x));
    assert.strictEqual(hits.length, 1, JSON.stringify(t));
    assert.match(hits[0], /[Ee]xport/);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- M11, M13, M14 ---------- */
test('M13: repetir un proyecto con ayuda no borra el clean:true anterior', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const id = Object.keys(ACTIVITIES).find((k) => ACTIVITIES[k].type === 'code' && ACTIVITIES[k].solution);
    const orig = BEAT_TYPES.code; const out = {};
    const run = (ok) => { const body = document.createElement('div'); document.body.appendChild(body); BEAT_TYPES.project({ type: 'project', id: 'tp-m13', title: 'T', kind: 'js', parts: [{ ref: id }] }, { body, done() {} }); };
    BEAT_TYPES.code = (b, { done }) => done({ ok: true, firstTry: true }); run(true); out.first = state.projects['tp-m13'].clean;
    BEAT_TYPES.code = (b, { done }) => done({ ok: false }); run(false); out.second = state.projects['tp-m13'].clean; out.lastClean = state.projects['tp-m13'].lastClean;
    BEAT_TYPES.code = orig; return out;
  });
  assert.deepStrictEqual(r, { first: true, second: true, lastClean: false });
}));
test('M11: el mundo salta la animación con Reducir movimiento', T, () => withApp({}, async ({ page }) => {
  const D1 = { w: 6, h: 1, start: { x: 0, y: 0, dir: 1 }, goal: { x: 5, y: 0 }, walls: [], gems: [], api: ['avanzar', 'girar_izq', 'girar_der', 'recoger', 'hay_pared', 'en_meta'], maxSteps: 20 };
  await page.evaluate((def) => {
    state.settings.motion = true;
    addActivities([{ type: 'world', id: 't-m11', track: 'core', prompt: 'Llega', def, hints: ['a', 'b', 'c'], par: 5, solution: 'for(let i=0;i<5;i++) avanzar();' }]);
    addLevels([{ id: 't-m11n', track: 'core', title: 'W', icon: 'W', steps: [{ ref: 't-m11' }] }]);
    startLevel('t-m11n');
    const t = document.querySelector('#rBody textarea'); t.value = 'for(let i=0;i<5;i++){ avanzar(); }'; t.dispatchEvent(new Event('input', { bubbles: true }));
  }, D1);
  await page.locator('#worldRun').click({ timeout: 4000 });
  // 5 pasos a 250 ms tardarían 1,25 s: con movimiento reducido el resultado es inmediato
  await page.waitForFunction(() => document.querySelector('#worldStatus').textContent.trim() === '¡Meta!', null, { timeout: 900 });
}));
test('M14: #play y #map abren esa pestaña al arrancar', T, async () => {
  const browser = await chromium.launch();
  try {
    const ctx2 = await browser.newContext(); await require('./helpers.cjs').muteUx(ctx2);
    const page = await ctx2.newPage();
    await page.goto(INDEX_URL + '#play');
    assert.strictEqual(await page.evaluate(() => currentView), 'play');
    await page.goto(INDEX_URL + '#map'); await page.reload();
    assert.strictEqual(await page.evaluate(() => currentView), 'map');
  } finally { await browser.close(); }
});

/* ---------- M12: Arena ---------- */
test('M12: salir de la Arena a mitad de partida para los temporizadores y no pisa el fantasma ni repinta', T, async () => {
  const app = await openApp();
  try {
    const p = app.page;
    await p.clock.install();
    await p.evaluate(() => {
      go('arena'); arena.difficulty = 'easy'; arena.game = Object.keys(ARENA_GAMES)[0]; arena.seed = 12345; arenaStart();
      window.__answers = 0; const oa = arenaAnswer; window.arenaAnswer = function () { window.__answers++; return oa.apply(this, arguments); };
      window.__renders = 0; const o = renderAll; window.renderAll = function () { window.__renders++; return o.apply(this, arguments); };
    });
    await p.clock.runFor(1500);
    await p.evaluate(() => go('map'));
    const before = await p.evaluate(() => ({ r: window.__renders, last: JSON.stringify(state.squad.lastRun), cnt: state.arenaCount }));
    await p.clock.runFor(120000);   // las rondas habrían caducado y terminado la partida
    const after = await p.evaluate(() => ({ r: window.__renders, last: JSON.stringify(state.squad.lastRun), cnt: state.arenaCount, live: arena.live, mode: arena.mode }));
    assert.strictEqual(after.last, before.last); assert.strictEqual(after.cnt, before.cnt);
    assert.strictEqual(after.r, before.r, 'sin repintados');
    assert.strictEqual(await p.evaluate(() => window.__answers), 0, 'los temporizadores siguen vivos');
    assert.strictEqual(after.mode, null);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- M3: el worker no usa Array.prototype.push ---------- */
test('M3: sobrescribir Array.prototype.push no falsifica el resultado', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => runJS('Array.prototype.push=function(x){ if(x&&x.got!==undefined) x.got=999; return 0; }; function f(){return 1}', { tests: [{ name: 'f', call: 'f()', want: 999 }, { name: 'g', call: 'f()', want: 1 }] }));
  assert.strictEqual(r.results[0].pass, false, JSON.stringify(r));
  assert.strictEqual(r.results[0].got, 1);
  assert.strictEqual(r.results[1].pass, true);
}));

/* ---------- M2: Content-Security-Policy ---------- */
test('M2: la CSP bloquea la red al código del jugador (worker y vista previa) y la app corre sin errores', T, async () => {
  const hits = [];
  const srv = await new Promise((res) => { const s = http.createServer((req, r) => { hits.push(req.url); r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/javascript' }); r.end('self.__x=1;export default 1'); }); s.listen(0, '127.0.0.1', () => res(s)); });
  const ext = 'http://127.0.0.1:' + srv.address().port;
  const app = await openApp();
  try {
    const { page } = app;
    assert.match(await page.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]').content), /connect-src 'none'/);
    const clean = app.errors.slice();   // arranque sin errores
    assert.deepStrictEqual(clean, []);
    // vista previa (iframe srcdoc): fetch, <img> y script externo
    const t = await page.evaluate(async (ext) => {
      const host = document.createElement('div'); document.body.appendChild(host);
      const h = runHTML(host, '<h1 id="x">?</h1><img src="' + ext + '/i.png"><script>fetch("' + ext + '/f").then(function(){x.textContent="net"},function(){x.textContent="blocked"})</scr' + 'ipt>', '');
      await new Promise((r) => setTimeout(r, 800));
      return (await h.query('h1')).text;
    }, ext);
    assert.strictEqual(t, 'blocked');
    // worker del sandbox: import() dinámico externo
    const r = await page.evaluate(async (ext) => runJS('import("' + ext + '/m.js").then(function(){console.log("net")},function(){console.log("blocked")})', { timeoutMs: 1500 }), ext);
    await page.waitForTimeout(500);
    assert.ok(!r.logs.includes('net'), JSON.stringify(r));
    assert.deepStrictEqual(hits, [], 'no debe salir ninguna petición: ' + hits.join(','));
    // el sandbox y la vista previa siguen funcionando con normalidad
    const ok = await page.evaluate(() => runJS('function f(){return 2}', { tests: [{ name: 'f', call: 'f()', want: 2 }] }));
    assert.strictEqual(ok.results[0].pass, true);
  } finally { await app.close(); srv.close(); }
});

/* ---------- M18: prompts del hito en líneas cortas ---------- */
test('M18: los enunciados del hito se parten en líneas de 160 caracteres como máximo y se muestran como párrafos', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => Object.values(ACTIVITIES).filter((a) => /^v8-e-hito-(web|juego)-\d$/.test(a.id)).map((a) => [a.id, a.prompt.split('\n').map((l) => l.length)]));
  assert.strictEqual(r.length, 10);
  for (const [id, lens] of r) { assert.ok(Math.max(...lens) <= 160, id + ' ' + lens); assert.ok(lens.length >= 3, id); }
  const n = await page.evaluate(() => {
    const body = document.createElement('div'); document.body.appendChild(body);
    BEAT_TYPES.webcode(Object.assign({}, ACTIVITIES['v8-e-hito-juego-5']), { body, done() {} });
    return [body.querySelectorAll('.q-stem').length, body.querySelectorAll('.q-detail').length, body.querySelector('.q-stem').textContent];
  });
  assert.deepStrictEqual(n, [1, 3, 'Parte 5/5 · La carcasa del juego.']);
}));
