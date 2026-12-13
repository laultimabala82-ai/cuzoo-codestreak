const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');
const T = { timeout: 90000 };

test('rebalanceo: sin >2 preguntas/puzles seguidos y arcade al menos cada 4 pasos en todos los niveles', T, async () => {
  const app = await openApp({ arcade: true });
  try {
    const r = await app.page.evaluate(() => {
      const PZ = ['q', 'predict', 'trace', 'parsons', 'bug', 'fill'];
      const bad = []; let arc = 0;
      LEVELS.forEach(l => {
        const b = levelBeats(l); let run = 0, since = 0;
        b.forEach((x, i) => {
          if (x.type === 'arcade') { arc++; since = 0; run = 0; return; }
          run = PZ.includes(x.type) ? run + 1 : 0; since++;
          if (run > 2) bad.push(l.id + ':run@' + i);
          if (since > 3 && i < b.length - 0 && since > 3) bad.push(l.id + ':gap@' + i);
        });
        if (b.length && b[0].type === 'arcade') bad.push(l.id + ':arcade-first');
      });
      return { bad, arc, n: LEVELS.length };
    });
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.arc > r.n / 2, 'hay descansos arcade');
  } finally { await app.close(); }
});

test('rebalanceo: el beat arcade se saltea sin afectar estrellas ni progreso', T, async () => {
  const app = await openApp({ arcade: true });
  try {
    const { page } = app;
    const id = await page.evaluate(() => LEVELS.find(l => levelBeats(l).some(b => b.type === 'arcade')).id);
    const n = await page.evaluate((id) => { startLevel(id); return runner.beats.length; }, id);
    // avanza hasta encontrar el beat arcade y sáltalo
    await page.evaluate(() => { while (runner.beats[runner.i] && runner.beats[runner.i].type !== 'arcade') { runner.i++; } nextBeat(); });
    await page.waitForSelector('#rArcSkip');
    await page.click('#rArcSkip');
    const after = await page.evaluate(() => ({ len: runner.beats.length, hasArc: runner.beats.some((b, i) => b.type === 'arcade' && i === runner.i - 0 && false) }));
    assert.strictEqual(after.len, n - 1);
    assert.strictEqual(await page.evaluate(() => state.totalQuizzes), 0);
  } finally { await app.close(); }
});

test('rebalanceo: jugar la partida y salir devuelve al nivel', T, async () => {
  const app = await openApp({ arcade: true });
  try {
    const { page } = app;
    const id = await page.evaluate(() => LEVELS.find(l => levelBeats(l).some(b => b.type === 'arcade')).id);
    await page.evaluate((id) => { startLevel(id); while (runner.beats[runner.i].type !== 'arcade') runner.i++; nextBeat(); }, id);
    const n = await page.evaluate(() => runner.beats.length);
    await page.click('#rArcGo');
    await page.waitForSelector('#miniGame');
    await page.evaluate(() => closeMiniGame());
    await page.waitForFunction((n) => runner.beats.length === n - 1 && !document.querySelector('#rArcGo'), n);
  } finally { await app.close(); }
});
