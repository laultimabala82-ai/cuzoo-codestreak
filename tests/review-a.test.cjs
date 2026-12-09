/* Ronda A de la revisión final: C1, I1, I2, I4, I5, I9 */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const T = { timeout: 60000 };
async function withApp(opts, fn) {
  const app = await openApp(opts || {});
  try { await fn(app); assert.deepStrictEqual(app.errors, []); } finally { await app.close(); }
}

/* ---------- C1: respuestas barajadas ---------- */
test('C1: la posición de la respuesta correcta varía en predict, bug y example, y todas puntúan bien', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(async () => {
    const out = { predict: new Set(), bug: new Set(), example: new Set(), graded: [] };
    const mk = () => { const b = document.createElement('div'); document.body.appendChild(b); return b; };
    for (let n = 0; n < 24; n++) {
      // predict (JS, sin salida que esperar): se elige siempre la correcta por data-i
      let body = mk(), res = null;
      BEAT_TYPES.predict({ type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2', '3', '4'], correct: 0 }, { body, done: (x) => { res = x; } });
      const btns = [...body.querySelectorAll('.opt')];
      out.predict.add(btns.findIndex((b) => b.dataset.i === '0'));
      // las letras siguen la posición visible
      if (btns.map((b) => b.querySelector('.k').textContent).join('') !== 'ABCD') out.graded.push('letras');
      btns.find((b) => b.dataset.i === '0').click();
      for (let w = 0; w < 100 && !body.querySelector('#actContinue'); w++) await new Promise((ok) => setTimeout(ok, 30));
      const cont = body.querySelector('#actContinue'); if (cont) cont.click();
      if (!res || res.ok !== true) out.graded.push('predict ok ' + n);
      body.remove();
      // predict mal respondido: la correcta queda marcada en verde por su índice original
      body = mk(); res = null;
      BEAT_TYPES.predict({ type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2', '3', '4'], correct: 0 }, { body, done: (x) => { res = x; } });
      [...body.querySelectorAll('.opt')].find((b) => b.dataset.i === '2').click();
      for (let w = 0; w < 100 && !body.querySelector('#actContinue'); w++) await new Promise((ok) => setTimeout(ok, 30));
      if (!body.querySelector('.opt.good') || body.querySelector('.opt.good').dataset.i !== '0') out.graded.push('verde ' + n);
      body.remove();
      // bug
      body = mk(); res = null;
      BEAT_TYPES.bug({ type: 'bug', lines: ['a', 'b'], bugLine: 1, fixes: ['f0', 'f1', 'f2'], correctFix: 0 }, { body, done: (x) => { res = x; } });
      body.querySelectorAll('.bug-line')[1].click();
      const fx = [...body.querySelectorAll('.bug-fix')];
      out.bug.add(fx.findIndex((b) => b.dataset.k === '0'));
      fx.find((b) => b.dataset.k === '0').click();
      body.querySelector('#actContinue').click();
      if (!res || !res.ok) out.graded.push('bug ' + n);
      body.remove();
      // example
      body = mk(); res = null;
      BEAT_TYPES.example({ type: 'example', lines: ['x'], notes: [], check: { q: '?', opts: ['si', 'no', 'tal', 'cual'], correct: 0 } }, { body, done: (x) => { res = x; } });
      const eo = [...body.querySelectorAll('.opt')];
      out.example.add(eo.findIndex((b) => b.dataset.i === '0'));
      eo.forEach((o) => { o.disabled = false; });
      eo.find((b) => b.dataset.i === '0').click();
      if (!res || !res.ok) out.graded.push('example ' + n);
      body.remove();
    }
    return { predict: out.predict.size, bug: out.bug.size, example: out.example.size, graded: out.graded };
  });
  assert.deepStrictEqual(r.graded, []);
  assert.ok(r.predict >= 3, 'predict: posiciones distintas ' + r.predict);
  assert.ok(r.bug >= 2, 'bug: posiciones distintas ' + r.bug);
  assert.ok(r.example >= 3, 'example: posiciones distintas ' + r.example);
}));

test('C1: el orden se mantiene fijo dentro de un mismo render', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(async () => {
    const body = document.createElement('div'); document.body.appendChild(body);
    BEAT_TYPES.predict({ type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2', '3', '4', '5'], correct: 0 }, { body, done: () => {} });
    const a = [...body.querySelectorAll('.opt')].map((b) => b.dataset.i).join('');
    await new Promise((ok) => setTimeout(ok, 50));
    return a === [...body.querySelectorAll('.opt')].map((b) => b.dataset.i).join('');
  });
  assert.strictEqual(r, true);
}));

test('C1: el jefe (reutiliza los renderers) califica bien con opciones barajadas', T, () => withApp({}, async ({ page }) => {
  await page.evaluate(() => {
    addActivities([
      { id: 'ra-p', type: 'predict', track: 'core', code: 'console.log(2)', opts: ['2', '3', '4'], correct: 0 },
      { id: 'ra-boss', type: 'boss', track: 'core', name: 'B', hp: 10, rounds: [{ ref: 'ra-p', dmg: 10 }], story: 's' },
    ]);
    addLevels([{ id: 'ra-boss-l', track: 'core', title: 'J', icon: 'J', boss: true, steps: [{ ref: 'ra-boss' }] }]);
    startLevel('ra-boss-l');
  });
  await page.click('.boss-act .opt[data-i="0"]');
  await page.click('#actContinue');
  await page.waitForSelector('#bossEnd.win');
}));

/* ---------- I1: Escape ---------- */
test('I1: Esc en el editor no cierra; Esc fuera pide confirmación; Esc cierra la confirmación', T, () => withApp({}, async ({ page }) => {
  await page.evaluate(() => {
    addActivities([
      { id: 'ra-c', type: 'code', track: 'core', prompt: 'Suma', starter: 'function f(){}', tests: [{ name: 'f', call: 'f()', want: 1 }], hints: ['a'], solution: 'function f(){return 1}' },
      { id: 'ra-pp', type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2'], correct: 0 },
    ]);
    addLevels([{ id: 'ra-l', track: 'core', title: 'L', icon: 'L', steps: [{ ref: 'ra-pp' }, { ref: 'ra-c' }] }]);
    startLevel('ra-l');
  });
  await page.click('#rBody .opt[data-i="0"]');
  await page.click('#actContinue');
  await page.focus('#rBody .ed-ta');
  await page.keyboard.type('x');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), true);
  assert.strictEqual(await page.locator('[data-ay]').count(), 0);
  // Esc y luego Tab sale del editor (no inserta sangría)
  const before = await page.inputValue('#rBody .ed-ta');
  await page.keyboard.press('Tab');
  assert.strictEqual(await page.inputValue('#rBody .ed-ta'), before);
  // Esc fuera del editor: confirmación de salir
  await page.focus('#codeRun');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('[data-ay]').count(), 1);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('[data-ay]').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), true);
  // confirmar sale
  await page.focus('#codeRun');
  await page.keyboard.press('Escape');
  await page.click('#ayYes');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), false);
}));

