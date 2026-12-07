// CodeQuest · simulación Monte Carlo por agentes
// 1000 simulaciones × 50 jugadores × 7 días, por cada condición de juego.
// Cada simulación sortea un conjunto de supuestos (incertidumbre de parámetros) y
// usa los MISMOS jugadores sintéticos en todas las condiciones (comparación pareada).
// IMPORTANTE: es un modelo con supuestos explícitos (ver PRIORS), no datos de personas reales.
import fs from 'node:fs';

const N_SIMS = +process.env.SIMS || 1000, N_PLAYERS = 50, DAYS = 7, N_CONCEPTS = 60;

/* ---------- utilidades ---------- */
function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const norm = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const lognorm = (r, mu, sd) => Math.exp(Math.log(mu) + sd * norm(r));
const sig = x => 1 / (1 + Math.exp(-x));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };

/* ---------- tipos de actividad: tiempo (min) y eficacia de aprendizaje ----------
   rec = reconocer/comprender · prod = producir código. Valores base = supuestos
   inspirados en la literatura (práctica de recuperación, ejemplos resueltos, Parsons,
   aprender haciendo); cada simulación los perturba con ruido lognormal. */
const ACT = {
  quiz:    {t: 3, rec: 1.00, prod: 0.15, fun: 0.45},
  block:   {t: 4, rec: 0.60, prod: 0.30, fun: 0.50},
  example: {t: 4, rec: 0.90, prod: 0.30, fun: 0.40},
  predict: {t: 3, rec: 1.10, prod: 0.50, fun: 0.55},
  parsons: {t: 4, rec: 0.80, prod: 0.90, fun: 0.60},
  bug:     {t: 3, rec: 0.80, prod: 0.80, fun: 0.70},
  fill:    {t: 3, rec: 0.80, prod: 1.00, fun: 0.60},
  code:    {t: 6, rec: 0.70, prod: 1.60, fun: 0.65},
  world:   {t: 6, rec: 0.50, prod: 1.30, fun: 0.80},
  mini:    {t: 4, rec: 0.70, prod: 0.60, fun: 0.85},
  boss:    {t: 8, rec: 1.00, prod: 0.80, fun: 0.90},
  read:    {t: 6, rec: 0.35, prod: 0.05, fun: 0.10}, // docs / vídeo pasivo
};

/* ---------- condiciones ---------- */
const V7_TYPES = ['example','predict','parsons','bug','fill','code','world','mini','boss','quiz'];
const FULL = {types: V7_TYPES, concepts: 60, adaptive: true, bonus: true, chests: true, near: true, rest: true, mascot: true, shields: true, arena: true, game: true};
const CONDITIONS = {
  docs:        {types: ['read'], concepts: 60, game: false},                          // referencia: leer documentación / vídeo
  v6:          {types: ['quiz','block'], concepts: 30, adaptive: false, bonus: false, chests: false, near: false, rest: false, mascot: false, shields: true, arena: true, game: true},
  v7:          FULL,
  v7_noCode:   {...FULL, types: ['example','predict','parsons','bug','fill','mini','boss','quiz']}, // sin misiones de código ni Mundo vivo
  v7_noArena:  {...FULL, arena: false},
  v7_noHook:   {...FULL, bonus: false, chests: false, near: false},                  // sin ganchos de motivación
  v7_noAdapt:  {...FULL, adaptive: false},
  v7_noMascot: {...FULL, mascot: false},
  v7_plus:     {...FULL, squad: true, micro: true},   // hipótesis: escuadrón de 2 + micro-sesión de 3 min los días flojos
};

/* ---------- supuestos inciertos (cambian en cada simulación) ---------- */
function drawTheta(r){
  const th = {
    gain: 0.10 + 0.10 * r(),            // tasa base de aprendizaje por minuto de atención plena
    actNoise: {},                        // ruido por tipo de actividad
    stab0: 1.5 + 2.0 * r(),              // estabilidad inicial de memoria (días)
    spaceBoost: 1.8 + 0.8 * r(),         // multiplicador de estabilidad en repaso espaciado
    novelty: 0.25 + 0.45 * r(),          // cuánto recupera la atención un cambio de actividad
    hookPull: 0.4 + 0.8 * r(),           // fuerza de ganchos (cofres, hora extra, meta cercana)
    arenaGain: 0.5 + 1.0 * r(),          // beneficio social/recuperación de la arena
    funToMotiv: 0.6 + 0.8 * r(),         // cuánto la diversión sube la motivación
    boredom: 0.5 + 0.8 * r(),            // penalización por repetición / contenido agotado
    flowSens: 0.6 + 1.2 * r(),           // sensibilidad a desajuste de dificultad
  };
  for(const k of Object.keys(ACT)) th.actNoise[k] = lognorm(r, 1, 0.25);
  return th;
}

