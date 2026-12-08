// CodeQuest V8 · simulación Monte Carlo: 1000 personas por simulación, 42 días (6 semanas)
// Sistema de puntos CQR 1–1000 (ver docs/superpowers/specs/2026-12-08-cqr-rating.md)
// Cuenta: quién llega a CQR 100, quién abandona (aburrimiento / otros motivos) y quién no cumple la hora diaria.
// ES UN MODELO con supuestos propios (PRIORS, EFFECT, ACT). Sirve para comparar versiones, no para predecir personas reales.
import fs from 'node:fs';

const SIMS = +process.env.SIMS || 100, PEOPLE = +process.env.PEOPLE || 1000, DAYS = 42;
const FORCE = +process.env.FORCE || 0;   // minutos diarios que TODOS cumplen (60 o 180); 0 = comportamiento libre
const EFF_SCALE = +process.env.EFFSCALE || 1;
const CONDS = (process.env.CONDS || '').split(',').filter(Boolean);

/* ---------- utilidades ---------- */
function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const norm = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const lognorm = (r, mu, s) => Math.exp(Math.log(mu) + s * norm(r));
const sig = x => 1 / (1 + Math.exp(-x));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(p * (s.length - 1))] : 0; };

/* ---------- currículo y puntos CQR ----------
   160 conceptos. Los primeros 40 valen ~104 puntos (2.6 c/u; el hito 100 exige ~96 % de ellos): fundamentos + web + juego.
   Los otros 120 valen 896 (7.47 c/u): JS profundo, datos, APIs, POO, algoritmos, testing, sistemas.
   Un concepto da todos sus puntos al llegar a dominio 0.70 (producción pesa más que reconocer). */
const NC = 160, NCORE = 40, MASTERY_FULL = 0.70;
const W = i => i < NCORE ? 2.8 : 7.4;   // núcleo 112 pts (el hito 100 exige ~89 % del núcleo, bien repasado) + 120 conceptos × 7.4 = 888 → 1000
const mastery = (rec, prod) => 0.35 * rec + 0.65 * prod;

/* ---------- actividades: minutos y eficacia (supuestos) ---------- */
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
  project: {t: 10, rec: 0.80, prod: 1.80, fun: 0.90},
};
const V7_TYPES = ['example','predict','parsons','bug','fill','code','world','mini','boss','quiz'];

/* ---------- condiciones. Cada actualización V8 es un interruptor ---------- */
const BASE7 = {types: V7_TYPES, adaptive: true, bonus: true, chests: true, near: true, rest: true, mascot: true, shields: true, arena: true, srs: true,
  content: 400};                                   // 400 ítems: se agotan hacia la semana 3-4
const V8F = ['placement','rating','capstone','split','squad','micro','comeback','sense','hints','asyncArena','focus','content','tutor','fading','interleave','habit','portfolio','story','fastStart','coach','commit'];
const INTENSE_F = ['boot','breaks'];
const V8_ALL = Object.fromEntries(V8F.map(f => [f, true]));
const COND = {
  v6: {types: ['quiz','block'], adaptive: false, shields: true, arena: true, srs: true, content: 124},
  v7: BASE7,
  v8: {...BASE7, ...V8_ALL, content: 1200},
};
COND.v8_i3h = {...COND.v8, intensive: true, boot: true, breaks: true};
COND.v8_i3h_sinboot = {...COND.v8_i3h, boot: false};
COND.v8_i3h_sinbreaks = {...COND.v8_i3h, breaks: false};
COND.v8_i3h_nada = {...COND.v8, intensive: true};   // 3 h exigidas sin apoyos específicos
for(const f of V8F) COND['v8_sin_' + f] = {...COND.v8, [f]: false, ...(f === 'content' ? {content: 400} : {})};
for(const f of V8F) COND['v7_mas_' + f] = {...BASE7, [f]: true, ...(f === 'content' ? {content: 1200} : {})};

