const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openApp } = require('./helpers.cjs');
const T = { timeout: 90000 };
const PHONE = { viewport: { width: 375, height: 667 } };

/* Abre el taller con CQR alto (desbloqueado de verdad). */
async function openWs(page, cqr) {
  await page.evaluate((c) => { window.computeCQR = () => c; go('play'); }, cqr == null ? 150 : cqr);
  await page.click('#wsOpen');
  await page.waitForSelector('#workshop');
}
async function startTpl(page, id, code) {
  await page.click('[data-tpl="' + id + '"]');
  await page.waitForSelector('.ed-ta');
  if (code != null) await page.fill('.ed-ta', code);
}
const run = async (page) => { await page.click('#wsRun'); await page.waitForSelector('iframe.ws-frame'); };
const rep = (page) => page.evaluate(() => wsReport());
const waitRep = (page, fn, arg) => page.waitForFunction(([f, a]) => { const r = wsReport(); return r && new Function('r', 'a', 'return (' + f + ')(r,a)')(r, a); }, [fn.toString(), arg], { timeout: 8000 });

test('taller: se abre, muestra plantillas y corre una plantilla', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    assert.strictEqual(await page.locator('.ws-tpl').count(), 4);
    assert.strictEqual(await page.getAttribute('#workshop', 'role'), 'dialog');
    await startTpl(page, 'carrera');
    const code = await page.inputValue('.ed-ta');
    assert.match(code, /PASO 1: crea tu auto/);
    await page.fill('.ed-ta', code + '\nconst auto = game.sprite("🚗", 180, 340);');
    await run(page);
    assert.strictEqual(await page.getAttribute('iframe.ws-frame', 'sandbox'), 'allow-scripts');
    await page.frameLocator('iframe.ws-frame').locator('canvas').waitFor();
    await waitRep(page, (r) => r.n >= 1);
    // reto amistoso: crear el auto da XP plano y se guarda
    await page.waitForFunction(() => state.workshop.done.car1 === true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('taller: un botón definido por el jugador funciona y onKey también', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    await startTpl(page, 'blanco', 'game.addButton("Sube", () => { game.score += 1; });\ngame.onKey("space", () => { game.score += 10; });\ngame.onKey("right", () => { game.score += 100; });');
    await run(page);
    const f = page.frameLocator('iframe.ws-frame');
    await f.getByRole('button', { name: 'Sube' }).click();
    await waitRep(page, (r) => r.score === 1);
    await f.locator('canvas').click();
    await page.keyboard.press('Space');
    await waitRep(page, (r) => r.score === 11);
    await page.keyboard.press('ArrowRight');
    await waitRep(page, (r) => r.score === 111);
    // retos de la plantilla en blanco: botón y tecla
    await page.waitForFunction(() => state.workshop.done.bla2 && state.workshop.done.bla3);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('taller: física (gravedad, suelo, mantener tecla) y errores en español con línea', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    await startTpl(page, 'blanco', 'game.gravity = 900; game.floor = 400;\nconst y = game.sprite("🧍", 100, 50); y.falls = true;\ngame.onTick(() => { if (y.onGround) game.score = 7; });');
    await run(page);
    await waitRep(page, (r) => r.score === 7 && r.gravity === 900);
    await page.fill('.ed-ta', 'const a = 1;\nconst b = 2;\nfoo.bar();');
    await page.click('#wsRun');
    await page.waitForSelector('#wsErr:not([hidden])');
    const t = await page.textContent('#wsErr');
    assert.match(t, /línea 3/);
    assert.match(t, /No sé qué es «foo»/);
    await page.fill('.ed-ta', 'const a = ;');
    await page.click('#wsRun');
    await page.waitForFunction(() => /error de escritura/.test(document.querySelector('#wsErr').textContent));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('taller: guardar, renombrar, exportar, eliminar e importar proyectos', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    await startTpl(page, 'plataformas', '// mi juego\ngame.score = 3;');
    await page.fill('#wsName', 'Mi saltarín');
    await page.press('#wsName', 'Tab');
    await page.waitForFunction(() => state.workshop.projects[0] && state.workshop.projects[0].code === '// mi juego\ngame.score = 3;' && state.workshop.projects[0].name === 'Mi saltarín');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#wsExp')]);
    assert.match(dl.suggestedFilename(), /^mi-saltarin\.html$/);
    const file = path.join(os.tmpdir(), 'cq-ws-' + Date.now() + '.html');
    await dl.saveAs(file);
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, /Content-Security-Policy/);
    assert.match(html, /game\.score = 3/);
    await page.click('#wsBack');
    await page.waitForSelector('.ws-proj');
    // eliminar pide confirmación
    await page.click('.ws-proj [data-a=del]');
    assert.strictEqual(await page.locator('.ws-proj').count(), 1);
    await page.click('.ws-proj [data-a=del]');
    assert.strictEqual(await page.locator('.ws-proj').count(), 0);
    // importar
    await page.setInputFiles('#wsImport', file);
    await page.waitForSelector('.ws-proj');
    assert.deepStrictEqual(await page.evaluate(() => state.workshop.projects.map(p => [p.name, p.tpl, p.code])), [['Mi saltarín', 'plataformas', '// mi juego\ngame.score = 3;']]);
    // un archivo ajeno no se importa
    const bad = path.join(os.tmpdir(), 'cq-bad-' + Date.now() + '.html');
    fs.writeFileSync(bad, '<html><body><script>alert(1)</script></body></html>');
    await page.setInputFiles('#wsImport', bad);
    await page.waitForSelector('.toast');
    assert.strictEqual(await page.evaluate(() => state.workshop.projects.length), 1);
    // renombrar en la lista
    await page.click('.ws-proj [data-a=ren]');
    await page.fill('.ws-rename', 'Otro nombre');
    await page.press('.ws-rename', 'Enter');
    assert.strictEqual(await page.evaluate(() => state.workshop.projects[0].name), 'Otro nombre');
    // tope de proyectos
    await page.evaluate(() => { for (let i = 0; i < 20; i++) if (state.workshop.projects.length < 12) state.workshop.projects.push({ id: 'x' + i, name: 'n', tpl: 'blanco', code: '', at: 0 }); });
    await page.click('[data-tpl="blanco"]');
    assert.strictEqual(await page.evaluate(() => wsState().projects.length), 12);
    assert.strictEqual(await page.locator('.ed-ta').count(), 0);
    // datos corruptos se sanean
    const n = await page.evaluate(() => { state.workshop = { projects: [{ code: 5 }, { code: 'x'.repeat(50000), name: 'y'.repeat(99), tpl: 'zzz' }], done: { car1: true, hack: true } }; wsState(); const p = state.workshop.projects; return [p.length, p[0].code.length, p[0].name.length, p[0].tpl, Object.keys(state.workshop.done).join()]; });
    assert.deepStrictEqual(n, [1, 20000, 40, 'blanco', 'car1']);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('taller: el sandbox no alcanza cookies, localStorage ni la página', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await page.evaluate(() => localStorage.setItem('secreto', 'abc'));
    await openWs(page);
    const code = 'let r = 0;\ntry { document.cookie; } catch (e) { r += 1; }\ntry { localStorage.getItem("secreto"); } catch (e) { r += 10; }\ntry { parent.document.body; } catch (e) { r += 100; }\ntry { parent.localStorage.setItem("hack", "1"); } catch (e) { r += 1000; }\ntry { fetch("https://example.com").then(() => { game.score += 10000; }, () => {}); } catch (e) {}\ngame.score = r;';
    await startTpl(page, 'blanco', code);
    await run(page);
    await waitRep(page, (r) => r.score >= 1111);
    await page.waitForTimeout(800);
    assert.strictEqual((await rep(page)).score, 1111);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('hack')), null);
    assert.strictEqual(await page.getAttribute('iframe.ws-frame', 'sandbox'), 'allow-scripts');
    // mensajes sin el código secreto de la partida se ignoran
    await page.evaluate(() => window.postMessage({ cq: 'falso', t: 'rep', rep: { n: 99, score: 99 } }, '*'));
    await page.waitForTimeout(300);
    assert.notStrictEqual((await rep(page)).score, 99);
  } finally { await app.close(); }
});