/* ---------- jugadores sintéticos (mismos para todas las condiciones) ---------- */
function makePlayers(r){
  return Array.from({length: N_PLAYERS}, () => {
    const adhd = r() < 0.6;                                  // perfil objetivo del juego
    return {
      adhd,
      span: lognorm(r, adhd ? 9 : 17, 0.3),                  // minutos de atención antes de derivar
      budget: lognorm(r, adhd ? 32 : 42, 0.45),              // minutos que está dispuesto a dedicar al día
      motiv0: clamp(0.55 + 0.2 * norm(r), 0.15, 0.95),
      skill0: clamp(0.12 + 0.12 * Math.abs(norm(r)), 0, 0.5),// conocimiento previo
      social: clamp(0.5 + 0.25 * norm(r), 0.05, 1),          // le motiva competir
      seed: Math.floor(r() * 2 ** 31),
    };
  });
}

/* ---------- simulación de una cohorte en una condición ---------- */
function runCohort(cond, th, players){
  const C = CONDITIONS[cond];
  const nC = C.concepts;
  const S = players.map(p => ({
    p, r: rng(p.seed),
    rec: Array(N_CONCEPTS).fill(0).map(() => p.skill0 * 0.8), // dominio de comprensión
    prod: Array(N_CONCEPTS).fill(0).map(() => p.skill0 * 0.3), // dominio de producción
    stab: Array(N_CONCEPTS).fill(th.stab0),
    last: Array(N_CONCEPTS).fill(0),
    motiv: p.motiv0, streak: 0, shields: 0, rung: 3, seen: {},
    minutes: [], quit: false, fun: [], daysBeyond60: 0, arenaPlays: 0, lastType: null,
  }));

  for(let day = 0; day < DAYS; day++){
    const wantsArena = [];
    for(const s of S){
      const p = s.p, r = s.r;
      // ¿juega hoy?
      let z = -0.6 + 3.0 * (s.motiv - 0.5) + 0.12 * Math.min(s.streak, 6);
      if(C.shields && s.shields > 0) z += 0.25;
      if(C.game) z += 0.5; else z -= 0.4;
      if(day === 0) z = 3;
      if(C.mascot) z += 0.15 * th.hookPull;
      if(C.squad) z += 0.9 * p.social;                       // compromiso con tu compañero
      let plays = !s.quit && r() < sig(z);
      if(!plays && C.micro && !s.quit && r() < 0.45){        // micro-sesión: 3 min, mantiene la racha
        const ci = s.rec.reduce((bi, v, k, a) => (k < nC && v < a[bi] ? k : bi), 0);
        s.rec[ci] = clamp(s.rec[ci] + th.gain * 3 * 0.6 * (1 - s.rec[ci]), 0, 1); s.seen[ci] = true; s.last[ci] = day;
        s.minutes.push(3); s.streak++; s.fun.push(0.5); continue;
      }
      if(!plays){
        s.minutes.push(0);
        if(C.shields && s.shields > 0 && s.streak > 0) s.shields--; else s.streak = 0;
        s.motiv = clamp(s.motiv - 0.05, 0, 1);
        if(s.motiv < 0.12) s.quit = true;
        continue;
      }
      s.streak++;
      if(C.shields && s.streak % 3 === 0 && s.shields < 3) s.shields++;

      // sesión
      let min = 0, attention = 1, since = 0, lessons = 0, lastType = null, funSum = 0, hitGoal = false;
      let fatigue = 0, chestsToday = 0;
      const budget = p.budget * (0.75 + 0.5 * r());
      while(true){
        // tipo de actividad: aleatorio entre los disponibles, con preferencia por variedad
        const types = C.types;
        let type = types[Math.floor(r() * types.length)];
        if(types.length > 1 && type === lastType && r() < 0.6) type = types[Math.floor(r() * types.length)];
        const a = ACT[type], noise = th.actNoise[type];
        // concepto a practicar: repaso espaciado si hay vencidos y hay SM-2 (juego), si no, el más flojo/nuevo
        let ci = -1, best = 1e9;
        for(let k = 0; k < nC; k++){
          const due = (day - s.last[k]) >= s.stab[k] * 0.8;
          const score = (C.game && due && s.seen[k]) ? -1 + s.rec[k] : s.rec[k] + (s.seen[k] ? 0.15 : 0) + r() * 0.2;
          if(score < best){ best = score; ci = k; }
        }
        // ajuste de dificultad (zona de flujo)
        const skillNow = (s.rec[ci] + s.prod[ci]) / 2;
        const challenge = C.adaptive ? clamp(skillNow * 8 + 1 + 0.4 * (r() - 0.5), 1, 8) : clamp(3 + 2 * (r() - 0.5) , 1, 8);
        const need = skillNow * 8 + 1;
        const mismatch = Math.abs(challenge - need) / 8;
        const flow = Math.exp(-th.flowSens * mismatch * 3);
        // novedad: cambiar de tipo recupera la atención
        if(lastType !== type){ since = Math.max(0, since * (1 - th.novelty)); }
        since += a.t;
        attention = Math.exp(-since / p.span) * (C.game ? 1 : 0.8) * (0.55 + 0.45 * flow);
        if(C.mascot) attention = Math.min(1, attention * 1.05);
        // aprendizaje
        const exhausted = (C.types.length <= 2) ? Math.min(1, (lessons + day * 8) / (24 + C.concepts * 0.5)) : 0;
        const learnRate = th.gain * a.t * attention * (1 - 0.5 * exhausted * th.boredom);
        const recGain = learnRate * a.rec * noise * (1 - s.rec[ci]);
        const prodGain = learnRate * a.prod * noise * (1 - s.prod[ci]);
        // olvido previo y refuerzo
        const dt = day - s.last[ci];
        if(s.seen[ci]){ const keep = Math.exp(-dt / s.stab[ci]); s.rec[ci] *= keep; s.prod[ci] *= Math.exp(-dt / (s.stab[ci] * 1.2)); }
        const due = s.seen[ci] && dt >= s.stab[ci] * 0.8;
        if(due && C.game) s.stab[ci] *= th.spaceBoost; else if(s.seen[ci]) s.stab[ci] *= 1.1;
        s.rec[ci] = clamp(s.rec[ci] + recGain, 0, 1);
        s.prod[ci] = clamp(s.prod[ci] + prodGain, 0, 1);
        s.seen[ci] = true; s.last[ci] = day;
        // diversión y motivación
        let fun = a.fun * (0.5 + 0.5 * flow);
        if(!C.game) fun *= 0.6;
        if(C.chests && r() < 0.35){ fun += 0.25 * th.hookPull; chestsToday++; }
        if(C.mascot) fun += 0.05;
        fun -= th.boredom * 0.25 * exhausted;
        funSum += fun;
        s.motiv = clamp(s.motiv + th.funToMotiv * 0.05 * (fun - 0.45), 0, 1);
        min += a.t; lessons++; lastType = type; s.lastType = type;
        // ¿sigue jugando?
        if(min >= 60) hitGoal = true;
        let pc = sig(0.2 + 3 * (s.motiv - 0.5) + 2.5 * (fun - 0.45) + (budget - min) / 10);
        if(C.near && C.game) pc += 0.04 * th.hookPull;               // meta cercana / misión sin terminar
        if(hitGoal && C.bonus) pc += 0.18 * th.hookPull;               // hora extra
        if(C.chests && chestsToday > 0) pc += 0.03 * th.hookPull;
        if(C.rest && min >= 50) { fatigue += 1; pc *= 0.55; }          // aviso de descanso
        if(min >= 120) pc = 0;
        if(min >= budget && !hitGoal) pc *= 0.6;
        if(attention < 0.12) pc *= 0.5;
        if(r() > clamp(pc, 0, 0.97)) break;
      }
      s.minutes.push(min); s.fun.push(funSum / Math.max(1, lessons));
      if(min > 60) s.daysBeyond60++;
      if(C.arena && s.motiv > 0.2 && r() < (C.squad ? 0.55 + 0.4 * p.social : 0.25 + 0.45 * p.social)) wantsArena.push(s);
    }
    // Arena: emparejar jugadores que quieren duelo esta noche
    if(C.arena){
      for(let i = wantsArena.length - 1; i > 0; i--){ const j = Math.floor(S[0].r() * (i + 1)); [wantsArena[i], wantsArena[j]] = [wantsArena[j], wantsArena[i]]; }
      for(let i = 0; i + 1 < wantsArena.length; i += 2){
        const A = wantsArena[i], B = wantsArena[i + 1];
        const aSkill = mean(A.rec), bSkill = mean(B.rec);
        const pa = sig(6 * (aSkill - bSkill));
        const aWins = A.r() < pa;
        for(const [X, win] of [[A, aWins], [B, !aWins]]){
          X.arenaPlays++;
          // 5 min de recuperación con compañero: practica sus conceptos más flojos
          for(let k = 0; k < 4; k++){
            let ci = 0, best = 9; for(let c = 0; c < nC; c++) if(X.rec[c] < best && X.seen[c]){ best = X.rec[c]; ci = c; }
            X.rec[ci] = clamp(X.rec[ci] + th.arenaGain * (C.squad ? 0.05 : 0.03) * (1 - X.rec[ci]), 0, 1);
            X.stab[ci] *= 1.05;
          }
          X.motiv = clamp(X.motiv + X.p.social * 0.04 * (win ? 1 : 0.4), 0, 1);
          X.minutes[day] += 5;
        }
      }
    }
    // motivación de cierre de día: recompensa si hubo mucha diversión
  }

  // prueba final (día 7): recuerdo con el olvido acumulado
  const out = { rec: [], prod: [], total: [], minutes: [], days: [], beyond: [], d7: [], fun: [], arena: [], conceptsSeen: [] };
  for(const s of S){
    let rec = 0, prod = 0;
    for(let k = 0; k < N_CONCEPTS; k++){
      const keep = Math.exp(-(DAYS - s.last[k]) / s.stab[k]);
      rec += s.rec[k] * (s.seen[k] ? keep : 1);
      prod += s.prod[k] * (s.seen[k] ? keep : 1);
    }
    out.rec.push(100 * rec / N_CONCEPTS);
    out.prod.push(100 * prod / N_CONCEPTS);
    out.total.push(0.5 * 100 * rec / N_CONCEPTS + 0.5 * 100 * prod / N_CONCEPTS);
    const mins = s.minutes.reduce((a, b) => a + b, 0);
    out.minutes.push(mins / DAYS);
    out.days.push(s.minutes.filter(m => m > 0).length);
    out.beyond.push(s.daysBeyond60 > 0 ? 1 : 0);
    out.d7.push(s.minutes[DAYS - 1] > 0 ? 1 : 0);
    out.fun.push(s.fun.length ? mean(s.fun) : 0);
    out.arena.push(s.arenaPlays);
    out.conceptsSeen.push(Object.keys(s.seen).length);
  }
  return out;
}

