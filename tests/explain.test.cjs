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
