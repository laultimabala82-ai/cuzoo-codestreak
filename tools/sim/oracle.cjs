'use strict';
/* Oráculo: completa cada nivel por la UI real con la solución correcta de cada beat (code/webcode/world/fill/...).
   Modos:  node oracle.cjs path            -> sigue nextLevel() (ruta enfocada, JUGAR) hasta agotarla: prueba alcanzabilidad + desbloqueos
           node oracle.cjs shard I N       -> startLevel directo de los niveles con índice%N==I: prueba que cada nivel es completable
   Salida: out/oracle-<modo>.json  */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const L = require('./lib.cjs');

const mode = process.argv[2] || 'path';
const I = +process.argv[3] || 0, N = +process.argv[4] || 1;
const outFile = path.join(__dirname, 'out', 'oracle-' + (mode === 'shard' ? 'shard' + I : mode) + (process.env.ORACLE_TAG || '') + '.json');
const PLACE = +process.env.ORACLE_PLACE || 0;      // r4: precisión de la prueba de colocación antes de la ruta (0 = sin prueba)
const STOP_CQR = +process.env.ORACLE_STOP_CQR || 0;  // r4: parar al llegar a este CQR entero

(async () => {
  const br = await chromium.launch();
  const bot = await new L.Bot(br, { name: 'oracle-' + mode + I, persona: 'oracle', ux: false, why: true, arcade: mode === 'path', seed: 7 + I }).init();
  await bot.open();
  const levels = await bot.page.evaluate(() => LEVELS.map((l) => ({ id: l.id, track: l.track, boss: !!l.boss, title: l.title })));
  const rows = [], beatRows = [], unreached = [];
  const t00 = Date.now();
  const playLevel = async (lv, via) => {
    const p = bot.page; bot.lvl = lv.id;
    const s0 = await bot.snap();
    await p.evaluate((id) => startLevel(id), lv.id);
    const total = await p.evaluate(() => runner.beats.length);
    if (!total) { bot.issue('level-empty', lv.id, 'high'); return null; }
    const row = { id: lv.id, track: lv.track, boss: lv.boss, via, beats: total, types: {}, ok: 0, failedBeats: [], t0: Date.now() };
    for (let k = 0; k < 40; k++) {   // 40 = tope contra bucles infinitos
      const i = await p.evaluate(() => (document.querySelector('#overlay.runner') ? runner.i : -1));
      const tot = await p.evaluate(() => runner.beats.length);
      if (i < 0 || i >= tot) break;
      const c0 = await p.evaluate(() => computeCQRPrecise());
      const b = await L.beatNow(p);
      if (!b) break;
      const pol = { know: true, arcade: (b.type === 'arcade' && (Math.random() < 0.8)) ? 'skip' : 'play', arcadeSeconds: 3 };
      const r = await L.playTopBeat(bot, pol);
      row.types[r.type] = (row.types[r.type] || 0) + 1;
      const c1 = await p.evaluate(() => computeCQRPrecise());
      r.dCqr = +(c1 - c0).toFixed(4);
      if (c1 + 1e-9 < c0) bot.issue('cqr-decreased', lv.id + ' ' + r.type + ' ' + c0 + '->' + c1, 'med');
      if (!r.arcade && r.result && r.result.ok === false) { row.failedBeats.push(r.type + ':' + r.id); bot.issue('oracle-beat-not-ok', lv.id + ' ' + r.type + ':' + r.id, 'high'); }
      r.level = lv.id; beatRows.push(r);
      if (!r.finished) { row.stuck = r.type + ':' + r.id; await p.evaluate(() => { try { document.getElementById('rQuit') && document.getElementById('rQuit').click(); } catch (e) {} }); break; }
    }
    await L.settle(bot, () => p.evaluate(() => !!document.getElementById('fMap') || !document.querySelector('#overlay.runner')), 5000, 'fin-nivel ' + lv.id).catch(() => {});
    await L.dismissAll(bot);
    const pr = await p.evaluate((id) => state.progress[id] || null, lv.id);
    const s1 = await bot.snap();
    Object.assign(row, { done: !!(pr && pr.done), stars: pr && pr.stars, bossWon: pr && pr.bossWon, xpGain: s1.xp - s0.xp, cqr0: +s0.cqr.toFixed(3), cqr1: +s1.cqr.toFixed(3), ms: Date.now() - row.t0 });
    delete row.t0;
    if (!row.done) bot.issue('level-not-done', lv.id, 'high');
    else if (row.stars < 3) bot.issue('oracle-not-3-stars', lv.id + ' stars=' + row.stars, 'med');
    if (row.boss && row.done && !row.bossWon) bot.issue('boss-not-won-by-oracle', lv.id, 'med');
    rows.push(row);
    if (rows.length % 5 === 0) await bot.checkSaved('oracle ' + lv.id);
    return row;
  };
  if (mode === 'path') {
    const seen = new Set(); let guard = 0;
    if (PLACE) await bot.page.evaluate((p) => { let s = 17; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; runPlacement(); let g = 0; while (_pl.active && g++ < 40) placementAnswer(rnd() < p, _pl.token); closeSheet && closeSheet(); }, PLACE);
    while (guard++ < 400) {
      if (STOP_CQR && await bot.page.evaluate((t) => computeCQR() >= t, STOP_CQR)) break;
      const nx = await bot.page.evaluate(() => { const n = nextLevel(); return n ? { id: n.level.id, track: n.level.track, boss: !!n.level.boss, title: n.level.title } : null; });
      if (!nx) break;
      if (seen.has(nx.id)) { bot.issue('nextlevel-loop', nx.id + ' ya jugado y sigue siendo el siguiente', 'high'); unreached.push(nx.id); break; }
      seen.add(nx.id);
      await playLevel(nx, 'path');
    }
    const done = await bot.page.evaluate(() => LEVELS.filter((l) => (state.progress[l.id] || {}).done).map((l) => l.id));
    const missed = levels.filter((l) => !done.includes(l.id)).map((l) => l.id);
    // niveles que la ruta no ofrece nunca: ¿están al menos desbloqueados en el mapa?
    const lockInfo = await bot.page.evaluate((ids) => ids.map((id) => { const l = levelById(id); const ls = trackLevels(l.track); const i = ls.indexOf(l); return { id, locked: i > 0 && !isUnlocked(l, ls[i - 1]) }; }), missed);
    fs.writeFileSync(outFile, JSON.stringify({ mode, levels: levels.length, played: rows.length, rows, beatRows, missed, lockInfo, unreached, issues: bot.issues, errors: bot.errors, secs: (Date.now() - t00) / 1000 }));
  } else {
    for (let i = I; i < levels.length; i += N) { await playLevel(levels[i], 'direct'); }
    fs.writeFileSync(outFile, JSON.stringify({ mode, I, N, played: rows.length, rows, beatRows, issues: bot.issues, errors: bot.errors, secs: (Date.now() - t00) / 1000 }));
  }
  console.log(mode, I, 'levels', rows.length, 'beats', beatRows.length, 'issues', bot.issues.length, 'errors', bot.errors.length, 'secs', Math.round((Date.now() - t00) / 1000));
  await br.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