test('taller: desbloqueo por CQR 100 o vista previa', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await page.evaluate(() => { window.computeCQR = () => 40; go('play'); });
    assert.match(await page.textContent('#wsOpen'), /CQR 100/);
    await page.click('#wsOpen');
    assert.strictEqual(await page.locator('#workshop').count(), 0);
    assert.match(await page.textContent('#sheet'), /CQR 100/);
    await page.click('#wsPrev');
    await page.waitForSelector('#workshop');
    assert.strictEqual(await page.evaluate(() => state.workshop.preview), true);
    // en vista previa se puede jugar, pero los retos no suman CQR
    await page.click('[data-tpl="blanco"]');
    await page.fill('.ed-ta', 'game.sprite("🐸", 50, 50);');
    const before = await page.evaluate(() => JSON.stringify(state.concepts));
    await run(page);
    await page.waitForFunction(() => state.workshop.done.bla1);
    assert.strictEqual(await page.evaluate(() => JSON.stringify(state.concepts)), before);
    await page.click('#wsClose');
    // con CQR >= 100 se abre directo y ya no hace falta la vista previa
    await page.evaluate(() => { state.workshop.preview = false; window.computeCQR = () => 100; renderWorkshopCard(); });
    assert.strictEqual(await page.evaluate(() => workshopUnlocked()), true);
    await page.click('#wsOpen');
    await page.waitForSelector('#workshop .ws-tpl');
    // botón del mapa
    await page.click('#wsClose');
    await page.evaluate(() => go('map'));
    await page.click('#btnWorkshop');
    await page.waitForSelector('#workshop');
  } finally { await app.close(); }
});