test('I1: Esc sigue cerrando una hoja normal (no runner)', T, () => withApp({}, async ({ page }) => {
  await page.evaluate(() => openSheet('<p>hola</p>'));
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#overlay').classList.contains('on')), false);
}));

/* ---------- I2: bossWon ---------- */
async function bossSetup(page) {
  await page.evaluate(() => {
    const acts = [];
    for (let i = 0; i < 4; i++) acts.push({ id: 'rb-p' + i, type: 'predict', track: 'data', code: 'x', opts: ['1', '2'], correct: 0 });
    acts.push({ id: 'rb-boss', type: 'boss', track: 'data', name: 'B', hp: 10, rounds: [0, 1, 2, 3].map((i) => ({ ref: 'rb-p' + i, dmg: 10 })), story: 's' });
    addActivities(acts);
    addLevels([{ id: 'rb-l', track: 'data', title: 'J', icon: 'J', boss: true, steps: [{ ref: 'rb-boss' }] }]);
  });
}
const bossAnswer = async (page, good) => { await page.click('.boss-act .opt[data-i="' + (good ? 0 : 1) + '"]'); await page.click('#actContinue'); };
test('I2: perder el jefe marca el nodo hecho pero no cuenta como victoria', T, () => withApp({}, async ({ page }) => {
  await bossSetup(page);
  await page.evaluate(() => startLevel('rb-l'));
  await page.waitForSelector('#bossHp');
  for (let i = 0; i < 3; i++) await bossAnswer(page, false);
  await page.waitForSelector('#bossEnd.lose');
  await page.click('#bossContinue');
  await page.waitForFunction(() => state.progress['rb-l']);
  const r = await page.evaluate(() => ({ done: state.progress['rb-l'].done, bossWon: state.progress['rb-l'].bossWon, bossDone: bossDoneFor('data') }));
  assert.deepStrictEqual(r, { done: true, bossWon: false, bossDone: false });
}));
test('I2: ganar el jefe cuenta; un save previo con estrellas se migra; sin estrellas no', T, () => withApp({}, async ({ page }) => {
  await bossSetup(page);
  await page.evaluate(() => startLevel('rb-l'));
  await page.waitForSelector('#bossHp');
  await bossAnswer(page, true);
  await page.waitForSelector('#bossEnd.win');
  await page.click('#bossContinue');
  await page.waitForFunction(() => state.progress['rb-l']);
  const r = await page.evaluate(() => {
    const out = { won: state.progress['rb-l'].bossWon, bossDone: bossDoneFor('data') };
    state.progress['rb-l'] = { done: true, stars: 1, best: 1 };
    out.migrated = bossDoneFor('data');
    state.progress['rb-l'] = { done: true, stars: 0, best: 0 };
    out.zero = bossDoneFor('data');
    return out;
  });
  assert.deepStrictEqual(r, { won: true, bossDone: true, migrated: true, zero: false });
}));