/* ---------- 1000 simulaciones ---------- */
const keys = Object.keys(CONDITIONS);
const agg = {}; for(const k of keys) agg[k] = { total: [], rec: [], prod: [], minutes: [], days: [], beyond: [], d7: [], fun: [], arena: [], seen: [] };
const deltas = [], thetas = [];
const t0 = Date.now();
for(let i = 0; i < N_SIMS; i++){
  const r = rng(1234567 + i * 7919);
  const th = drawTheta(r);
  const players = makePlayers(r);
  const res = {};
  for(const k of keys){
    res[k] = runCohort(k, th, players);
    const A = agg[k];
    A.total.push(mean(res[k].total)); A.rec.push(mean(res[k].rec)); A.prod.push(mean(res[k].prod));
    A.minutes.push(mean(res[k].minutes)); A.days.push(mean(res[k].days));
    A.beyond.push(mean(res[k].beyond)); A.d7.push(mean(res[k].d7)); A.fun.push(mean(res[k].fun));
    A.arena.push(mean(res[k].arena)); A.seen.push(mean(res[k].conceptsSeen));
  }
  deltas.push(mean(res.v7.total) - mean(res.v6.total));
  thetas.push([th.gain, th.stab0, th.spaceBoost, th.novelty, th.hookPull, th.arenaGain, th.funToMotiv, th.boredom, th.flowSens, th.actNoise.code, th.actNoise.world]);
}
const thetaNames = ['gain','stab0','spaceBoost','novelty','hookPull','arenaGain','funToMotiv','boredom','flowSens','ruido_code','ruido_world'];

