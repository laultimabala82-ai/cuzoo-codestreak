const test = require('node:test');
const assert = require('node:assert');
const { chromium } = require('playwright');
const { INDEX_URL } = require('./helpers.cjs');

const T = { timeout: 60000 };
async function withApp(fn, opts = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext(opts.viewport ? { viewport: opts.viewport } : {});
  await require('./helpers.cjs').muteUx(context);
  if (opts.seed) await context.addInitScript((seed) => { if (!localStorage.getItem('__seeded')) for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); }, opts.seed);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (opts.clock) await page.clock.install({ time: opts.clock });
  await page.goto(INDEX_URL);
  await page.waitForFunction(() => window.__cqLoaded);
  try { await fn({ page }); assert.deepStrictEqual(errors, []); } finally { await browser.close(); }
}
const ago = `(n) => { const d = new Date(); d.setDate(d.getDate() - n); return dateStr(d); }`;

test('sesion de 12 min con razon bored = no cumplio la hora por aburrimiento', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate(() => {
    state.history[todayStr()] = 12 * 60;
    const e = trackSessionEnd({ minutes: 12, reason: 'bored', funSignal: 2 });
    return { e, c: didNotKeepHour(todayStr()), stored: state.metrics.sessions[todayStr()].length, inLog: Object.keys(state.log) };
  });
  assert.deepStrictEqual(r.e, { minutes: 12, reason: 'bored', fun: 2 });
  assert.strictEqual(r.c, 'bored');
  assert.strictEqual(r.stored, 1);
  assert.ok(!r.inLog.includes('sessions'));
}));

test('trackSessionEnd valida y clasifica otros motivos', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate(() => {
    const a = trackSessionEnd({ minutes: -5, reason: 'zzz', funSignal: 99 });
    const b = trackSessionEnd({ minutes: 'x', reason: 'tired', funSignal: NaN });
    const c = trackSessionEnd(null);
    const out = { a, b, c };
    state.history[todayStr()] = 600;
    state.metrics.sessions[todayStr()] = [];
    trackSessionEnd({ minutes: 10, reason: 'tired' });
    out.tired = didNotKeepHour(todayStr());
    state.metrics.sessions[todayStr()] = [];
    trackSessionEnd({ minutes: 10, reason: 'life' });
    out.life = didNotKeepHour(todayStr());
    state.metrics.sessions[todayStr()] = [];
    trackSessionEnd({ minutes: 1, reason: 'unknown' });
    out.quick = didNotKeepHour(todayStr());
    state.metrics.sessions[todayStr()] = [];
    trackSessionEnd({ minutes: 10, reason: 'unknown' });
    out.unk = didNotKeepHour(todayStr());
    state.history[todayStr()] = 7200;
    out.kept = didNotKeepHour(todayStr());
    return out;
  });
  assert.deepStrictEqual(r.a, { minutes: 0, reason: 'unknown', fun: 5 });
  assert.deepStrictEqual(r.b, { minutes: 0, reason: 'tired', fun: 0 });
  assert.deepStrictEqual(r.c, { minutes: 0, reason: 'unknown', fun: 0 });
  assert.strictEqual(r.tired, 'other'); assert.strictEqual(r.life, 'other');
  assert.strictEqual(r.quick, 'unwilling'); assert.strictEqual(r.unk, 'unknown'); assert.strictEqual(r.kept, null);
}));