/* ---------- I4: predict py/data no ejecuta JS ---------- */
test('I4: predict de Python/SQL muestra "Salida esperada" y no un error de JS', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(async () => {
    const out = [];
    for (const track of ['py', 'data', 'core']) {
      const body = document.createElement('div'); document.body.appendChild(body);
      const code = track === 'py' ? 'print(1+1)' : track === 'data' ? 'SELECT 2;' : 'console.log(1+1)';
      BEAT_TYPES.predict({ type: 'predict', track, code, opts: ['2', '3'], correct: 0 }, { body, done: () => {} });
      [...body.querySelectorAll('.opt')].find((b) => b.dataset.i === '0').click();
      await new Promise((ok) => setTimeout(ok, 300));
      out.push(body.querySelector('.act-real').textContent.replace(/\s+/g, ' '));
      body.remove();
    }
    return out;
  });
  assert.match(r[0], /Salida esperada:\s*2/); assert.doesNotMatch(r[0], /Error/);
  assert.match(r[1], /Salida esperada:\s*2/); assert.doesNotMatch(r[1], /Error/);
  assert.match(r[2], /Salida real:\s*2/);
}));

/* ---------- I5: repaso ---------- */
test('I5: perfil nuevo sin pendientes; solo vistas, sin boss/project/example; el bloque no cuela nada nuevo', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => {
    const out = {};
    out.fresh = dueCards().length;
    out.freshInterleaved = interleavedReview(5).length;
    out.freshBlockTypes = (() => { startBlock(20); const t = runner.beats.map((b) => b.type + ':' + (b.id || '')); const ids = runner.beats.slice(0, 3).map((b) => b.type); quitRunner(); return ids; })();
    // una tarjeta vista y vencida cuenta; boss/project/example nunca
    const pred = Object.values(ACTIVITIES).find((a) => a.type === 'predict');
    const boss = Object.values(ACTIVITIES).find((a) => a.type === 'boss');
    const ex = Object.values(ACTIVITIES).find((a) => a.type === 'example');
    const q = ALL_QUESTIONS[0];
    updateSM2(pred.id, 1); updateSM2(q.id, 1);
    state.sm2[boss.id] = { ef: 2.5, interval: 0, reps: 0, due: todayStr(), last: todayStr(), lapses: 1 };
    state.sm2[ex.id] = { ef: 2.5, interval: 0, reps: 0, due: todayStr(), last: todayStr(), lapses: 1 };
    const ids = dueCards().map((c) => c.id);
    out.ids = ids; out.pred = pred.id; out.q = q.id; out.boss = boss.id; out.ex = ex.id;
    out.pendings = dueByTrack();
    return out;
  });
  assert.strictEqual(r.fresh, 0);
  assert.strictEqual(r.freshInterleaved, 0);
  assert.ok(!r.freshBlockTypes.some((t) => t === 'boss' || t === 'project' || t === 'code' || t === 'parsons'), 'warm-up del bloque: ' + r.freshBlockTypes);
  assert.deepStrictEqual(r.ids.slice().sort(), [r.pred, r.q].sort());
  assert.ok(!r.ids.includes(r.boss) && !r.ids.includes(r.ex));
}));

test('I5: la misión SM-2 de la pestaña Jugar refleja las tarjetas reales', T, () => withApp({}, async ({ page }) => {
  await page.evaluate(() => { go('play'); });
  const txt = await page.textContent('#pillDue');
  assert.match(txt, /^0 repasos/);
}));

