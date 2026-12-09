const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 60000 };
async function withApp(fn, opts) {
  const app = await openApp(opts);
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}
// Siembra conceptos con evidencia en varias pistas; devuelve {track: [ids]} y deja el SM-2 lejano.
const SEED = () => {
  const items = ALL_QUESTIONS.map(q => ({ q, c: conceptForBeat({ type: 'q', q }) }))
    .concat(Object.keys(ACTIVITIES).filter(id => ['predict', 'trace'].includes(ACTIVITIES[id].type)).map(id => ({ q: ACTIVITIES[id], c: conceptForBeat(ACTIVITIES[id]) })));
  const byTrack = {};
  items.forEach(({ q, c }) => { const t = CONCEPT_BY_ID[c].track; (byTrack[t] = byTrack[t] || new Set()).add(c); });
  initSM2();
  Object.keys(state.sm2).forEach(k => { state.sm2[k].due = '2999-01-01'; });
  const d = new Date(); d.setDate(d.getDate() - 3);
  const last = dateStr(d);
  const out = {};
  Object.keys(byTrack).slice(0, 5).forEach(t => {
    out[t] = Array.from(byTrack[t]).slice(0, 4);
    out[t].forEach(c => { state.concepts[c] = { rec: 0.6, prod: 0.3, stab: 4, last }; });
  });
  // Las tarjetas solo se repasan tras la primera exposición: las de los conceptos sembrados ya se vieron.
  const seeded = new Set([].concat(...Object.values(out)));
  items.forEach(({ q, c }) => { if (seeded.has(c) && state.sm2[q.id]) state.sm2[q.id].last = last; });
  return out;
};
const trackOf = b => (b.q && b.q.track) || b.track;

test('fadeLevel crece con el dominio', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate(() => {
    const c = CONCEPTS[0].id, out = [fadeLevel(c)];
    [[0.3, 0.1], [0.4, 0.4], [0.8, 0.8], [1, 1]].forEach(([rec, prod]) => { state.concepts[c] = { rec, prod, stab: 1, last: todayStr() }; out.push(fadeLevel(c)); });
    return out;
  });
  assert.deepStrictEqual(r.slice(0, 4), [0, 0, 1, 3]);
  assert.ok(r[1] <= r[2] && r[2] <= r[3] && r[3] <= r[4]);
  assert.strictEqual(r[4], 3);
}));

test('el ejemplo oculta k pasos segun el dominio', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => {
    const c = CONCEPTS[0].id;
    addActivities([{ id: 't28-ex', type: 'example', track: 'core', concept: c, title: 'Ej', lines: ['a', 'b', 'c', 'd'],
      notes: [{ line: 0, text: 'NOTA-0' }, { line: 1, text: 'NOTA-1' }, { line: 2, text: 'NOTA-2' }, { line: 3, text: 'NOTA-3' }], check: { q: 'q', opts: ['x', 'y'], correct: 0 } }]);
    addLevels([{ id: 't28a', track: 'core', title: 'A', icon: 'A', steps: [{ ref: 't28-ex' }] }]);
    state.concepts[c] = { rec: 0.5, prod: 0.5, stab: 1, last: todayStr() }; // 0.5 -> k=2
    startLevel('t28a');
  });
  assert.strictEqual(await page.locator('#rBody .ex-line.ex-faded:not(.shown)').count(), 2);
  assert.doesNotMatch(await page.textContent('#rBody'), /NOTA-0|NOTA-1/);
  // las notas normales se revelan como siempre; las ocultas piden intentar explicar
  await page.locator('#rBody .ex-line').nth(2).click();
  await page.locator('#rBody .ex-line').nth(3).click();
  assert.ok(await page.locator('#rBody .opts .opt').first().isDisabled());
  await page.locator('#rBody .ex-try').nth(0).click();
  assert.match(await page.textContent('#rBody'), /NOTA-0/);
  assert.strictEqual(await page.locator('#rBody .ex-line.ex-faded:not(.shown)').count(), 1);
  await page.locator('#rBody .ex-try').nth(0).click();
  assert.ok(!(await page.locator('#rBody .opts .opt').first().isDisabled()));
  await page.locator('#rBody .opts .opt[data-i="0"]').click();
  const r = await page.evaluate(() => runner.results[0]);
  assert.strictEqual(r.ok, true);
}));

test('ejemplo sin dominio no oculta nada (k=0)', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => {
    addActivities([{ id: 't28-ex0', type: 'example', track: 'core', title: 'Ej', lines: ['a', 'b'], notes: [{ line: 0, text: 'N0' }], check: { q: 'q', opts: ['x', 'y'], correct: 0 } }]);
    addLevels([{ id: 't28b', track: 'core', title: 'B', icon: 'B', steps: [{ ref: 't28-ex0' }] }]);
    startLevel('t28b');
  });
  assert.strictEqual(await page.locator('#rBody .ex-faded').count(), 0);
}));

test('interleavedReview mezcla >=3 pistas y limita a ceil(n/2) por pista', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate((seed) => {
    const s = eval('(' + seed + ')')();
    const beats = interleavedReview(6);
    return { n: beats.length, tracks: beats.map(b => (b.q && b.q.track) || b.track), seeded: Object.keys(s).length, types: beats.map(b => b.type) };
  }, SEED.toString());
  assert.ok(r.seeded >= 3, 'seeded tracks ' + r.seeded);
  assert.strictEqual(r.n, 6);
  assert.ok(new Set(r.tracks).size >= 3, JSON.stringify(r.tracks));
  const cnt = {}; r.tracks.forEach(t => { cnt[t] = (cnt[t] || 0) + 1; });
  assert.ok(Math.max(...Object.values(cnt)) <= 3, JSON.stringify(cnt));
}));

