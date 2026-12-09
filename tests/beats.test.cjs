const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

async function setup(app) {
  await app.page.evaluate(() => {
    registerBeat('echo', (beat, ctx) => {
      ctx.body.innerHTML = '<div id="echoBox">' + beat.text + '</div><button id="echoOk">ok</button>';
      document.getElementById('echoOk').onclick = () => ctx.done({ ok: true, firstTry: true });
    });
    addActivities([{ id: 'act_echo', type: 'echo', track: 'core', text: 'HOLA-ECO' }]);
    addLevels([{ id: 't1', track: 'core', title: 'Test', icon: '🧪', steps: [{ ref: 'act_echo' }] }]);
  });
}

test('un beat registrado se renderiza en el runner y done() alimenta progreso y SM-2', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => startLevel('t1'));
    assert.strictEqual(await app.page.textContent('#rBody #echoBox'), 'HOLA-ECO');
    assert.ok(await app.page.$('#rQuit'));
    await app.page.evaluate(() => { const b = document.getElementById('echoOk'); b.click(); b.click(); });
    assert.strictEqual(await app.page.evaluate(() => state.progress.t1.done), true);
    assert.strictEqual(await app.page.evaluate(() => runner.results.length), 1);
    assert.ok(await app.page.evaluate(() => !!state.sm2.act_echo));
    assert.strictEqual(await app.page.evaluate(() => state.sm2.act_echo.reps), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('addActivities/addQuestions rechazan ids duplicados', async () => {
  const app = await openApp();
  try {
    await setup(app);
    const r = await app.page.evaluate(() => {
      const out = {};
      try { addActivities([{ id: 'act_echo', type: 'echo', track: 'core' }]); } catch (e) { out.a = e.message; }
      try { addQuestions([{ id: ALL_QUESTIONS[0].id, track: 'core' }]); } catch (e) { out.q = e.message; }
      try { addLevels([{ id: 'zz', track: 'nope', title: 'x', icon: 'x', steps: [] }]); } catch (e) { out.l = e.message; }
      return out;
    });
    assert.match(r.a, /actividad duplicada: act_echo/);
    assert.ok(r.q && r.l);
  } finally { await app.close(); }
});

test('addTrack añade una isla y es idempotente; pasos se filtran por rung', async () => {
  const app = await openApp();
  try {
    const before = await app.page.evaluate(() => document.querySelectorAll('section.island').length);
    const r = await app.page.evaluate(() => {
      const meta = { name: 'Z', short: 'ZZZ', icon: 'Z', color: '#fff', desc: 'zzz' };
      addTrack('zzz', meta); addTrack('zzz', meta);
      renderMap();
      return { keys: TRACK_KEYS.filter(k => k === 'zzz').length, rung: state.rung.zzz, sk: state.skills.zzz, lp: state.lastPractice.zzz,
        islands: document.querySelectorAll('section.island').length };
    });
    assert.strictEqual(r.keys, 1); assert.strictEqual(r.rung, 3); assert.strictEqual(r.sk, 0); assert.strictEqual(r.lp, null);
    assert.strictEqual(r.islands, before + 1);

    await setup(app);
    await app.page.evaluate(() => {
      addActivities([{ id: 'act_hi', type: 'echo', track: 'core', text: 'HI' }]);
      addLevels([{ id: 't2', track: 'core', title: 'R', icon: 'R', steps: [{ ref: 'act_hi', minRung: 4 }, { ref: 'act_echo', maxRung: 3 }, { ref: 'falta' }] }]);
      startLevel('t2');
    });
    assert.strictEqual(await app.page.evaluate(() => runner.beats.length), 1);
    assert.strictEqual(await app.page.textContent('#echoBox'), 'HOLA-ECO');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('el repaso mezcla actividades vencidas', async () => {
  const app = await openApp();
  try {
    await setup(app);
    await app.page.evaluate(() => { initSM2(); Object.keys(state.sm2).forEach((k) => { if (k !== 'act_echo') state.sm2[k].due = '2999-01-01'; }); state.sm2.act_echo.last = '2020-01-01'; runReview(); });
    assert.ok(await app.page.evaluate(() => runner.beats.some(b => b.id === 'act_echo')));
    assert.ok(await app.page.evaluate(() => runner.beats.length <= 5));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