/* ---------- I9: parsons con grupos ---------- */
async function parsonsSetup(page) {
  await page.evaluate(() => {
    addActivities([{ id: 'rp-1', type: 'parsons', track: 'core', goal: 'g',
      lines: [{ t: 'let a = 1;', indent: 0, group: 1 }, { t: 'let b = 2;', indent: 0, group: 1 }, { t: 'let c = a + b;', indent: 0 }, { t: 'console.log(c);', indent: 0 }],
      distractors: ['let c = a;'] }]);
    addLevels([{ id: 'rp-l', track: 'core', title: 'P', icon: 'P', steps: [{ ref: 'rp-1' }] }]);
    startLevel('rp-l');
  });
}
const place = async (page, texts) => {
  for (const t of texts) await page.locator('#pzPool .pz-line', { hasText: t }).first().click();
};
test('I9: parsons acepta cualquier orden dentro de un grupo y rechaza intercambiar líneas dependientes', T, () => withApp({}, async ({ page }) => {
  await parsonsSetup(page);
  // orden alternativo dentro del grupo
  await place(page, ['let b = 2;', 'let a = 1;', 'let c = a + b;', 'console.log(c);']);
  await page.click('#pzCheck');
  assert.strictEqual(await page.evaluate(() => runner.results.length), 1);
  assert.strictEqual((await page.evaluate(() => runner.results[0])).ok, true);
}));
test('I9: parsons sigue rechazando líneas dependientes intercambiadas', T, () => withApp({}, async ({ page }) => {
  await parsonsSetup(page);
  await place(page, ['let a = 1;', 'let b = 2;', 'console.log(c);', 'let c = a + b;']);
  await page.click('#pzCheck');
  assert.match(await page.textContent('#pzMsg'), /línea 3/);
  assert.strictEqual(await page.evaluate(() => runner.results.length), 0);
}));
test('I9: una línea fuera de su grupo no se acepta dentro de él', T, () => withApp({}, async ({ page }) => {
  await parsonsSetup(page);
  await place(page, ['let a = 1;', 'let c = a + b;', 'let b = 2;', 'console.log(c);']);
  await page.click('#pzCheck');
  assert.match(await page.textContent('#pzMsg'), /línea 2/);
}));

/* ---------- Minor 15: fill con "Ver solución" ---------- */
test('fill: tras 3 comprobaciones fallidas aparece Ver solución y cuenta como no resuelto', T, () => withApp({}, async ({ page }) => {
  await page.evaluate(() => {
    addActivities([{ id: 'rf-1', type: 'fill', track: 'core', template: 'let x = ___;', blanks: [{ accept: ['5'] }] }]);
    addLevels([{ id: 'rf-l', track: 'core', title: 'F', icon: 'F', steps: [{ ref: 'rf-1' }] }]);
    startLevel('rf-l');
  });
  for (let i = 0; i < 3; i++) {
    assert.strictEqual(await page.locator('#fillSol').count(), 0);
    await page.fill('.fill-in', 'z' + i);
    await page.click('#fillCheck');
    await page.waitForFunction(() => !document.querySelector('#fillCheck').disabled || document.querySelector('#fillSol'));
  }
  await page.click('#fillSol');
  assert.match(await page.textContent('#fillMsg'), /let x = 5;/);
  await page.click('#actContinue');
  const r = await page.evaluate(() => runner.results[0]);
  assert.strictEqual(r.ok, false);
}));
test('fill: v8-e-pyfn-f2 y n7-pyv-fill aceptan alternativas razonables', T, () => withApp({}, async ({ page }) => {
  const r = await page.evaluate(() => ({
    float: ACTIVITIES['n7-pyv-fill'].blanks[0].accept.includes('float'),
    amigo: ACTIVITIES['v8-e-pyfn-f2'].blanks[0].accept.length >= 4,
  }));
  assert.deepStrictEqual(r, { float: true, amigo: true });
}));

/* ---------- Minor 16: tono ---------- */
test('tono: sin "Derrota" ni "Fallaste" en la interfaz', T, () => withApp({}, async ({ page }) => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', '20-engine-v6.js'), 'utf8') + require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', '51-boss.js'), 'utf8');
  assert.doesNotMatch(src, /'Derrota'|Fallaste:/);
  assert.match(src, /Esta vez ganó el rival/); assert.match(src, /Se escapó un corazón/);
}));
