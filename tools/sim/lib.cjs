'use strict';
/* Biblioteca del simulador V10 (capa 1): bot Playwright que juega el index.html REAL por la UI.
   - Reloj simulado: Date desplazado por localStorage.__simOff (días entre sesiones sin esperar).
   - Cada beat se juega con selectores reales; "persona" decide si lo sabe, usa pistas, abandona...
   - Cada anomalía se anota con bot.issue(kind, detail): errores JS, callejones sin salida, desbordes, foco...  */
const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

const INDEX_URL = pathToFileURL(process.env.SIM_INDEX ? path.resolve(process.env.SIM_INDEX) : path.join(__dirname, '..', '..', 'index.html')).href;
const DAY = 86400000;

const TIME_SCRIPT = `(()=>{ const R = Date; let off = 0; try{ off = +localStorage.getItem('__simOff')||0; }catch(e){}
  class D extends R { constructor(...a){ if(a.length) super(...a); else super(R.now()+off); } static now(){ return R.now()+off; } }
  window.Date = D; window.__clk = 0; addEventListener('click', () => { window.__clk++; }, true); window.__setOff = v => { off = v; try{ localStorage.setItem('__simOff', String(v)); }catch(e){} }; window.__getOff = () => off; })();`;

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Bot {
  /* opts: name, persona, viewport, ux (mostrar bienvenida), why (pausa «Por qué» activa), arcade (beats arcade), seed */
  constructor(browser, opts) {
    this.browser = browser; this.opts = opts; this.name = opts.name || 'bot';
    this.issues = []; this.errors = []; this.beats = []; this.events = []; this.where = '';
    this.rand = rng(opts.seed || 1);
    this.layoutSeen = {}; this.focusChecked = {};
  }
  async init() {
    const o = this.opts;
    this.context = await this.browser.newContext({ viewport: o.viewport || { width: 375, height: 667 }, acceptDownloads: true });
    await this.context.addInitScript(TIME_SCRIPT);
    if (!o.ux) await this.context.addInitScript(() => { try { localStorage.setItem('codequest_ux_off', '1'); } catch (e) {} });
    if (!o.why) await this.context.addInitScript(() => { try { localStorage.setItem('codequest_why_legacy', '1'); } catch (e) {} });
    if (!o.arcade) await this.context.addInitScript(() => { window.__cqNoArcadeBeats = true; });
    if (o.seedStorage) await this.context.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) == null) localStorage.setItem(k, v); }, o.seedStorage);
    this.page = await this.context.newPage();
    this.page.setDefaultTimeout(9000);
    this.page.on('pageerror', (e) => this.err('pageerror', String(e && e.message || e)));
    this.page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (/Failed to load resource|net::ERR_FILE_NOT_FOUND|blocked.*file:/i.test(t)) return this.events.push({ k: 'resource-error', t: t.slice(0, 120) });   // imágenes de ejemplo bloqueadas en file://
      this.err('console.error', t);
    });
    this.page.on('dialog', (d) => d.accept().catch(() => {}));
    return this;
  }
  err(kind, text) { this.errors.push({ kind, text: text.slice(0, 300), where: this.where }); this.issue('js-' + kind, text.slice(0, 300), 'high'); }
  issue(kind, detail, sev) { this.issues.push({ kind, detail: String(detail).slice(0, 400), sev: sev || 'med', persona: this.opts.persona, bot: this.name, where: this.where }); }
  async open() { await this.page.goto(INDEX_URL); await this.page.waitForFunction(() => window.__cqLoaded === true, null, { timeout: 15000 }); }
  /* Salta al día `n` (0 = hoy) a la hora `h` y recarga la app: como volver a abrirla otro día. */
  async gotoDay(n, h) {
    await this.page.evaluate(([n, h, DAY]) => { const R = Date; const d = new R(); d.setHours(0, 0, 0, 0); const real = R.now() - (window.__getOff ? window.__getOff() : 0); window.__setOff(d.getTime() + n * DAY + (h || 9) * 3600000 - real); }, [n, h, DAY]);
    await this.open();
  }
  async close() { try { await this.context.close(); } catch (e) {} }
  ev(page) { return page.evaluate.bind(page); }
  async vis(sel) { return this.page.locator(sel).first().isVisible().catch(() => false); }
  async click(sel, timeout) {
    const loc = this.page.locator(sel).first();
    try { await loc.click({ timeout: timeout || 2500 }); return true; } catch (e) { /* animación perpetua (pulse/shine): un humano sí puede pulsar; clic por coordenadas con detección de impactos real */ }
    try {
      await loc.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
      const b = await loc.boundingBox(); if (!b) throw new Error('sin caja');
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const hit = await this.page.evaluate(([x, y, sel]) => { const e = document.elementFromPoint(x, y); const t = document.querySelector(sel); return (e && t && (t === e || t.contains(e))) ? '' : (e ? (e.id || e.className || e.tagName) + ' <' + (e.closest('[id]') || {}).id + '>' : 'nada'); }, [x, y, sel]);
      if (hit) { this.issue('click-covered', sel + ' tapado por ' + hit + ' en (' + Math.round(x) + ',' + Math.round(y) + ')', 'high'); return false; }
      await this.page.mouse.click(x, y); return true;
    } catch (e) { this.issue('click-fail', sel + ' :: ' + String(e.message).split('\n')[0], 'med'); return false; }
  }
  async setTa(sel, v) {
    await this.page.evaluate(([sel, v]) => { const t = document.querySelector(sel + ' textarea') || document.querySelector(sel); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);
  }
  async snap() {
    return this.page.evaluate(() => ({
      xp: state.xp, gems: state.gems, cqr: computeCQRPrecise(), cqrInt: computeCQR(), levelsDone: state.levelsDone, streak: state.streak,
      due: dueCards().length, todaySeconds: state.todaySeconds, goalHit: state.goalHit, arc: (window.arcadeToday ? arcadeToday() : null),
      sm2seen: Object.values(state.sm2 || {}).filter((c) => c && c.last != null).length, concepts: Object.keys(state.concepts || {}).length,
      totalQuizzes: state.totalQuizzes, totalCorrect: state.totalCorrect, today: todayStr(), progressN: Object.keys(state.progress).length,
      saved: (() => { try { const s = JSON.parse(localStorage.getItem('codequest_v7')); return { xp: s.xp, levelsDone: s.levelsDone, totalQuizzes: s.totalQuizzes, cqrPeak: s.cqr && s.cqr.peak }; } catch (e) { return null; } })()
    }));
  }
  /* El estado en memoria y el de localStorage deben coincidir (el guardado es síncrono). */
  async checkSaved(label) {
    const s = await this.snap();
    if (!s.saved) this.issue('save-missing', label, 'high');
    else if (s.saved.xp !== s.xp || s.saved.totalQuizzes !== s.totalQuizzes || s.saved.levelsDone !== s.levelsDone) this.issue('save-mismatch', label + ' ' + JSON.stringify({ mem: [s.xp, s.totalQuizzes, s.levelsDone], disk: [s.saved.xp, s.saved.totalQuizzes, s.saved.levelsDone] }), 'high');
    return s;
  }

  /* ---------- comprobaciones de maquetación (375x667) ---------- */
  async layout(tag) {
    const vp = this.page.viewportSize();
    const r = await this.page.evaluate(([vw, vh]) => {
      const out = {};
      const de = document.documentElement;
      out.hscroll = de.scrollWidth > vw + 1;
      const root = document.querySelector('#overlay.on #sheet, .mg-overlay, #workshop') || document.querySelector('#sheet');
      const off = [];
      (root ? root.querySelectorAll('button,input,textarea,select,.opt,.ed') : []).forEach((el) => {
        const b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
        let sc = false; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') { sc = true; break; } }
        if (!sc && (b.right > vw + 2 || b.left < -2)) off.push((el.id || el.className || el.tagName).toString().slice(0, 30));
      });
      out.offX = off.slice(0, 4);
      const ed = document.querySelector('#rBody .ed textarea, #rBody textarea, #worldEd textarea, #edHtml textarea, #wsEd textarea');
      if (ed) { const b = ed.getBoundingClientRect(); out.editorTop = Math.round(b.top); out.editorH = Math.round(b.height); out.editorBelow = b.top > vh - 60; }
      const act = document.querySelector('#codeRun, #worldRun, #fillCheck, #pzCheck, #rNext, #actContinue');
      if (act) { const b = act.getBoundingClientRect(); out.actTop = Math.round(b.top); }
      const sh = document.querySelector('#sheet'); if (sh) { out.sheetScrollH = sh.scrollHeight; out.sheetClientH = sh.clientHeight; }
      return out;
    }, [vp.width, vp.height]);
    if (r.hscroll) this.issue('layout-hscroll', tag, 'med');
    if (r.offX && r.offX.length) this.issue('layout-offscreen-x', tag + ' ' + r.offX.join(','), 'med');
    if (r.editorBelow) this.issue('layout-editor-below-fold', tag + ' top=' + r.editorTop, 'high');
    const key = tag.split(':')[0];
    (this.layoutSeen[key] = this.layoutSeen[key] || []).push({ editorTop: r.editorTop, actTop: r.actTop, h: r.editorH });
    return r;
  }
  /* Foco: dentro de un diálogo modal, 40 Tab no deben sacar el foco de él; Escape/✕ debe poder salir. */
  async focusTrapCheck(tag) {
    if (this.focusChecked[tag]) return; this.focusChecked[tag] = true;
    // Tab real con el teclado
    let outside = 0;
    for (let i = 0; i < 25; i++) {
      await this.page.keyboard.press('Tab').catch(() => {});
      const inside = await this.page.evaluate(() => { const a = document.activeElement; const ov = document.querySelector('#overlay.on'); const mg = document.querySelector('.mg-overlay,.ws-overlay,#blockBreak,#tourOverlay,[data-ay]'); if (!ov && !mg) return true; return (ov && ov.contains(a)) || (mg && mg.contains(a)) || a === document.body; }).catch(() => true);
      if (!inside) outside++;
    }
    if (outside > 3) this.issue('focus-escapes-modal', tag + ' outside=' + outside + '/25', 'med');
  }
}

