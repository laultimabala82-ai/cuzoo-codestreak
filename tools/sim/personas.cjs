'use strict';
/* Capa 1b: bots con personalidad que juegan varios días simulados en la app REAL.
   node personas.cjs <shard> <nShards> [tag]  -> out/personas-<tag>-<shard>.json
   Todo lo medido sale de la app (estado, DOM); los tiempos «humanos» por beat son SUPUESTOS del bot (BEAT_SEC) y se declaran como tales. */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const L = require('./lib.cjs');

const shard = +process.argv[2] || 0, NS = +process.argv[3] || 1, TAG = process.argv[4] || 'base';
const PER = +process.env.PER || 11;            // bots por persona
const BEAT_SEC = { q: 22, predict: 30, example: 55, trace: 60, parsons: 65, bug: 45, fill: 40, code: 140, webcode: 170, world: 140, project: 360, boss: 240, block: 55, arcade: 100 };  // SUPUESTO: segundos humanos por beat
const PERSONAS = {
  motivated:  { pKnow: 0.75, hintP: 0.10, quitMid: 0.02, persist: 1.0, speed: 1.0, sessMin: 28, sessions: 1, presence: 0.9,  days: 10, arcade: 'play', ux: true },
  adhd:       { pKnow: 0.65, hintP: 0.15, quitMid: 0.28, persist: 0.5, speed: 0.55, sessMin: 9,  sessions: 2, presence: 0.65, days: 10, arcade: 'play', hiper: 0.5 },
  fast:       { pKnow: 0.90, hintP: 0.02, quitMid: 0.02, persist: 1.0, speed: 0.7, sessMin: 40, sessions: 1, presence: 0.85, days: 10, arcade: 'skip' },
  struggling: { pKnow: 0.45, hintP: 0.35, quitMid: 0.15, persist: 0.3, speed: 1.3, sessMin: 20, sessions: 1, presence: 0.75, days: 10, arcade: 'play' },
  rusher:     { pKnow: 0.35, hintP: 0.9,  quitMid: 0.10, persist: 0.1, speed: 0.2, sessMin: 14, sessions: 1, presence: 0.8,  days: 10, arcade: 'skip' },
  returning:  { pKnow: 0.70, hintP: 0.10, quitMid: 0.05, persist: 0.8, speed: 1.0, sessMin: 22, sessions: 1, presence: 1,    days: 12, arcade: 'play', plan: [0, 1, 2, 9, 10, 11] }
};
const specs0 = [];
Object.keys(PERSONAS).forEach((p) => { for (let k = 0; k < PER; k++) specs0.push({ persona: p, k, seed: 1000 + specs0.length * 17 }); });

const specs = specs0.filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s.persona));
async function creditSecs(bot, s) { await bot.page.evaluate((s) => { creditSeconds(s); }, Math.max(1, Math.round(s))); }
async function goMap(bot) { await bot.page.evaluate(() => { if (document.querySelector('#overlay.runner')) return; go('map'); }); }

