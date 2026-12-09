/* Validador global de contenido (reutilizado por las tareas 15-19).
   Carga la app, recorre ALL_QUESTIONS, ACTIVITIES y LEVELS y devuelve la lista de
   fallos; cada fallo empieza por el id culpable. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

/* Se ejecuta dentro de la página. */
async function validateContent() {
  const fails = [];
  const bad = (id, msg) => fails.push(id + ': ' + msg);
  const isStr = (s) => typeof s === 'string' && s.trim().length > 0;
  const inRange = (n, len) => Number.isInteger(n) && n >= 0 && n < len;
  // Solo js/core se ejecutan: las salidas de predict de py/data (Python y SQL) NO se ejecutan
  // aqui y se verificaron a mano con python3/sqlite3 (informe de la tarea 16).
  const JS_TRACKS = { cero: 1, js: 1, core: 1, api: 1, oop: 1, dbg: 1, algo: 1 };  // oop/dbg/algo: JS real (predicts y fill ejecutados)  // api: predicts de JSON son JS real; HTTP y async (runJS no captura logs diferidos) llevan jsCode:false y se verificaron con node
  const acts = Object.keys(ACTIVITIES).map((k) => ACTIVITIES[k]);

  // (a) ids únicos
  const seen = {};
  const claim = (id, kind) => {
    if (!isStr(id)) { bad(String(id), kind + ' sin id'); return; }
    if (seen[id]) bad(id, 'id duplicado (' + seen[id] + ' y ' + kind + ')');
    else seen[id] = kind;
  };
  ALL_QUESTIONS.forEach((q) => claim(q.id, 'pregunta'));
  Object.keys(ACTIVITIES).forEach((k) => {
    if (ACTIVITIES[k].id !== k) bad(k, 'la clave de ACTIVITIES no coincide con su id');
    claim(k, 'actividad');
  });
  const lseen = {};
  LEVELS.forEach((l) => { if (lseen[l.id]) bad(l.id, 'nivel duplicado'); lseen[l.id] = 1; });

  // preguntas
  ALL_QUESTIONS.forEach((q) => {
    if (!TRACKS[q.track]) bad(q.id, 'track inexistente ' + q.track);
    if (!Array.isArray(q.opts) || q.opts.length < 2) { bad(q.id, 'opts inválidas'); return; }
    if (!q.opts.every(isStr)) bad(q.id, 'opción vacía');
    if (new Set(q.opts).size !== q.opts.length) bad(q.id, 'opciones repetidas');
    if (!inRange(q.ans, q.opts.length)) bad(q.id, 'ans fuera de rango');
    if (!isStr(q.code)) bad(q.id, 'code vacío');
    if (!isStr(q.exp)) bad(q.id, 'exp vacía');
  });

  // preguntas JS con console.log: se ejecutan y la salida debe coincidir con la opción marcada
  const flat = (x) => String(x).replace(/[\s'"`]/g, '');
  for (const q of ALL_QUESTIONS) {
    if (q.lang !== 'JS' || q.isText || !/console\.log/.test(q.code) || !inRange(q.ans, (q.opts || []).length)) continue;
    try {
      const r = await runJS(q.code, { timeoutMs: 3000 });
      const want = String(q.opts[q.ans]);
      if (!r.ok) { if (!/error/i.test(want)) bad(q.id, 'el código da error (' + r.error + ') pero la respuesta marcada es ' + JSON.stringify(want)); }
      else if (flat(r.logs.join(' ')) !== flat(want)) bad(q.id, 'respuesta marcada ' + JSON.stringify(want) + ' pero la salida real es ' + JSON.stringify(r.logs.join(' ')));
    } catch (e) { bad(q.id, 'excepción al ejecutar: ' + String((e && e.message) || e)); }
  }

  // (b) niveles
  const BL = {}; BLOCKS.forEach((b) => { BL[b.id] = 1; });
  LEVELS.forEach((l) => {
    if (!TRACKS[l.track]) bad(l.id, 'track inexistente ' + l.track);
    if (l.steps) {
      if (!Array.isArray(l.steps) || !l.steps.length) bad(l.id, 'steps vacío');
      (l.steps || []).forEach((s, i) => {
        if (s.ref) { if (!ACTIVITIES[s.ref]) bad(l.id, 'steps[' + i + '].ref inexistente: ' + s.ref); }
        else if (s.type === 'q') { if (!QBY_ID[s.id]) bad(l.id, 'steps[' + i + '] pregunta inexistente: ' + s.id); }
        else bad(l.id, 'steps[' + i + '] inválido');
      });
    } else {
      (l.qids || []).forEach((q) => { if (!QBY_ID[q]) bad(l.id, 'qid inexistente: ' + q); });
      if (l.block && !BL[l.block]) bad(l.id, 'bloque inexistente: ' + l.block);
    }
  });
  const stepIds = {};
  LEVELS.forEach((l) => (l.steps || []).forEach((s) => { if (s.ref) stepIds[s.ref] = 1; }));
  acts.forEach((a) => { if (a.type === 'boss') (a.rounds || []).forEach((r) => { if (!ACTIVITIES[r.ref]) bad(a.id, 'ronda con ref inexistente: ' + r.ref); }); });

  const checkHints = (a, exact) => {
    const hs = a.hints;
    if (hs === undefined) { if (exact) bad(a.id, 'faltan hints (3)'); return; }
    if (!Array.isArray(hs) || !hs.every(isStr)) bad(a.id, 'hints deben ser strings no vacíos');
    else if (exact && hs.length !== 3) bad(a.id, 'hints debe tener exactamente 3 (tiene ' + hs.length + ')');
  };
  const testsOf = (a) => (a.tests || []).map((t) => ({ name: t.name || t.call, call: t.call, want: t.want, hidden: !!t.hidden }));

  for (const a of acts) {
    const id = a.id;
    if (!TRACKS[a.track] && a.type !== 'boss') bad(id, 'track inexistente ' + a.track);
    try {
      if (a.type === 'code') {
        checkHints(a, true);
        if (!a.tests || !a.tests.length) { bad(id, 'code sin tests'); continue; }
        if (!isStr(a.solution)) { bad(id, 'code sin solution'); continue; }
        const rs = await runJS(a.solution, { tests: testsOf(a), timeoutMs: 3000 });
        if (!rs.ok) bad(id, 'la solución da error: ' + rs.error);
        else {
          const f = rs.results.filter((x) => !x.pass);
          if (rs.results.length !== a.tests.length || f.length) bad(id, 'la solución falla tests: ' + f.map((x) => x.name + ' (got ' + JSON.stringify(x.got) + ')').join('; '));
        }
        const rt = await runJS(a.starter || '', { tests: testsOf(a), timeoutMs: 3000 });
        if (rt.ok && rt.results.length && rt.results.every((x) => x.pass)) bad(id, 'el starter ya pasa todos los tests');
      } else if (a.type === 'webcode') {
        checkHints(a, true);
        if (!a.checks || !a.checks.length) bad(id, 'webcode sin checks');
        if (!a.solution || !isStr(a.solution.html)) bad(id, 'webcode sin solution.html');
        else if (a.checks && a.checks.length) {
          // misma funcion de calificacion que usa el beat (hilo principal, DOM inerte)
          const rs = gradeWebChecks(a.solution.html, a.solution.css || '', a.checks);
          const f = rs.filter((x) => !x.ok);
          if (f.length) bad(id, 'la solución no pasa los checks: ' + f.map((x) => x.desc).join('; '));
          const rt = gradeWebChecks(a.starterHTML || '', a.starterCSS || '', a.checks);
          if (rt.every((x) => x.ok)) bad(id, 'el starter ya pasa todos los checks');
          if (a.checks.length < 2) bad(id, 'webcode con menos de 2 checks');
        }
      } else if (a.type === 'world') {
        checkHints(a, true);
        if (isStr(a.solution) && a.def) {
          const r = await simulateWorld(a.def, a.solution);
          if (!r.ok || !r.reachedGoal) bad(id, 'la solución no alcanza la meta (' + (r.error || 'sin llegar') + ')');
        }
      } else if (a.type === 'bug') {
        if (!Array.isArray(a.lines) || !a.lines.length) { bad(id, 'bug sin lines'); continue; }
        if (!Array.isArray(a.fixes) || a.fixes.length < 2) { bad(id, 'bug con menos de 2 fixes'); continue; }
        if (!inRange(a.bugLine, a.lines.length)) bad(id, 'bugLine fuera de rango');
        if (!inRange(a.correctFix, a.fixes.length)) bad(id, 'correctFix fuera de rango');
        if (inRange(a.bugLine, a.lines.length) && inRange(a.correctFix, a.fixes.length) && a.lines[a.bugLine] === a.fixes[a.correctFix]) bad(id, 'la corrección es idéntica a la línea con bug');
        if (new Set(a.fixes).size !== a.fixes.length) bad(id, 'fixes repetidos');
        if (a.why !== undefined && !isStr(a.why)) bad(id, 'why vacío');
      } else if (a.type === 'parsons') {
        if (!Array.isArray(a.lines) || !a.lines.length) { bad(id, 'parsons sin lines'); continue; }
        a.lines.forEach((l, i) => {
          if (!isStr(l.t)) bad(id, 'línea ' + i + ' vacía');
          if (!Number.isInteger(l.indent) || l.indent < 0 || l.indent > 4) bad(id, 'sangría inválida en línea ' + i);
        });
        // la identidad es el índice; las líneas idénticas solo deben coincidir en sangría coherente
        (a.distractors || []).forEach((d, j) => { if (!isStr(d)) bad(id, 'distractor ' + j + ' vacío'); });
        const real = a.lines.map((l) => l.t.trim());
        (a.distractors || []).forEach((d) => { if (real.indexOf(d.trim()) >= 0) bad(id, 'un distractor coincide con una línea real: ' + d); });
        if (a.hint !== undefined && !isStr(a.hint)) bad(id, 'hint vacía');
        if (a.lines[0] && a.lines[0].indent !== 0) bad(id, 'la primera línea debe tener sangría 0');
        // group: líneas contiguas, misma sangría (se aceptan en cualquier orden entre sí)
        a.lines.forEach((l, i) => {
          if (l.group === undefined) return;
          if (!(Number.isInteger(l.group) && l.group > 0)) bad(id, 'group inválido en línea ' + i);
          const first = a.lines.findIndex((x) => x.group === l.group), lastIdx = a.lines.map((x) => x.group).lastIndexOf(l.group);
          for (let k = first; k <= lastIdx; k++) if (a.lines[k].group !== l.group || a.lines[k].indent !== l.indent) bad(id, 'group ' + l.group + ' no es contiguo o mezcla sangrías');
        });
        for (let i = 1; i < a.lines.length; i++) if (a.lines[i].indent > a.lines[i - 1].indent + 1) bad(id, 'sangría salta más de un nivel en línea ' + i);
      } else if (a.type === 'fill') {
        const nb = String(a.template).split('___').length - 1;
        if (nb < 1) { bad(id, 'fill sin huecos'); continue; }
        if (!Array.isArray(a.blanks) || a.blanks.length !== nb) { bad(id, 'blanks (' + (a.blanks || []).length + ') no coincide con huecos (' + nb + ')'); continue; }
        a.blanks.forEach((b, i) => {
          if (!b || !Array.isArray(b.accept) || !b.accept.length || !b.accept.every(isStr)) bad(id, 'blank ' + i + ' sin accept válido');
          if (b && b.hint !== undefined && !isStr(b.hint)) bad(id, 'blank ' + i + ' hint vacía');
        });
        if (a.tests && a.tests.length) {
          const parts = String(a.template).split('___');
          let code = parts[0];
          for (let i = 0; i < nb; i++) code += String(a.blanks[i].accept[0]).trim() + parts[i + 1];
          const r = await runJS(code, { tests: a.tests.map((t) => ({ name: t.call, call: t.call, want: t.want })), timeoutMs: 3000 });
          if (!r.ok) bad(id, 'el fill resuelto da error: ' + r.error);
          else { const f = r.results.filter((x) => !x.pass); if (f.length) bad(id, 'el fill resuelto falla: ' + f.map((x) => x.name + ' (got ' + JSON.stringify(x.got) + ')').join('; ')); }
        }
      } else if (a.type === 'predict') {
        if (!Array.isArray(a.opts) || a.opts.length < 2 || !a.opts.every(isStr)) { bad(id, 'predict con opts inválidas'); continue; }
        if (new Set(a.opts).size !== a.opts.length) bad(id, 'opciones repetidas');
        if (!inRange(a.correct, a.opts.length)) { bad(id, 'correct fuera de rango'); continue; }
        if (JS_TRACKS[a.track] && a.jsCode !== false) {
          const r = await runJS(a.code, { timeoutMs: 3000 });
          const want = String(a.opts[a.correct]).trim();
          if (!r.ok) { if (!/error/i.test(want)) bad(id, 'el código da error (' + r.error + ') pero la opción correcta no lo dice'); }
          else {
            const real = r.logs.join('\n').trim();
            if (real !== want) bad(id, 'opts[correct]=' + JSON.stringify(want) + ' pero la salida real es ' + JSON.stringify(real));
            a.opts.forEach((o, i) => { if (i !== a.correct && String(o).trim() === real) bad(id, 'la opción ' + i + ' también coincide con la salida real'); });
          }
        }
      } else if (a.type === 'trace') {
        if (!Array.isArray(a.lines) || !a.lines.length || !Array.isArray(a.steps) || !a.steps.length || !Array.isArray(a.vars) || !a.vars.length) { bad(id, 'trace incompleto'); continue; }
        const hasLine = a.steps.some((s) => s.__line !== undefined);
        if (hasLine) a.steps.forEach((s, i) => { if (!inRange(s.__line, a.lines.length)) bad(id, 'steps[' + i + '].__line fuera de rango'); });
        else if (a.steps.length !== a.lines.length) bad(id, 'steps (' + a.steps.length + ') no coincide con lines (' + a.lines.length + ')');
        a.vars.forEach((v) => { if (!a.steps.some((s) => s[v] !== undefined && s[v] !== '')) bad(id, 'la variable ' + v + ' nunca recibe valor'); });
      } else if (a.type === 'example') {
        if (!Array.isArray(a.lines) || !a.lines.length) { bad(id, 'example sin lines'); continue; }
        if (!a.notes || !a.notes.length) bad(id, 'example sin notes');
        (a.notes || []).forEach((n) => { if (!inRange(n.line, a.lines.length) || !isStr(n.text)) bad(id, 'nota inválida (línea ' + n.line + ')'); });
        if (!a.check || !isStr(a.check.q) || !Array.isArray(a.check.opts) || !inRange(a.check.correct, a.check.opts.length)) bad(id, 'check inválido');
      } else if (a.type === 'project') {
        if (!isStr(a.title) || !isStr(a.badge)) bad(id, 'project sin title/badge');
        if (a.track !== 'lab') bad(id, 'project debe ser de la pista lab');
        if (!Array.isArray(a.parts) || a.parts.length < 3 || a.parts.length > 5) { bad(id, 'project necesita 3-5 partes'); continue; }
        a.parts.forEach((p, i) => {
          const part = p && ACTIVITIES[p.ref];
          if (!part) bad(id, 'parts[' + i + '].ref inexistente: ' + (p && p.ref));
          else if (part.type !== 'code' && part.type !== 'webcode') bad(id, 'parts[' + i + '] debe ser code o webcode (' + part.type + ')');
        });
      } else if (a.type === 'boss') {
        if (!(a.hp > 0) || !Array.isArray(a.rounds) || !a.rounds.length) bad(id, 'boss sin hp/rondas');
        const dmg = (a.rounds || []).reduce((s, r) => s + (r.dmg || 0), 0);
        if (dmg < a.hp) bad(id, 'el daño total de las rondas (' + dmg + ') no alcanza el hp (' + a.hp + ')');
      }
      if (['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code', 'webcode', 'world', 'boss', 'project'].indexOf(a.type) < 0) bad(id, 'tipo desconocido ' + a.type);
      if (a.type !== 'code' && a.type !== 'webcode' && a.type !== 'world') checkHints(a, false);
    } catch (e) {
      bad(id, 'excepción al validar: ' + String((e && e.message) || e));
    }
  }
  return { fails, nq: ALL_QUESTIONS.length, na: acts.length, nl: LEVELS.length };
}

test('validador global de contenido: sin fallos', { timeout: 120000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(`(${validateContent.toString()})()`);
    assert.deepStrictEqual(r.fails, [], 'Fallos de contenido:\n' + r.fails.join('\n'));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('volumen y escalera del paquete A (core y js)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      if (ALL_QUESTIONS.length < 301) out.push('ALL_QUESTIONS.length=' + ALL_QUESTIONS.length + ' < 301');
      const newQ = ALL_QUESTIONS.filter((q) => /^n7-/.test(q.id) && (q.track === 'core' || q.track === 'js'));
      if (newQ.length < 30) out.push('preguntas nuevas core/js: ' + newQ.length + ' < 30');
      const newL = LEVELS.filter((l) => /^n7-/.test(l.id) && (l.track === 'core' || l.track === 'js'));
      if (newL.length < 8) out.push('niveles nuevos core/js: ' + newL.length + ' < 8');
      ['core', 'js'].forEach((t) => {
        const ok = Object.values(ACTIVITIES).some((a) => a.type === 'code' && a.track === t && /^n7-/.test(a.id) && a.tests.length >= 3 && a.tests.some((x) => x.hidden));
        if (!ok) out.push('isla ' + t + ': falta un code con >=3 tests y 1 oculto');
      });
      const order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code'];
      newL.filter((l) => !l.boss).forEach((l) => {
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        let last = -1;
        types.forEach((t) => { const i = order.indexOf(t); if (i < last) out.push(l.id + ': rompe la escalera en ' + t); last = Math.max(last, i); });
        ['example', 'parsons', 'bug', 'fill', 'code'].forEach((t) => { if (types.indexOf(t) < 0) out.push(l.id + ': falta ' + t); });
        if (types.indexOf('predict') < 0 && types.indexOf('trace') < 0) out.push(l.id + ': falta predict/trace');
      });
      if (!newL.some((l) => l.boss && l.track === 'js')) out.push('falta el jefe de js');
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('volumen y escalera del paquete B (py y data)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      const newQ = ALL_QUESTIONS.filter((q) => /^n7-(py|data)-/.test(q.id));
      if (newQ.length < 40) out.push('preguntas nuevas py/data: ' + newQ.length + ' < 40');
      const newL = LEVELS.filter((l) => /^n7-(py|data)-/.test(l.id));
      if (newL.length < 8) out.push('niveles nuevos py/data: ' + newL.length + ' < 8');
      const order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill'];
      newL.filter((l) => !l.boss).forEach((l) => {
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        let last = -1;
        types.forEach((t) => { const i = order.indexOf(t); if (i < 0) out.push(l.id + ': tipo no permitido ' + t); if (i < last) out.push(l.id + ': rompe la escalera en ' + t); last = Math.max(last, i); });
        ['example', 'parsons', 'bug', 'fill'].forEach((t) => { if (types.indexOf(t) < 0) out.push(l.id + ': falta ' + t); });
        if (types.indexOf('predict') < 0 && types.indexOf('trace') < 0) out.push(l.id + ': falta predict/trace');
      });
      ['py', 'data'].forEach((t) => {
        const b = newL.find((l) => l.boss && l.track === t);
        if (!b) { out.push('falta el jefe de ' + t); return; }
        const act = ACTIVITIES[b.steps[0].ref];
        if (!act || act.type !== 'boss') out.push(b.id + ': su step no es un boss');
        if (newL.filter((l) => l.track === t).length < 4) out.push('isla ' + t + ': pocos niveles nuevos');
      });
      Object.values(ACTIVITIES).filter((a) => /^n7-(py|d)/.test(a.id) && (a.track === 'py' || a.track === 'data')).forEach((a) => {
        if (a.type === 'code' || a.type === 'webcode') out.push(a.id + ': py/data no ejecutan codigo');
        if (a.type === 'fill' && a.tests) out.push(a.id + ': fill de py/data sin tests');
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('volumen y escalera del paquete C (html, css y api)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      const newQ = ALL_QUESTIONS.filter((q) => /^n7-(html|css|api)-/.test(q.id));
      if (newQ.length < 45) out.push('preguntas nuevas web/api: ' + newQ.length + ' < 45');
      if (!TRACKS.html) out.push('falta la pista html');
      const newL = LEVELS.filter((l) => /^n7-(html|css|api)-/.test(l.id));
      if (newL.length < 10) out.push('niveles nuevos: ' + newL.length + ' < 10');
      const wc = Object.values(ACTIVITIES).filter((a) => a.type === 'webcode' && /^n7-/.test(a.id));
      if (wc.length < 5) out.push('webcode nuevos: ' + wc.length + ' < 5');
      wc.forEach((a) => { if (!a.hints || a.hints.length !== 3) out.push(a.id + ': 3 hints'); });
      const order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'webcode'];
      newL.filter((l) => !l.boss).forEach((l) => {
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        let last = -1;
        types.forEach((t) => { const i = order.indexOf(t); if (i < 0) out.push(l.id + ': tipo no permitido ' + t); if (i < last) out.push(l.id + ': rompe la escalera en ' + t); last = Math.max(last, i); });
        ['example', 'parsons', 'bug', 'fill'].forEach((t) => { if (types.indexOf(t) < 0) out.push(l.id + ': falta ' + t); });
        if (types.indexOf('predict') < 0) out.push(l.id + ': falta predict');
      });
      ['html', 'css', 'api'].forEach((t) => {
        const b = newL.find((l) => l.boss && l.track === t);
        if (!b) { out.push('falta el jefe de ' + t); return; }
        if (ACTIVITIES[b.steps[0].ref].type !== 'boss') out.push(b.id + ': su step no es un boss');
        if (newL.filter((l) => l.track === t).length < 4) out.push('isla ' + t + ': pocos niveles nuevos');
      });
      Object.values(ACTIVITIES).filter((a) => a.track === 'api' && /^n7-/.test(a.id)).forEach((a) => { if (a.type === 'code' || a.type === 'webcode') out.push(a.id + ': api no ejecuta red'); });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('volumen y escalera del paquete D (oop, dbg y algo)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      const T = ['oop', 'dbg', 'algo'];
      const newQ = ALL_QUESTIONS.filter((q) => /^n7-(oop|dbg|algo)-/.test(q.id));
      if (newQ.length < 45) out.push('preguntas nuevas oop/dbg/algo: ' + newQ.length + ' < 45');
      const newL = LEVELS.filter((l) => /^n7-(oop|dbg|algo)-/.test(l.id));
      if (newL.length < 12) out.push('niveles nuevos: ' + newL.length + ' < 12');
      T.forEach((t) => {
        if (!TRACKS[t]) out.push('falta la pista ' + t);
        const b = newL.find((l) => l.boss && l.track === t);
        if (!b) out.push('falta el jefe de ' + t);
        else if (ACTIVITIES[b.steps[0].ref].type !== 'boss') out.push(b.id + ': su step no es un boss');
        if (newL.filter((l) => l.track === t && !l.boss).length < 4) out.push('isla ' + t + ': pocos niveles nuevos');
      });
      const acts = Object.values(ACTIVITIES).filter((a) => /^n7-(oop|dbg|algo)-/.test(a.id));
      acts.filter((a) => a.type === 'code').forEach((a) => {
        if (a.tests.length < 3 || !a.tests.some((x) => x.hidden)) out.push(a.id + ': tests (>=3, uno oculto)');
        if (!a.solution) out.push(a.id + ': sin solution');
      });
      // dbg: solo bug + trace + code (y los jefes que los agrupan)
      acts.filter((a) => a.track === 'dbg').forEach((a) => { if (['bug', 'trace', 'code', 'boss'].indexOf(a.type) < 0) out.push(a.id + ': dbg solo admite bug/trace/code (' + a.type + ')'); });
      Object.values(ACTIVITIES).filter((a) => a.type === 'boss' && a.track === 'dbg' && /^n7-/.test(a.id)).forEach((b) => b.rounds.forEach((r) => { if (['bug', 'trace', 'code'].indexOf(ACTIVITIES[r.ref].type) < 0) out.push(b.id + ': ronda no permitida'); }));
      // escalera en oop y algo
      const order = ['example', 'predict', 'trace', 'parsons', 'bug', 'fill', 'code'];
      newL.filter((l) => !l.boss && l.track !== 'dbg').forEach((l) => {
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        let last = -1;
        types.forEach((t) => { const i = order.indexOf(t); if (i < last) out.push(l.id + ': rompe la escalera en ' + t); last = Math.max(last, i); });
        ['example', 'predict', 'parsons', 'bug', 'fill', 'code'].forEach((t) => { if (types.indexOf(t) < 0) out.push(l.id + ': falta ' + t); });
      });
      newL.filter((l) => l.track === 'dbg' && !l.boss).forEach((l) => {
        const types = l.steps.filter((s) => s.ref).map((s) => ACTIVITIES[s.ref].type);
        ['trace', 'bug', 'code'].forEach((t) => { if (types.indexOf(t) < 0) out.push(l.id + ': falta ' + t); });
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});

test('volumen del paquete E (world y lab) y 13 pistas (12 + cero)', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = [];
      if (ALL_QUESTIONS.length < 341) out.push('ALL_QUESTIONS.length=' + ALL_QUESTIONS.length + ' < 341');
      const newQ = ALL_QUESTIONS.filter((q) => /^n7-(world|lab)-/.test(q.id));
      if (newQ.length < 40) out.push('preguntas nuevas world/lab: ' + newQ.length + ' < 40');
      const keys = ['cero', 'core', 'js', 'py', 'css', 'data', 'api', 'oop', 'html', 'dbg', 'algo', 'world', 'lab'];
      // V9: 12 pistas del currículo + la isla de calentamiento 'cero' (Primeros pasos), que va primero en el mapa y no suma al CQR.
      if (TRACK_KEYS.length !== 13) out.push('TRACK_KEYS.length=' + TRACK_KEYS.length);
      if (TRACK_KEYS[0] !== 'cero') out.push('cero debe ser la primera isla del mapa');
      keys.forEach((k) => { if (!TRACKS[k]) out.push('falta la pista ' + k); });
      const wl = LEVELS.filter((l) => l.track === 'world');
      if (wl.length < 14) out.push('niveles world: ' + wl.length + ' < 14');
      const worlds = Object.values(ACTIVITIES).filter((a) => a.type === 'world');
      if (worlds.length < 14) out.push('actividades world: ' + worlds.length + ' < 14');
      worlds.forEach((a) => { if (!a.solutionCode) out.push(a.id + ': sin solutionCode'); if (!a.def || !(a.def.maxSteps >= 50 && a.def.maxSteps <= 500)) out.push(a.id + ': maxSteps'); });
      const wb = wl.find((l) => l.boss);
      if (!wb || ACTIVITIES[wb.steps[0].ref].type !== 'boss') out.push('falta el jefe de world');
      const projects = Object.values(ACTIVITIES).filter((a) => a.type === 'project');
      if (projects.length < 6) out.push('proyectos: ' + projects.length + ' < 6');
      projects.forEach((p) => {
        const lv = LEVELS.filter((l) => l.track === 'lab' && l.steps.length === 1 && l.steps[0].ref === p.id);
        if (lv.length !== 1) out.push(p.id + ': debe ser el único paso de un nivel lab');
      });
      return out;
    });
    assert.deepStrictEqual(r, []);
  } finally { await app.close(); }
});
