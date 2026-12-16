'use strict';
/* Estimación ESTÁTICA (no juega): tras la prueba de colocación con acierto p, ¿cuántos retos y minutos (BEAT_SEC supuesto, sin arcade)
   quedan en la ruta enfocada hasta CQR 100? node placement-path.cjs [p ...]  (SIM_INDEX opcional) */
const { chromium } = require('playwright');
const L = require('./lib.cjs');
const BEAT_SEC = { q: 22, predict: 30, example: 55, trace: 60, parsons: 65, bug: 45, fill: 40, code: 140, webcode: 170, world: 140, project: 360, boss: 240, block: 55 };
(async () => {
  const br = await chromium.launch(); const ps = process.argv.slice(2).map(Number); if (!ps.length) ps.push(0, 0.5, 0.7, 0.9);
  for (const p of ps) {
    const bot = await new L.Bot(br, { name: 'pl', persona: 'x', ux: false, why: false, arcade: false, seed: 5 }).init(); await bot.open();
    const r = await bot.page.evaluate(([p, BS]) => {
      const out = { cero: 0 };
      if (p > 0) { let s = 17; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; runPlacement(); let g = 0; while (_pl.active && g++ < 40) placementAnswer(rnd() < p, _pl.token); }
      const lv = (ids) => ids.map(levelById).filter((l) => l && !(state.progress[l.id] || {}).done);
      const cost = (ls) => { let n = 0, s = 0; ls.forEach((l) => levelBeats(l, true).forEach((b) => { if (b.type === 'arcade') return; n++; s += BS[b.type] || 40; })); return [n, s]; };
      const cero = ceroActive() ? ceroCoreLevels() : []; const [cn, cs] = cost(cero);
      const path = lv(focusedPath('cqr100')); const [pn, ps_] = cost(path);
      return { placed: !!(state.placement && state.placement.done), ceroBeats: cn, ceroMin: Math.round(cs / 60), pathLevels: path.length, pathBeats: pn, pathMin: Math.round(ps_ / 60), totalMin: Math.round((cs + ps_) / 60) };
    }, [p, BEAT_SEC]);
    console.log('p=' + p, JSON.stringify(r)); await bot.close();
  }
  await br.close();
})();
