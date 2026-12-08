/* Jugada por la UI real: primer nivel world y primer proyecto lab (hasta done). */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const setTa = (page, sel, v) => page.evaluate(([sel, v]) => { const t = document.querySelector(sel + ' textarea') || document.querySelector(sel); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);

async function playBeat(page, b, ctx) {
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
    case 'webcode':
      await setTa(page, '#edHtml', b.solution.html); await setTa(page, '#edCss', b.solution.css);
      await q('#codeRun').click();
      await q('#actContinue').click({ timeout: 8000 });
      break;
    case 'project': {
      for (let i = 0; i < b.parts.length; i++) {
        await page.waitForFunction(([n, t]) => document.querySelector('#projCount').textContent === 'Parte ' + n + '/' + t, [i + 1, b.parts.length], { timeout: 8000 });
        const label = await q('#projCount').textContent();
        assert.strictEqual(label, 'Parte ' + (i + 1) + '/' + b.parts.length);
        const part = await page.evaluate((r) => JSON.parse(JSON.stringify(ACTIVITIES[r])), b.parts[i].ref);
        await playBeat(page, part, ctx);
      }
      await q('#projEnd').waitFor();
      const [dl] = await Promise.all([page.waitForEvent('download'), q('#projDl').click()]);
      assert.match(dl.suggestedFilename(), /\.html$/);
      ctx.downloaded = await require('node:fs').promises.readFile(await dl.path(), 'utf8');
      await q('#projContinue').click();
      break;
    }
    default: throw new Error('beat sin driver: ' + b.type);
  }
}

async function playLevel(app, id) {
  const { page } = app;
  await page.evaluate((id) => startLevel(id), id);
  const total = await page.evaluate(() => runner.beats.length);
  const ctx = {};
  for (let i = 0; i < total; i++) {
    const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
    ctx.total = b.parts ? b.parts.length : 0;
    await playBeat(page, b, ctx);
    await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
  }
  await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
  return ctx;
}

test('jugada completa del primer nivel world', { timeout: 120000 }, async () => {
  const app = await openApp();
  try {
    await playLevel(app, 'n7-world-sec');
    const p = await app.page.evaluate(() => state.progress['n7-world-sec']);
    assert.strictEqual(p.done, true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('jugada completa de los proyectos lab (web y js) con descarga', { timeout: 240000 }, async () => {
  const app = await openApp();
  try {
    let ctx = await playLevel(app, 'n7-lab-tarjeta');
    assert.ok((await app.page.evaluate(() => state.projects['n7-lab-tarjeta-proj'])).done);
    assert.match(ctx.downloaded, /<style>[\s\S]*\.tarjeta[\s\S]*<\/style>/);
    assert.match(ctx.downloaded, /<article class="tarjeta">/);
    ctx = await playLevel(app, 'n7-lab-prop');
    const pr = await app.page.evaluate(() => state.projects['n7-lab-prop-proj']);
    assert.strictEqual(pr.done, true); assert.ok(pr.at); assert.strictEqual(pr.clean, true);
    assert.match(ctx.downloaded, /function mensaje\(/);
    assert.match(ctx.downloaded, /id="salida"/);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('buildProjectHTML escapa el cierre de script', async () => {
  const app = await openApp();
  try {
    const html = await app.page.evaluate(() => buildProjectHTML({ kind: 'js', title: 'T', demo: '' }, { code: 'var s = "<' + '/script>";' }));
    assert.strictEqual((html.match(/<\/script>/g) || []).length, 1);
    assert.ok(html.indexOf('<\\/script>') > 0);
  } finally { await app.close(); }
});