test('taller: XP plano y pequeño, respeta topes y la evidencia CQR es mínima', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    const base = await page.evaluate(() => [state.xp, arcadeToday().xp]);
    await page.evaluate(() => wsReward({ id: 'car1', text: 'x' }));
    const a = await page.evaluate(() => [state.xp, arcadeToday().xp, state.workshop.xp]);
    assert.ok(a[0] - base[0] >= 10 && a[0] - base[0] <= 15, 'XP plano ~10 (bonus aparte)');
    assert.strictEqual(a[1] - base[1], 10);
    // repetir el mismo reto no da más
    await page.evaluate(() => wsReward({ id: 'car1', text: 'x' }));
    assert.strictEqual((await page.evaluate(() => state.xp)), a[0]);
    // tope diario propio (40) y evidencia (3)
    await page.evaluate(() => { ['car2', 'car3', 'car4', 'pla1', 'pla2', 'pla3'].forEach((id) => wsReward({ id, text: 'x' })); });
    const b = await page.evaluate(() => [state.workshop.xp, state.workshop.ev]);
    assert.deepStrictEqual(b, [40, 3]);
    // tope del arcade: sin XP si el arcade ya está lleno
    await page.evaluate(() => { state.arcade = { day: todayStr(), ev: 12, xp: 240 }; });
    const xp0 = await page.evaluate(() => { state.workshop.xp = 0; state.workshop.ev = 0; return state.xp; });
    await page.evaluate(() => wsReward({ id: 'pla4', text: 'x' }));
    assert.strictEqual(await page.evaluate(() => state.xp), xp0);
    assert.strictEqual(await page.evaluate(() => state.workshop.ev), 0, 'tope de evidencia del arcade');
    assert.strictEqual(await page.evaluate(() => state.workshop.done.pla4), true, 'fallar o topar nunca penaliza');
  } finally { await app.close(); }
});

test('taller: en móvil 375 px los botones propios caben y son tocables, y hay teclado/etiquetas', T, async () => {
  const app = await openApp(PHONE);
  try {
    const { page } = app;
    await openWs(page);
    await startTpl(page, 'blanco', 'game.addButton("⬅️", () => { game.score += 1; }, true);\ngame.addButton("➡️", () => { game.score += 2; });\ngame.addButton("🔥 Turbo", () => { game.score += 4; });');
    await run(page);
    // en el móvil pasa solo a la pestaña Juego
    assert.strictEqual(await page.getAttribute('#wsT-play', 'aria-selected'), 'true');
    const f = page.frameLocator('iframe.ws-frame');
    for (const name of ['⬅️', '➡️', '🔥 Turbo']) {
      const b = f.getByRole('button', { name });
      await b.waitFor();
      const box = await b.boundingBox();
      assert.ok(box.height >= 44 && box.width >= 44, 'tamaño tocable ' + name);
      assert.ok(box.x >= 0 && box.x + box.width <= 375 && box.y + box.height <= 667, 'dentro de la pantalla ' + name);
    }
    const fr = await page.locator('iframe.ws-frame').boundingBox();
    assert.ok(fr.width <= 375);
    await f.getByRole('button', { name: '🔥 Turbo' }).tap().catch(() => f.getByRole('button', { name: '🔥 Turbo' }).click());
    await waitRep(page, (r) => r.score >= 4);
    // pestañas con rol y navegación con flechas; etiquetas del editor
    await page.focus('#wsT-play');
    await page.keyboard.press('ArrowRight');
    assert.strictEqual(await page.getAttribute('#wsT-guide', 'aria-selected'), 'true');
    assert.ok(await page.locator('#wsP-guide .ws-api').count());
    assert.strictEqual(await page.getAttribute('.ed-ta', 'aria-label'), 'Editor de código');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#workshop').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('taller: bucle infinito no cuelga la app y muestra mensaje amable', T, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await openWs(page);
    await startTpl(page, 'blanco', 'const a = "while(true){}";\n// for(;;){}\nlet n = 0;\nwhile (true) { n++; }');
    await run(page);
    await page.waitForSelector('#wsErr:not([hidden])', { timeout: 15000 });
    assert.match(await page.textContent('#wsErr'), /bucle infinito/);
    const t0 = Date.now();
    assert.strictEqual(await page.evaluate(() => 1 + 1), 2);   // la página principal responde
    assert.ok(Date.now() - t0 < 2000);
    await page.fill('.ed-ta', 'let k = 0;\nfor (;;) { k++; }');
    await run(page);
    await page.waitForSelector('#wsErr:not([hidden]) >> text=bucle infinito', { timeout: 15000 });
    // el teclado llega al juego tras Probar
    await page.fill('.ed-ta', 'const s = game.sprite("rect", 100, 100); game.onKey("space", () => { s.x += 10; });');
    await run(page);
    await page.waitForFunction(() => { const f = document.querySelector('iframe.ws-frame'); return f && document.activeElement === f; }, null, { timeout: 8000 });
    await page.keyboard.press('Space');
    await waitRep(page, (r) => (r.fired.space || 0) >= 1);
  } finally { await app.close(); }
});