test('4 respuestas rapidas erroneas seguidas suben el nivel y sugieren variedad una sola vez', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => {
    runSession(ALL_QUESTIONS.slice(0, 8).map((q) => ({ type: 'q', q, track: q.track })), { title: 'T' });
  });
  for (let i = 0; i < 4; i++) {
    const right = await page.evaluate(() => { const q = runner.beats[runner.i].q; return q.opts[q.ans]; });
    const opts = page.locator('#rOpts .opt');
    const n = await opts.count();
    for (let j = 0; j < n; j++) {
      if ((await opts.nth(j).locator('.txt').textContent()) !== right) { await opts.nth(j).click(); break; }
    }
    const lvl = await page.evaluate(() => boredomSignals());
    if (i < 3) assert.strictEqual(lvl.level, 0, JSON.stringify(lvl));
    if (i < 3) await page.locator('#rSkip').click();
  }
  const s = await page.evaluate(() => boredomSignals());
  assert.ok(s.fastWrong >= 4 && s.level >= 1, JSON.stringify(s));
  await page.locator('#varCard').waitFor();
  assert.match(await page.locator('#varCard').textContent(), /¿Cambiamos de ritmo\?/);
  assert.strictEqual(await page.evaluate(() => state.metrics.suggested[todayStr()]), 1);
  // descartable; no vuelve a aparecer en la misma sesion
  await page.locator('#mvClose').click();
  assert.strictEqual(await page.evaluate(() => suggestVariety()), false);
  await page.evaluate(() => { metricsSkip(); metricsSkip(); });
  assert.strictEqual(await page.locator('#varCard').count(), 0);
  assert.strictEqual(await page.evaluate(() => state.metrics.suggested[todayStr()]), 1);
  // sesion nueva: puede volver a sugerir
  await page.evaluate(() => { metricsStart(); _msess.skips = 3; });
  assert.strictEqual(await page.evaluate(() => suggestVariety()), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#varCard').count(), 0);
}));

test('salidas rapidas cuentan en quickExits', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate(() => { trackSessionEnd({ minutes: 1, reason: 'unknown' }); const a = boredomSignals().level; trackSessionEnd({ minutes: 2, reason: 'unknown' }); return [a, boredomSignals()]; });
  assert.strictEqual(r[0], 0);
  assert.strictEqual(r[1].quickExits, 2); assert.strictEqual(r[1].level, 1);
}));

test('exportMetrics no contiene datos personales', T, () => withApp(async ({ page }) => {
  const out = await page.evaluate(() => {
    state.squad.code = 'ZQXW-SECRET'; state.squad.name = 'NombreSecreto';
    state.squad.ghosts = [{ name: 'FantasmaPepe', ck: 'ABC', answers: [1] }];
    state.squad.friends = ['AAAA-BBBB'];
    state.habit.pledge = { text: 'PromesaPrivada', friend: 'AmigaLucia' };
    state.habit.plan = { days: [1], time: '07:00', where: 'LugarSecreto' };
    state.log[todayStr()] = 'TextoLibreSecreto';
    state.history[todayStr()] = 1800;
    trackSessionEnd({ minutes: 30, reason: 'goal', funSignal: 4 });
    return exportMetrics();
  });
  ['ZQXW-SECRET', 'NombreSecreto', 'FantasmaPepe', 'AAAA-BBBB', 'PromesaPrivada', 'AmigaLucia', 'LugarSecreto', 'TextoLibreSecreto', 'squad', 'ghost', 'pledge'].forEach((s) => assert.ok(!out.includes(s), s));
  const j = JSON.parse(out);
  assert.strictEqual(j.schema, 1);
  assert.ok(j.sessions && j.cqr && j.minutesByDay);
  assert.strictEqual(Object.values(j.sessions)[0][0].reason, 'goal');
}));

test('weeklyReport suma minutos, dias con meta y motivos', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate((agoSrc) => {
    const ago = eval(agoSrc);
    state.createdAt = Date.now() - 30 * 86400000;
    state.history = {}; state.metrics.sessions = {}; state.metrics.cqr = {};
    state.history[ago(0)] = 3600; state.history[ago(1)] = 4000; state.history[ago(2)] = 1200;
    state.history[ago(3)] = 600; state.history[ago(9)] = 99999; // fuera de la ventana
    state.metrics.sessions[ago(2)] = [{ minutes: 20, reason: 'bored', fun: 1 }];
    state.metrics.sessions[ago(3)] = [{ minutes: 10, reason: 'life', fun: 0 }];
    state.metrics.cqr[ago(6)] = 10; state.metrics.cqr[ago(0)] = 25;
    return weeklyReport();
  }, ago);
  assert.strictEqual(r.minutes, 60 + 66 + 20 + 10);
  assert.strictEqual(r.daysWithGoal, 2);
  assert.strictEqual(r.reasonsShort.bored, 1);
  assert.strictEqual(r.reasonsShort.other, 1);
  assert.strictEqual(r.reasonsShort.unknown, 3);
  assert.strictEqual(typeof r.cqrDelta, 'number');
}));

