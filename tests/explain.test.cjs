/* Explicaciones: cobertura de contenido (100 %) y panel "Por qué" en cada tipo de reto. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('contenido: todas las preguntas y actividades tienen explicación útil (>= 25 caracteres)', async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const counts = {}, bad = [];
      const chk = (t, id, item) => {
        counts[t] = (counts[t] || 0) + 1;
        const p = explanationProblem(item);
        if (p) bad.push(t + ' ' + id + ': ' + p);
        const wn = whyNotFor(item);
        if (wn) {
          const opts = item.type === 'example' ? item.check.opts : item.opts;
          Object.keys(wn).forEach((k) => { if (!opts || opts.indexOf(k) < 0) bad.push(t + ' ' + id + ': whyNot de opción inexistente ' + k); });
        }
      };
      ALL_QUESTIONS.forEach((q) => chk('q', q.id, { type: 'q', q }));
      BLOCKS.forEach((b) => chk('block', b.id, { type: 'block', puzzle: b }));
      Object.keys(ACTIVITIES).forEach((id) => chk(ACTIVITIES[id].type, id, ACTIVITIES[id]));
      BUG_QS.forEach((q, i) => chk('arena-bug', 'bug' + i, { exp: q.exp, opts: q.opts, ans: q.ans }));
      MATCH_QS.forEach((q, i) => chk('arena-match', 'match' + i, { exp: q.exp, opts: q.opts, ans: q.ans }));
      return { counts, bad };
    });
    assert.deepStrictEqual(r.bad, [], 'faltan o son malas: ' + r.bad.slice(0, 15).join(' | '));
    assert.ok(r.counts.q >= 400 && r.counts.fill >= 100 && r.counts.code >= 100, JSON.stringify(r.counts));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Panel "Por qué" en la interfaz (pausa activa: nada avanza solo) ---------- */
const T = { timeout: 30000 };
const LONG = 'Esto pasa porque el programa sigue las reglas en orden y por eso el resultado es ese.';
async function setupUi(app) {
  await app.page.evaluate((LONG) => {
    addActivities([
      { id: 'w-ex', type: 'example', track: 'core', title: 'Suma', lines: ['let a = 1;', 'console.log(a + 2);'], notes: [{ line: 0, text: 'N1' }, { line: 1, text: 'N2' }],
        check: { q: '¿Qué imprime?', opts: ['2', '3', '12'], correct: 1, why: LONG, whyNot: { '12': 'Eso pasaría con texto, pero aquí son números.' } } },
      { id: 'w-pr', type: 'predict', track: 'core', code: 'console.log(1 + 2);', opts: ['12', '3', 'NaN'], correct: 1, why: LONG, whyNot: { '12': 'Solo se pega con textos.' } },
      { id: 'w-bug', type: 'bug', track: 'core', lines: ['function suma(a, b) {', '  return a - b;', '}'], bugLine: 1, fixes: ['return a + b;', 'return a * b;', 'return a;'], correctFix: 0, why: LONG },
      { id: 'w-fill', type: 'fill', track: 'core', template: 'let x = ___;', blanks: [{ accept: ['5'] }], why: LONG },
      { id: 'w-tr', type: 'trace', track: 'core', lines: ['let a = 1;', 'a = a + 1;'], vars: ['a'], steps: [{ a: '1' }, { a: '2' }], why: LONG },
      { id: 'w-pz', type: 'parsons', track: 'core', goal: 'Cuenta', lines: [{ t: 'for (let i = 1; i <= 3; i++) {', indent: 0 }, { t: 'console.log(i);', indent: 1 }, { t: '}', indent: 0 }], why: LONG },
      { id: 'w-b1', type: 'predict', track: 'core', code: 'console.log(1)', opts: ['1', '2'], correct: 0, why: LONG },
      { id: 'w-b2', type: 'predict', track: 'core', code: 'console.log(2)', opts: ['2', '3'], correct: 0, why: LONG },
      { id: 'w-boss', type: 'boss', track: 'core', name: 'Jefe', hp: 20, rounds: [{ ref: 'w-b1', dmg: 10 }, { ref: 'w-b2', dmg: 10 }], story: 'Fin' },
    ]);
    const L = (id, ref, extra) => Object.assign({ id, track: 'core', title: id, icon: 'W', steps: [{ ref }] }, extra || {});
    addLevels([L('wl-ex', 'w-ex'), L('wl-pr', 'w-pr'), L('wl-bug', 'w-bug'), L('wl-fill', 'w-fill'), L('wl-tr', 'w-tr'), L('wl-pz', 'w-pz'), L('wl-boss', 'w-boss', { boss: true })]);
  }, LONG);
}
async function whyText(app, sel) {
  const p = app.page.locator((sel || '#rBody') + ' .why-panel').first();
  await p.waitFor({ state: 'visible', timeout: 5000 });
  const t = (await p.textContent()).replace(/\s+/g, ' ').trim();
  assert.ok((await p.locator('.why-txt').textContent()).trim().length >= 25, 'explicación vacía: ' + t);
  return t;
}
async function noOverflow(app) {
  const o = await app.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(o <= 1, 'overflow horizontal ' + o);
}

