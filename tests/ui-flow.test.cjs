/* Flujo de UI: mapa de 13 islas (12 + Primeros pasos), historias, mundo vivo, perfil, insignias nuevas. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const VIEWPORTS = [{ width: 375, height: 667 }, { width: 1280, height: 800 }];
const noOverflow = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
const setTa = (page, sel, v) => page.evaluate(([sel, v]) => { const t = document.querySelector(sel + ' textarea') || document.querySelector(sel); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);

async function checkNoOverflow(page, label) {
  const o = await noOverflow(page);
  assert.ok(o.sw <= o.iw, label + ': scrollWidth ' + o.sw + ' > ' + o.iw);
}

for (const vp of VIEWPORTS) {
  const tag = vp.width + 'x' + vp.height;

  test('mapa con 13 islas, historias una sola vez, sin desbordes (' + tag + ')', { timeout: 60000 }, async () => {
    const app = await openApp({ viewport: vp });
    const { page } = app;
    try {
      assert.strictEqual(await page.locator('section.island').count(), 13);
      await checkNoOverflow(page, 'mapa');
      const t0 = await page.evaluate(() => { const t = performance.now(); renderMap(); return performance.now() - t; });
      assert.ok(t0 < 100, 'renderMap tardo ' + t0);
      // historia de la isla abierta por defecto: tarjeta visible y descartable
      const cards = page.locator('.story-card');
      assert.strictEqual(await cards.count(), 1);
      assert.ok(await cards.first().isVisible());
      const track = await cards.first().getAttribute('data-track');
      await page.locator('.story-card .story-ok').click();
      assert.strictEqual(await cards.count(), 0);
      assert.strictEqual(await page.evaluate((t) => state.log.storySeen[t], track), true);
      await page.evaluate(() => renderAll());
      assert.strictEqual(await cards.count(), 0);
      // abrir otra isla muestra su historia una vez
      const other = await page.evaluate((t) => TRACK_KEYS.find((k) => k !== t), track);
      await page.locator('section.island[data-track="' + other + '"] .island-head').click();
      assert.strictEqual(await page.locator('.story-card[data-track="' + other + '"]').count(), 1);
      await page.locator('.story-card .story-ok').click();
      await page.locator('section.island[data-track="' + other + '"] .island-head').click();
      await page.locator('section.island[data-track="' + other + '"] .island-head').click();
      assert.strictEqual(await page.locator('.story-card').count(), 0);
      // todas las islas tienen historia escrita
      const missing = await page.evaluate(() => TRACK_KEYS.filter((k) => !TRACK_STORY[k] || TRACK_STORY[k].length < 40));
      assert.deepStrictEqual(missing, []);
      // play y perfil
      await page.evaluate(() => go('play')); await checkNoOverflow(page, 'jugar');
      await page.evaluate(() => go('profile')); await checkNoOverflow(page, 'perfil');
      assert.ok(await page.locator('#strengths .str-row').count() >= 12);
      assert.match(await page.locator('#rungLabel').textContent(), /Calentando|En ritmo|Retador|Experto/);
      assert.deepStrictEqual(app.errors, []);
    } finally { await app.close(); }
  });

  test('jugar: accesos a Mundo vivo y Laboratorio (' + tag + ')', { timeout: 60000 }, async () => {
    const app = await openApp({ viewport: vp });
    const { page } = app;
    try {
      await page.evaluate(() => go('play'));
      const ml = page.locator('#missionList .mission', { hasText: 'Mundo vivo' });
      assert.strictEqual(await ml.count(), 1);
      assert.strictEqual(await page.locator('#missionList .mission', { hasText: 'Laboratorio' }).count(), 1);
      await page.locator('#missionList .mission', { hasText: 'Laboratorio' }).click();
      await page.waitForFunction(() => document.querySelector('#view-map').classList.contains('on'));
      assert.ok(await page.locator('section.island[data-track="lab"] .map-track').isVisible());
      await page.evaluate(() => go('play'));
      await page.locator('#missionList .mission', { hasText: 'Mundo vivo' }).click();
      await page.waitForFunction(() => document.querySelector('#overlay').classList.contains('on') || document.querySelector('#view-map').classList.contains('on'));
      assert.deepStrictEqual(app.errors, []);
    } finally { await app.close(); }
  });

  test('mundo vivo: abrir primer nodo, resolver y volver al mapa con estrellas (' + tag + ')', { timeout: 90000 }, async () => {
    const app = await openApp({ viewport: vp });
    const { page } = app;
    try {
      const first = await page.evaluate(() => LEVELS.filter((l) => l.track === 'world')[0].id);
      await page.locator('section.island[data-track="world"] .island-head').click();
      await page.locator('section.island[data-track="world"] .map-node[data-level="' + first + '"]').click();
      await page.waitForFunction(() => document.querySelector('#overlay').classList.contains('on'));
      const total = await page.evaluate(() => runner.beats.length);
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        if (b.type === 'example') {
          const lines = page.locator('#rBody .ex-line');
          for (const n of b.notes) await lines.nth(n.line).click();
          await page.locator('#rBody .opt[data-i="' + b.check.correct + '"]').click();
        } else if (b.type === 'q') {
          await page.locator('#rOpts .opt', { hasText: new RegExp('^[A-D]' + b.q.opts[b.q.ans].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
          await page.locator('#rNext').click();
        } else if (b.type === 'world') {
          await setTa(page, '#worldEd', b.solution);
          await page.locator('#worldRun').click();
          await page.locator('#actContinue').click({ timeout: 15000 });
        } else throw new Error('beat sin driver ' + b.type);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done, first);
      assert.ok(await page.evaluate((id) => state.progress[id].stars >= 1, first));
      assert.ok(await page.evaluate(() => state.counts.world >= 1));
      assert.ok(await page.evaluate(() => state.badges.includes('world1')), 'insignia world1');
      // volver al mapa
      await page.evaluate(() => { quitRunner(); });
      await page.evaluate(() => { const b = document.querySelector('#overlay.on'); if (b) { document.querySelector('#overlay').classList.remove('on', 'runner'); } renderAll(); });
      const stars = await page.locator('section.island[data-track="world"] .map-node[data-level="' + first + '"].done').count();
      assert.strictEqual(stars, 1);
      await checkNoOverflow(page, 'mapa tras nivel');
      assert.deepStrictEqual(app.errors, []);
    } finally { await app.close(); }
  });
}

test('renderProfile no lanza con una partida V6 migrada y con campos ausentes', { timeout: 60000 }, async () => {
  const seed = { codequest_v6: JSON.stringify({ xp: 900, streak: 2, progress: { c1: { done: true, stars: 2 } }, skills: { js: 3 }, log: { '2026-01-02': 'hola' } }) };
  const app = await openApp({ seed, viewport: VIEWPORTS[0] });
  const { page } = app;
  try {
    const r = await page.evaluate(() => {
      delete state.rung; delete state.counts; delete state.projects; delete state.bonus; delete state.shields;
      state.log = { '2026-01-02': 'hola' };
      renderProfile(); renderMap(); renderPlay(); checkBadges();
      return { rows: document.querySelectorAll('#strengths .str-row').length, log: document.querySelector('#logList').textContent };
    });
    assert.ok(r.rows >= 12);
    assert.match(r.log, /hola/);
    assert.ok(!/storySeen/.test(r.log));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('insignias nuevas: >= 12 con datos y se conceden con toast', { timeout: 60000 }, async () => {
  const app = await openApp({ viewport: VIEWPORTS[0] });
  const { page } = app;
  try {
    const n = await page.evaluate(() => ({ all: BADGES.length, ok: BADGES.filter((b) => b.id && b.emoji && b.name && b.desc && typeof b.check === 'function').length }));
    assert.ok(n.all >= 17 + 12 && n.ok >= 12, 'insignias: ' + JSON.stringify(n));
    const r = await page.evaluate(() => {
      const before = state.badges.slice();
      state.counts.bug = 10; state.counts.code = 1;
      checkBadges();
      return { before, after: state.badges.slice(), toast: document.body.innerText };
    });
    assert.ok(!r.before.includes('bug10'));
    assert.ok(r.after.includes('bug10') && r.after.includes('code1'));
    assert.match(r.toast, /Cazabugs/);
    // minijuegos, proyecto y jefes
    const r2 = await page.evaluate(() => {
      state.log.mini = { bugblitz: { best: 1, plays: 2 }, towers: { best: 1, plays: 1 } };
      state.projects = { x: { done: true } };
      checkBadges();
      return state.badges.slice();
    });
    assert.ok(r2.includes('mini3') && r2.includes('project1'));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