/* ---------- supuestos inciertos (se sortean por simulación) ---------- */
const EFFECT_NOMINAL = {            // fuerza nominal de cada actualización V8 (multiplicada por u~U(0.5,1.5) por simulación)
  placement: 1, rating: 1, capstone: 1, split: 1, squad: 1, micro: 1, comeback: 1, sense: 1, hints: 1, asyncArena: 1, focus: 1, content: 1,
  tutor: 1, fading: 1, interleave: 1, habit: 1, portfolio: 1, story: 1, fastStart: 1, coach: 1, commit: 1, boot: 1, breaks: 1,
};
function drawTheta(r){
  const th = {
    gain: 0.10 + 0.10 * r(), stab0: 1.5 + 2.0 * r(), spaceBoost: 1.8 + 0.8 * r(), novelty: 0.25 + 0.45 * r(),
    hook: 0.4 + 0.8 * r(), arenaGain: 0.5 + 1.0 * r(), funToMotiv: 0.6 + 0.8 * r(), boredomK: 0.7 + 0.6 * r(), flowSens: 0.6 + 1.2 * r(),
    life: 0.03 + 0.05 * r(),                  // prob. diaria de imprevisto (viaje, enfermedad, trabajo)
    eff: {}, actNoise: {},
  };
  for(const f of [...V8F, ...INTENSE_F]) th.eff[f] = EFF_SCALE * EFFECT_NOMINAL[f] * (0.5 + r());
  for(const k of Object.keys(ACT)) th.actNoise[k] = lognorm(r, 1, 0.25);
  return th;
}

function makePeople(r){
  return Array.from({length: PEOPLE}, () => {
    const adhd = r() < 0.6;
    return {
      adhd, span: lognorm(r, adhd ? 9 : 17, 0.3), budget: lognorm(r, adhd ? 34 : 46, 0.45),
      motiv0: clamp(0.55 + 0.2 * norm(r), 0.15, 0.95),
      skill0: r() < 0.25 ? clamp(0.15 + 0.2 * Math.abs(norm(r)), 0, 0.6) : 0.02,   // 25 % ya sabe algo
      social: clamp(0.5 + 0.25 * norm(r), 0.05, 1), reminder: r() < 0.6, pledge: r() < 0.3, freeTime: r() < 0.35, budgetFree: lognorm(r, 170, 0.3),
      seed: Math.floor(r() * 2 ** 31),
    };
  });
}

