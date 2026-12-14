// Capa 2: modelo de población (5000 aprendices). TODO LO QUE NO ES features.json (medido en la app real) ES SUPUESTO.
// Los supuestos están en A (con rango [lo,hi] para el análisis de sensibilidad). No se calibran contra las metas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
export const FEAT = JSON.parse(fs.readFileSync(path.join(here, process.env.FEAT || 'out/features.json'), 'utf8'));

/* ---------- SUPUESTOS (nominal, lo, hi) ---------- */
export const A = {
  adhdFrac:       [0.35, 0.25, 0.45],   // fracción TDAH en la población mixta (meta del encargo: 30-40 %)
  spanOther:      [30, 20, 45],         // minutos de atención sostenida (mediana), no TDAH
  spanAdhd:       [11, 7, 16],          // idem TDAH
  adhdSkim:       [0.55, 0.35, 0.75],   // fracción del tiempo de lectura que ahorra quien se salta el texto (TDAH)
  pShowBase:      [0.80, 0.65, 0.92],   // prob. de abrir la app un día con motivación máxima
  lifeSkip:       [0.10, 0.05, 0.20],   // prob. de día perdido por vida
  mDecay:         [0.030, 0.015, 0.05], // erosión diaria de la motivación (la novedad se gasta)
  mLevel:         [0.018, 0.008, 0.03], // subida de motivación por nivel completado (sensación de avance)
  mEarlyBoost:    [1.6, 1.0, 2.2],      // multiplicador de la subida en los primeros 8 niveles
  mGoal:          [0.012, 0.0, 0.03],   // subida por cumplir la meta diaria
  blockPlan:      [20, 15, 30],         // minutos que el jugador espera aguantar de un tirón (la app propone bloques de 20 min: 63-blocks.js)
  mBored:         [0.06, 0.025, 0.10], // caída por sesión terminada por aburrimiento
  mFrustr:        [0.030, 0.012, 0.05], // caída por atasco (reto sin salida) o racha de fallos
  mStreak:        [0.0025, 0.0, 0.006], // subida diaria por racha (máx 14 días)
  arcadeRelief:   [0.55, 0.25, 0.85],   // cuánto repone la atención un descanso arcade
  arcadeFun:      [1.0, 0.5, 1.5],      // multiplicador de la subida de motivación tras jugar arcade
  hfSpan:         [1.45, 1.1, 1.9],     // Hiperfoco: multiplicador de atención sostenida (TDAH)
  hfAdopt:        [0.45, 0.2, 0.7],     // fracción de TDAH que usa Hiperfoco si existe
  hfFriction:     [0.7, 0.4, 0.9],      // Hiperfoco: tiempo de menús que queda (1 = igual)
  remindAdopt:    [0.30, 0.1, 0.5],     // quien configura recordatorios
  remindShow:     [0.10, 0.03, 0.18],   // +prob. de abrir con recordatorio
  menuSec:        [14, 6, 25],          // segundos de menús/transiciones entre retos sin Hiperfoco
  failW:          [null, 0.15, 0.9],    // peso de evidencia de un fallo (medido; se sobreescribe con FEAT.failW)
  replayW:        [0.5, 0.2, 0.8],      // peso de repetir un nivel abandonado
  hintCqrW:       [0.6, 0.6, 0.6],      // medido en código (pistas bajan dificultad ×0.6)
  forget3w:       [0.08, 0.0, 0.2],     // pérdida de CQR por olvido a las 3 semanas sin repaso (app: hasta 30 % por concepto)
  hardSkill:      [0.85, 0.7, 1.0],     // factor de acierto en code/webcode/world/boss/project
  speedSd:        [0.30, 0.15, 0.45],
  firstMinDrop:   [0.10, 0.04, 0.20],   // abandono inmediato día 1 si la primera acción tarda (se escala con clics medidos hasta el primer acierto)
};
export const nom = () => Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v[0]]));
const THINK = { q: 8, predict: 10, example: 12, trace: 20, parsons: 18, bug: 14, fill: 12, code: 45, webcode: 50, world: 45, project: 120, boss: 60, block: 15, arcade: 110 };   // SUPUESTO (s de pensar)
const FUN = { q: 0.35, predict: 0.5, example: 0.35, trace: 0.4, parsons: 0.55, bug: 0.65, fill: 0.5, code: 0.6, webcode: 0.75, world: 0.8, project: 0.9, boss: 0.9, block: 0.5, arcade: 1.0 };   // SUPUESTO: «diversión» relativa
const STUCKABLE = { parsons: 1, bug: 1, trace: 1 };   // medido: no tienen «ver solución» (lib.cjs / 41-42 / 40)

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sig = (x) => 1 / (1 + Math.exp(-x));
const nrm = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* CQR(E): curva medida con el oráculo (E = beats no-arcade correctos acumulados) */
const CUR = FEAT.curve;   // [[E, cqr], ...]
function cqrOf(E) {
  if (E <= 0) return 1; let lo = 0, hi = CUR.length - 1;
  if (E >= CUR[hi][0]) return CUR[hi][1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (CUR[m][0] <= E) lo = m; else hi = m; }
  const [e0, c0] = CUR[lo], [e1, c1] = CUR[hi]; return c0 + (c1 - c0) * (E - e0) / Math.max(1e-9, e1 - e0);
}
function beatSec(b, ad, speed, P) {
  const wpm = ad ? 220 / (1 - P.adhdSkim * 0.6) : 220;
  const read = b.words / wpm * 60 * (ad ? (1 - P.adhdSkim) : 1);
  return (read + b.clicks * 1.6 + b.chars / 2.2 + (THINK[b.type] || 20)) * speed;
}

