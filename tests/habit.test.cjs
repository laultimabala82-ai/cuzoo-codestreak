const test = require('node:test');
const assert = require('node:assert');
const { chromium } = require('playwright');
const { INDEX_URL } = require('./helpers.cjs');

const T = { timeout: 60000 };
// perm: 'granted' | 'denied' | 'none' (Notification indefinido)
async function open(perm, opts = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext(opts.viewport ? { viewport: opts.viewport } : {});
  await require('./helpers.cjs').muteUx(context);
  await context.addInitScript(({ p, seed }) => {
    window.__notes = [];
    if (p !== 'none') {
      window.Notification = class { constructor(t, o) { window.__notes.push([t, o && o.body]); } static requestPermission() { return Promise.resolve(p); } };
      window.Notification.permission = p === 'granted' ? 'default' : p;
    } else { delete window.Notification; }
    if (seed && !localStorage.getItem('__seeded')) for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, { p: perm, seed: opts.seed });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (opts.clock) await page.clock.install({ time: opts.clock });
  await page.goto(INDEX_URL);
  await page.waitForFunction(() => window.__cqLoaded);
  return { page, errors, close: () => browser.close() };
}
async function withApp(perm, opts, fn) {
  const a = await open(perm, opts);
  try { await fn(a); assert.deepStrictEqual(a.errors, []); } finally { await a.close(); }
}

test('estado habit por defecto y migracion tolerante', T, async () => {
  await withApp('none', {}, async ({ page }) => {
    assert.deepStrictEqual(await page.evaluate(() => state.habit), { plan: null, pledge: null, remind: false, lastWelcome: null });
  });
  const old = JSON.stringify({ xp: 10, schema: 6, habit: 'basura' });
  await withApp('none', { seed: { codequest_v7: old, codequest_v6: old } }, async ({ page }) => {
    const h = await page.evaluate(() => { habitState(); return state.habit; });
    assert.deepStrictEqual(h, { plan: null, pledge: null, remind: false, lastWelcome: null });
  });
});

test('planHabit limpia entradas basura', T, () => withApp('none', {}, async ({ page }) => {
  const r = await page.evaluate(() => {
    planHabit({ days: [1, 1, 9, -1, 'x', 3.7, 5], time: '25:99' }, '<b>' + 'x'.repeat(100) + '</b>');
    return state.habit.plan;
  });
  assert.deepStrictEqual(r.days, [1, 5]);
  assert.strictEqual(r.time, '19:00');
  assert.ok(r.where.length <= 40);
  assert.ok(!/[<>]/.test(r.where));
  const r2 = await page.evaluate(() => { planHabit(null, null); return state.habit.plan; });
  assert.ok(r2.days.length >= 1 && r2.time === '19:00' && r2.where === '');
  const r3 = await page.evaluate(() => { planHabit({ days: [0, 2], time: '07:05' }, 'el escritorio'); return [state.habit.plan, habitSentence()]; });
  assert.strictEqual(r3[0].time, '07:05');
  assert.match(r3[1], /Cuando .*07:05 en el escritorio, haré mi bloque de 20 min/);
}));

test('chip del mapa sin culpa', T, () => withApp('none', {}, async ({ page }) => {
  await page.evaluate(() => { planHabit({ days: [0, 1, 2, 3, 4, 5, 6], time: '19:00' }, 'el escritorio'); renderMap(); });
  const t = await page.locator('#habitChip').innerText();
  assert.match(t, /Hoy 19:00 · en el escritorio/);
  assert.ok(!/perdiste|fallaste|otra vez|abandonaste|tarde|mal/i.test(t));
}));

test('denegado: no lanza y la UI muestra alternativa', T, () => withApp('denied', {}, async ({ page }) => {
  const r = await page.evaluate(() => scheduleReminders());
  assert.strictEqual(r, 'denied');
  assert.strictEqual(await page.evaluate(() => state.habit.remind), false);
  await page.evaluate(() => { go('settings'); });
  const t = await page.locator('#habitPanel').innerText();
  assert.match(t, /calendario/i);
  assert.match(t, /alarma en tu teléfono/);
}));

test('Notification indefinido: unsupported', T, () => withApp('none', {}, async ({ page }) => {
  assert.strictEqual(await page.evaluate(() => scheduleReminders()), 'unsupported');
  await page.evaluate(() => { go('settings'); });
  assert.match(await page.locator('#habitPanel').innerText(), /alarma en tu teléfono/);
}));

test('granted: el temporizador dispara una vez al dia a la hora', T, () =>
  withApp('granted', { clock: new Date(2026, 11, 8, 18, 58, 0) }, async ({ page }) => {
    await page.evaluate(() => { planHabit({ days: [0, 1, 2, 3, 4, 5, 6], time: '19:00' }, 'casa'); });
    assert.strictEqual(await page.evaluate(() => scheduleReminders()), 'granted');
    assert.strictEqual(await page.evaluate(() => state.habit.remind), true);
    await page.clock.runFor(30000);
    assert.strictEqual(await page.evaluate(() => window.__notes.length), 0);
    await page.clock.runFor(120000);
    assert.strictEqual(await page.evaluate(() => window.__notes.length), 1);
    await page.clock.runFor(10 * 60000);
    assert.strictEqual(await page.evaluate(() => window.__notes.length), 1);
    await page.clock.fastForward(24 * 3600000); await page.clock.runFor(31000);
    assert.strictEqual(await page.evaluate(() => window.__notes.length), 2);
  }));

test('welcomeBack sin culpa, bonus y reclamo unico', T, () => withApp('none', {}, async ({ page }) => {
  const w = await page.evaluate(() => welcomeBack(5));
  assert.ok(w.bonus > 0);
  assert.ok(!/perdiste|fallaste|otra vez|abandonaste|tarde|mal/i.test(w.msg), w.msg);
  const b1 = await page.evaluate(() => welcomeBack(1));
  assert.strictEqual(b1.bonus, 0);
  const r = await page.evaluate(() => {
    const x0 = state.xp; const a = claimWelcome(5); const x1 = state.xp; const b = claimWelcome(5);
    return [x0, a, x1, b, state.xp, state.habit.lastWelcome === todayStr()];
  });
  assert.ok(r[2] > r[0]);
  assert.strictEqual(r[3], 0);
  assert.strictEqual(r[4], r[2]);
  assert.ok(r[5]);
}));

test('sheet de bienvenida al volver tras dias y Escape cierra', T, async () => {
  const old = Date.now() - 6 * 86400000;
  const a = await open('none', {});
  try {
    await a.page.evaluate((t) => { state.lastSeen = t; state.todayDate = dateStr(new Date(t)); state.history = {}; save(); }, old);
    await a.page.reload(); await a.page.waitForFunction(() => window.__cqLoaded);
    await a.page.waitForSelector('#habitWelcome', { timeout: 5000 });
    const xp0 = await a.page.evaluate(() => state.xp);
    await a.page.click('#habitClaim');
    assert.ok(await a.page.evaluate((x) => state.xp > x, xp0));
    await a.page.reload(); await a.page.waitForFunction(() => window.__cqLoaded);
    assert.strictEqual(await a.page.locator('#habitWelcome').count(), 0);
    assert.deepStrictEqual(a.errors, []);
  } finally { await a.close(); }
});

test('.ics valido semanal y diario', T, () => withApp('none', {}, async ({ page }) => {
  const ics = await page.evaluate(() => { planHabit({ days: [1, 3], time: '07:30' }, 'casa; con, comas'); return exportCalendar(); });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE\r\n/);
  assert.match(ics, /BEGIN:VALARM\r\n/);
  assert.match(ics, /TRIGGER:-PT10M\r\n/);
  assert.match(ics, /DTSTART:\d{8}T073000\r\n/);
  assert.ok(!/[^\r]\n/.test(ics));
  assert.ok(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75));
  assert.ok(ics.replace(/\r\n /g, "").includes("casa\\; con\\, comas"));
  const d = await page.evaluate(() => { planHabit({ days: [0, 1, 2, 3, 4, 5, 6], time: '19:00' }, ''); return exportCalendar(); });
  assert.match(d, /RRULE:FREQ=DAILY\r\n/);
  assert.ok(!/BYDAY/.test(d));
}));