/* ---------- datos de un beat (JSON) ---------- */
const beatNow = (page) => page.evaluate(() => (runner.beats[runner.i] ? JSON.parse(JSON.stringify(runner.beats[runner.i])) : null));
const actById = (page, id) => page.evaluate((id) => ACTIVITIES[id] ? JSON.parse(JSON.stringify(ACTIVITIES[id])) : null, id);
const wordsOf = (o) => { let n = 0; const walk = (v, k) => { if (typeof v === 'string' && !/^(id|type|track|solution|starter|code|lines|tests|checks|starterHTML|starterCSS)$/.test(k || '')) n += v.split(/\s+/).filter(Boolean).length; else if (Array.isArray(v)) v.forEach((x) => walk(x, k)); else if (v && typeof v === 'object') Object.keys(v).forEach((kk) => walk(v[kk], kk)); }; walk(o, ''); return n; };

/* Pulsa el botón de continuar visible hasta que pred() sea verdadero (o venza el tiempo). Devuelve false si se atascó. */
const CONT_SELS = ['#actContinue', '#rNext', '#rSkip', '#bossContinue', '#projContinue'];
async function settle(bot, pred, ms, label) {
  const page = bot.page; const t0 = Date.now(); let last = 0;
  while (Date.now() - t0 < (ms || 7000)) {
    if (await pred().catch(() => false)) return true;
    for (const s of CONT_SELS) {
      const l = page.locator(s).first();
      if (await l.isVisible().catch(() => false) && await l.isEnabled().catch(() => false)) { await l.click({ timeout: 2000 }).catch(() => {}); last = Date.now(); break; }
    }
    await page.waitForTimeout(40);
  }
  if (await pred().catch(() => false)) return true;
  const vis = await page.evaluate(() => Array.from(document.querySelectorAll('#sheet button,#rBody button,.mg-sheet button')).filter((b) => b.offsetParent !== null).map((b) => (b.id || b.textContent).trim().slice(0, 24)).slice(0, 12)).catch(() => []);
  bot.issue('dead-end', (label || 'settle') + ' sin avance en ' + (ms || 7000) + 'ms; botones visibles: ' + vis.join(' | '), 'high');
  return false;
}