/* cfg: {n, minutes, weeks, adhdFrac, hiperfoco(on/off), arcade(on/off), reminders, P(overrides), seed, days, ablate:{...}} */
export function simulate(cfg) {
  const P = Object.assign(nom(), cfg.P || {}); if (FEAT.failW != null && !(cfg.P && cfg.P.failW != null)) P.failW = FEAT.failW;
  const R = rng(cfg.seed || 1); const days = cfg.days || 42; const N = cfg.n || 5000; const T = cfg.minutes || 60;
  const seq = FEAT.seq.filter((b) => cfg.arcade !== false || b.type !== 'arcade');
  const useHF = cfg.hiperfoco !== false, useRem = cfg.reminders !== false, useStreak = cfg.streak !== false;
  const out = { n: N, cqr100: [], cqr300: [], active: new Array(days + 1).fill(0), activeW: new Array(days + 1).fill(0), drop: { bored: 0, unwilling: 0, life: 0 }, adhd: { n: 0, active: new Array(days + 1).fill(0), activeW: new Array(days + 1).fill(0), cqr100: [], cqr300: [] }, dayCqr100: new Array(days + 1).fill(0), dayCqr300: new Array(days + 1).fill(0), minutes: 0, stuckEvents: 0, beats: 0, bored: 0, byType: {}, hours: [] , sessionsLen: []};
  const hit100 = new Int16Array(N).fill(-1), hit300 = new Int16Array(N).fill(-1), isAdhd = new Uint8Array(N), lastActive = new Int16Array(N).fill(-1);
  const act = []; for (let i = 0; i < N; i++) act.push(new Uint8Array(days + 1));
  const dropAt = new Int16Array(N).fill(-1), cause = new Array(N).fill(null);
  for (let i = 0; i < N; i++) {
    const ad = R() < (cfg.adhdFrac != null ? cfg.adhdFrac : P.adhdFrac); isAdhd[i] = ad ? 1 : 0; if (ad) out.adhd.n++;
    const theta = nrm(R); const speed = Math.exp(nrm(R) * P.speedSd);
    const pk0 = (type) => sig(0.95 + 0.9 * theta) * (/code|webcode|world|boss|project/.test(type) ? P.hardSkill : 1);
    const span0 = (ad ? P.spanAdhd : P.spanOther) * Math.exp(nrm(R) * 0.35);
    const uHF = ad && useHF && R() < P.hfAdopt, uRem = useRem && R() < P.remindAdopt;
    const span = span0 * (uHF ? P.hfSpan : 1);
    let M = clamp(0.55 + 0.18 * nrm(R), 0.15, 0.95);   // motivación inicial
    const avail = T * Math.exp(nrm(R) * 0.35 - 0.1);      // minutos que de verdad tiene al día
    let E = 0, pos = 0, replay = false, streak = 0, lastDay = -9, levelsDone = 0, lvlNow = seq[0].lvl, lowDays = 0, negB = 0, negF = 0, negO = 0;
    let dropped = false;
    // abandono en el primer minuto: depende de los clics hasta el primer acierto (medido) y de la fricción del primer contacto
    const fm = P.firstMinDrop * (FEAT.firstClicks / 8) * (ad ? 1.4 : 1) * (cfg.firstMinuteFix ? 0.5 : 1);
    if (R() < fm) { dropped = true; dropAt[i] = 0; cause[i] = 'unwilling'; out.drop.unwilling++; continue; }
    for (let d = 0; d <= days; d++) {
      if (dropped) break;
      M = clamp(M - P.mDecay + (useStreak ? P.mStreak * Math.min(streak, 14) : 0), 0, 1);
      negO += P.mDecay;
      const pShow = clamp(Math.pow(M, 0.8) * P.pShowBase + (uRem ? P.remindShow : 0), 0, 0.97) * (ad ? 0.85 : 1);
      const show = R() > P.lifeSkip && R() < pShow;
      if (show) {
        act[i][d] = 1; lastActive[i] = d;
        if (d - lastDay > 1) streak = 0; streak++; lastDay = d;
        // sesiones: tiempo disponible repartido según atención
        let left = avail, sessionsToday = 0, minToday = 0;
        const maxSess = ad ? (uHF ? 5 : 3) : 3;
        while (left > 3 && sessionsToday < maxSess) {
          sessionsToday++;
          let A_ = span, sMin = 0, boredEnd = false, stuckEnd = false, nStuck = 0, wrongRun = 0, playedFun = 0, nb = 0;
          const sessionCap = Math.min(left, span * 2.2);
          while (sMin < sessionCap) {
            const b = seq[pos]; const k = b.type;
            let sec = beatSec(b, ad, speed, P) + (uHF ? P.menuSec * P.hfFriction : P.menuSec);
            if (b.type === 'arcade') {
              // descanso arcade: se juega (TDAH sí con prob. alta) y repone atención; no suma CQR
              const play = ad ? 0.85 : 0.6;
              if (R() < play) { A_ = Math.min(span, A_ + span * P.arcadeRelief); sMin += sec / 60; playedFun += FUN.arcade * P.arcadeFun; out.minutes += sec / 60; }
              pos = (pos + 1) % seq.length; continue;
            }
            const p = clamp(pk0(k) * (0.92 + 0.16 * R()) * (replay ? 1.12 : 1), 0.05, 0.98);
            const know = R() < p; let w = know ? 1 : P.failW;
            if (!know && STUCKABLE[k]) { if (R() < 0.5) { nStuck++; stuckEnd = true; sec *= 2.5; } else sec *= 1.8; }
            else if (!know) sec *= 1.4;
            wrongRun = know ? 0 : wrongRun + 1;
            if (replay) w *= P.replayW;
            E += w; sMin += sec / 60; out.minutes += sec / 60; out.beats++; nb++;
            const tb = out.byType[k] = out.byType[k] || { n: 0, min: 0, stuck: 0 }; tb.n++; tb.min += sec / 60; if (stuckEnd) tb.stuck++;
            A_ -= sec / 60 * (ad ? 1.0 : 1.0) * (0.75 + 0.5 * (1 - FUN[k]));   // lo aburrido gasta más atención
            playedFun += FUN[k];
            pos++;
            if (pos < seq.length && seq[pos].lvl !== lvlNow) { levelsDone++; lvlNow = seq[pos].lvl; replay = false; M = clamp(M + P.mLevel * (levelsDone <= 8 ? P.mEarlyBoost : 1), 0, 1); }
            if (pos >= seq.length) { pos = seq.length - 1; E = Math.max(E, CUR[CUR.length - 1][0]); }
            if (stuckEnd) { out.stuckEvents++; break; }
            if (wrongRun >= 4) { stuckEnd = true; nStuck++; break; }
            if (A_ <= 0) { boredEnd = true; break; }
          }
          left -= sMin; minToday += sMin; out.sessionsLen.push(sMin);
          if (stuckEnd) { M = clamp(M - P.mFrustr * Math.min(2, nStuck), 0, 1); negF += P.mFrustr; if (!replay && pos > 0) { // abandonó a mitad: repetirá el nivel
              while (pos > 0 && seq[pos - 1].lvl === seq[pos].lvl) pos--; replay = true; } }
          else if (boredEnd && sMin < Math.min(left + sMin, P.blockPlan) * 0.85) { const pen = P.mBored * (1 - sMin / Math.min(left + sMin, P.blockPlan)); M = clamp(M - pen, 0, 1); negB += pen; out.bored++; }
          else M = clamp(M + 0.004 * playedFun / Math.max(1, nb) * (P.arcadeFun), 0, 1);
          // otra sesión el mismo día: más probable si es TDAH con sesiones cortas (diseño) y le sobra tiempo
          if (left <= 3 || R() > (ad ? (uHF ? 0.8 : 0.55) : 0.35)) break;
        }
        if (minToday >= T * 0.95) M = clamp(M + P.mGoal, 0, 1);
        out.activeW[d] += 0;
      }
      // abandono definitivo
      if (M < 0.07 && R() < 0.5) {
        dropped = true; dropAt[i] = d;
        const tot = negB + negF + negO; const r = R() * tot;   // la erosión por novedad (negO) se reparte mitad «poca gana» mitad «vida/otros»
        cause[i] = r < negB ? 'bored' : r < negB + negF + negO * 0.5 ? 'unwilling' : 'life';
        out.drop[cause[i]]++;
        negB *= 0.5; negF *= 0.5;
      }
      let ra = 0; for (let k = Math.max(0, d - 13); k <= d; k++) ra += act[i][k];
      const cq = cqrOf(E) * (1 - P.forget3w * (1 - ra / 14));   // olvido: más pérdida cuanto menos se practicó en las últimas 2 semanas
      if (hit100[i] < 0 && cq >= 100) hit100[i] = d; if (hit300[i] < 0 && cq >= 300) hit300[i] = d;
    }
    out.hours.push(0);
  }
  // métricas
  const isIn = (i, d, w) => { for (let k = Math.max(0, d - w); k <= Math.min(days, d + w); k++) if (act[i][k]) return true; return false; };
  const frac = (cond, ad) => { let n = 0, c = 0; for (let i = 0; i < N; i++) { if (ad != null && isAdhd[i] !== ad) continue; n++; if (cond(i)) c++; } return c / Math.max(1, n); };
  // pérdida por olvido: aplicada al final, proporcional al hueco desde la última práctica (supuesto forget3w)
  const res = { cfg: { minutes: T, adhdFrac: cfg.adhdFrac != null ? cfg.adhdFrac : P.adhdFrac, hiperfoco: useHF, arcade: cfg.arcade !== false, reminders: useRem }, n: N, adhdN: out.adhd.n };
  const byW = (w, ad) => frac((i) => hit100[i] >= 0 && hit100[i] <= w * 7 - 1, ad);
  res.cqr100 = {}; res.cqr300 = {};
  [1, 2, 3, 5].forEach((w) => { if (w * 7 <= days + 1) { res.cqr100['w' + w] = frac((i) => hit100[i] >= 0 && hit100[i] < w * 7); res.cqr300['w' + w] = frac((i) => hit300[i] >= 0 && hit300[i] < w * 7); } });
  res.cqr100Adhd = {}; res.cqr100NonAdhd = {};
  [3, 5].forEach((w) => { res.cqr100Adhd['w' + w] = frac((i) => hit100[i] >= 0 && hit100[i] < w * 7, 1); res.cqr100NonAdhd['w' + w] = frac((i) => hit100[i] >= 0 && hit100[i] < w * 7, 0); });
  res.cqr300Adhd = frac((i) => hit300[i] >= 0 && hit300[i] < 35, 1);
  // retención: retención sin límite: activo el día D o después (hasta el día 42)
  const ret = (D, ad) => frac((i) => { for (let k = D; k <= days; k++) if (act[i][k]) return true; return false; }, ad);   // retención «sin límite»: activo el día D o después
  res.retention = { d1: ret(1), d7: ret(7), d30: days >= 30 ? ret(30) : null };
  res.retentionAdhd = { d1: ret(1, 1), d7: ret(7, 1), d30: days >= 30 ? ret(30, 1) : null };
  res.retentionNon = { d1: ret(1, 0), d7: ret(7, 0), d30: days >= 30 ? ret(30, 0) : null };
  const retDay = (D, w, ad) => frac((i) => { for (let k = Math.max(1, D - w); k <= Math.min(days, D + w); k++) if (act[i][k]) return true; return false; }, ad);
  res.retentionDay = { d1: retDay(1, 0), d7: retDay(7, 1), d30: days >= 30 ? retDay(30, 2) : null }; res.retentionDayAdhd = { d1: retDay(1, 0, 1), d7: retDay(7, 1, 1), d30: days >= 30 ? retDay(30, 2, 1) : null };
  const dropped = out.drop.bored + out.drop.unwilling + out.drop.life;
  res.drop = { total: dropped / N, bored: out.drop.bored / N, unwilling: out.drop.unwilling / N, life: out.drop.life / N };
  res.minutesPerActiveDay = out.minutes / Math.max(1, act.reduce((s, a) => s + a.reduce((x, y) => x + y, 0), 0));
  res.meanSession = out.sessionsLen.reduce((a, b) => a + b, 0) / Math.max(1, out.sessionsLen.length);
  res.stuckPerLearner = out.stuckEvents / N; res.boredSessionsPerLearner = out.bored / N;
  res.byType = Object.fromEntries(Object.entries(out.byType).map(([k, v]) => [k, { share: +(v.min / out.minutes).toFixed(3), stuckPerBeat: +(v.stuck / Math.max(1, v.n)).toFixed(3) }]));
  return res;
}