test('pledge guarda, recorta, rechaza vacio y arma texto', T, () => withApp('none', {}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const e = pledge('   ');
    const e2 = pledge(null);
    pledge('Practicar 20 min <b>cada día</b> ' + 'x'.repeat(300), 'Ana<script>' + 'y'.repeat(50));
    return [e, e2, state.habit.pledge, pledgeShareText()];
  });
  assert.strictEqual(r[0], false); assert.strictEqual(r[1], false);
  assert.ok(r[2].text.length <= 140 && r[2].friend.length <= 20);
  assert.ok(!/[<>]/.test(r[2].text + r[2].friend));
  assert.match(r[3], /Me comprometo a/);
  assert.match(r[3], /¿me acompañas\?/);
  assert.ok(!/€|\$|dinero|depósito|multa|penaliza/i.test(r[3]));
}));

test('pledge usa navigator.share o copia al portapapeles', T, () => withApp('none', {}, async ({ page }) => {
  const r = await page.evaluate(async () => {
    pledge('Aprender a diario');
    let shared = null; Object.defineProperty(navigator, 'share', { value: (d) => { shared = d; return Promise.resolve(); }, configurable: true });
    const a = await sharePledge();
    delete navigator.share;
    let copied = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { copied = t; return Promise.resolve(); } }, configurable: true });
    const b = await sharePledge();
    return [a, shared && shared.text, b, copied];
  });
  assert.strictEqual(r[0], 'share'); assert.match(r[1], /Me comprometo/);
  assert.strictEqual(r[2], 'copy'); assert.match(r[3], /Me comprometo/);
}));

test('Ajustes: tarjeta Habito sin desbordamiento a 375px', T, () =>
  withApp('denied', { viewport: { width: 375, height: 700 } }, async ({ page }) => {
    await page.evaluate(() => { planHabit({ days: [1, 2], time: '08:00' }, 'x'.repeat(40)); renderMap(); go('settings'); });
    const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(o <= 0, 'overflow ' + o);
    const small = await page.evaluate(() => [...document.querySelectorAll('#habitPanel button, #habitPanel input, #habitPanel select')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43).map((e) => e.id || e.className));
    assert.deepStrictEqual(small, []);
    await page.evaluate(() => go('map'));
    const o2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(o2 <= 0);
  }));