/* Juega los beats del runner actual. Devuelve {beats, secs, quit}. */
async function playRunner(bot, P, st, budgetLeft) {
  const page = bot.page; let beats = 0, secs = 0, quit = false;
  for (let guard = 0; guard < 60; guard++) {
    const info = await page.evaluate(() => ({ run: !!document.querySelector('#overlay.runner'), i: runner.i, n: runner.beats.length, node: runner.nodeId }));
    if (!info.run || info.i >= info.n) break;
    bot.lvl = info.node || 'free';
    const b = await L.beatNow(page); if (!b) break;
    const eff = P.pKnow * (({ code: .85, webcode: .8, world: .85, project: .8, boss: .85, trace: .95 })[b.type] || 1);
    const know = bot.rand() < eff;
    const pol = { know, hint: bot.rand() < P.hintP, wrongTries: 1 + Math.floor(bot.rand() * 2), persist: bot.rand() < P.persist, arcade: P.arcade, arcadeSeconds: 6, pKnow: eff };
    const c0 = await page.evaluate(() => computeCQRPrecise());
    const r = await L.playTopBeat(bot, pol);
    const c1 = await page.evaluate(() => computeCQRPrecise());
    r.dCqr = +(c1 - c0).toFixed(4); r.persona = P.name; st.beatRows.push(r);
    beats++;
    const sec = (BEAT_SEC[b.type] || 40) * P.speed * (r.wrongs ? 1.5 : 1);
    secs += sec; await creditSecs(bot, sec);
    if (r.quit || !r.finished) {   // se rindió (no hay «ver solución» en parsons/bug/trace) o atasco
      st.gaveUp.push({ type: r.type, id: r.id }); quit = true;
      await quitRun(bot); break;
    }
    if (!r.arcade && bot.rand() < P.quitMid && info.i + 1 < info.n && P.quitMid > 0.05) { quit = true; st.quits++; await quitRun(bot); break; }
    if (secs > budgetLeft) { /* acaba el beat y se va al final del nivel si queda poco */ if (info.n - info.i <= 2) continue; quit = true; st.quits++; await quitRun(bot); break; }
  }
  return { beats, secs, quit };
}
async function quitRun(bot) {
  const page = bot.page;
  await page.locator('#rQuit').click({ timeout: 2500 }).catch(() => {});
  const ay = page.locator('[data-ay] button, #sheet button').filter({ hasText: /^Salir$/ }).first();
  if (await ay.isVisible().catch(() => false)) await ay.click().catch(() => {});
  await page.waitForTimeout(100);
  await L.dismissAll(bot);
  const stuck = await page.evaluate(() => !!document.querySelector('#overlay.on'));
  if (stuck) { bot.issue('cannot-leave-runner', 'tras ✕+Salir el overlay sigue abierto', 'high'); await page.evaluate(() => { closeSheet(); }); }
}
async function afterFinish(bot, st) {
  const page = bot.page;
  const fin = await page.evaluate(() => ({ fNext: !!document.getElementById('fNext'), fMap: !!document.getElementById('fMap'), cqr: (document.getElementById('fCqr') || {}).textContent || '', brk: !!document.getElementById('blockBreak') }));
  if (fin.fMap) st.finishScreens++;
  if (fin.fMap && !fin.cqr) bot.issue('finish-no-cqr-line', 'pantalla final sin +CQR', 'low');
  await L.dismissAll(bot);
}