test('ui q: acierto = panel compacto; fallo = panel completo con la respuesta', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    for (const good of [true, false]) {
      await app.page.evaluate(() => {
        const q = ALL_QUESTIONS.find((x) => x.exp && x.exp.length > 60);
        runSession([{ type: 'q', q: shuffleOpts(q), id: q.id, track: q.track }], { title: 'T' });
      });
      // renderQBeat vuelve a barajar: se elige por texto
      const good_t = await app.page.evaluate(() => { const q = runner.beats[0].q; return q.opts[q.ans]; });
      const all = await app.page.locator('#rOpts .opt .txt').allTextContents();
      const idx = all.findIndex((x) => (x === good_t) === good);
      await app.page.locator('#rOpts .opt[data-i="' + idx + '"]').click();
      const t = await whyText(app, '#sheet');
      assert.match(t, good ? /¡Bien!/ : /No era esa/);
      assert.match(t, /Respuesta:/);
      assert.strictEqual(await app.page.locator('#sheet .why-panel.compact').count(), good ? 1 : 0);
      await noOverflow(app);
      await app.page.evaluate(() => { if (typeof closeSheet === 'function') closeSheet(); });
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui predict y example: acierto y fallo muestran explicación (y el motivo de la elegida)', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await setupUi(app);
    for (const wrong of [false, true]) {
      await app.page.evaluate(() => startLevel('wl-pr'));
      await app.page.locator('#rBody .opt[data-i="' + (wrong ? 0 : 1) + '"]').click();
      const t = await whyText(app);
      assert.match(t, /Respuesta:/);
      if (wrong) assert.match(t, /Solo se pega con textos/);
      await noOverflow(app);
      await app.page.locator('#actContinue').click();
    }
    for (const wrong of [false, true]) {
      await app.page.evaluate(() => startLevel('wl-ex'));
      await app.page.locator('#rBody .ex-line').nth(0).click();
      await app.page.locator('#rBody .ex-line').nth(1).click();
      await app.page.locator('#rBody .opt[data-i="' + (wrong ? 2 : 1) + '"]').click();
      const t = await whyText(app);
      if (wrong) assert.match(t, /texto, pero aquí son números/);
      await app.page.locator('#actContinue').click();
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui bug y fill: el panel aparece al terminar', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await setupUi(app);
    await app.page.evaluate(() => startLevel('wl-bug'));
    await app.page.locator('#rBody .bug-line').nth(1).click();
    await app.page.locator('#rBody .bug-fix[data-k="1"]').click();
    await app.page.locator('#rBody .bug-fix[data-k="0"]').click();
    await whyText(app);
    await noOverflow(app);
    await app.page.locator('#actContinue').click();
    await app.page.evaluate(() => startLevel('wl-fill'));
    await app.page.locator('#rBody input').first().fill('5');
    await app.page.locator('#rBody button.btn-primary').first().click();
    await whyText(app);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui trace y parsons: el panel aparece al resolver', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await setupUi(app);
    await app.page.evaluate(() => startLevel('wl-pz'));
    for (const s of ['for (let', 'console.log', '}']) await app.page.locator('#rBody .pz-pool .pz-line', { hasText: s }).first().click();
    await app.page.locator('#rBody .pz-sol .pz-row').nth(1).locator('.pz-r').click();
    await app.page.locator('#pzCheck').click();
    await whyText(app);
    await noOverflow(app);
    await app.page.locator('#actContinue').click();
    await app.page.evaluate(() => startLevel('wl-tr'));
    await app.page.locator('#trNext').click();
    await app.page.locator('#rBody input.tr-in').first().fill('1');
    await app.page.keyboard.press('Enter');
    await app.page.locator('#trNext').click();
    await app.page.locator('#rBody input.tr-in').first().fill('2');
    await app.page.keyboard.press('Enter');
    await app.page.locator('#trNext').click();
    await whyText(app);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui boss: cada ronda muestra su panel dentro del jefe', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await setupUi(app);
    await app.page.evaluate(() => startLevel('wl-boss'));
    await app.page.waitForSelector('#bossHp');
    await app.page.click('.boss-act .opt[data-i="1"]');
    await whyText(app, '.boss-act');
    await noOverflow(app);
    await app.page.click('#actContinue');
    await app.page.click('.boss-act .opt[data-i="0"]');
    await whyText(app, '.boss-act');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui minijuego: el fin de partida muestra "Lo que aprendiste" con el fallo', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await app.page.evaluate(() => {
      Object.keys(ACTIVITIES).forEach((k) => { if (!k.startsWith('w-g')) delete ACTIVITIES[k]; });
      const list = [];
      for (let i = 0; i < 10; i++) list.push({ id: 'w-gb' + i, type: 'bug', track: 'core', lines: ['let a = 1;', 'let b = a +* 2;', 'log(b);'], bugLine: 1, fixes: ['let b = a + 2;', 'let b = a;', 'let b = 2;'], correctFix: 0, why: 'El asterisco sobra: el signo de suma ya hace la operación y dos signos seguidos rompen la línea.' });
      addActivities(list);
    });
    await app.page.clock.install();
    await app.page.evaluate(() => startMiniGame('bugblitz'));
    const a = await app.page.evaluate(() => miniGame.cur);
    await app.page.click('.mg-line[data-i="' + a.bugLine + '"]');
    await app.page.click('.mg-fix[data-k="' + ((a.correctFix + 1) % 3) + '"]');
    await app.page.clock.runFor(130000);
    await app.page.waitForSelector('#mgResults');
    const t = (await app.page.textContent('#mgLearned')).replace(/\s+/g, ' ');
    assert.match(t, /Lo que aprendiste/);
    assert.ok(t.length > 60, t);
    await noOverflow(app);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui arena: fallo muestra explicación y el final lista "Lo que aprendiste"', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await app.page.evaluate(() => { go('arena'); arena.mode = 'bot'; arenaChooseGame('bot'); });
    await app.page.locator('#arenaRoot [data-game]').first().click();
    await app.page.waitForSelector('#arenaOpts .opt');
    const n = await app.page.evaluate(() => arena.questions.length);
    for (let i = 0; i < n; i++) {
      await app.page.waitForSelector('#arenaOpts .opt:not([disabled])', { timeout: 8000 });
      const wrong = await app.page.evaluate(() => { const q = arena.questions[arena.idx]; const c = q._a != null ? q._a : q.ans; return c === 0 ? 1 : 0; });
      await app.page.locator('#arenaOpts .opt[data-i="' + wrong + '"]').click();
      const t = await whyText(app, '#arenaFb');
      assert.match(t, /No era esa|Esta vez no/);
      await noOverflow(app);
      if (i === n - 1) break;
      await app.page.waitForFunction((k) => arena.idx > k, i, { timeout: 8000 });
    }
    await app.page.waitForSelector('#arenaLearned', { timeout: 10000 });
    assert.ok((await app.page.textContent('#arenaLearned')).length > 60);
    await noOverflow(app);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui colocación: acierto y fallo muestran el panel y "Entendido"', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await app.page.evaluate(() => runPlacement());
    for (const wrong of [false, true]) {
      // si el siguiente reto no es de opciones, se salta para llegar a uno
      for (let k = 0; k < 8 && (await app.page.evaluate(() => !_pl.cur || _pl.cur.beat.type !== 'q')); k++) await app.page.evaluate(() => placementAnswer(false, _pl.token));
      await app.page.waitForSelector('#plOpts .opt:not([disabled])');
      const good_t = await app.page.evaluate(() => { const q = _pl.cur.beat.q; return q.opts[q.ans]; });
      const txts = await app.page.locator('#plOpts .opt .txt').allTextContents();
      const idx = txts.findIndex((x) => (x === good_t) === !wrong);
      await app.page.locator('#plOpts .opt[data-i="' + idx + '"]').click();
      await whyText(app, '#sheet');
      assert.match(await app.page.textContent('#plNext'), /Entendido/);
      await noOverflow(app);
      await app.page.locator('#plNext').click();
    }
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui Revisar mis errores: lista el fallo, practica de nuevo y Escape no pierde nada', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await app.page.evaluate(() => {
      const q = ALL_QUESTIONS.find((x) => x.exp && x.exp.length > 60);
      window.__qid = q.id;
      runSession([{ type: 'q', q: shuffleOpts(q), id: q.id, track: q.track }], { title: 'T' });
    });
    const good_t = await app.page.evaluate(() => { const q = runner.beats[0].q; return q.opts[q.ans]; });
    const all = await app.page.locator('#rOpts .opt .txt').allTextContents();
    await app.page.locator('#rOpts .opt[data-i="' + all.findIndex((x) => x !== good_t) + '"]').click();
    await whyText(app, '#sheet');
    // Escape no pierde el resultado ya registrado
    await app.page.keyboard.press('Escape');
    assert.strictEqual(await app.page.evaluate(() => state.mistakes.length), 1);
    await app.page.evaluate(() => { document.querySelectorAll('[data-ay]').forEach((n) => n.remove()); if (typeof closeSheet === 'function') closeSheet(); go('profile'); });
    await app.page.locator('#btnMistakes').click();
    const ov = app.page.locator('#mistakesOverlay');
    await ov.waitFor();
    assert.match(await ov.textContent(), /Respuesta:/);
    assert.ok((await ov.locator('.mi-item').count()) >= 1);
    await noOverflow(app);
    for (let k = 0; k < 3 && (await app.page.locator('#mistakesOverlay').count()); k++) await app.page.keyboard.press('Escape');
    assert.strictEqual(await app.page.locator('#mistakesOverlay').count(), 0);
    assert.strictEqual(await app.page.evaluate(() => state.mistakes.length), 1);
    await app.page.locator('#btnMistakes').click();
    await app.page.locator('#miPractice').click();
    await app.page.waitForSelector('#rOpts .opt');
    const good2 = await app.page.evaluate(() => { const q = runner.beats[0].q; return q.opts[q.ans]; });
    const all2 = await app.page.locator('#rOpts .opt .txt').allTextContents();
    await app.page.locator('#rOpts .opt[data-i="' + all2.findIndex((x) => x === good2) + '"]').click();
    assert.strictEqual(await app.page.evaluate(() => state.mistakes.length), 0, 'acertar en el repaso lo quita de la lista ' + await app.page.evaluate(() => JSON.stringify({ m: state.mistakes, mr: runner.mistakeRun, h: document.querySelector('#rFb') && document.querySelector('#rFb').className })));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('ui sin speechSynthesis: no hay botón de voz y nada se rompe; con él, aparece', T, async () => {
  const app = await openApp({ pause: true, viewport: { width: 375, height: 700 } });
  try {
    await setupUi(app);
    await app.page.evaluate(() => { try { delete window.speechSynthesis; } catch (e) {} Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); });
    await app.page.evaluate(() => startLevel('wl-pr'));
    await app.page.locator('#rBody .opt[data-i="0"]').click();
    await whyText(app);
    assert.strictEqual(await app.page.locator('.why-read').count(), 0);
    await app.page.locator('#actContinue').click();
    await app.page.evaluate(() => { window.__spoke = 0; Object.defineProperty(window, 'speechSynthesis', { value: { speak: () => { window.__spoke++; }, cancel() {}, getVoices: () => [] }, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
    await app.page.evaluate(() => startLevel('wl-pr'));
    await app.page.locator('#rBody .opt[data-i="0"]').click();
    await app.page.locator('.why-read').click();
    assert.strictEqual(await app.page.evaluate(() => window.__spoke), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