/* ---------- una persona en una condición ---------- */
function simulatePerson(p, C0, th, arenaPool){
  const C = FORCE >= 120 ? {...C0, intensive: true} : C0;       // con 3 h/día se aplica la fatiga de carga alta
  const r = rng(p.seed);
  const E = f => C[f] ? th.eff[f] : 0;
  const rec = new Float32Array(NC), prod = new Float32Array(NC), stab = new Float32Array(NC).fill(th.stab0), last = new Float32Array(NC), seen = new Uint8Array(NC);
  for(let i = 0; i < NCORE; i++){ rec[i] = p.skill0 * 0.8; prod[i] = p.skill0 * 0.3; if(p.skill0 > 0.1 && C.placement){ rec[i] += 0.1 * E('placement'); prod[i] += 0.1 * E('placement'); } }
  let motiv = clamp(p.motiv0 + (C.fastStart ? 0.05 * E('fastStart') : 0), 0, 1), B = 0.15, streak = 0, shields = 0, missed = 0, quitDay = -1, quitReason = null, unlocked = 6, lo = 0;
  const mins = new Float32Array(DAYS), boredShort = new Uint8Array(DAYS), otherShort = new Uint8Array(DAYS);
  let reach100 = -1, reach300 = -1, cqr = 0, load = 0;
  const need = C.focus ? MASTERY_FULL * (1 - 0.12 * E('focus')) : MASTERY_FULL;      // ruta enfocada: se piden menos repeticiones por concepto
  const M = i => mastery(rec[i], prod[i]);
  const cap = () => (lo >= NCORE - 2 ? NC : NCORE);          // el camino recomendado: primero el núcleo (hito 100), luego el resto
  const coreScore = day => {       // CQR de los 40 primeros conceptos: puntos por dominio, hasta un 30 % se pierde si no repasas (frescura)
    let s = 0;
    for(let i = 0; i < NCORE; i++){ if(!seen[i] && rec[i] < 0.05) continue; const k = seen[i] ? Math.exp(-(day - last[i]) / stab[i]) : 1; s += W(i) * Math.min(1, mastery(rec[i], prod[i]) / need) * (0.7 + 0.3 * k); }
    return s;
  };
  const fullScore = day => {
    let s = 0;
    for(let i = 0; i < NC; i++){ if(!seen[i] && rec[i] < 0.05) continue; const k = seen[i] ? Math.exp(-(day - last[i]) / stab[i]) : 1; s += W(i) * Math.min(1, mastery(rec[i], prod[i]) / need) * (0.7 + 0.3 * k); }
    return s;
  };

  for(let day = 0; day < DAYS && quitDay < 0; day++){
    const prog = Math.min(1, coreScore(day) / 100);
    B = Math.max(0, B - 0.18);                                   // descanso nocturno
    // ¿juega hoy?
    let z = -0.6 + 3.0 * (motiv - 0.5) + 0.12 * Math.min(streak, 6);
    if(C.shields && shields > 0) z += 0.25;
    z += 0.5; if(C.mascot) z += 0.15 * th.hook;
    if(C.rating) z += 0.9 * E('rating') * prog * (prog < 1 ? 1 : 0.4);        // meta cercana / ETA visible
    if(C.squad) z += 0.9 * p.social * E('squad');
    if(C.split && p.reminder) z += 0.3 * E('split');
    if(C.habit) z += 0.6 * E('habit');
    if(C.coach) z += 0.4 * E('coach');                       // sesión semanal en directo con mentor/cohorte
    if(C.commit && p.pledge) z += 0.7 * E('commit');          // compromiso opcional (depósito reembolsable / promesa pública)
    if(C.portfolio) z += 0.25 * E('portfolio') * prog;
    if(day === 0) z = 3;
    const life = FORCE ? false : r() < th.life;                                  // imprevisto real del día
    let plays = FORCE ? true : (!life && r() < sig(z));
    if(!plays && C.micro && !life && r() < 0.45 * E('micro')){   // micro-sesión: 3 min que sostienen la racha
      let ci = -1, bm = 9; for(let i = lo; i < unlocked; i++){ const m = M(i); if(m < bm){ bm = m; ci = i; } }
      if(ci >= 0){ rec[ci] = clamp(rec[ci] + th.gain * 1.8 * (1 - rec[ci]), 0, 1); seen[ci] = 1; last[ci] = day; }
      mins[day] = 3; streak++; plays = false; missed = 0;
    } else if(!plays){
      mins[day] = 0;
      if(C.shields && shields > 0 && streak > 0) shields--; else streak = 0;
      missed++;
      if(life) otherShort[day] = 1; else if(B > 0.35 || motiv < 0.3) boredShort[day] = 1; else otherShort[day] = 1;
      motiv = clamp(motiv - 0.04, 0, 1);
    }
    if(plays){
      if(missed >= 2 && C.comeback){ motiv = clamp(motiv + 0.10 * E('comeback'), 0, 1); }
      missed = 0; streak++;
      if(C.shields && streak % 3 === 0 && shields < 3) shields++;
      let total = 0, sessions = 0, lastType = null, boredSessionEnd = 0, otherSessionEnd = 0;
      const maxSessions = FORCE ? 1 : (C.intensive ? 7 : (C.split ? 3 : 1));
      const goalMin = FORCE || (C.intensive ? 180 : 60);
      const baseBudget = (C.intensive && p.freeTime) ? p.budgetFree : p.budget * (C.intensive ? 1 + 0.3 * E('boot') : 1);
      const budget = baseBudget * (0.75 + 0.5 * r()) * (C.split ? 1 + 0.25 * E('split') : 1);
      const span = p.span * (C.split ? 1 + 0.12 * E('split') : 1);
      while(sessions < maxSessions){
        sessions++;
        let since = 0, sessMin = 0, endedBy = 'other';
        while(true){
          let type = V7_TYPES.includes(C.types[0]) || C.types.length > 2 ? C.types[Math.floor(r() * C.types.length)] : C.types[Math.floor(r() * C.types.length)];
          if(C.capstone && r() < 0.08 * E('capstone') ) type = 'project';
          else if(C.sense && B > 0.4 && r() < 0.5){ type = ['mini','world','boss','bug'][Math.floor(r() * 4)]; }   // detector de aburrimiento: cambia de actividad
          const a = ACT[type] || ACT.quiz, noise = th.actNoise[type] || 1;
          // concepto: repaso espaciado si toca, si no el más flojo de la ventana abierta
          let ci = -1, bs = 9;
          for(let i = lo, c = 0; i < Math.min(unlocked, NC) && c < 24; i++, c++){
            const m = M(i), dueNow = seen[i] && (day - last[i]) >= stab[i] * 0.8;
            const sc = (C.srs && dueNow && m < 0.95) ? m - 1 : m + (seen[i] ? 0.12 : 0) + r() * 0.15;
            if(m < need * 1.05 || dueNow){ if(sc < bs){ bs = sc; ci = i; } }
          }
          if(C.srs && r() < 0.28){                                               // repaso espaciado global: lo más olvidado de todo lo visto
            let wr = 9, wi = -1;
            for(let i = 0; i < NC; i++){ if(!seen[i]) continue; const dt = day - last[i]; if(dt < stab[i] * 0.8) continue; const ret = M(i) * Math.exp(-dt / stab[i]); if(ret < wr){ wr = ret; wi = i; } }
            if(wi >= 0) ci = wi;
          }
          if(ci < 0){ unlocked = Math.min(cap(), unlocked + 4); ci = Math.min(unlocked - 1, cap() - 1); }
          const m = M(ci);
          const needLvl = m * 8 + 1;
          const challenge = C.adaptive ? clamp(needLvl + 0.7 * (r() - 0.5), 1, 8) : clamp(3 + 2 * (r() - 0.5), 1, 8);
          let mismatch = Math.abs(challenge - needLvl) / 8;
          if(day < 4 && !C.placement) mismatch += 0.10;                         // arranque en nivel equivocado
          if(C.hints) mismatch *= 1 - 0.4 * E('hints');                         // pistas por error → menos frustración
          const flow = Math.exp(-th.flowSens * mismatch * 3);
          if(lastType !== type) since = Math.max(0, since * (1 - th.novelty));
          since += a.t;
          const fatigue = C.intensive ? Math.exp(-Math.max(0, total - 90) / (150 * (1 + 0.3 * E('breaks')))) : 1;
          const attention = Math.exp(-since / span) * (0.55 + 0.45 * flow) * (C.mascot ? 1.05 : 1) * fatigue;
          const itemsSeen = day * 6 + sessMin / 3;                               // ritmo de ítems consumidos
          const exhausted = clamp((itemsSeen - C.content * 0.04) / (C.content * 0.04), 0, 1) * 0.8;
          const lr = th.gain * a.t * attention * (1 - 0.5 * exhausted * th.boredomK) * (type === 'project' ? 1.1 : 1) * (C.tutor ? 1 + 0.18 * E('tutor') : 1) * (C.fading && day < 14 ? 1 + 0.12 * E('fading') : 1) * (C.coach ? 1 + 0.06 * E('coach') : 1);
          // olvido previo + refuerzo
          if(seen[ci]){ const dt = day - last[ci]; rec[ci] *= Math.exp(-dt / stab[ci]); prod[ci] *= Math.exp(-dt / (stab[ci] * 1.2)); if(dt >= stab[ci] * 0.8 && C.srs) stab[ci] *= th.spaceBoost * (C.interleave ? 1 + 0.12 * E('interleave') : 1); else stab[ci] *= 1.08; }
          rec[ci] = clamp(rec[ci] + lr * a.rec * noise * (1 - rec[ci]), 0, 1);
          prod[ci] = clamp(prod[ci] + lr * a.prod * noise * (1 - prod[ci]), 0, 1);
          seen[ci] = 1; last[ci] = day;
          while(lo < NC && M(lo) >= need) lo++;
          if(M(Math.min(unlocked - 1, NC - 1)) >= 0.45 || (unlocked - lo) < 4) unlocked = Math.min(cap(), unlocked + 1);
          // diversión y aburrimiento
          let fun = a.fun * (0.5 + 0.5 * flow);
          if(C.chests && r() < 0.35) fun += 0.25 * th.hook;
          if(C.mascot) fun += 0.05;
          if(C.capstone && day < 21) fun += 0.05 * E('capstone');
          if(C.sense) fun += 0.04 * E('sense');
          if(C.story) fun += 0.05 * E('story');
          fun -= th.boredomK * 0.25 * exhausted;
          const rep = (type === lastType) ? 1 : 0;
          B = clamp(B + 0.035 * (0.5 - fun) * th.boredomK * (C.sense ? 1 - 0.35 * E('sense') : 1) * (C.story ? 1 - 0.1 * E('story') : 1) + 0.02 * rep + 0.05 * mismatch, 0, 1);
          motiv = clamp(motiv + th.funToMotiv * 0.05 * (fun - 0.45), 0, 1);
          sessMin += a.t; total += a.t; lastType = type;
          // ¿sigue en esta sesión?
          const hitGoal = total >= goalMin;
          const funTerm = 3 * (motiv - 0.5) + 2.5 * (fun - 0.45) - 1.5 * Math.max(0, B - 0.4);
          const budgetTerm = (budget - total) / 10;
          let pc = sig(0.2 + funTerm + budgetTerm);
          if(C.near) pc += 0.04 * th.hook;
          if(hitGoal && C.bonus) pc += 0.18 * th.hook;
          if(C.rating && prog < 1) pc += 0.05 * E('rating') * prog;
          if(C.rest && sessMin >= 50) pc *= 0.55;
          if(total >= (C.intensive ? 300 : 120)) pc = 0;
          if(attention < 0.12) pc *= 0.5;
          if(FORCE){ if(total >= goalMin){ endedBy = 'other'; break; } continue; }
          if(r() > clamp(pc, 0, 0.97)){ endedBy = funTerm < budgetTerm - 0.3 ? 'bored' : 'other'; break; }
        }
        if(total >= goalMin) break;
        // ¿vuelve en otro bloque del día?
        if(!C.split) break;
        const back = C.intensive
          ? sig(0.2 + 2.5 * (motiv - 0.5) + (p.reminder ? 0.8 : 0) + 1.0 * E('boot')) * (endedBy === 'bored' ? 0.5 : 1) * (total < budget ? 1 : 0.25)
          : sig(-0.4 + 2.5 * (motiv - 0.5) + (p.reminder ? 0.8 : 0)) * (endedBy === 'bored' ? 0.5 : 1) * (0.5 + 0.5 * E('split'));
        if(r() > back) break;
        since = 0;
      }
      mins[day] = total;
      if(total < goalMin){ if(B > 0.35 || motiv < 0.35) boredShort[day] = 1; else otherShort[day] = 1; }
      // arena (asíncrona con fantasmas en V8; en directo en V6/V7)
      const arenaP = !C.arena ? 0 : C.asyncArena ? 0.55 + 0.4 * p.social : (C.squad ? 0.55 + 0.4 * p.social : 0.25 + 0.45 * p.social) * arenaPool;
      if(C.arena && motiv > 0.2 && r() < arenaP){
        for(let k = 0; k < 4; k++){ let ci = 0, bm = 9; for(let i = lo; i < Math.min(unlocked, NC) && i < lo + 24; i++) if(seen[i] && rec[i] < bm){ bm = rec[i]; ci = i; } rec[ci] = clamp(rec[ci] + th.arenaGain * (C.asyncArena ? 0.04 : 0.03) * (1 - rec[ci]), 0, 1); }
        motiv = clamp(motiv + p.social * 0.04, 0, 1); mins[day] += 5;
      }
    }
    // CQR núcleo (para marcar cuándo llega a 100)
    if(reach100 < 0 || reach300 < 0){ const fs_ = fullScore(day + 1); if(reach100 < 0 && fs_ >= 100) reach100 = day + 1; if(reach300 < 0 && fs_ >= 300) reach300 = day + 1; }   // hitos 100 y 300 = CQR total
    load = 0.6 * load + 0.4 * mins[day];
    // ¿abandona definitivamente?
    let hq = 0.011 + 0.12 * Math.max(0, B - 0.35) + 0.10 * Math.max(0, 0.25 - motiv) + 0.018 * Math.min(missed, 5);
    if(C.placement && day < 7) hq *= 1 - 0.25 * E('placement');
    if(C.squad) hq *= 1 - 0.35 * p.social * E('squad');
    if(C.comeback && missed >= 2) hq *= 1 - 0.3 * E('comeback');
    if(C.rating) hq *= 1 - 0.25 * E('rating') * prog;
    if(C.habit) hq *= 1 - 0.15 * E('habit');
    if(C.coach) hq *= 1 - 0.25 * E('coach');
    if(C.commit && p.pledge) hq *= 1 - 0.3 * E('commit');
    if(C.portfolio) hq *= 1 - 0.2 * E('portfolio') * Math.min(1, prog * 1.5);
    if(C.fastStart && day < 3) hq *= 1 - 0.4 * E('fastStart');
    if(reach100 >= 0 && day + 1 > reach100) hq *= 0.6;           // quien llegó a 100 tiene un hito logrado
    if(C.intensive) hq += 0.05 * Math.max(0, load - 100) / 80 * (1 - 0.35 * E('breaks'));      // agotamiento por carga alta
    if(!FORCE && r() < hq){ quitDay = day; quitReason = (B > 0.4 || motiv < 0.3) ? 'aburrimiento' : (C.intensive && load > 110 ? 'agotamiento' : 'otros'); }
  }
  cqr = fullScore(DAYS);
  const core = coreScore(DAYS);
  return {core, mins, boredShort, otherShort, reach100, reach300, quitDay, quitReason, cqr};
}

