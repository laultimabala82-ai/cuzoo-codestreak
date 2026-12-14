// Ejecuta el modelo de población: línea base, A/B de palancas, sensibilidad (tornado) y comparación con V8.
// node run-model.mjs <etiqueta> [features.json]   -> out/model-<etiqueta>.json
import fs from 'node:fs';
const tag = process.argv[2] || 'base';
if (process.argv[3]) process.env.FEAT = process.argv[3];
const M = await import('./model.mjs');
const { simulate, A, nom } = M;
const N = +process.env.N || 5000, DAYS = 42, REP = +process.env.REP || 3;
const avg = (arr, f) => arr.reduce((s, r) => s + f(r), 0) / arr.length;
function run(cfg, rep) { const rs = []; for (let k = 0; k < (rep || REP); k++) rs.push(simulate(Object.assign({ n: N, days: DAYS, seed: 100 + k * 7 }, cfg))); return rs; }
function summ(rs) {
  const g = (f) => +(avg(rs, f) * 100).toFixed(1);
  return {
    cqr100_w1: g((r) => r.cqr100.w1), cqr100_w2: g((r) => r.cqr100.w2), cqr100_w3: g((r) => r.cqr100.w3), cqr100_w5: g((r) => r.cqr100.w5),
    cqr300_w1: g((r) => r.cqr300.w1), cqr300_w2: g((r) => r.cqr300.w2), cqr300_w3: g((r) => r.cqr300.w3), cqr300_w5: g((r) => r.cqr300.w5),
    adhd_cqr100_w3: g((r) => r.cqr100Adhd.w3), adhd_cqr100_w5: g((r) => r.cqr100Adhd.w5), nonadhd_cqr100_w3: g((r) => r.cqr100NonAdhd.w3), adhd_cqr300_w5: g((r) => r.cqr300Adhd),
    ret_d1: g((r) => r.retention.d1), ret_d7: g((r) => r.retention.d7), ret_d30: g((r) => r.retention.d30),
    adhd_ret_d1: g((r) => r.retentionAdhd.d1), adhd_ret_d7: g((r) => r.retentionAdhd.d7), adhd_ret_d30: g((r) => r.retentionAdhd.d30), non_ret_d30: g((r) => r.retentionNon.d30),
    day_d1: g((r) => r.retentionDay.d1), day_d7: g((r) => r.retentionDay.d7), day_d30: g((r) => r.retentionDay.d30), adhd_day_d30: g((r) => r.retentionDayAdhd.d30),
    drop_total: g((r) => r.drop.total), drop_bored: g((r) => r.drop.bored), drop_unwilling: g((r) => r.drop.unwilling), drop_life: g((r) => r.drop.life),
    min_per_active_day: +avg(rs, (r) => r.minutesPerActiveDay).toFixed(1), mean_session_min: +avg(rs, (r) => r.meanSession).toFixed(1), stuck_per_learner: +avg(rs, (r) => r.stuckPerLearner).toFixed(2), bored_sessions_per_learner: +avg(rs, (r) => r.boredSessionsPerLearner).toFixed(2),
    byType: rs[0].byType
  };
}
const out = { tag, N, REP, days: DAYS, features: { levels: M.FEAT.levels, nonArcadeBeats: M.FEAT.nonArcadeBeats, arcadeBeats: M.FEAT.arcadeBeats, totalCqr: M.FEAT.totalCqr, failW: M.FEAT.failW, firstClicks: M.FEAT.firstClicks }, assumptions: A };
out.mixed1h = summ(run({ minutes: 60 }));
out.mixed3h = summ(run({ minutes: 180 }));
out.adhd0_1h = summ(run({ minutes: 60, adhdFrac: 0 }));
out.adhd100_1h = summ(run({ minutes: 60, adhdFrac: 1 }));
// A/B dentro del modelo
out.ab = {
  hiperfoco_on: out.mixed1h, hiperfoco_off: summ(run({ minutes: 60, hiperfoco: false })),
  arcade_on: out.mixed1h, arcade_off: summ(run({ minutes: 60, arcade: false })),
  reminders_off: summ(run({ minutes: 60, reminders: false })), streak_off: summ(run({ minutes: 60, streak: false })),
  hiperfoco_off_adhd100: summ(run({ minutes: 60, adhdFrac: 1, hiperfoco: false })), hiperfoco_on_adhd100: out.adhd100_1h,
  arcade_off_adhd100: summ(run({ minutes: 60, adhdFrac: 1, arcade: false })),
  hiperfoco_off_3h: summ(run({ minutes: 180, hiperfoco: false })), arcade_off_3h: summ(run({ minutes: 180, arcade: false }))
};
// sensibilidad: cada supuesto a su cota baja y alta; métrica = CQR100 a 3 semanas, CQR300 a 5, retención d30, abandono por aburrimiento
out.sens = {};
for (const k of Object.keys(A)) {
  if (k === 'failW' || k === 'hintCqrW') continue;
  const lo = A[k][1], hi = A[k][2]; if (lo == null || lo === hi) continue;
  const f = (v) => { const s = summ(run({ minutes: 60, P: { [k]: v } }, 2)); return { cqr100_w3: s.cqr100_w3, cqr300_w5: s.cqr300_w5, ret_d30: s.ret_d30, drop_bored: s.drop_bored, adhd_ret_d30: s.adhd_ret_d30 }; };
  out.sens[k] = { nominal: A[k][0], lo: { v: lo, ...f(lo) }, hi: { v: hi, ...f(hi) } };
}
fs.writeFileSync(`out/model-${tag}.json`, JSON.stringify(out, null, 1));
const m = out.mixed1h;
console.log('MIXTO 1h:', JSON.stringify({ c100w3: m.cqr100_w3, c300w5: m.cqr300_w5, d1: m.ret_d1, d7: m.ret_d7, d30: m.ret_d30, dayD1: m.day_d1, dayD7: m.day_d7, dayD30: m.day_d30, adhdDayD30: m.adhd_day_d30, adhdD30: m.adhd_ret_d30, bored: m.drop_bored, drop: m.drop_total }));
