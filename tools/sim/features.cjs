'use strict';
/* Convierte lo MEDIDO en la app real (oráculo en ruta enfocada + bots con personalidad) en out/features.json para el modelo de población. */
const fs = require('fs'); const path = require('path');
const dir = path.join(__dirname, 'out');
const tag = process.argv[2] || 'base';
const op = JSON.parse(fs.readFileSync(path.join(dir, process.argv[3] || 'oracle-path.json'), 'utf8'));
let cq = op.rows[0] ? op.rows[0].cqr0 : 1; let E = 0; const curve = [[0, cq]], seq = [];
const perType = {};
op.beatRows.forEach((r) => {
  const t = r.type;
  if (t === 'arcade') { seq.push({ lvl: r.level, type: 'arcade', words: 0, clicks: 2, chars: 0 }); return; }
  cq += r.dCqr || 0; E += 1; if (E % 1 === 0) curve.push([E, +cq.toFixed(4)]);
  seq.push({ lvl: r.level, type: t === 'boss' || t === 'project' ? t : t, words: r.words || 0, clicks: r.clicks || 2, chars: r.chars || 0 });
  const p = perType[t] = perType[t] || { n: 0, words: 0, clicks: 0, chars: 0, dCqr: 0, ms: 0 }; p.n++; p.words += r.words || 0; p.clicks += r.clicks || 0; p.chars += r.chars || 0; p.dCqr += r.dCqr || 0;
});
Object.values(perType).forEach((p) => { ['words', 'clicks', 'chars', 'dCqr'].forEach((k) => { p['mean_' + k] = +(p[k] / p.n).toFixed(3); }); });
// peso de un fallo: de los bots con personalidad (medido), si existen
let failW = null, gaveUp = {}, nb = 0, quitBeats = 0; let ok = { sum: 0, n: 0 }, bad = { sum: 0, n: 0 };
const pf = fs.readdirSync(dir).filter((f) => f.startsWith('personas-' + tag + '-'));
pf.forEach((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).bots.forEach((b) => b.beatRows.forEach((r) => {
  if (r.arcade || r.type === 'boss' || r.type === 'project') return; nb++;
  if (r.quit) { quitBeats++; gaveUp[r.type] = (gaveUp[r.type] || 0) + 1; }
  if (r.result && r.result.ok === true && r.result.first) { ok.sum += r.dCqr || 0; ok.n++; }
  else if (r.result && r.result.ok === false) { bad.sum += r.dCqr || 0; bad.n++; }
})));
if (ok.n > 20 && bad.n > 10 && ok.sum > 0) failW = Math.max(0, Math.min(1, (bad.sum / bad.n) / (ok.sum / ok.n)));
const levelsOrder = [...new Set(op.beatRows.map((r) => r.level))];
const first = op.beatRows[0] || { clicks: 3 };
const out = { tag, source: 'oracle-path + personas', levels: levelsOrder.length, nonArcadeBeats: E, arcadeBeats: seq.filter((b) => b.type === 'arcade').length, totalCqr: cq, curve, seq, perType, failW, failSamples: { ok: ok.n, bad: bad.n }, gaveUp, personaBeats: nb, quitBeats,
  firstClicks: 2 + (first.clicks || 3) + 1, missed: op.missed ? op.missed.length : null };
fs.writeFileSync(path.join(dir, 'features' + (tag === 'base' ? '' : '-' + tag) + '.json'), JSON.stringify(out));
console.log(JSON.stringify({ levels: out.levels, E, arcade: out.arcadeBeats, cqrEnd: +cq.toFixed(1), failW, firstClicks: out.firstClicks, missed: out.missed }));