/* ---------- agregación por simulación ---------- */
function summarize(results){
  const n = results.length, o = {};
  for(const d of [14, 21, 28, 35, 42]) o['r100_' + d] = results.filter(x => x.reach100 > 0 && x.reach100 <= d).length / n;
  for(const d of [28, 35, 42]) o['r300_' + d] = results.filter(x => x.reach300 > 0 && x.reach300 <= d).length / n;
  for(const d of [11, 14]) o['r300_' + d] = results.filter(x => x.reach300 > 0 && x.reach300 <= d).length / n;
  o.p180_med11 = results.filter(x => mean(Array.from(x.mins).slice(0, 11)) >= 180).length / n;
  o.p180_cada_dia11 = results.filter(x => Array.from(x.mins).slice(0, 11).every(m => m >= 180)).length / n;
  o.min_dia_11 = mean(results.map(x => mean(Array.from(x.mins).slice(0, 11))));
  o.p60_cada_dia11 = results.filter(x => Array.from(x.mins).slice(0, 11).every(m => m >= 60)).length / n;
  o.quit_agotado_14 = results.filter(x => x.quitDay >= 0 && x.quitDay < 14 && x.quitReason === 'agotamiento').length / n;
  o.quit_aburrido_14 = results.filter(x => x.quitDay >= 0 && x.quitDay < 14 && x.quitReason === 'aburrimiento').length / n;
  o.quit_otros_14 = results.filter(x => x.quitDay >= 0 && x.quitDay < 14 && x.quitReason === 'otros').length / n;
  const reach = results.filter(x => x.reach100 > 0).map(x => x.reach100);
  o.medDays = reach.length ? pct(reach, .5) : null;
  const at = 35;
  const quitB = results.filter(x => x.quitDay >= 0 && x.quitDay < at && x.quitReason === 'aburrimiento').length / n;
  const quitO = results.filter(x => x.quitDay >= 0 && x.quitDay < at && x.quitReason === 'otros').length / n;
  o.quit_aburrido_35 = quitB; o.quit_otros_35 = quitO; o.activos_35 = 1 - quitB - quitO;
  let compliant = 0, shortBored = 0, shortOther = 0, noPlayBored = 0;
  const complierAll = [];
  for(const x of results){
    let d60 = 0, sb = 0, so = 0;
    for(let d = 0; d < at; d++){ if(x.mins[d] >= 60) d60++; else { if(x.boredShort[d]) sb++; else if(x.otherShort[d] || (x.quitDay >= 0 && d > x.quitDay)) so++; } }
    const quitEarly = x.quitDay >= 0 && x.quitDay < at;
    // los días posteriores al abandono cuentan como "no cumplió" con la razón del abandono
    if(quitEarly){ const rest = at - x.quitDay - 1; if(x.quitReason === 'aburrimiento') sb += rest; else so += rest; }
    if(d60 >= 0.8 * at) compliant++;
    else if(sb + so > 0){ if(sb >= so) shortBored++; else shortOther++; }
    complierAll.push(d60 / at);
  }
  o.cumple_hora_35 = compliant / n;               // ≥ 80 % de los días con ≥ 60 min
  o.no_cumple_por_aburrimiento_35 = shortBored / n;
  o.no_cumple_por_otros_35 = shortOther / n;
  o.dias_hora_medio_35 = mean(complierAll);
  o.core_p50 = pct(results.map(x => x.core), .5); o.core_p90 = pct(results.map(x => x.core), .9);
  o.cqr_med = pct(results.map(x => x.cqr), .5);
  o.cqr_mean = mean(results.map(x => x.cqr));
  o.min_dia = mean(results.map(x => mean(Array.from(x.mins).slice(0, at))));
  return o;
}