/* ---------- juego de una actividad (sin avanzar): pol = {know, hints, wrongTries} ----------
   Devuelve {wrongs, hints, gaveUp}. Si !know hace `wrongTries` intentos fallidos y luego (según pol.persist) insiste hasta acertar
   o se rinde (gaveUp=true; el llamador decide si sale con ✕). */
async function playAct(bot, a, pol, depth) {
  const page = bot.page, q = (s) => page.locator(s);
  const res = { wrongs: 0, hints: 0, gaveUp: false };
  const wrongN = pol.know ? 0 : Math.max(1, pol.wrongTries || 1);
  const giveUp = !pol.know && !pol.persist;
  switch (a.type) {
    case 'example': {
      const idxs = a.notes.map((n) => n.line);
      for (const i of idxs) {
        const tryBtn = q('#rBody .ex-try[data-i="' + i + '"]');
        if (await tryBtn.count()) await tryBtn.first().click(); else await q('#rBody .ex-line[data-i="' + i + '"]').first().click();
      }
      const n = a.check.opts.length; const good = a.check.correct;
      const pick = pol.know ? good : (good + 1) % n;
      if (!pol.know) res.wrongs++;
      await q('#rBody .opt[data-i="' + pick + '"]').first().click();
      return res;
    }
    case 'predict': {
      const n = a.opts.length; const pick = pol.know ? a.correct : (a.correct + 1) % n;
      if (!pol.know) res.wrongs++;
      await q('#rBody .opt[data-i="' + pick + '"]').first().click();
      return res;
    }
    case 'trace': {
      for (let cur = 0; cur < a.steps.length; cur++) {
        await q('#trNext').click();
        const tds = await page.locator('#trRow td').all();
        for (const td of tds) {
          const inp = td.locator('input');
          if (await inp.count()) {
            const v = await td.getAttribute('data-v');
            if (!pol.know && cur === 0 && res.wrongs < wrongN) { await inp.fill('zzz'); await inp.press('Enter'); res.wrongs++; if (giveUp) { res.gaveUp = true; return res; } await inp.fill(''); }
            await inp.fill(String(a.steps[cur][v])); await inp.press('Enter');
          }
        }
      }
      await q('#trNext').click();
      return res;
    }
    case 'parsons': {
      const placeAll = async () => {
        for (const l of a.lines) await page.locator('#rBody .pz-pool .pz-line', { hasText: new RegExp('^' + esc(l.t) + '$') }).first().click();
        for (let i = 0; i < a.lines.length; i++) for (let k = 0; k < a.lines[i].indent; k++) await page.locator('#rBody .pz-sol .pz-row').nth(i).locator('.pz-r').click();
      };
      if (!pol.know) {
        for (let w = 0; w < wrongN; w++) {
          // intento erróneo: coloca solo las dos primeras líneas del pool tal cual salen
          const pool = page.locator('#rBody .pz-pool .pz-line');
          if (await pool.count()) await pool.first().click();
          await q('#pzCheck').click(); res.wrongs++;
          if (giveUp && w === wrongN - 1) { res.gaveUp = true; return res; }
          // vaciar la solución
          for (let k = 0; k < 30 && await page.locator('#rBody .pz-sol .pz-line').count(); k++) await page.locator('#rBody .pz-sol .pz-line').first().click();
        }
      }
      if (pol.hint && await q('#pzHint').count()) { await q('#pzHint').click(); res.hints++; }
      await placeAll(); await q('#pzCheck').click();
      return res;
    }
    case 'bug': {
      if (!pol.know) {
        const wl = (a.bugLine + 1) % a.lines.length;
        for (let w = 0; w < wrongN; w++) { await q('#rBody .bug-line[data-i="' + ((a.bugLine + 1 + w) % a.lines.length) + '"]').first().click(); res.wrongs++; }
        if (giveUp) { res.gaveUp = true; return res; }
      }
      await q('#rBody .bug-line[data-i="' + a.bugLine + '"]').first().click();
      if (!pol.know) {
        const bad = a.fixes.map((_, k) => k).filter((k) => k !== a.correctFix).slice(0, 1);
        for (const k of bad) { await q('#rBody .bug-fix[data-k="' + k + '"]').first().click(); res.wrongs++; }
      }
      await q('#rBody .bug-fix[data-k="' + a.correctFix + '"]').first().click();
      return res;
    }
    case 'fill': {
      const ins = q('#rBody .fill-in');
      if (!pol.know) {
        for (let w = 0; w < wrongN; w++) {
          for (let i = 0; i < a.blanks.length; i++) await ins.nth(i).fill('xx');
          await q('#fillCheck').click(); res.wrongs++; await page.waitForTimeout(60);
          if (await q('#fillSol').count()) { await q('#fillSol').click(); res.gaveUp = false; return res; }   // «Ver solución» tras 3 fallos
        }
        if (giveUp) { res.gaveUp = true; return res; }
      }
      if (pol.hint && await q('.fill-hint').count()) { await q('.fill-hint').first().click(); res.hints++; }
      for (let i = 0; i < a.blanks.length; i++) await ins.nth(i).fill(a.blanks[i].accept[0]);
      await q('#fillCheck').click();
      return res;
    }
    case 'code': case 'webcode': case 'world': {
      const run = a.type === 'world' ? '#worldRun' : '#codeRun';
      const setSol = async () => {
        if (a.type === 'code') await bot.setTa('#rBody', a.solution);
        else if (a.type === 'world') await bot.setTa('#worldEd', a.solution);
        else { await bot.setTa('#edHtml', a.solution.html); await bot.setTa('#edCss', a.solution.css || ''); }
      };
      if (pol.hint) { const hb = q(a.type === 'world' ? '#worldHint' : '#codeHint'); if (await hb.count() && await hb.first().isEnabled()) { await hb.first().click(); res.hints++; } }
      if (!pol.know) {
        for (let w = 0; w < wrongN; w++) {
          if (a.type === 'code') await bot.setTa('#rBody', w === 0 ? '' : '// no sé');
          else if (a.type === 'world') await bot.setTa('#worldEd', '// nada');
          else { await bot.setTa('#edHtml', w === 0 ? '<p>hola</p>' : ''); await bot.setTa('#edCss', ''); }
          await q(run).click(); res.wrongs++;
          await page.waitForTimeout(150);
          if (await q('#codeSol, #worldSol').count()) { await q('#codeSol, #worldSol').first().click(); return res; }   // «Ver solución»
        }
        if (giveUp) { res.gaveUp = true; return res; }
        // insiste hasta que el juego ofrezca «Ver solución» (3 fallos) o resuelve
        for (let k = 0; k < 4; k++) { await q(run).click().catch(() => {}); await page.waitForTimeout(150); if (await q('#codeSol, #worldSol').count()) { await q('#codeSol, #worldSol').first().click(); return res; } }
      }
      await setSol(); await q(run).click();
      return res;
    }
    case 'q': {
      const correct = a.q.opts[a.q.ans];
      if (pol.hint && await q('#rHint').count()) { await q('#rHint').click(); res.hints++; }
      const opts = page.locator('#rOpts .opt');
      const n = await opts.count(); let pick = -1;
      for (let i = 0; i < n; i++) { const t = (await opts.nth(i).locator('.txt').textContent()).trim(); if (pol.know ? t === correct : t !== correct) { pick = i; break; } }
      if (pick < 0) { bot.issue('q-no-option', a.q.id + ' correct=' + correct, 'high'); pick = 0; }
      if (!pol.know) res.wrongs++;
      await opts.nth(pick).click();
      return res;
    }
    case 'block': {
      const p = a.puzzle; const n = p.blocks.length;
      if (!pol.know) {   // un intento con orden inverso
        for (let i = 0; i < n; i++) { await page.locator('#rTray .block[data-idx="' + (n - 1 - i) + '"]').click(); await page.locator('#rSlots .slot[data-slot="' + i + '"]').click(); }
        if (n > 1) { await q('#bOk').click(); res.wrongs++; if (giveUp) { res.gaveUp = true; return res; } await q('#bReset').click(); }
        else await q('#bReset').click().catch(() => {});
      }
      for (let i = 0; i < n; i++) { await page.locator('#rTray .block[data-idx="' + i + '"]').click(); await page.locator('#rSlots .slot[data-slot="' + i + '"]').click(); }
      await q('#bOk').click();
      return res;
    }
    default: bot.issue('no-driver', a.type, 'high'); res.gaveUp = true; return res;
  }
}

