'use strict';
/* Agrega out/personas-<tag>-*.json y out/oracle-*.json en out/layer1-<tag>.json (tablas para el informe). */
const fs = require('fs'); const path = require('path');
const dir = path.join(__dirname, 'out'); const tag = process.argv[2] || 'base';
const rd = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const bots = []; fs.readdirSync(dir).filter((f) => f.startsWith('personas-' + tag + '-')).forEach((f) => bots.push(...rd(f).bots));
const out = { tag, bots: bots.length, sessions: 0, beats: 0, personas: {}, issues: {}, gaveUp: {}, byType: {}, extras: {}, errors: [] };
const iss = {};
bots.forEach((b) => {
  const P = out.personas[b.persona] = out.personas[b.persona] || { bots: 0, days: 0, beats: 0, simMin: 0, quits: 0, gaveUp: 0, levelsStarted: 0, cqrEnd: [], xpEnd: [], levelsDone: [], dCqrPerDay: [], streakEnd: [], reviewsDue: [], firstJugarTop: [], okBeats: 0, wrongBeats: 0 };
  P.bots++; P.days += b.days.length; P.beats += b.beatRows.length; out.beats += b.beatRows.length; out.sessions += b.sessions || 0;
  P.quits += b.quits; P.gaveUp += b.gaveUp.length; b.days.forEach((d) => { P.simMin += d.secs / 60; P.levelsStarted += d.levelsStarted; if (d.dCqr != null) P.dCqrPerDay.push(d.dCqr); P.reviewsDue.push(d.start && d.start.due); });
  if (b.final) { P.cqrEnd.push(b.final.cqr); P.xpEnd.push(b.final.xp); P.levelsDone.push(b.final.levelsDone); P.streakEnd.push(b.final.streak); }
  if (b.firstOpen && b.firstOpen.jugarTop) P.firstJugarTop.push(b.firstOpen.jugarTop);
  b.beatRows.forEach((r) => { const t = out.byType[r.type] = out.byType[r.type] || { n: 0, ok: 0, wrong: 0, quit: 0, clicks: 0, ms: 0, words: 0 }; t.n++; t.clicks += r.clicks || 0; t.ms += r.ms || 0; t.words += r.words || 0; if (r.quit) t.quit++; if (r.result) (r.result.ok ? t.ok++ : t.wrong++); if (r.result) (r.result.ok ? P.okBeats++ : P.wrongBeats++); });
  b.gaveUp.forEach((g) => { out.gaveUp[g.type] = (out.gaveUp[g.type] || 0) + 1; });
  b.issues.forEach((i) => { const k = i.kind + ' | ' + i.detail.replace(/[0-9]+(\.[0-9]+)?/g, '#').slice(0, 110); const x = iss[k] = iss[k] || { kind: i.kind, sev: i.sev, n: 0, bots: new Set(), example: i.detail, where: i.where }; x.n++; x.bots.add(b.name); });
  Object.keys(b.extras || {}).forEach((k) => { out.extras[k] = b.extras[k]; });
  b.errors.forEach((e) => out.errors.push(e.kind + ': ' + e.text.slice(0, 120) + ' @' + e.where));
});
Object.values(out.personas).forEach((P) => { const m = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null; P.cqrEnd = m(P.cqrEnd); P.xpEnd = m(P.xpEnd); P.levelsDone = m(P.levelsDone); P.dCqrPerDay = m(P.dCqrPerDay); P.streakEnd = m(P.streakEnd); P.simMin = Math.round(P.simMin); P.firstJugarTop = m(P.firstJugarTop); P.reviewsDue = m(P.reviewsDue.filter((x) => x != null)); });
Object.values(out.byType).forEach((t) => { t.clicksPerBeat = +(t.clicks / t.n).toFixed(2); t.msPerBeat = Math.round(t.ms / t.n); t.wrongRate = +(t.wrong / Math.max(1, t.ok + t.wrong)).toFixed(3); });
out.issues = Object.values(iss).map((x) => ({ kind: x.kind, sev: x.sev, n: x.n, bots: x.bots.size, example: x.example, where: x.where })).sort((a, b) => b.bots - a.bots || b.n - a.n);
out.errors = [...new Set(out.errors)];
// oráculo
const op = fs.existsSync(path.join(dir, 'oracle-path.json')) ? rd('oracle-path.json') : null;
const shards = [0, 1, 2].filter((i) => fs.existsSync(path.join(dir, 'oracle-shard' + i + '.json'))).map((i) => rd('oracle-shard' + i + '.json'));
out.oracle = { path: op && { played: op.played, missed: op.missed, beats: op.beatRows.length, secs: op.secs, issues: op.issues.length }, shard: { levels: shards.reduce((s, x) => s + x.rows.length, 0), notDone: shards.flatMap((x) => x.rows.filter((r) => !r.done).map((r) => r.id)), starsLt3: shards.flatMap((x) => x.rows.filter((r) => r.done && r.stars < 3).map((r) => r.id)), beats: shards.reduce((s, x) => s + x.beatRows.length, 0) } };
fs.writeFileSync(path.join(dir, 'layer1-' + tag + '.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ bots: out.bots, sessions: out.sessions, beats: out.beats, oracle: out.oracle, topIssues: out.issues.slice(0, 12).map((i) => i.kind + ' x' + i.bots + ' ' + i.example.slice(0, 70)) }, null, 1));
