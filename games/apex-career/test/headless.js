// Headless check: node test/headless.js [races] [seed]. Prints the learning curve; exits 1 if the cars do not learn.
const path = require('path'), root = path.join(__dirname, '..');
for (const f of ['engine/nn', 'engine/memory', 'engine/mind', 'engine/evolution', 'game/track', 'game/sim', 'game/season']) require(path.join(root, f + '.js'));
const A = globalThis.Apex, races = +process.argv[2] || 12, seed = +process.argv[3] || 1;

// unit checks: MLP learns a mapping; a flagged mistake produces corrective lessons
{
  const r = A.rng(5), net = new A.MLP([2, 8, 1], r), data = [];
  for (let i = 0; i < 200; i++) { const x = [r() * 2 - 1, r() * 2 - 1]; data.push({ x, y: [Math.tanh(x[0] * 0.8 - x[1] * 0.5)], w: 1 }); }
  let l0 = 0, l1 = 0; for (let k = 0; k < 400; k++) { const l = net.train(data.slice((k * 20) % 180, (k * 20) % 180 + 20), 0.01); if (k < 10) l0 += l; if (k >= 390) l1 += l; }
  console.assert(l1 < l0 * 0.3, 'MLP loss did not fall', l0, l1);
  const mm = new A.MistakeMemory({ rng: r });
  for (let k = 0; k < 10; k++) mm.record(new Float64Array(3), [0, 1]);
  mm.flag({ kind: 'k', severity: 0.5, blame: [1, -1], ctx: 9 });
  const L = mm.lessons[0];
  console.assert(L.y[0] > 0 && L.y[1] < 1 && mm.scars.at(9) > 0, 'mistake did not create a corrective lesson');
}

const season = new A.Season({ rounds: 99, seed });
const t0 = Date.now(), mpks = [], dists = [];
for (let i = 0; i < races; i++) {
  const race = season.nextRace(), t1 = Date.now();
  while (!race.over) race.step();
  const rec = season.finishRace();
  const km = rec.km / 20 * 1000;
  mpks.push(rec.mpk); dists.push(km);
  console.log(`race ${String(i + 1).padStart(2)} ${rec.track.padEnd(17)} laps=${rec.laps} t=${rec.time.toFixed(0).padStart(3)}s  m/km=${rec.mpk.toFixed(2).padStart(6)}  avgDist=${km.toFixed(0).padStart(5)}m  comp=${rec.competence.toFixed(2)} sigma=${rec.sigma.toFixed(3)} fastest=${rec.fastest ? rec.fastest.toFixed(1) : '-'}  (${((Date.now() - t1) / 1000).toFixed(1)}s)`);
}
const h = Math.max(1, races >> 2), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const first = avg(dists.slice(0, h)), last = avg(dists.slice(-h));
console.log(`avg distance first ${h}: ${first.toFixed(0)}m, last ${h}: ${last.toFixed(0)}m; total ${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (!(last > first * 1.3)) { console.error('FAIL: cars did not improve'); process.exit(1); }
console.log('PASS');