/* ---------- juega el beat actual de runner hasta que avance. Devuelve resumen ---------- */
async function playTopBeat(bot, pol) {
  const page = bot.page;
  const i0 = await page.evaluate(() => runner.i);
  const b = await beatNow(page);
  if (!b) return { done: true };
  const t0 = Date.now(); const clk0 = await page.evaluate(() => window.__clk | 0);
  const rec = { type: b.type, id: b.id || (b.q && b.q.id) || (b.puzzle && b.puzzle.id) || '', track: b.track || (b.q && b.q.track) || '', words: wordsOf(b), know: !!pol.know, chars: b.solution ? (typeof b.solution === 'string' ? b.solution.length : (b.solution.html || '').length + (b.solution.css || '').length) : (b.blanks ? b.blanks.reduce((n, x) => n + String(x.accept[0]).length, 0) : 0), notes: (b.notes || []).length, steps: (b.steps || []).length };
  bot.where = (bot.opts.persona || '') + '|' + (bot.lvl || '') + '|' + b.type + ':' + rec.id;
  const advanced = () => page.evaluate((i) => runner.i > i || !document.querySelector('#overlay.on'), i0);
  const lay = await bot.layout(b.type + ':' + rec.id).catch(() => null);
  if (lay) { rec.editorTop = lay.editorTop; rec.actTop = lay.actTop; }
  if (!bot.focusChecked[b.type] && Math.random() < 0.15) await bot.focusTrapCheck(b.type);
  try {
    if (b.type === 'arcade') { return await playArcadeBeat(bot, b, pol, rec); }
    if (b.type === 'boss') {
      const rounds = b.rounds; const hearts0 = 3; rec.rounds = rounds.length; rec.roundsOk = 0; rec.roundsWrong = 0;
      for (let guard = 0; guard < rounds.length + 3; guard++) {
        const txt = await page.locator('#bossRound').textContent().catch(() => '');
        const m = /Ronda (\d+) de (\d+)/.exec(txt || '');
        if (!m) break;
        const ri = +m[1] - 1; const a = await actById(page, rounds[ri].ref); if (!a) { bot.issue('boss-round-missing', rounds[ri].ref, 'high'); break; }
        const sub = Object.assign({}, pol, { know: pol.know || bot.rand() < (pol.pKnow || 0.5) });
        const r = await playAct(bot, a, sub, 1);
        r.wrongs ? rec.roundsWrong++ : rec.roundsOk++;
        const before = txt;
        await settle(bot, async () => (await page.locator('#bossEnd').count()) > 0 || (await page.locator('#bossRound').textContent().catch(() => '')) !== before, 45000, 'boss-ronda ' + (ri + 1));
        if (await page.locator('#bossEnd').count()) break;
      }
      rec.bossWon = await page.locator('#bossEnd.win').count() > 0;
    } else if (b.type === 'project') {
      rec.parts = b.parts.length;
      for (let k = 0; k < b.parts.length; k++) {
        await page.waitForFunction((n) => document.querySelector('#projCount') && document.querySelector('#projCount').textContent.startsWith('Parte ' + n), k + 1, { timeout: 8000 }).catch(() => bot.issue('project-part-missing', b.id + ' parte ' + (k + 1), 'high'));
        const a = await actById(page, b.parts[k].ref);
        const sub = Object.assign({}, pol, { know: pol.know });
        await playAct(bot, a, sub, 1);
        const lab = 'Parte ' + (k + 2) + '/';
        await settle(bot, async () => (await page.locator('#projEnd').count()) > 0 || (await page.locator('#projCount').textContent().catch(() => '')).startsWith(lab), 45000, 'project parte ' + (k + 1));
        if (await page.locator('#projEnd').count()) break;
      }
      if (await page.locator('#projEnd').count()) {
        const dl = page.waitForEvent('download', { timeout: 4000 }).catch(() => null);
        await page.locator('#projDl').click().catch(() => {});
        const d = await dl; rec.projDownload = !!d;
        if (!d) bot.issue('project-download-fail', b.id, 'med');
      }
    } else {
      const r = await playAct(bot, b, pol, 0);
      rec.wrongs = r.wrongs; rec.hints = r.hints; rec.gaveUp = r.gaveUp;
      if (r.gaveUp) { rec.quit = true; return rec; }
    }
    rec.finished = await settle(bot, advanced, b.type === 'world' ? 45000 : 9000, b.type + ':' + rec.id);
  } catch (e) {
    bot.issue('beat-exception', b.type + ':' + rec.id + ' ' + String(e.message).split('\n')[0], 'high');
    rec.finished = false;
  }
  rec.ms = Date.now() - t0; rec.clicks = (await page.evaluate(() => window.__clk | 0).catch(() => clk0)) - clk0;
  // el resultado real lo da runner.results (el último)
  rec.result = await page.evaluate(() => runner.results[runner.results.length - 1] || null).catch(() => null);
  return rec;
}

