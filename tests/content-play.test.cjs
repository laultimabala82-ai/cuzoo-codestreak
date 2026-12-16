/* Jugada completa: resuelve cada beat del primer nivel nuevo del paquete A
   a través de la UI real y comprueba que el nodo queda superado. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function playBeat(page, b) {
  const q = (s) => page.locator(s);
  switch (b.type) {
    case 'example': {
      const lines = q('#rBody .ex-line');
      for (const n of b.notes) await lines.nth(n.line).click();
      await q('#rBody .opt[data-i="' + b.check.correct + '"]').click();
      break;
    }
    case 'q': {
      await page.locator('#rOpts .opt', { hasText: new RegExp('^[A-D]' + b.q.opts[b.q.ans].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
      await q('#rNext').click();
      break;
    }
    case 'predict':
      await q('#rBody .opt[data-i="' + b.correct + '"]').click();
      await q('#actContinue').click();
      break;
    case 'trace': {
      for (let cur = 0; cur < b.steps.length; cur++) {
        await q('#trNext').click();
        const tds = await page.locator('#trRow td').all();
        for (const td of tds) {
          const inp = td.locator('input');
          if (await inp.count()) {
            const v = await td.getAttribute('data-v');
            await inp.fill(String(b.steps[cur][v]));
            await inp.press('Enter');
          }
        }
      }
      await q('#trNext').click();
      break;
    }
    case 'parsons': {
      for (const l of b.lines) await page.locator('#rBody .pz-pool .pz-line', { hasText: new RegExp('^' + l.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click();
      for (let i = 0; i < b.lines.length; i++) for (let k = 0; k < b.lines[i].indent; k++) await page.locator('#rBody .pz-sol .pz-row').nth(i).locator('.pz-r').click();
      await q('#pzCheck').click();
      break;
    }
    case 'bug':
      await q('#rBody .bug-line[data-i="' + b.bugLine + '"]').click();
      await q('#rBody .bug-fix[data-k="' + b.correctFix + '"]').click();
      await q('#actContinue').click();
      break;
    case 'fill': {
      const ins = q('#rBody .fill-in');
      for (let i = 0; i < b.blanks.length; i++) await ins.nth(i).fill(b.blanks[i].accept[0]);
      await q('#fillCheck').click();
      break;
    }
    case 'code':
      await page.evaluate((v) => { const t = document.querySelector('#rBody textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, b.solution);
      await q('#codeRun').click();
      await q('#actContinue').click({ timeout: 8000 });
      break;
    case 'webcode':
      await page.evaluate((sol) => {
        const set = (sel, v) => { const t = document.querySelector(sel + ' textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); };
        set('#edHtml', sol.html); set('#edCss', sol.css);
      }, b.solution);
      await q('#codeRun').click();
      await q('#actContinue').click({ timeout: 8000 });
      break;
    default:
      throw new Error('beat sin driver: ' + b.type);
  }
}

test('jugada completa del primer nivel nuevo (n7-core-vars)', { timeout: 120000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const id = await page.evaluate(() => LEVELS.filter((l) => l.id.startsWith('n7-'))[0].id);
    assert.strictEqual(id, 'n7-core-vars');
    await page.evaluate((id) => { state.settings.focus = false; startLevel(id); }, id); // contenido completo del nivel (la ruta enfocada omite los parsons)
    const total = await page.evaluate(() => runner.beats.length);
    assert.ok(total >= 8, 'el nivel debe tener al menos 8 beats');
    const types = [];
    for (let i = 0; i < total; i++) {
      const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
      types.push(b.type);
      await playBeat(page, b);
      await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
    }
    for (const t of ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code']) assert.ok(types.includes(t), 'falta el tipo ' + t);
    await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    const p = await page.evaluate((id) => state.progress[id], id);
    assert.strictEqual(p.done, true);
    assert.strictEqual(p.stars, 3);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('jugada completa del primer nivel nuevo de py y data (paquete B)', { timeout: 240000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    for (const id of ['n7-py-vars', 'n7-data-select']) {
      await page.evaluate((id) => { state.settings.focus = false; startLevel(id); }, id); // contenido completo del nivel (la ruta enfocada omite los parsons)
      const total = await page.evaluate(() => runner.beats.length);
      assert.ok(total >= 8, id + ': al menos 8 beats');
      const types = [];
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        types.push(b.type);
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      for (const t of ['example', 'predict', 'parsons', 'bug', 'fill', 'q']) assert.ok(types.includes(t), id + ': falta ' + t);
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('jugada completa del primer nivel nuevo de html y api (paquete C)', { timeout: 240000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    for (const id of ['n7-html-sem', 'n7-api-http']) {
      await page.evaluate((id) => { state.settings.focus = false; startLevel(id); }, id); // contenido completo del nivel (la ruta enfocada omite los parsons)
      const total = await page.evaluate(() => runner.beats.length);
      assert.ok(total >= 8, id + ': al menos 8 beats');
      const types = [];
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        types.push(b.type);
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      for (const t of ['example', 'predict', 'parsons', 'bug', 'fill', 'q']) assert.ok(types.includes(t), id + ': falta ' + t);
      if (id === 'n7-html-sem') assert.ok(types.includes('webcode'), 'html-sem: falta webcode');
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('jugada completa del primer nivel nuevo de dbg y algo (paquete D)', { timeout: 240000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    for (const id of ['n7-dbg-leer', 'n7-algo-buscar']) {
      await page.evaluate((id) => { state.settings.focus = false; startLevel(id); }, id); // contenido completo del nivel (la ruta enfocada omite los parsons)
      const total = await page.evaluate(() => runner.beats.length);
      assert.ok(total >= 8, id + ': al menos 8 beats');
      const types = [];
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        types.push(b.type);
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      const need = id === 'n7-dbg-leer' ? ['q', 'trace', 'bug', 'code'] : ['example', 'predict', 'parsons', 'bug', 'fill', 'code'];
      for (const t of need) assert.ok(types.includes(t), id + ': falta ' + t);
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