async function runBot(browser, spec) {
  const P = Object.assign({ name: spec.persona }, PERSONAS[spec.persona]);
  const bot = await new L.Bot(browser, { name: spec.persona + spec.k, persona: spec.persona, ux: !!P.ux && spec.k < 3, why: true, arcade: true, seed: spec.seed }).init();
  const st = { name: bot.name, persona: spec.persona, days: [], beatRows: [], quits: 0, gaveUp: [], finishScreens: 0, extras: {}, sessions: 0 };
  const plan = P.plan || Array.from({ length: P.days }, (_, i) => i).filter((i) => i === 0 || bot.rand() < P.presence);
  let prev = null;
  try {
    for (const day of plan) {
      await bot.gotoDay(day, 8 + Math.floor(bot.rand() * 12));
      await L.dismissAll(bot);
      const s0 = await bot.checkSaved('inicio día ' + day);
      if (prev && s0.cqr + 0.01 < prev.cqr - 0.0 && day - prev.day <= 1) { /* el CQR baja con el olvido: lo normal; se anota la bajada */ }
      const row = { day, start: s0, beats: 0, secs: 0, levelsStarted: 0, hf: false };
      // primera apertura: tocar a Bit
      if (day === plan[0]) {
        st.firstOpen = await bot.page.evaluate(() => ({ idFirst: typeof idFirst === 'function' ? idFirst() : null, hasBit: !!document.getElementById('bitBtn') }));
        await bot.click('#bitBtn');
        await bot.page.waitForTimeout(250);
        st.firstOpen.reward = await bot.page.evaluate(() => { const r = document.getElementById('tsReward'); return r && !r.hidden ? r.textContent.slice(0, 60) : ''; });
        if (!st.firstOpen.reward && st.firstOpen.idFirst) bot.issue('bit-tap-no-reward', 'primer toque a Bit no da recompensa', 'med');
        await bot.layout('map-first');
        const jug = await bot.page.locator('#btnContinue').boundingBox();
        st.firstOpen.jugarTop = jug && Math.round(jug.y); if (jug && jug.y > 667) bot.issue('jugar-below-fold', 'JUGAR a y=' + Math.round(jug.y) + ' en 375x667', 'high');
      }
      const nSess = P.sessions;
      for (let sidx = 0; sidx < nSess; sidx++) {
        let left = P.sessMin * 60 * (0.6 + bot.rand() * 0.8); let nb = 0; st.sessions++;
        const hfWant = P.hiper && day >= 2 && spec.k < Math.round(PER * P.hiper) && sidx === 0;
        if (hfWant && !(await bot.page.evaluate(() => hf.state().on))) { await hiperToggle(bot, st); row.hf = true; }
        for (let loop = 0; loop < 8 && left > 0 && nb < 40; loop++) {
          await L.dismissAll(bot);
          const due = await bot.page.evaluate(() => dueCards().length);
          const hfOn = await bot.page.evaluate(() => hf.state().on);
          if (hfOn) { const r = await hiperChain(bot, P, st, left); left -= r.secs; nb += r.beats; row.beats += r.beats; row.secs += r.secs; if (r.beats === 0) break; continue; }
          if (due >= 3 && bot.rand() < 0.5) {
            await bot.page.evaluate(() => go('play')); await bot.click('#btnReview');
            row.reviews = (row.reviews || 0) + 1;
          } else {
            await bot.page.evaluate(() => go('map'));
            const ok = await bot.page.evaluate(() => !document.getElementById('btnContinue').disabled);
            if (!ok) { bot.issue('no-next-level', 'JUGAR deshabilitado: ¿aventura completada?', 'low'); break; }
            await bot.click('#btnContinue');
          }
          row.levelsStarted++;
          const r = await playRunner(bot, P, st, left);
          left -= r.secs; nb += r.beats; row.beats += r.beats; row.secs += r.secs;
          await afterFinish(bot, st);
          if (r.beats === 0) { bot.issue('runner-empty', 'sin beats jugables', 'med'); break; }
        }
      }
      const s1 = await bot.checkSaved('fin día ' + day);
      row.end = s1; row.dXp = s1.xp - s0.xp; row.dCqr = +(s1.cqr - s0.cqr).toFixed(3);
      if (s1.arc && (s1.arc.xp > s1.arc.xpCap || s1.arc.ev > s1.arc.evCap)) bot.issue('arcade-cap-exceeded', JSON.stringify(s1.arc), 'high');
      if (s1.todaySeconds >= 3600 && !s1.goalHit) bot.issue('goal-not-hit', 'meta de 60 min no marcada con ' + Math.round(s1.todaySeconds / 60) + ' min', 'high');
      if (row.beats >= 12 && P.pKnow >= 0.6 && s1.cqr - s0.cqr < 0.02) bot.issue('cqr-flat', 'día ' + day + ' ' + row.beats + ' beats y CQR +' + (s1.cqr - s0.cqr).toFixed(3), 'med');
      st.days.push(row); prev = { cqr: s1.cqr, day };
    }
    // extras específicos
    if (spec.persona === 'motivated' && spec.k === 0) st.extras.workshop = await workshopSmoke(bot);
    if (spec.persona === 'motivated' && spec.k === 1) st.extras.reminders = await remindersSmoke(bot);
    if (spec.persona === 'motivated' && spec.k === 2) st.extras.goal = await goalSmoke(bot);
    if (spec.persona === 'fast' && spec.k === 0) st.extras.block = await blockSmoke(bot, P, st);
    if ((spec.persona === 'fast' && spec.k === 1) || (spec.persona === 'struggling' && spec.k === 0)) st.extras.placement = await placementSmoke(bot);
    if (spec.persona === 'fast' && spec.k === 2) st.extras.arcade = await arcadeSmoke(bot);
    st.final = await bot.snap();
    st.metrics = await bot.page.evaluate(() => { const m = state.metrics || {}; return { sessions: m.sessions, signals: m.signals }; });
  } catch (e) { bot.issue('bot-crash', String(e.stack || e).split('\n').slice(0, 3).join(' / '), 'high'); }
  st.issues = bot.issues; st.errors = bot.errors; st.layout = bot.layoutSeen;
  await bot.close();
  return st;
}