/* ---------- arcade ---------- */
async function playArcadeBeat(bot, b, pol, rec) {
  const page = bot.page;
  const i0 = await page.evaluate(() => runner.i);
  rec.arcade = true;
  if (pol.arcade === 'skip' || !(await page.locator('#rArcGo').count())) {
    if (await page.locator('#rArcSkip').count()) await page.locator('#rArcSkip').click(); rec.skipped = true;
    rec.finished = await settle(bot, () => page.evaluate(() => !document.querySelector('#rArcGo')), 5000, 'arcade-skip');
    return rec;
  }
  await page.locator('#rArcGo').click();
  const g = await playMiniGame(bot, { seconds: pol.arcadeSeconds || 8 });
  Object.assign(rec, g);
  // al cerrar, onClose avanza el runner
  rec.finished = await settle(bot, () => page.evaluate(() => !document.querySelector('#rArcGo') && !document.querySelector('#miniGame')), 6000, 'arcade-close');
  return rec;
}

/* Juega un minijuego abierto con entradas aleatorias; avanza el reloj con page.clock si está instalado. */
async function playMiniGame(bot, o) {
  const page = bot.page; const out = { game: null, resultsShown: false };
  out.game = await page.evaluate(() => window.miniGame && miniGame.id).catch(() => null);
  const t0 = Date.now(); const xp0 = await page.evaluate(() => state.xp);
  const end = t0 + (o.seconds || 8) * 1000;
  while (Date.now() < end) {
    if (await page.locator('#mgResults').count()) break;
    const k = bot.rand();
    if (k < 0.5) await page.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'a', 'b'][Math.floor(bot.rand() * 8)]).catch(() => {});
    else if (k < 0.8) {
      const opts = page.locator('#miniGame button:visible:not(#mgQuit):not(#mgPause):not(#mgHelp):not(#arcGo):not([id^=arcQuit]), .mg-overlay button:visible:not(#mgQuit):not(#mgPause):not(#mgHelp):not(#arcGo):not([id^=arcQuit])');
      const n = await opts.count().catch(() => 0);
      if (n) await opts.nth(Math.floor(bot.rand() * n)).click({ timeout: 800 }).catch(() => {});
    } else {
      const inp = page.locator('.arc-in:visible');
      if (await inp.count()) { await inp.first().fill('x', { timeout: 600 }).catch(() => {}); await inp.first().press('Enter', { timeout: 600 }).catch(() => {}); }
    }
    await page.waitForTimeout(120);
    await bot.layout('minigame').catch(() => {});
    if (!o.noLayoutRepeat) o.noLayoutRepeat = true;
  }
  out.resultsShown = !!(await page.locator('#mgResults').count());
  // cierra: botón de salir/cerrar o Escape
  for (let k = 0; k < 6 && await page.evaluate(() => !!document.querySelector('#miniGame, .mg-overlay')); k++) {
    const yes = page.locator('#arcQuitYes'); const c = (await yes.count()) ? yes.first() : page.locator('#mgResults button, #mgQuit').first();
    if (await c.isVisible().catch(() => false)) await c.click({ timeout: 1500 }).catch(() => {}); else await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(200);
    const ask = page.locator('#sheet button:has-text("Salir"), .ay button:has-text("Salir"), [data-ay] button:has-text("Salir")').first();
    if (await ask.isVisible().catch(() => false)) await ask.click().catch(() => {});
  }
  out.closed = await page.evaluate(() => !document.querySelector('#miniGame, .mg-overlay'));
  if (!out.closed) bot.issue('minigame-wont-close', String(out.game), 'high');
  out.xpGain = (await page.evaluate(() => state.xp)) - xp0;
  out.secs = (Date.now() - t0) / 1000;
  return out;
}

/* Cierra lo que haya abierto encima (hojas, descansos, bienvenida) sin tocar progreso; devuelve cuántas cosas cerró. */
async function dismissAll(bot) {
  const page = bot.page; let n = 0;
  for (let k = 0; k < 8; k++) {
    const what = await page.evaluate(() => {
      if (document.getElementById('tourOverlay')) return 'tour';
      if (document.getElementById('blockBreak')) return 'break';
      const ov = document.getElementById('overlay');
      if (ov && ov.classList.contains('on') && !ov.classList.contains('runner')) return 'sheet';
      if (document.querySelector('[data-ay]')) return 'ay';
      return null;
    });
    if (!what) break;
    n++;
    if (what === 'tour') await page.locator('#tourSkip, #tourNext').first().click({ timeout: 2000 }).catch(() => page.keyboard.press('Escape'));
    else if (what === 'break') await page.locator('#bbSkip, #bbAgain, #bbDone').first().click({ timeout: 2000 }).catch(() => {});
    else await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(80);
  }
  return n;
}

module.exports = { Bot, INDEX_URL, DAY, esc, sleep, rng, beatNow, actById, wordsOf, settle, playAct, playTopBeat, playMiniGame, dismissAll, TIME_SCRIPT };
