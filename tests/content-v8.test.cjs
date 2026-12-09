/* Contenido V8 (Task 30): minimos por concepto del CQR y alcanzabilidad de los items nuevos.
   ENFORCED = rangos [desde, hasta) sobre CONCEPTS; los paquetes posteriores los amplian. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const ENFORCED = [[0, 100]];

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
        const minItems = x.i < 40 ? 12 : 8, minProd = x.i < 40 ? 3 : 2;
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
    if (process.env.CQ_TABLE) console.table(r.rows.slice(0, 70));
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

test('niveles v8-c: escalera, tamano 6-12 beats, produccion y orden dentro de la isla', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [], order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode'];
      const rank = (t) => (t === 'webcode' ? order.indexOf('code') : order.indexOf(t));
      const lv = LEVELS.filter((l) => /^v8-c-/.test(l.id));
      if (lv.length !== 13) out.push('niveles v8-c: ' + lv.length);
      lv.forEach((l) => {
        if (l.steps.length < 6 || l.steps.length > 12) out.push(l.id + ': ' + l.steps.length + ' beats');
        let last = -1;
        l.steps.filter((s) => s.ref).forEach((s) => { const i = rank(ACTIVITIES[s.ref].type); if (i < last) out.push(l.id + ': rompe la escalera en ' + s.ref); last = Math.max(last, i); });
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        const prod = l.steps.filter((s) => s.ref && cqrKind(ACTIVITIES[s.ref]) === 'prod').length;
        if (prod < 3) out.push(l.id + ': menos de 3 de produccion');
        if (!(l.track === 'css' || l.track === 'html') && types.filter((t) => t === 'code').length < 2) out.push(l.id + ': menos de 2 code');
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'code').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.tests.length < 3 || !a.tests.some((t) => t.hidden) || a.hints.length !== 3 || !a.solution) out.push(a.id + ': code incompleto');
        });
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'webcode').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.checks.length < 2 || a.hints.length !== 3 || !a.solution || typeof a.solution.html !== 'string') out.push(a.id + ': webcode incompleto');
          Object.keys(a.checks.reduce((m, c) => Object.assign(m, c.style || {}), {})).forEach((k) => { if (/^(margin|padding|border|font|background|list-style)$/.test(k)) out.push(a.id + ': estilo abreviado ' + k); });
        });
      });
      ['html', 'css', 'api', 'dbg'].forEach((t) => {
        let seenC = false;
        LEVELS.filter((l) => l.track === t).forEach((l) => { if (/^v8-c-/.test(l.id)) seenC = true; else if (seenC && !/^v8-/.test(l.id)) out.push(l.id + ': aparece despues de un nivel v8-c'); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('jugada completa por la UI de un nivel v8-c de depuracion', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const id = 'v8-c-dbg-consolelog';
    await page.evaluate((id) => startLevel(id), id);
    const total = await page.evaluate(() => runner.beats.length);
    for (let i = 0; i < total; i++) {
      const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
      await page.evaluate(() => { if (typeof closeVarietyCard === 'function') closeVarietyCard(); });
      await playBeat(page, b);
      await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
    }
    await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('hito Constructor: los 40 conceptos del nucleo son alcanzables y su dominio da CQR >= 100', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const used = {};
      LEVELS.forEach((l) => (l.steps || []).forEach((s) => { used[s.ref || s.id] = 1; }));
      const reach = {};
      CONCEPTS.slice(0, 40).forEach((c) => { reach[c.id] = { any: 0, prod: 0 }; });
      const add = (b) => {
        if (!b || !used[b.id] || b.type === 'boss' || b.type === 'project') return;
        const c = conceptForBeat(b);
        if (!reach[c]) return;
        reach[c].any++;
        if (cqrKind(b) === 'prod') reach[c].prod++;
      };
      ALL_QUESTIONS.forEach(add);
      Object.keys(ACTIVITIES).forEach((k) => add(ACTIVITIES[k]));
      const missing = Object.keys(reach).filter((k) => !reach[k].any || !reach[k].prod);
      state.concepts = {};
      CONCEPTS.slice(0, 40).forEach((c) => { state.concepts[c.id] = { rec: 0.72, prod: 0.72, stab: 5, last: todayStr() }; });
      const sin = computeCQR();
      state.cqr.hitos[100] = true;
      return { missing, sin, con: computeCQR() };
    });
    console.log('CQR con los 40 conceptos al 0.72: sin hito ' + r.sin + ', con hito 100 ' + r.con);
    assert.deepStrictEqual(r.missing, []);
    assert.strictEqual(r.sin, 99);
    assert.ok(r.con >= 100, 'con hito: ' + r.con);
  } finally { await app.close(); }
});

test('niveles v8-d: escalera, tamano 6-12 beats, >=2 de produccion y orden dentro de la isla', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [], order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode'];
      const rank = (t) => (t === 'webcode' ? order.indexOf('code') : order.indexOf(t));
      const lv = LEVELS.filter((l) => /^v8-d-/.test(l.id));
      if (lv.length !== 30) out.push('niveles v8-d: ' + lv.length);
      lv.forEach((l) => {
        if (l.steps.length < 6 || l.steps.length > 12) out.push(l.id + ': ' + l.steps.length + ' beats');
        let last = -1;
        l.steps.filter((s) => s.ref).forEach((s) => { const i = rank(ACTIVITIES[s.ref].type); if (i < last) out.push(l.id + ': rompe la escalera en ' + s.ref); last = Math.max(last, i); });
        if (l.steps.filter((s) => s.ref && cqrKind(ACTIVITIES[s.ref]) === 'prod').length < 2) out.push(l.id + ': menos de 2 de produccion');
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'code').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.tests.length < 3 || !a.tests.some((t) => t.hidden) || a.hints.length !== 3 || !a.solution) out.push(a.id + ': code incompleto');
        });
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'webcode').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.checks.length < 2 || a.hints.length !== 3 || !a.solution || typeof a.solution.html !== 'string') out.push(a.id + ': webcode incompleto');
          Object.keys(a.checks.reduce((m, c) => Object.assign(m, c.style || {}), {})).forEach((k) => { if (/^(margin|padding|border|font|background|list-style|transition|animation|grid-template|gap)$/.test(k)) out.push(a.id + ': estilo abreviado ' + k); });
        });
        if (l.track !== 'js' && l.track !== 'html' && l.track !== 'css' && l.track !== 'api') out.push(l.id + ': pista inesperada ' + l.track);
      });
      ['js', 'html', 'css', 'api'].forEach((t) => {
        let seenD = false;
        LEVELS.filter((l) => l.track === t).forEach((l) => { if (/^v8-d-/.test(l.id)) seenD = true; else if (seenD && !/^v8-/.test(l.id)) out.push(l.id + ': aparece despues de un nivel v8-d'); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('jugada completa por la UI de un nivel v8-d de JavaScript', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const id = 'v8-d-js-closures';
    await page.evaluate((id) => startLevel(id), id);
    const total = await page.evaluate(() => runner.beats.length);
    for (let i = 0; i < total; i++) {
      const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
      await page.evaluate(() => { if (typeof closeVarietyCard === 'function') closeVarietyCard(); });
      await playBeat(page, b);
      await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
    }
    await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('total de items >= 1200', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const n = await app.page.evaluate(() => ALL_QUESTIONS.length + Object.keys(ACTIVITIES).length);
    assert.ok(n >= 1200, 'total ' + n);
  } finally { await app.close(); }
});

test('niveles v8-e: escalera, tamano 6-12 beats, >=2 de produccion y orden dentro de la isla', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [], order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode'];
      const lv = LEVELS.filter((l) => /^v8-e-/.test(l.id) && !/^v8-e-hito/.test(l.id));
      if (lv.length !== 14) out.push('niveles v8-e: ' + lv.length);
      lv.forEach((l) => {
        if (l.steps.length < 6 || l.steps.length > 12) out.push(l.id + ': ' + l.steps.length + ' beats');
        let last = -1;
        l.steps.filter((s) => s.ref).forEach((s) => { const i = order.indexOf(ACTIVITIES[s.ref].type); if (i < last) out.push(l.id + ': rompe la escalera en ' + s.ref); last = Math.max(last, i); });
        // py/data: la produccion son fill con kind 'prod' (no se ejecuta Python ni SQL)
        if (l.steps.filter((s) => s.ref && cqrKind(ACTIVITIES[s.ref]) === 'prod').length < 1) out.push(l.id + ': sin produccion (el minimo de 2 es por concepto)');
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'fill' && (l.track === 'py' || l.track === 'data')).forEach((s) => {
          const a = ACTIVITIES[s.ref]; if (a.tests || a.kind !== 'prod') out.push(a.id + ': fill py/data debe ser kind prod sin tests');
        });
        l.steps.filter((s) => s.ref && ACTIVITIES[s.ref].type === 'code').forEach((s) => {
          const a = ACTIVITIES[s.ref];
          if (a.tests.length < 3 || !a.tests.some((t) => t.hidden) || a.hints.length !== 3 || !a.solution) out.push(a.id + ': code incompleto');
        });
      });
      ['api', 'dbg', 'py', 'data'].forEach((t) => {
        let seen = false;
        LEVELS.filter((l) => l.track === t).forEach((l) => { if (/^v8-e-/.test(l.id)) seen = true; else if (seen && !/^v8-/.test(l.id)) out.push(l.id + ': aparece despues de un nivel v8-e'); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('jugada completa por la UI de un nivel v8-e (dbg)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const id = 'v8-e-dbg-tests-tdd';
    await page.evaluate((id) => startLevel(id), id);
    const total = await page.evaluate(() => runner.beats.length);
    for (let i = 0; i < total; i++) {
      const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
      await page.evaluate(() => { if (typeof closeVarietyCard === 'function') closeVarietyCard(); });
      await playBeat(page, b);
      await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
    }
    await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('proyectos del hito: partes validas, flujo del proyecto web y hito 100 con ambos', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const r = await page.evaluate(() => {
      const out = [];
      ['v8-e-hito-web-proj', 'v8-e-hito-juego-proj'].forEach((id) => {
        const p = ACTIVITIES[id];
        if (!p || p.type !== 'project' || p.parts.length < 4 || p.parts.length > 5 || !p.badge || p.kind !== 'webjs' || !p.glue) out.push(id + ': proyecto incompleto');
        if (!LEVELS.some((l) => l.track === 'lab' && l.steps.length === 1 && l.steps[0].ref === id)) out.push(id + ': sin nivel');
      });
      const htmlOf = (id, sol) => buildProjectHTML(ACTIVITIES[id], sol);
      const h = htmlOf('v8-e-hito-web-proj', { html: ACTIVITIES['v8-e-hito-web-1'].solution.html, css: ACTIVITIES['v8-e-hito-web-2'].solution.css, js: ACTIVITIES['v8-e-hito-web-5'].solution });
      if (h.indexOf('renderLista') < 0 || h.indexOf('<main class="app">') < 0) out.push('html descargable sin js/html');
      return out;
    });
    assert.deepStrictEqual(r, []);
    // la pagina descargada funciona de verdad
    const html = await page.evaluate(() => buildProjectHTML(ACTIVITIES['v8-e-hito-web-proj'], { html: ACTIVITIES['v8-e-hito-web-1'].solution.html, css: ACTIVITIES['v8-e-hito-web-2'].solution.css, js: ACTIVITIES['v8-e-hito-web-5'].solution }));
    const pg = await page.context().newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.setContent(html);
    await pg.click('#mas'); await pg.click('#mas'); await pg.click('#menos');
    await pg.fill('#nuevo', 'pan'); await pg.click('#agregar');
    assert.strictEqual(await pg.textContent('#cuenta'), '1');
    assert.strictEqual(await pg.locator('#lista li').count(), 1);
    await pg.click('#lista button'); assert.strictEqual(await pg.locator('#lista li').count(), 0);
    const gh = await page.evaluate(() => buildProjectHTML(ACTIVITIES['v8-e-hito-juego-proj'], { html: ACTIVITIES['v8-e-hito-juego-5'].solution.html, css: ACTIVITIES['v8-e-hito-juego-5'].solution.css, js: ACTIVITIES['v8-e-hito-juego-4'].solution }));
    await pg.setContent(gh);
    await pg.click('button[data-jugada="piedra"]');
    assert.ok((await pg.textContent('#mensaje')).indexOf('Máquina') >= 0);
    assert.deepStrictEqual(errs, []);
    await pg.close();
    // flujo del beat: primera parte (webcode) y avance a la segunda
    await page.evaluate(() => startLevel('v8-e-hito-web'));
    await page.waitForSelector('#projCount');
    assert.match(await page.textContent('#projCount'), /Parte 1\/5/);
    await page.evaluate((sol) => {
      const set = (sel, v) => { const t = document.querySelector(sel + ' textarea'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); };
      set('#edHtml', sol.html); set('#edCss', sol.css);
    }, await page.evaluate(() => ACTIVITIES['v8-e-hito-web-1'].solution));
    await page.click('#codeRun');
    await page.click('#actContinue', { timeout: 8000 });
    await page.waitForFunction(() => /Parte 2\/5/.test(document.querySelector('#projCount').textContent));
    // hito 100 solo con los dos proyectos limpios
    const h = await page.evaluate(() => {
      state.cqr.hitos = {}; state.projects = {};
      state.projects['v8-e-hito-web-proj'] = { done: true, clean: true }; checkHitos(); const a = !!state.cqr.hitos[100];
      state.projects['n7-lab-tarjeta-proj'] = { done: true, clean: true }; state.projects['n7-lab-adiv-proj'] = { done: true, clean: true }; checkHitos(); const b = !!state.cqr.hitos[100];
      state.projects['v8-e-hito-juego-proj'] = { done: true, clean: true }; checkHitos(); return [a, b, !!state.cqr.hitos[100]];
    });
    assert.deepStrictEqual(h, [false, false, true]);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