test('interleavedReview prioriza lo mas olvidado y las tarjetas vencidas', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate((seed) => {
    const s = eval('(' + seed + ')')();
    const tracks = Object.keys(s);
    const old = s[tracks[0]][0];
    state.concepts[old] = { rec: 0.9, prod: 0.9, stab: 1, last: '2020-01-01' };
    const oldIds = ALL_QUESTIONS.filter(q => conceptForBeat({ type: 'q', q }) === old).map(q => q.id)
      .concat(Object.keys(ACTIVITIES).filter(id => ['predict', 'trace'].includes(ACTIVITIES[id].type) && conceptForBeat(ACTIVITIES[id]) === old));
    // una tarjeta ya vista y vencida de otra pista va primero
    const other = ALL_QUESTIONS.find(q => q.track === tracks[2]);
    state.sm2[other.id] = { ef: 2.5, interval: 1, reps: 1, due: '2020-01-01', last: '2019-12-30', lapses: 0 };
    const beats = interleavedReview(4);
    const ids = beats.map(b => b.id || (b.q && b.q.id));
    return { ids, oldIds, other: other.id };
  }, SEED.toString());
  assert.ok(r.ids.includes(r.other), 'due card included');
  assert.ok(r.ids.some(id => r.oldIds.includes(id)), 'most forgotten concept included');
}));

test('runReview usa el intercalado y respeta el tope de 5', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate((seed) => { eval('(' + seed + ')')(); runReview(); return { n: runner.beats.length, tr: new Set(runner.beats.map(b => (b.q && b.q.track) || b.track)).size }; }, SEED.toString());
  assert.ok(r.n >= 1 && r.n <= 5);
  assert.ok(r.tr >= 2);
}));

const SEED_PROJECTS = () => {
  state.projects = {
    'p-x': { done: true, at: '2026-01-02T10:00:00Z', clean: true, title: '<img src=x onerror=console.error("pwn")>', html: '<!DOCTYPE html><html><body><h1>Hola</h1><p id="z">ok</p><scr' + 'ipt>document.getElementById("z").textContent="js"</scr' + 'ipt></body></html>' },
    'p-y': { done: true, at: '2026-01-03T10:00:00Z', clean: false, title: 'Segundo & "cia"', html: '<html><body>Y</body></html>' },
    'p-z': { done: false }
  };
};

test('portfolio y exportPortfolio: iframe sandbox sin errores y titulos escapados', T, () => withApp(async ({ page }) => {
  const html = await page.evaluate((seed) => { eval('(' + seed + ')')(); return { n: portfolio().length, html: exportPortfolio() }; }, SEED_PROJECTS.toString());
  assert.strictEqual(html.n, 2);
  assert.match(html.html, /Mi portafolio — CodeQuest/);
  assert.doesNotMatch(html.html, /<img src=x/);
  assert.doesNotMatch(html.html, /https?:\/\//);
  await page.evaluate((h) => {
    const f = document.createElement('iframe'); f.id = 'pf'; f.setAttribute('sandbox', 'allow-scripts'); f.srcdoc = h; document.body.appendChild(f);
  }, html.html);
  await page.waitForFunction(() => document.getElementById('pf'));
  const frame = await (await page.$('#pf')).contentFrame();
  await frame.waitForLoadState();
  assert.strictEqual(await frame.locator('img').count(), 0);
  assert.ok((await frame.textContent('body')).includes('<img src=x onerror=console.error("pwn")>'));
  assert.ok((await frame.textContent('body')).includes('Segundo & "cia"'));
  assert.strictEqual(await frame.locator('iframe[sandbox]').count(), 2);
  await page.waitForTimeout(300);
}));

test('portafolio vacio exporta una pagina amable', T, () => withApp(async ({ page }) => {
  const r = await page.evaluate(() => { state.projects = {}; return { n: portfolio().length, html: exportPortfolio() }; });
  assert.strictEqual(r.n, 0);
  assert.match(r.html, /Mi portafolio/);
  assert.match(r.html, /Aún no hay proyectos/);
}));

test('proyecto terminado guarda su html y Perfil descarga el portafolio', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => startLevel('n7-lab-prop'));
  const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[0])));
  for (let i = 0; i < b.parts.length; i++) {
    await page.waitForFunction(([n]) => document.querySelector('#projCount').textContent.startsWith('Parte ' + n), [i + 1]);
    const part = await page.evaluate((r) => JSON.parse(JSON.stringify(ACTIVITIES[r])), b.parts[i].ref);
    await page.evaluate((v) => { const t = document.querySelector('#rBody textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, part.solution);
    await page.locator('#codeRun').click();
    await page.locator('#actContinue').click({ timeout: 8000 });
  }
  await page.locator('#projEnd').waitFor();
  const st = await page.evaluate((id) => state.projects[id], b.id);
  assert.ok(st && st.done && typeof st.html === 'string' && st.html.length > 50 && st.html.length <= 61440);
  assert.ok(st.title);
  await page.locator('#projContinue').click();
  await page.evaluate(() => { document.querySelector('#overlay').classList.remove('on', 'runner'); go('profile'); });
  const btn = page.locator('#portfolioCard #btnPortfolio');
  assert.ok(await btn.count());
  const [dl] = await Promise.all([page.waitForEvent('download'), btn.click()]);
  assert.match(dl.suggestedFilename(), /portafolio.*\.html$/);
}));

test('375px: Perfil sin desbordamiento horizontal con el portafolio', T, () => withApp(async ({ page }) => {
  await page.evaluate(() => { go('profile'); });
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  assert.ok(w.s <= w.c, JSON.stringify(w));
}, { viewport: { width: 375, height: 700 } }));