/* ---------- extras ---------- */
async function hiperToggle(bot, st) {
  await bot.page.evaluate(() => go('map'));
  await bot.click('#btnHiper');
  await bot.page.waitForTimeout(200);
  if (await bot.page.locator('[data-hfint]').count()) await bot.page.locator('[data-hfint]').first().click();
  await bot.page.waitForTimeout(400);
  const on = await bot.page.evaluate(() => hf.state().on);
  if (!on) bot.issue('hiperfoco-wont-start', 'tocar Hiperfoco no lo activa', 'high');
}
async function hiperChain(bot, P, st, left) {
  const page = bot.page; let beats = 0, secs = 0;
  st.hfSteps = (st.hfSteps || 0);
  for (let k = 0; k < 6 && secs < left; k++) {
    const state = await page.evaluate(() => ({ run: !!document.querySelector('#overlay.runner'), mg: !!window.miniGame && !window.miniGame.dead, next: !!document.getElementById('hfNext') }));
    if (state.run) { const r = await playRunner(bot, P, st, left - secs); beats += r.beats; secs += r.secs; await afterFinish(bot, st); }
    else if (state.mg) { const g = await L.playMiniGame(bot, { seconds: 5 }); secs += 100 * P.speed; st.hfSteps++; await creditSecs(bot, 100 * P.speed); }
    else if (state.next) { await page.locator('#hfNext').click().catch(() => {}); st.hfSteps++; await page.waitForTimeout(200); }
    else { await page.waitForTimeout(3500); const nx = await page.evaluate(() => !!document.getElementById('hfNext') || !!document.querySelector('#overlay.runner') || !!window.miniGame); if (!nx) { bot.issue('hiperfoco-chain-dead', 'sin siguiente tras terminar un reto ' + JSON.stringify(await page.evaluate(() => ({ nx: hf.S.nx, ov: document.getElementById('overlay').className, chain: (document.getElementById('hfChain') || {}).innerHTML.length, mg: !!window.miniGame }))), 'high'); break; } }
    if (bot.rand() < 0.15) { await page.locator('#hfPark').click().catch(() => {}); await page.locator('#hfParkIn').fill('idea ' + k).catch(() => {}); await page.keyboard.press('Enter').catch(() => {}); }
  }
  const notes = await page.evaluate(() => hf.state().notes.length);
  st.hfNotes = notes;
  if (bot.rand() < 0.4) { await page.evaluate(() => hf.set(false)); }
  await L.dismissAll(bot);
  return { beats, secs };
}
async function workshopSmoke(bot) {
  const page = bot.page; const out = { templates: {} };
  await page.evaluate(() => go('map'));
  await page.evaluate(() => openWorkshop());
  if (await page.locator('#wsPrev').count()) await page.locator('#wsPrev').click();
  await page.waitForTimeout(300);
  out.opened = await page.locator('#workshop').count() > 0;
  if (!out.opened) { bot.issue('workshop-wont-open', '', 'high'); return out; }
  const tpls = await page.evaluate(() => WS_TEMPLATES.map((t) => t.id));
  for (const t of tpls) {
    bot.where = 'workshop:' + t;
    await page.locator('.ws-tpl[data-tpl="' + t + '"]').click().catch(() => {});
    await page.locator('#wsRun').click().catch(() => {});
    await page.waitForTimeout(1800);
    const e = await page.evaluate(() => { const b = document.getElementById('wsErr'); return b && !b.hidden ? b.textContent.slice(0, 120) : ''; });
    const hasFrame = await page.locator('iframe.ws-frame').count();
    const lay = await bot.layout('workshop:' + t);
    out.templates[t] = { err: e, frame: hasFrame, editorTop: lay.editorTop };
    if (e) bot.issue('workshop-template-error', t + ': ' + e, 'high');
    if (!hasFrame) bot.issue('workshop-no-frame', t, 'high');
    await page.locator('#wsBack').click().catch(() => {});
  }
  await page.locator('#wsClose').click().catch(() => {});
  out.projects = await page.evaluate(() => wsState().projects.length);
  return out;
}
async function remindersSmoke(bot) {
  const page = bot.page; const out = {};
  out.r = await page.evaluate(() => { try { planHabit([1, 2, 3, 4, 5], '19:00'); } catch (e) { try { planHabit('19:00', 'mi cuarto'); } catch (e2) { return { err: String(e2) }; } } const h = habitState(); return { plan: h.plan, ics: (typeof exportCalendar === 'function') ? String(exportCalendar(new Date())).slice(0, 60) : null }; });
  await page.evaluate(() => go('settings')); await bot.layout('settings');
  out.panel = await page.evaluate(() => document.getElementById('habitPanel').textContent.slice(0, 120));
  if (!out.r.plan) bot.issue('habit-plan-not-saved', JSON.stringify(out.r), 'med');
  // volver tras 4 días: ¿sale la bienvenida sin culpa? (prueba el hueco de greet)
  await bot.gotoDay(30, 18);
  out.welcome = await page.evaluate(() => ({ prevSeenDays: prevSeenDays(), sheet: document.getElementById('overlay').classList.contains('on'), toasts: document.getElementById('toasts').textContent.slice(0, 100) }));
  await L.dismissAll(bot);
  return out;
}
async function goalSmoke(bot) {
  const page = bot.page; const out = {};
  const s0 = await bot.snap();
  await page.evaluate(() => { creditSeconds(3500); });
  const mid = await bot.snap();
  await page.evaluate(() => { creditSeconds(200); });
  const s1 = await bot.snap();
  out.goalHitMid = mid.goalHit; out.goalHitAfter = s1.goalHit; out.xpGain = s1.xp - s0.xp; out.bonusOpen = await page.evaluate(() => !!(state.bonus && state.bonus.open));
  if (mid.goalHit && mid.todaySeconds < 3600) bot.issue('goal-early', 'meta marcada antes de 60 min', 'high');
  if (!s1.goalHit) bot.issue('goal-never-hit', 'a 3700 s no se marca la meta diaria', 'high');
  await L.dismissAll(bot);
  return out;
}
async function blockSmoke(bot, P, st) {
  const page = bot.page; const out = {};
  await page.evaluate(() => { go('map'); startBlock(20); });
  const r = await playRunner(bot, Object.assign({}, P, { quitMid: 0 }), st, 99999);
  out.beats = r.beats; out.breakShown = await page.locator('#blockBreak').count() > 0;
  if (!out.breakShown) bot.issue('block-no-break', 'tras bloque no sale descanso', 'med');
  await page.locator('#bbSkip').click().catch(() => {}); await page.waitForTimeout(200);
  out.sum = await page.evaluate(() => blockSummary());
  await L.dismissAll(bot);
  return out;
}
async function placementSmoke(bot) {
  const page = bot.page; const out = { steps: 0 };
  await page.evaluate(() => go('settings'));
  await bot.click('#btnPlacement');
  for (let k = 0; k < 20; k++) {
    if (await page.locator('#plDone').count()) { out.finished = true; break; }
    if (await page.locator('#plOpts .opt').count()) { await page.locator('#plOpts .opt').nth(Math.floor(bot.rand() * 4) % (await page.locator('#plOpts .opt').count())).click(); await page.locator('#plNext').click().catch(() => {}); out.steps++; }
    else { await page.evaluate(() => { placementAnswer(Math.random() < 0.6, _pl.token); }); out.steps++; }
    await page.waitForTimeout(80);
  }
  out.state = await page.evaluate(() => state.placement);
  if (!out.finished) bot.issue('placement-not-finished', JSON.stringify(out), 'high');
  else { await page.locator('#plDone').click(); out.nextAfter = await page.evaluate(() => { const n = nextLevel(); return n && n.level.id; }); }
  await L.dismissAll(bot);
  return out;
}
async function arcadeSmoke(bot) {
  const page = bot.page; const out = { games: {} };
  const ids = await page.evaluate(() => ARC_KIT.readyIds());
  for (let rep = 0; rep < 2; rep++) for (const id of ids) {
    bot.where = 'arcade:' + id;
    await page.evaluate((id) => go('play') || startMiniGame(id), id);
    await page.waitForTimeout(300);
    const lay = await bot.layout('arcade:' + id);
    const g = await L.playMiniGame(bot, { seconds: 8 });
    (out.games[id] = out.games[id] || []).push({ xpGain: g.xpGain, results: g.resultsShown, closed: g.closed, secs: Math.round(g.secs) });
  }
  out.cap = await page.evaluate(() => arcadeToday());
  if (out.cap.xp > out.cap.xpCap) bot.issue('arcade-cap-exceeded', JSON.stringify(out.cap), 'high');
  return out;
}

(async () => {
  const br = await chromium.launch(); const t0 = Date.now(); const res = [];
  for (let i = shard; i < specs.length; i += NS) {
    const r = await runBot(br, specs[i]); res.push(r);
    console.log(shard, r.name, 'days', r.days.length, 'beats', r.beatRows.length, 'issues', r.issues.length, 'cqr', r.final && r.final.cqr.toFixed(1), Math.round((Date.now() - t0) / 1000) + 's');
    fs.writeFileSync(path.join(__dirname, 'out', 'personas-' + TAG + '-' + shard + '.json'), JSON.stringify({ tag: TAG, bots: res }));
  }
  await br.close();
})();
