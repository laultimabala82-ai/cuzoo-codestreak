/* Recorrido completo: mapa -> misión de código -> Mundo vivo -> minijuego -> jefe -> perfil -> exportar métricas.
   0 errores de consola. Con JOURNEY_SHOTS=<carpeta> guarda capturas (deviceScaleFactor 2) de cada pantalla. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { INDEX_URL } = require('./helpers.cjs');

const SHOTS = process.env.JOURNEY_SHOTS || '';
const VIEWPORTS = SHOTS
  ? [{ tag: 'mobile', width: 375, height: 667 }, { tag: 'desktop', width: 1280, height: 800 }]
  : [{ tag: 'mobile', width: 375, height: 667 }];

const setTa = (page, sel, v) => page.evaluate(([sel, v]) => { const t = document.querySelector(sel + ' textarea') || document.querySelector(sel); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);

async function playBeat(page, b) {
  const q = (s) => page.locator(s);
  switch (b.type) {
    case 'example': {
      const lines = q('#rBody .ex-line');
      for (const n of b.notes) await lines.nth(n.line).click();
      await q('#rBody .opt[data-i="' + b.check.correct + '"]').click();
      break;
    }
    case 'q':
      await page.locator('#rOpts .opt', { hasText: new RegExp('^[A-D]' + b.q.opts[b.q.ans].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
      await q('#rNext').click();
      break;
    case 'world':
      await setTa(page, '#worldEd', b.solution);
      await q('#worldRun').click();
      await q('#actContinue').click({ timeout: 15000 });
      break;
    case 'code':
      await setTa(page, '#rBody', b.solution);
      await q('#codeRun').click();
      await q('#actContinue').click({ timeout: 8000 });
      break;
    default: throw new Error('beat sin driver: ' + b.type);
  }
}
async function playLevel(page, id, onBeat) {
  await page.evaluate((id) => startLevel(id), id);
  const total = await page.evaluate(() => runner.beats.length);
  for (let i = 0; i < total; i++) {
    const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
    if (onBeat) await onBeat(b, i);
    await playBeat(page, b);
    await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
  }
  await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
  await closeFinish(page);
}
async function closeFinish(page) {
  await page.waitForSelector('#fMap', { timeout: 8000 });
  await page.click('#fMap');
  await page.waitForSelector('#fMap', { state: 'detached' });
}

for (const vp of VIEWPORTS) {
  test('recorrido completo sin errores de consola (' + vp.tag + ')', { timeout: 240000 }, async () => {
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, acceptDownloads: true });
      await require('./helpers.cjs').muteUx(context);
      await context.addInitScript(() => { window.__cqNoArcadeBeats = true; });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      const shot = async (name) => { if (SHOTS) await page.waitForTimeout(5000); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'final-' + vp.tag + '-' + name + '.png') }); };
      const noOverflow = async (label) => {
        const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
        assert.ok(o.sw <= o.iw, label + ': scrollWidth ' + o.sw + ' > ' + o.iw);
      };
      await page.goto(INDEX_URL);

      // 1. mapa
      await page.waitForSelector('section.island');
      assert.strictEqual(await page.locator('section.island').count(), 13);
      await noOverflow('mapa'); await shot('map');

      // 2. misión de código real (n7-var-code) resuelta con su solución
      await page.evaluate(() => { addLevels([{ id: 'j-code', track: 'core', title: 'Misión', icon: '💻', steps: [{ ref: 'n7-var-code' }] }]); });
      await playLevel(page, 'j-code', async (b) => { await page.waitForSelector('#codeRun'); await noOverflow('mision'); await shot('code'); });
      await page.evaluate(() => go('map')); await page.waitForSelector('section.island');

      // 3. Mundo vivo: primer nivel world
      await playLevel(page, 'n7-world-sec', async (b, i) => { if (b.type === 'world') { await page.waitForSelector('#worldEd'); await noOverflow('mundo'); await shot('world'); } });
      assert.strictEqual(await page.evaluate(() => state.progress['n7-world-sec'].done), true);
      await page.evaluate(() => go('map')); await page.waitForSelector('section.island');

      // 4. minijuego: Bug Blitz, un bug resuelto
      await page.evaluate(() => go('play')); await noOverflow('jugar'); await shot('play');
      await page.evaluate(() => startMiniGame('bugblitz'));
      await page.waitForSelector('.mg-line');
      // la tarjeta de sesión no debe tapar los controles del minijuego
      await page.evaluate(() => showSessionCard(0));
      assert.strictEqual(await page.locator('#sessCard').isVisible(), false);
      await page.evaluate(() => closeSessionCard());
      const a = await page.evaluate(() => miniGame.cur);
      await page.click('.mg-line[data-i="' + a.bugLine + '"]');
      await page.click('.mg-fix[data-k="' + a.correctFix + '"]');
      await noOverflow('minijuego'); await shot('minigame');
      await page.keyboard.press('Escape'); await page.waitForSelector('#miniGame', { state: 'detached' });
      await page.evaluate(() => go('map'));

      // 5. jefe (contenido de prueba con rondas de registro)
      await page.evaluate(() => {
        const acts = [];
        for (let i = 0; i < 3; i++) acts.push({ id: 'j-p' + i, type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2'], correct: 0 });
        acts.push({ id: 'j-boss', type: 'boss', track: 'core', name: 'Rey Bug', hp: 30, rounds: [0, 1, 2].map((i) => ({ ref: 'j-p' + i, dmg: 10 })), story: 'Fin.' });
        addActivities(acts);
        addLevels([{ id: 'j-boss-node', track: 'core', title: 'Jefe', icon: '👹', boss: true, steps: [{ ref: 'j-boss' }] }]);
        startLevel('j-boss-node');
      });
      await page.waitForSelector('#bossHp'); await shot('boss');
      for (let i = 0; i < 3; i++) { await page.click('.boss-act .opt[data-i="0"]'); await page.click('#actContinue'); }
      await page.waitForSelector('#bossEnd.win');
      await page.click('#bossContinue');
      assert.strictEqual(await page.evaluate(() => state.progress['j-boss-node'].done), true);
      await closeFinish(page);

      // 6. perfil y exportar métricas
      await page.evaluate(() => go('profile')); await page.waitForSelector('#btnMetricsExport');
      assert.ok((await page.locator('.mt-card:visible').count()) <= 1, 'dos tarjetas flotantes a la vez');
      await noOverflow('perfil'); await shot('profile');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#btnMetricsExport').click()]);
      assert.match(dl.suggestedFilename(), /^codequest-metricas.*\.json$/);
      const data = JSON.parse(await fs.promises.readFile(await dl.path(), 'utf8'));
      assert.strictEqual(data.kind, 'codequest-metrics');

      assert.deepStrictEqual(errors, []);
    } finally { await browser.close(); }
  });
}