test('cqrDelta usa las fotos diarias', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate((agoSrc) => {
    const ago = eval(agoSrc);
    const cur = computeCQR();
    state.metrics.cqr = {}; state.metrics.cqr[ago(5)] = cur + 7;
    return [weeklyReport().cqrDelta, cur];
  }, ago);
  assert.strictEqual(r[0], -7);
}));

test('estado viejo o corrupto migra sin romper y recorta a 90 dias', T, async () => {
  const old = JSON.stringify({ xp: 10, schema: 6, metrics: 'basura' });
  await withApp(async ({ page }) => {
    const m = await page.evaluate(() => { metricsState(); return state.metrics; });
    assert.deepStrictEqual(Object.keys(m).sort(), ['cqr', 'sessions', 'signals', 'suggested']);
  }, { seed: { codequest_v7: old, codequest_v6: old } });
  await withApp(async ({ page }) => {
    const r = await page.evaluate(() => {
      state.metrics = { sessions: { 'no-fecha': [1], '2020-01-01': [{ minutes: 'x', reason: 'q' }, 5], '2020-01-02': 'x' }, cqr: { '2020-01-01': 'x' }, signals: {} };
      for (let i = 0; i < 120; i++) { const d = new Date(2024, 0, 1 + i); state.metrics.signals[dateStr(d)] = { skips: 1, fastWrong: 0 }; }
      const m = metricsState();
      return { s: m.sessions, n: Object.keys(m.signals).length, c: m.cqr };
    });
    assert.deepStrictEqual(r.s, { '2020-01-01': [{ minutes: 0, reason: 'unknown', fun: 0 }] });
    assert.strictEqual(r.n, 90); assert.deepStrictEqual(r.c, {});
  });
});

test('la tarjeta de fin de sesion es descartable, opcional y no bloquea', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => { runSession(ALL_QUESTIONS.slice(0, 2).map((q) => ({ type: 'q', q, track: q.track })), { title: 'T' }); });
  await page.locator('#rQuit').click();
  const card = page.locator('#sessCard');
  await card.waitFor();
  assert.match(await card.textContent(), /¿Cómo estuvo\?/);
  // no bloquea: la app sigue usable detras
  await page.locator('.nav button[data-view="play"]').click();
  assert.strictEqual(await page.evaluate(() => currentView), 'play');
  // 2 toques guardan fun y motivo y cierran
  await card.locator('.mt-fun[data-fun="5"]').click();
  await card.locator('.mt-chip[data-r="bored"]').click();
  assert.strictEqual(await page.locator('#sessCard').count(), 0);
  const s = await page.evaluate(() => state.metrics.sessions[todayStr()].slice(-1)[0]);
  assert.strictEqual(s.reason, 'bored'); assert.strictEqual(s.fun, 5);
  // Escape y boton cerrar
  await page.evaluate(() => showSessionCard(0));
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#sessCard').count(), 0);
  await page.evaluate(() => showSessionCard(0));
  await page.locator('#mtClose').click();
  assert.strictEqual(await page.locator('#sessCard').count(), 0);
  // el reto salido cuenta como salida rapida (<3 min)
  assert.ok((await page.evaluate(() => boredomSignals().quickExits)) >= 1);
}));

test('Perfil: Tu semana y exportar descarga JSON; 375px sin desbordamiento', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => { trackSessionEnd({ minutes: 5, reason: 'goal', funSignal: 3 }); showSessionCard(0); go('profile'); });
  assert.match(await page.locator('#metricsCard').textContent(), /Tu semana/);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#btnMetricsExport').click()]);
  assert.match(dl.suggestedFilename(), /metricas.*\.json$/);
  await page.evaluate(() => suggestVariety && (_msess.skips = 3, suggestVariety()));
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  assert.ok(w.s <= w.c, JSON.stringify(w));
  const small = await page.evaluate(() => [...document.querySelectorAll('#sessCard button, #varCard button, #btnMetricsExport')].filter((b) => { if (b.offsetParent === null) return false; const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => b.id || b.textContent));
  assert.deepStrictEqual(small, []);
  const over = await page.evaluate(() => [...document.querySelectorAll('#sessCard, #varCard')].map((c) => c.getBoundingClientRect()).filter((r) => r.left < 0 || r.right > innerWidth).length);
  assert.strictEqual(over, 0);
}, { viewport: { width: 375, height: 700 }, clock: new Date('2026-12-08T10:00:00') }));
