/* V9 UX para principiantes: bienvenida, "Cómo se juega", isla Primeros pasos (cero), diccionario,
   instrucciones dentro de los retos y guía del siguiente paso. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const SEED_PROGRESS = JSON.stringify({ xp: 120, totalQuizzes: 9, levelsDone: 1, schema: 7 });

async function playBeat(page, b) {
  const q = (s) => page.locator(s);
  const rx = (s) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
  switch (b.type) {
    case 'example': {
      const lines = q('#rBody .ex-line');
      for (const n of b.notes) await lines.nth(n.line).click();
      await q('#rBody .opt[data-i="' + b.check.correct + '"]').click();
      break;
    }
    case 'q':
      await page.locator('#rOpts .opt', { hasText: new RegExp('^[A-D]' + b.q.opts[b.q.ans].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
      await q('#rNext').click();
      break;
    case 'predict':
      await q('#rBody .opt[data-i="' + b.correct + '"]').click();
      await q('#actContinue').click();
      break;
    case 'trace': {
      for (let cur = 0; cur < b.steps.length; cur++) {
        await q('#trNext').click();
        for (const td of await page.locator('#trRow td').all()) {
          const inp = td.locator('input');
          if (await inp.count()) { const v = await td.getAttribute('data-v'); await inp.fill(String(b.steps[cur][v])); await inp.press('Enter'); }
        }
      }
      await q('#trNext').click();
      break;
    }
    case 'parsons':
      for (const l of b.lines) await page.locator('#rBody .pz-pool .pz-line', { hasText: rx(l.t) }).first().click();
      for (let i = 0; i < b.lines.length; i++) for (let k = 0; k < b.lines[i].indent; k++) await page.locator('#rBody .pz-sol .pz-row').nth(i).locator('.pz-r').click();
      await q('#pzCheck').click();
      break;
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
    default: throw new Error('sin driver: ' + b.type);
  }
}

/* ---------- Bienvenida ---------- */
test('bienvenida: perfil nuevo -> 5 pasos, accesible, Escape salta y no vuelve', { timeout: 60000 }, async () => {
  const app = await openApp({ ux: true, viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    await page.waitForSelector('#tourOverlay [role=dialog]');
    assert.strictEqual(await page.evaluate(() => state.settings.tourDone), false);
    assert.strictEqual(await page.locator('#tourOverlay [role=dialog]').getAttribute('aria-modal'), 'true');
    // el foco está en el título (lector de pantalla) y no hay desborde horizontal
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'tourTitle');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const sizes = await page.evaluate(() => [...document.querySelectorAll('#tourOverlay button')].filter((b) => !b.hidden).map((b) => { return [b.offsetWidth, b.offsetHeight]; }));
    sizes.forEach(([w, h]) => { assert.ok(w >= 44 && h >= 44, 'botón de la bienvenida < 44px: ' + w + 'x' + h); });
    // recorre los 5 pasos con el teclado
    const titles = [];
    for (let i = 0; i < 5; i++) {
      titles.push(await page.locator('#tourTitle').textContent());
      assert.strictEqual(await page.locator('.tour-step').textContent(), 'Paso ' + (i + 1) + ' de 5');
      if (i < 4) { await page.locator('#tourNext').focus(); await page.keyboard.press('Enter'); }
    }
    assert.strictEqual(new Set(titles).size, 5);
    assert.ok(/Empezar/.test(await page.locator('#tourNext').textContent()));
    await page.locator('#tourBack').click();
    assert.strictEqual(await page.locator('.tour-step').textContent(), 'Paso 4 de 5');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#tourOverlay').count(), 0);
    assert.strictEqual(await page.evaluate(() => state.settings.tourDone), true);
    await page.reload();
    await page.waitForFunction(() => window.__cqLoaded);
    assert.strictEqual(await page.locator('#tourOverlay').count(), 0, 'no vuelve a salir');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('bienvenida: no sale con progreso, se repite desde Ajustes y respeta movimiento reducido', { timeout: 60000 }, async () => {
  const app = await openApp({ ux: true, seed: { codequest_v7: SEED_PROGRESS } });
  try {
    const { page } = app;
    await page.waitForFunction(() => window.__cqLoaded);
    assert.strictEqual(await page.locator('#tourOverlay').count(), 0, 'perfil con progreso: sin bienvenida');
    assert.strictEqual(await page.evaluate(() => state.settings.tourDone), true);
    assert.strictEqual(await page.evaluate(() => state.help.skipAuto), true, 'migración: sin consejos automáticos');
    await page.evaluate(() => go('settings'));
    await page.locator('#btnTour').click();
    await page.waitForSelector('#tourOverlay');
    await page.locator('#tourSkip').click();
    assert.strictEqual(await page.locator('#tourOverlay').count(), 0);
    // movimiento reducido: sin animación en la hoja
    await page.evaluate(() => { state.settings.motion = true; applyMotion(); });
    await page.locator('#btnTour').click();
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.tour-sheet')).animationName);
    assert.strictEqual(anim, 'none');
    await page.keyboard.press('Escape');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Cómo se juega ---------- */
test('cómo se juega: tarjeta la primera vez, Entendido la guarda, ❓ la reabre en línea', { timeout: 60000 }, async () => {
  const app = await openApp({ ux: true, viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    await page.locator('#tourSkip').click();
    await page.evaluate(() => startLevel('cz-prog'));
    await page.waitForSelector('#coachCard');
    assert.ok(/Ejemplo guiado/.test(await page.locator('#coachCard').textContent()));
    // es una tarjeta en línea (no flotante) y está ENCIMA del reto sin tapar sus controles
    const pos = await page.evaluate(() => {
      const c = document.getElementById('coachCard'), b = document.getElementById('rBody');
      return { position: getComputedStyle(c).position, above: c.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1, inShell: !!c.closest('.play-shell') };
    });
    assert.notStrictEqual(pos.position, 'fixed');
    assert.notStrictEqual(pos.position, 'absolute');
    assert.ok(pos.above && pos.inShell);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    // botón ❓ persistente en la cabecera y ≥ 44px
    const hb = await page.evaluate(() => { const b = document.getElementById('rHelp'); return [b.offsetWidth, b.offsetHeight]; });
    assert.ok(hb[0] >= 44 && hb[1] >= 44);
    await page.locator('#coachCard .coach-ok').click();
    assert.strictEqual(await page.locator('#coachCard').count(), 0);
    assert.strictEqual(await page.evaluate(() => state.help.seen.example), true);
    await page.locator('#rHelp').click();
    assert.strictEqual(await page.locator('#coachCard').count(), 1);
    assert.strictEqual(await page.locator('#rHelp').getAttribute('aria-expanded'), 'true');
    await page.locator('#rHelp').click();
    assert.strictEqual(await page.locator('#coachCard').count(), 0);
    // siguiente reto (q): su tarjeta sale la primera vez; example ya no
    await playBeat(page, await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i]))));
    await page.locator('#actContinue').click(); // ahora el panel "Por qué" espera a "Entendido"
    await page.waitForFunction(() => runner.i === 1);
    assert.ok(/Pregunta rápida/.test(await page.locator('#coachCard').textContent()));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('cómo se juega: hay ayuda para todos los tipos, minijuegos y Arena; migración tolerante', { timeout: 60000 }, async () => {
  const app = await openApp({ ux: true, seed: { codequest_v7: JSON.stringify({ xp: 0, help: { seen: { example: true, __proto__: true, junk: 'x', q: 1 } }, settings: { tourDone: true } }) } });
  try {
    const { page } = app;
    const r = await page.evaluate(() => ({
      types: ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode', 'world', 'project', 'boss', 'q', 'block', 'bugblitz', 'syntaxsprint', 'towers', 'arena'].filter((t) => !HELP[t]),
      seen: JSON.parse(JSON.stringify(state.help.seen)),
      shortText: Object.keys(HELP).filter((k) => HELP[k].text.length < 2 || HELP[k].text.length > 3 || HELP[k].visual.length < 2),
    }));
    assert.deepStrictEqual(r.types, []);
    assert.deepStrictEqual(r.shortText, []);
    assert.deepStrictEqual(r.seen, { example: true }, 'solo booleanos true y sin claves peligrosas');
    // minijuego: la ayuda sale antes y el reloj no corre hasta pulsar Entendido
    await page.evaluate(() => { go('play'); startMiniGame('bugblitz'); });
    await page.waitForSelector('#miniGame #coachCard');
    await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => !miniGame.iv && miniGame.paused === true), 'el reloj no ha empezado: la ayuda va primero');
    await page.locator('#miniGame .coach-ok').click();
    await page.waitForFunction(() => miniGame.iv && typeof miniGame.left === 'number' && miniGame.left < 60000);
    assert.ok(await page.locator('#mgHelp').count() === 1);
    await page.keyboard.press('Escape');
    // Arena: tarjeta en línea + botón ❓
    await page.evaluate(() => go('arena'));
    await page.waitForSelector('#arenaHelp #coachCard');
    await page.locator('#arenaHelp .coach-ok').click();
    assert.strictEqual(await page.locator('#arenaHelp #coachCard').count(), 0);
    await page.locator('#arenaHelpBtn').click();
    assert.strictEqual(await page.locator('#arenaHelp #coachCard').count(), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Isla Primeros pasos ---------- */
test('cero: primera isla del mapa, recomendada a quien empieza, fuera del CQR', { timeout: 60000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    const r = await page.evaluate(() => ({
      first: TRACK_KEYS[0], islands: [...document.querySelectorAll('section.island')].map((s) => s.dataset.track).slice(0, 2),
      n: LEVELS.filter((l) => l.track === 'cero').length,
      sizes: LEVELS.filter((l) => l.track === 'cero').map((l) => levelBeats(l).length),
      next: nextLevel().level.id,
      tag: (document.querySelector('.next-tag') || {}).textContent, tagIn: !!document.querySelector('section.island[data-track="cero"] .next-tag'),
      btn: document.getElementById('btnContinue').textContent,
      concepts: [...new Set(CONCEPTS.map((c) => c.track))].includes('cero'),
      meta: TRACKS.cero,
    }));
    assert.strictEqual(r.first, 'cero');
    assert.deepStrictEqual(r.islands, ['cero', 'core']);
    assert.ok(r.n >= 8);
    r.sizes.forEach((s) => assert.ok(s >= 4 && s <= 7, 'cada nivel de cero tiene 4-7 retos (' + s + ')'));
    assert.strictEqual(r.next, 'cz-prog');
    assert.strictEqual(r.tag, 'Empieza aquí');
    assert.ok(r.tagIn);
    assert.ok(/Empieza aquí/.test(r.btn));
    assert.strictEqual(r.concepts, false, 'el CQR de 160 conceptos no incluye cero');
    assert.deepStrictEqual([r.meta.icon, r.meta.name, r.meta.short], ['🌱', 'Primeros pasos', 'CERO']);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    // quien ya hizo la prueba de colocación o avanzó en otra isla no es empujado a cero
    const skip = await page.evaluate(() => {
      state.placement = { done: true, at: todayStr(), score: 80, correct: 13, total: 16, placed: [] };
      return nextLevel().track;
    });
    assert.notStrictEqual(skip, 'cero');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('cero: volumen, explicación previa en cada reto y términos del diccionario válidos', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      const qs = ALL_QUESTIONS.filter((q) => q.track === 'cero');
      const as = Object.values(ACTIVITIES).filter((a) => a.track === 'cero');
      if (qs.length + as.length < 40) out.push('menos de 40 retos: ' + (qs.length + as.length));
      qs.concat(as).forEach((x) => {
        if (!x.intro || x.intro.length < 30) out.push(x.id + ': sin explicación previa');
        if (x.intro && x.intro.length > 330) out.push(x.id + ': explicación demasiado larga');
        (String(x.intro || '') + ' ' + (x.notes || []).map((n) => n.text).join(' ')).replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, (_, t) => { if (!glossFind(t)) out.push(x.id + ': término sin entrada ' + t); });
      });
      const types = new Set(as.map((a) => a.type));
      ['example', 'predict', 'trace', 'parsons', 'fill', 'code', 'bug'].forEach((t) => { if (!types.has(t)) out.push('falta tipo ' + t); });
      // todas las explicaciones previas son frases cortas (amigables para TDAH)
      qs.concat(as).forEach((x) => { (x.intro || '').split(/(?<=[.!?])\s+/).forEach((s) => { if (s.length > 190) out.push(x.id + ': frase larga'); }); });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('cero: se juegan todos los niveles con la UI real, dan estrellas y dan crédito parcial de CQR con techo (cap 0.35)', { timeout: 420000 }, async () => {
  const app = await openApp();
  try {
    const { page } = app;
    const cqr0 = await page.evaluate(() => computeCQRPrecise());
    const ids = await page.evaluate(() => LEVELS.filter((l) => l.track === 'cero').map((l) => l.id));
    for (const id of ids) {
      await page.evaluate((id) => startLevel(id), id);
      const total = await page.evaluate(() => runner.beats.length);
      for (let i = 0; i < total; i++) {
        const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
        await playBeat(page, b);
        await page.waitForFunction((n) => runner.i > n, i, { timeout: 8000 });
      }
      await page.waitForFunction((id) => state.progress[id] && state.progress[id].done === true, id);
      await page.evaluate(() => { document.getElementById('overlay').classList.remove('on', 'runner'); document.getElementById('sheet').innerHTML = ''; });
    }
    assert.strictEqual(await page.evaluate(() => trackProgress('cero').done), ids.length);
    const after = await page.evaluate(() => ({ c: computeCQRPrecise(), ci: computeCQR(), adv: advMeter(), mx: Math.max(...Object.values(state.concepts).flatMap((e) => [e.rec, e.prod])), n: Object.keys(state.concepts).length, ids: Object.keys(state.concepts) }));
    assert.ok(after.c > cqr0 + 3 && after.ci < 20, 'el calentamiento da crédito parcial, no CQR 100 (CQR ' + after.c + ')');
    assert.ok(after.mx <= 0.35 + 1e-9, 'el dominio por el calentamiento tiene techo 0.35 (' + after.mx + ')');
    assert.ok(after.ids.every((id) => id.startsWith('core.')), 'solo toca conceptos del núcleo: ' + after.ids);
    assert.strictEqual(after.adv, 100, 'el medidor Aventurero llega a 100 al terminar los niveles base');
    assert.notStrictEqual(await page.evaluate(() => nextLevel().track), 'cero');
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Diccionario ---------- */
test('diccionario: >= 50 términos, buscador, chips y accesible', { timeout: 60000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    const r = await page.evaluate(() => ({
      n: GLOSSARY.length,
      bad: GLOSSARY.filter((g) => !g.id || !g.term || !g.def || g.def.length < 20 || !g.ex).map((g) => g.id),
      dup: GLOSSARY.length - new Set(GLOSSARY.map((g) => g.id)).size,
      must: ['variable', 'función', 'bucle', 'condición', 'cadena', 'número', 'booleano', 'lista', 'array', 'objeto', 'parámetro', 'retorno', 'error', 'bug', 'consola', 'editor', 'sintaxis', 'comentario', 'HTML', 'CSS', 'etiqueta'].filter((t) => !glossFind(t)),
      link: glossLink('variable'), strip: glossStrip('una [[variable|caja]] y [[bucle]]'),
    }));
    assert.ok(r.n >= 50);
    assert.deepStrictEqual(r.bad, []);
    assert.strictEqual(r.dup, 0);
    assert.deepStrictEqual(r.must, []);
    assert.ok(/data-gloss="variable"/.test(r.link));
    assert.strictEqual(r.strip, 'una caja y bucle');
    // desde Perfil
    await page.evaluate(() => go('profile'));
    await page.locator('#btnGlossaryProfile').click();
    await page.waitForSelector('#glossOverlay #glSearch');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'glSearch');
    const all = await page.locator('#glList .gl-item').count();
    assert.ok(all >= 50);
    await page.locator('#glSearch').fill('bucle');
    const some = await page.locator('#glList .gl-item').count();
    assert.ok(some >= 1 && some < all);
    assert.ok((await page.locator('#glList').textContent()).toLowerCase().includes('bucle'));
    await page.locator('#glSearch').fill('qwertyzzz');
    assert.strictEqual(await page.locator('#glList .gl-item').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#glossOverlay').count(), 0);
    // chips dentro de un reto: se abre sin cerrar el reto y Escape solo cierra el diccionario
    await page.evaluate(() => startLevel('cz-var'));
    await page.waitForSelector('.beat-intro .gloss');
    await page.locator('.beat-intro .gloss').first().click();
    await page.waitForSelector('#glossOverlay #glOne');
    assert.ok(/caja/i.test(await page.locator('#glOne').textContent()));
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#glossOverlay').count(), 0);
    assert.strictEqual(await page.evaluate(() => document.getElementById('overlay').classList.contains('runner')), true);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Instrucciones dentro de los retos ---------- */
test('retos de código: Qué tengo que hacer, Ejemplo de resultado y Paso a paso', { timeout: 60000 }, async () => {
  const app = await openApp({ ux: true, viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    await page.locator('#tourSkip').click();
    await page.evaluate(() => { state.help.seen = { example: true, q: true, predict: true, fill: true, webcode: true, world: true }; });
    await page.evaluate(() => runSession([Object.assign({}, ACTIVITIES['cz-var-code'])], { title: 't' }));
    await page.waitForSelector('.todo-line', { state: 'attached' });
    assert.ok(/Qué tengo que hacer:.*variable llamada color/.test(await page.locator('.todo-line').textContent()));
    assert.ok(/Ejemplo de resultado:.*color.*"rojo"/.test(await page.locator('.example-result').textContent()));
    assert.strictEqual(await page.locator('.steps-help').getAttribute('open'), null, 'con la tarjeta abierta el paso a paso espera cerrado');
    assert.strictEqual(await page.locator('.ux-fold').getAttribute('open'), null, 'en pantalla baja la ayuda empieza plegada a una línea');
    await page.locator('.ux-fold > summary').click();
    await page.locator('#coachCard .coach-ok').click();
    assert.strictEqual(await page.locator('.steps-help').getAttribute('open'), '', 'abierto la primera vez, al entender la tarjeta');
    assert.ok((await page.locator('.steps-help li').count()) >= 4);
    // el texto derivado: un prompt que no es una orden recibe un prefijo amable
    const d = await page.evaluate(() => [beatTodo({ prompt: 'Escribe doble(n) que duplique n.' }), beatTodo({ prompt: 'Una función que duplica.' }), beatTodo({ prompt: 'x', todo: 'Haz esto' })]);
    assert.deepStrictEqual(d, ['Escribe doble(n) que duplique n.', 'Haz que tu código cumpla esto: una función que duplica.', 'Haz esto']);
    // webcode y world también
    await page.evaluate(() => { const w = Object.values(ACTIVITIES).find((a) => a.type === 'webcode'); runSession([Object.assign({}, w)], { title: 't' }); });
    await page.waitForSelector('.todo-line', { state: 'attached' });
    assert.ok(await page.locator('.example-result').count() === 1 && await page.locator('.steps-help').count() === 1);
    await page.evaluate(() => { const w = Object.values(ACTIVITIES).find((a) => a.type === 'world'); runSession([Object.assign({}, w)], { title: 't' }); });
    await page.waitForSelector('.todo-line', { state: 'attached' });
    assert.ok(/Bit debe llegar/.test(await page.locator('.example-result').textContent()));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    // todos los code/webcode/world del juego tienen un prompt que se lee como instrucción o recibe prefijo
    const empty = await page.evaluate(() => Object.values(ACTIVITIES).filter((a) => ['code', 'webcode', 'world'].includes(a.type) && !beatTodo(a)).map((a) => a.id));
    assert.deepStrictEqual(empty, []);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('Bit dice una línea amable tras un error', { timeout: 60000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    await page.evaluate(() => startLevel('cz-prog'));
    // example: respondemos mal la pregunta de comprobación
    const b = await page.evaluate(() => JSON.parse(JSON.stringify(runner.beats[runner.i])));
    for (const n of b.notes) await page.locator('#rBody .ex-line').nth(n.line).click();
    await page.locator('#rBody .opt[data-i="' + ((b.check.correct + 1) % b.check.opts.length) + '"]').click();
    await page.waitForSelector('#bitLine');
    assert.ok((await page.locator('#bitLine').textContent()).length > 20);
    assert.strictEqual(await page.locator('#bitLine').count(), 1);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

/* ---------- Guía del Jugar ---------- */
test('pestaña Jugar: cada tarjeta explica en una frase qué es', { timeout: 60000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const { page } = app;
    await page.evaluate(() => go('play'));
    const r = await page.evaluate(() => [...document.querySelectorAll('#view-play .card')].map((c) => ({ t: (c.querySelector('.card-title') || {}).textContent, p: !!c.querySelector('p.tiny.dim') })));
    assert.ok(r.length >= 6);
    r.forEach((c) => assert.ok(c.p, 'tarjeta sin frase explicativa: ' + c.t));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
