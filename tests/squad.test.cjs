const test = require('node:test');
const assert = require('node:assert');
const { openApp, INDEX_URL } = require('./helpers.cjs');

const T = { timeout: 60000 };
async function withApp(opts, fn) {
  const app = await openApp(opts || {});
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}
const ANSWERS = [{ id: 'duel0', ok: true, ms: 1200 }, { id: 'duel1', ok: false, ms: 3400 }, { id: 'duel2', ok: true, ms: 800 }];
const setRun = (page, name) => page.evaluate(([a, n]) => {
  state.squad.name = n || '';
  state.squad.lastRun = { game: 'duel', seed: 12345, date: todayStr(), score: 2, answers: a };
}, [ANSWERS, name]);

test('squadCode: 6 caracteres del alfabeto, estable tras recargar', T, async () => {
  const app = await openApp({});
  try {
    const { page } = app;
    const c1 = await page.evaluate(() => squadCode());
    assert.match(c1, /^[A-HJ-NP-Z2-9]{6}$/);
    await page.reload();
    assert.strictEqual(await page.evaluate(() => squadCode()), c1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('?squad=CODE se guarda y avisa', T, async () => {
  const app = await openApp({});
  try {
    const { page } = app;
    await page.goto(INDEX_URL + '?squad=ABC234');
    await page.waitForFunction(() => window.__cqLoaded);
    const r = await page.evaluate(() => ({ f: state.squad.friends, t: document.body.innerText }));
    assert.deepStrictEqual(r.f, ['ABC234']);
    assert.match(r.t, /Código de escuadrón recibido/);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('exportGhost sin partida devuelve vacio', T, () => withApp({}, async ({ page }) => {
  assert.strictEqual(await page.evaluate(() => exportGhost()), '');
}));

test('round-trip entre dos paginas y sin duplicados', T, async () => {
  const a = await openApp({}), b = await openApp({});
  try {
    await setRun(a.page, 'Ana');
    const ghost = await a.page.evaluate(() => exportGhost());
    assert.match(ghost, /^[A-Za-z0-9_-]+$/);
    assert.ok(ghost.length < 20000);
    const r = await b.page.evaluate((g) => ({ first: importGhost(g), second: importGhost(g), ghosts: state.squad.ghosts }), ghost);
    assert.strictEqual(r.first, true);
    assert.strictEqual(r.ghosts.length, 1);
    assert.deepStrictEqual(r.ghosts[0].answers, ANSWERS);
    assert.strictEqual(r.ghosts[0].name, 'Ana');
    assert.strictEqual(r.ghosts[0].seed, 12345);
    assert.deepStrictEqual(a.errors.concat(b.errors), []);
  } finally { await a.close(); await b.close(); }
});

test('importGhost rechaza basura sin lanzar ni contaminar', T, async () => {
  const app = await openApp({});
  try {
    const { page } = app;
    await setRun(page, 'Ana');
    const r = await page.evaluate(() => {
      const good = exportGhost();
      const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const enc = (o) => b64u(JSON.stringify(o));
      const base = JSON.parse(atob(good.replace(/-/g, '+').replace(/_/g, '/')));
      const out = {};
      const t = (k, v) => { try { out[k] = importGhost(v); } catch (e) { out[k] = 'THROW ' + e; } };
      t('empty', ''); t('null', null); t('num', 42); t('junk', '%%%no es base64%%%');
      t('trunc', good.slice(0, good.length - 7));
      t('big', 'A'.repeat(25000));
      t('v2', enc(Object.assign({}, base, { v: 2 })));
      t('badck', enc(Object.assign({}, base, { ck: 'zzzzzzzz' })));
      t('score', enc(Object.assign({}, base, { score: 99 })));
      t('many', enc(Object.assign({}, base, { answers: Array.from({ length: 201 }, (_, i) => ({ id: 'a' + i, ok: true, ms: 1 })) })));
      t('proto', b64u('{"v":1,"__proto__":{"polluted":true},"name":"x","answers":[]}'));
      t('proto2', b64u('{"v":1,"constructor":{"prototype":{"polluted2":1}},"answers":[{"__proto__":{"polluted3":1}}]}'));
      t('arr', enc([1, 2]));
      out.clean = ({}).polluted === undefined && ({}).polluted2 === undefined && ({}).polluted3 === undefined;
      out.count = state.squad.ghosts.length;
      return out;
    });
    for (const k of ['empty', 'null', 'num', 'junk', 'trunc', 'big', 'v2', 'badck', 'score', 'many', 'proto', 'proto2', 'arr']) assert.strictEqual(r[k], false, k);
    assert.strictEqual(r.clean, true);
    assert.strictEqual(r.count, 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('maximo 12 fantasmas y liga con nombres escapados', T, async () => {
  const a = await openApp({}), b = await openApp({ viewport: { width: 375, height: 700 } });
  try {
    const names = [];
    for (let i = 0; i < 14; i++) {
      const nm = i === 0 ? '<img src=x onerror=window.__pwn=1>' : 'J' + i;
      await a.page.evaluate(([an, n, s]) => {
        state.squad.name = n;
        state.squad.lastRun = { game: 'duel', seed: s, date: todayStr(), score: 2, answers: an };
      }, [ANSWERS, nm, 100 + i]);
      names.push(await a.page.evaluate(() => exportGhost()));
    }
    const r = await b.page.evaluate((gs) => gs.map(importGhost), names);
    assert.ok(r.every(Boolean));
    assert.strictEqual(await b.page.evaluate(() => state.squad.ghosts.length), 12);
    // el mas antiguo importado (el del HTML) se quedo fuera: reimportarlo y verlo en la liga
    await b.page.evaluate((g) => importGhost(g), names[0]);
    await b.page.click('[data-view="arena"]');
    await b.page.waitForSelector('#squadPanel .sq-league');
    const html = await b.page.evaluate(() => document.querySelector('#squadPanel').innerHTML);
    assert.ok(!/<img src=x/.test(html), 'HTML sin escapar');
    assert.ok(/&lt;img/.test(html));
    assert.strictEqual(await b.page.evaluate(() => window.__pwn), undefined);
    const ov = await b.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(ov <= 0, 'overflow ' + ov);
    const small = await b.page.evaluate(() => [...document.querySelectorAll('#squadPanel button')].filter(x => x.offsetHeight < 44).length);
    assert.strictEqual(small, 0);
    assert.deepStrictEqual(a.errors.concat(b.errors), []);
  } finally { await a.close(); await b.close(); }
});

test('weeklyLeague ordena por CQR y archiva fantasmas viejos', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const mk = (name, cqr, date) => ({ name, cqr, date, seed: 1, game: 'duel', score: 0, answers: [], ck: name });
    state.squad.ghosts = [mk('Bajo', 5, todayStr()), mk('Alto', 900, todayStr()), mk('Viejo', 950, dateStr(new Date(Date.now() - 20 * 86400000)))];
    const l = weeklyLeague();
    return { names: l.map(x => x.name), sorted: l.every((x, i) => !i || l[i - 1].cqr >= x.cqr), arch: squadArchived().map(g => g.name) };
  });
  assert.deepStrictEqual(r.names.filter(n => n !== 'Jugador'), ['Alto', 'Bajo']);
  assert.ok(r.names.includes('Jugador') || r.names.length === 3);
  assert.ok(r.sorted);
  assert.deepStrictEqual(r.arch, ['Viejo']);
}));

test('cohortInvite: .ics valido con CRLF y RRULE semanal', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => ({ txt: cohortInvite(), ics: cohortICS() }));
  const ics = r.ics;
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'));
  assert.ok(/\r\n$/.test(ics));
  assert.ok(!/[^\r]\n/.test(ics), 'solo CRLF');
  for (const k of ['VERSION:2.0', 'PRODID:', 'BEGIN:VEVENT', 'UID:', 'DTSTAMP:', 'DTSTART:', 'DTEND:', 'SUMMARY:', 'RRULE:FREQ=WEEKLY', 'END:VEVENT']) assert.ok(ics.includes(k), k);
  assert.match(ics, /DTSTART:\d{8}T100000\r\n/);
  assert.match(ics, /DTSTAMP:\d{8}T\d{6}Z\r\n/);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, 'linea larga: ' + line);
  assert.ok(r.txt.includes('BEGIN:VCALENDAR') && r.txt.trimEnd().endsWith('END:VCALENDAR'));
  // fecha: proximo sabado
  const m = ics.match(/DTSTART:(\d{4})(\d{2})(\d{2})T/);
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  assert.strictEqual(d.getDay(), 6);
  assert.ok(d > new Date());
}));

test('panel de escuadron en Arena a 375px sin desbordar', T, async () => {
  const app = await openApp({ viewport: { width: 375, height: 700 } });
  try {
    const { page } = app;
    await page.click('[data-view="arena"]');
    await page.waitForSelector('#squadPanel');
    const r = await page.evaluate(() => ({
      ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: [...document.querySelectorAll('#squadPanel button')].filter(x => x.offsetHeight < 44).length,
      t: document.querySelector('#squadPanel').innerText
    }));
    assert.ok(r.ov <= 0);
    assert.strictEqual(r.small, 0);
    assert.match(r.t, /Escuadrón/);
    assert.match(r.t, /Juega una partida de Arena primero/);
    assert.match(r.t, /Invitar a una sesión semanal/);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('duelo contra fantasma reproduce las mismas preguntas', T, async () => {
  const app = await openApp({});
  try {
    const { page } = app;
    const r = await page.evaluate(() => {
      const a = buildQuestions('duel', 777).map(q => q.code + q.opts.join('|'));
      const b = buildQuestions('duel', 777).map(q => q.code + q.opts.join('|'));
      return { same: JSON.stringify(a) === JSON.stringify(b), n: a.length };
    });
    assert.ok(r.same && r.n === 5);
    await page.evaluate(() => {
      state.squad.ghosts = [{ name: 'Fan', cqr: 10, date: todayStr(), seed: 777, game: 'duel', score: 0, answers: [0, 1, 2, 3, 4].map(i => ({ id: 'duel' + i, ok: false, ms: 1000 })), ck: 'x1' }];
    });
    await page.click('[data-view="arena"]');
    await page.click('#squadPanel [data-ghost="0"]');
    await page.waitForSelector('#arenaOpts .opt');
    for (let i = 0; i < 5; i++) {
      await page.click('#arenaOpts .opt');
      await page.waitForFunction((n) => arena.idx > n || document.querySelector('.vs'), i, { timeout: 5000 });
      if (i < 4) await page.waitForSelector('#arenaOpts .opt:not([disabled])', { timeout: 5000 });
    }
    await page.waitForSelector('.vs', { timeout: 8000 });
    const t = await page.evaluate(() => document.querySelector('#arenaRoot').innerText);
    assert.match(t, /FANTASMA/);
    assert.ok(await page.evaluate(() => !!state.squad.lastRun && state.squad.lastRun.seed === 777));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
