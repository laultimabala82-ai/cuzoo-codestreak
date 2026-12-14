/* V10 (simulador): al terminar la ruta enfocada hacia CQR 100, el siguiente nodo lleva a los proyectos del hito (Laboratorio), no a otras islas. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('ruta CQR 100: tras las islas núcleo el siguiente nodo es del Laboratorio y cubre los dos proyectos del hito', { timeout: 60000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      state.settings.tourDone = true; state.placement = { done: true, skipped: false, at: todayStr(), score: 0 };
      const path0 = focusedPath('cqr100');
      // marca hecho todo lo que no es del Laboratorio dentro de la ruta
      path0.map(levelById).filter((l) => l.track !== 'lab').forEach((l) => { state.progress[l.id] = { done: true, stars: 3, best: 3 }; });
      const n = nextLevel();
      const labIds = focusedPath('cqr100').filter((id) => levelById(id).track === 'lab');
      const proj = labIds.map(levelById).some((l) => (l.steps || []).some((s) => s.ref === 'v8-e-hito-web-proj')) && labIds.map(levelById).some((l) => (l.steps || []).some((s) => s.ref === 'v8-e-hito-juego-proj'));
      return { track: n && n.level.track, id: n && n.level.id, nLab: labIds.length, proj };
    });
    assert.strictEqual(r.track, 'lab', 'siguiente: ' + r.id);
    assert.ok(r.proj, 'la ruta incluye los dos proyectos del hito');
    assert.ok(r.nLab >= 3 && r.nLab <= 20, 'niveles del lab en la ruta: ' + r.nLab);
  } finally { await app.close(); }
});