/* ---------- ejecución ---------- */
const names = CONDS.length ? CONDS : Object.keys(COND);
const out = {}; for(const k of names) out[k] = [];
const t0 = Date.now();
for(let i = 0; i < SIMS; i++){
  const r = rng(98765 + i * 104729);
  const th = drawTheta(r), people = makePeople(r);
  for(const k of names){
    const C = COND[k];
    const arenaPool = C.asyncArena ? 1 : 0.5;     // en directo hay que coincidir con otra persona conectada
    out[k].push(summarize(people.map(p => simulatePerson(p, C, th, arenaPool))));
  }
}
const stat = (arr, key) => { const v = arr.map(s => s[key]).filter(x => x != null); return {mean: mean(v), p5: pct(v, .05), p95: pct(v, .95)}; };
const KEYS = ['r300_11','r300_14','p180_med11','p180_cada_dia11','min_dia_11','p60_cada_dia11','quit_agotado_14','quit_aburrido_14','quit_otros_14','r300_28','r300_35','r300_42','r100_14','r100_21','r100_28','r100_35','r100_42','medDays','activos_35','quit_aburrido_35','quit_otros_35','cumple_hora_35','no_cumple_por_aburrimiento_35','no_cumple_por_otros_35','dias_hora_medio_35','core_p50','core_p90','cqr_med','cqr_mean','min_dia'];
const result = {sims: SIMS, people: PEOPLE, days: DAYS, elapsed_s: (Date.now() - t0) / 1000, conditions: {}};
for(const k of names) result.conditions[k] = Object.fromEntries(KEYS.map(key => [key, stat(out[k], key)]));
const outFile = process.env.OUT || 'results8.json';
fs.writeFileSync(new URL('./' + outFile, import.meta.url), JSON.stringify(result, null, 2));
console.log('listo', outFile, result.elapsed_s + 's');