function corr(x, y){ const mx = mean(x), my = mean(y); let n = 0, dx = 0, dy = 0; for(let i = 0; i < x.length; i++){ n += (x[i]-mx)*(y[i]-my); dx += (x[i]-mx)**2; dy += (y[i]-my)**2; } return n / Math.sqrt(dx * dy); }

const summary = {};
for(const k of keys){
  const A = agg[k], f = a => ({ mean: mean(a), p5: pct(a, .05), p95: pct(a, .95) });
  summary[k] = { total: f(A.total), rec: f(A.rec), prod: f(A.prod), minutes: f(A.minutes), days: f(A.days), beyond60: f(A.beyond), played_d7: f(A.d7), fun: f(A.fun), arena: f(A.arena), concepts_seen: f(A.seen) };
}
const pairs = {};
for(const k of keys.filter(k => k !== 'v6')){
  const d = agg[k].total.map((v, i) => v - agg.v6.total[i]);
  pairs[k] = { delta_vs_v6: mean(d), p5: pct(d, .05), p95: pct(d, .95), p_better: d.filter(x => x > 0).length / d.length };
}
const abl = {};
for(const k of keys.filter(k => k.startsWith('v7_'))){
  const d = agg.v7.total.map((v, i) => v - agg[k].total[i]);
  abl[k] = { contribution: mean(d), p5: pct(d, .05), p95: pct(d, .95) };
}
const sens = thetaNames.map((n, j) => ({ param: n, corr_with_gain_v7_vs_v6: corr(thetas.map(t => t[j]), deltas) }));

const out = { n_sims: N_SIMS, players_per_sim: N_PLAYERS, days: DAYS, total_players_per_condition: N_SIMS * N_PLAYERS, elapsed_s: (Date.now() - t0) / 1000, summary, pairs, ablation: abl, sensitivity: sens };
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
