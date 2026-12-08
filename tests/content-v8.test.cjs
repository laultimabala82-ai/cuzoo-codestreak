/* Contenido V8 (Task 30): minimos por concepto del CQR y alcanzabilidad de los items nuevos.
   ENFORCED = rangos [desde, hasta) sobre CONCEPTS; los paquetes posteriores los amplian. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const ENFORCED = [[0, 27]];

/* Dentro de la pagina: cuenta items por concepto con el MISMO clasificador de 62-cqr.js. */
function countConcepts() {
  const rows = {};
  CONCEPTS.forEach((c, i) => { rows[c.id] = { i, id: c.id, items: 0, prod: 0 }; });
  const add = (beat) => {
    if (!beat || beat.type === 'boss' || beat.type === 'project') return;
    const r = rows[conceptForBeat(beat)];
    r.items++;
    if (cqrKind(beat) === 'prod') r.prod++;
  };
  ALL_QUESTIONS.forEach(add);
  Object.keys(ACTIVITIES).forEach((k) => add(ACTIVITIES[k]));
  // alcanzabilidad: items v8 referenciados por algun nivel (o por un jefe/proyecto)
  const used = {};
  LEVELS.forEach((l) => (l.steps || []).forEach((s) => { used[s.ref || s.id] = 1; }));
  Object.keys(ACTIVITIES).forEach((k) => { const a = ACTIVITIES[k]; if (a.type === 'boss') (a.rounds || []).forEach((r) => { used[r.ref] = 1; }); if (a.type === 'project') (a.parts || []).forEach((p) => { used[p.ref] = 1; }); });
  const orphans = [];
  ALL_QUESTIONS.forEach((q) => { if (/^v8-/.test(q.id) && !used[q.id]) orphans.push(q.id); });
  Object.keys(ACTIVITIES).forEach((k) => { if (/^v8-/.test(k) && !used[k]) orphans.push(k); });
  const badConcept = [];
  ALL_QUESTIONS.concat(Object.keys(ACTIVITIES).map((k) => ACTIVITIES[k])).forEach((b) => { if (/^v8-/.test(b.id) && (!b.concept || !CONCEPT_BY_ID[b.concept])) badConcept.push(b.id); });
  return { rows: Object.values(rows), total: ALL_QUESTIONS.length + Object.keys(ACTIVITIES).length, orphans, badConcept, names: CONCEPTS.map((c) => c.name) };
}

test('minimos por concepto del CQR en los rangos ENFORCED', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(`(${countConcepts.toString()})()`);
    const deficits = [];
    ENFORCED.forEach(([from, to]) => {
      r.rows.filter((x) => x.i >= from && x.i < to).forEach((x) => {
        const minItems = x.i < 40 ? 12 : 8, minProd = x.i < 40 ? 3 : 0;
        if (x.items < minItems || x.prod < minProd) deficits.push({ idx: x.i, concepto: x.id, items: x.items + '/' + minItems, prod: x.prod + '/' + minProd });
      });
    });
    if (deficits.length) console.table(deficits);
    assert.deepStrictEqual(deficits, [], 'Conceptos por debajo del minimo:\n' + deficits.map((d) => d.idx + ' ' + d.concepto + ' items ' + d.items + ' prod ' + d.prod).join('\n'));
    assert.deepStrictEqual(r.orphans, [], 'Items v8 sin nivel');
    assert.deepStrictEqual(r.badConcept, [], 'Items v8 sin concept valido');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('informe de recuento por concepto (informativo)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(`(${countConcepts.toString()})()`);
    if (process.env.CQ_TABLE) console.table(r.rows.slice(0, 40));
    assert.ok(r.total > 0);
  } finally { await app.close(); }
});

test('niveles v8-a: escalera ejemplo→código y tamaño 6-12 beats', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [], order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code'];
      const lv = LEVELS.filter((l) => /^v8-a-/.test(l.id));
      if (lv.length !== 14) out.push('niveles v8-a: ' + lv.length);
      lv.forEach((l) => {
        if (l.steps.length < 6 || l.steps.length > 12) out.push(l.id + ': ' + l.steps.length + ' beats');
        let last = -1;
        l.steps.filter((s) => s.ref).forEach((s) => { const i = order.indexOf(ACTIVITIES[s.ref].type); if (i < last) out.push(l.id + ': rompe la escalera en ' + s.ref); last = Math.max(last, i); });
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        if (types.filter((t) => t === 'code').length < 2) out.push(l.id + ': menos de 2 code');
        if (types.indexOf('fill') < 0) out.push(l.id + ': sin fill');
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'code').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.tests.length < 3 || !a.tests.some((t) => t.hidden) || a.hints.length !== 3 || !a.solution) out.push(a.id + ': code incompleto');
        });
      });
      // el nodo nuevo queda tras el ultimo nodo previo de su pista
      ['core', 'js'].forEach((t) => {
        const ls = LEVELS.filter((l) => l.track === t);
        let seenV8 = false;
        ls.forEach((l) => { if (/^v8-a-/.test(l.id)) seenV8 = true; else if (seenV8 && !/^v8-/.test(l.id)) out.push(l.id + ': aparece despues de un nivel v8-a'); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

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


test('jugada completa por la UI de todos los niveles v8-a', { timeout: 420000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const ids = await page.evaluate(() => LEVELS.filter((l) => /^v8-a-/.test(l.id)).map((l) => l.id));
    assert.strictEqual(ids.length, 14);
    for (const id of ids) {
      await page.evaluate((id) => startLevel(id), id);
      const total = await page.evaluate(() => runner.beats.length);
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        await page.evaluate(() => { if (typeof closeVarietyCard === 'function') closeVarietyCard(); });  // la tarjeta de ritmo (metricas) puede tapar la UI
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('niveles v8-b: escalera, tamano 6-12 beats y orden dentro de la isla', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [], order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode'];
      const rank = (t) => (t === 'webcode' ? order.indexOf('code') : order.indexOf(t));
      const lv = LEVELS.filter((l) => /^v8-b-/.test(l.id));
      if (lv.length !== 13) out.push('niveles v8-b: ' + lv.length);
      lv.forEach((l) => {
        if (l.steps.length < 6 || l.steps.length > 12) out.push(l.id + ': ' + l.steps.length + ' beats');
        let last = -1;
        l.steps.filter((s) => s.ref).forEach((s) => { const i = rank(ACTIVITIES[s.ref].type); if (i < last) out.push(l.id + ': rompe la escalera en ' + s.ref); last = Math.max(last, i); });
        const prodTypes = l.track === 'html' ? ['webcode'] : ['code'];
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        if (types.filter((t) => prodTypes.indexOf(t) >= 0).length < 3) out.push(l.id + ': menos de 3 de produccion');
        if (types.indexOf('fill') < 0) out.push(l.id + ': sin fill');
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'code').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.tests.length < 3 || !a.tests.some((t) => t.hidden) || a.hints.length !== 3 || !a.solution) out.push(a.id + ': code incompleto');
        });
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'webcode').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.checks.length < 2 || a.hints.length !== 3 || !a.solution || typeof a.solution.html !== 'string') out.push(a.id + ': webcode incompleto');
        });
      });
      ['js', 'html'].forEach((t) => {
        let seenB = false;
        LEVELS.filter((l) => l.track === t).forEach((l) => { if (/^v8-b-/.test(l.id)) seenB = true; else if (seenB && !/^v8-/.test(l.id)) out.push(l.id + ': aparece despues de un nivel v8-b'); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('jugada completa por la UI de un nivel v8-b de JS y uno de HTML', { timeout: 120000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    for (const id of ['v8-b-js-eventos', 'v8-b-html-tablas']) {
      await page.evaluate((id) => startLevel(id), id);
      const total = await page.evaluate(() => runner.beats.length);
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        await page.evaluate(() => { if (typeof closeVarietyCard === 'function') closeVarietyCard(); });
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
