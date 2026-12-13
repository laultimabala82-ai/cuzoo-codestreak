/* Arcade: Comando Rush, Batalla de bots y Bit Runner. Teclear a mano, partidas de 1-2 minutos.
   Reutiliza el overlay de minijuegos (50-games.js): window.miniGame, closeMiniGame, tarjeta «Cómo se juega» (47-help.js).
   Reglas de oro: los temporizadores son setInterval (los controla page.clock), todo se limpia al salir (closeMini),
   los resultados se deciden en el hilo principal (nunca se fía del Worker) y el XP/CQR tienen tope diario. */
(function(){
const ARC = {
  comandorush:{icon:'⌨️', name:'Comando Rush', desc:'Escribe el comando de cada bicho antes de que llegue a la base. Combos y jefe final.', ready:()=>ARC_SNIPPETS.length>=30},
  batalla:    {icon:'🤖', name:'Batalla de bots', desc:'Programa a tu robot en JavaScript y mira cómo gana la pelea. 12 combates.', ready:()=>ARC_BATTLES.length>=6},
  bitrunner:  {icon:'🏃', name:'Bit Runner', desc:'Bit corre sin parar: teclea el comando de cada obstáculo para saltarlo.', ready:()=>ARC_OBSTACLES.length>=12}
};
const ARC_EV_CAP = 12, ARC_XP_CAP = 240, TICK = 50;
const reduced = () => { try { if(state.settings && state.settings.motion) return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rnd = n => Math.floor(Math.random()*n);
const pick = a => a[rnd(a.length)];
const isReady = id => !!ARC[id] && ARC[id].ready();

/* ---------- Topes diarios (CQR y XP): grindear no infla nada ---------- */
function arcState(){
  if(!state.arcade || typeof state.arcade!=='object' || Array.isArray(state.arcade)) state.arcade = {};
  const a = state.arcade, t = todayStr();
  if(a.day !== t){ a.day = t; a.ev = 0; a.xp = 0; }
  a.ev = Math.max(0, Math.floor(+a.ev||0)); a.xp = Math.max(0, Math.floor(+a.xp||0));
  return a;
}
window.arcadeToday = () => { const a = arcState(); return {ev:a.ev, xp:a.xp, evCap:ARC_EV_CAP, xpCap:ARC_XP_CAP}; };
/* Evidencia 'prod' (escribió algo bien), dificultad moderada, como mucho ARC_EV_CAP al día y una vez por concepto y partida. */
function arcEvidence(g, concept, d){
  try{
    const a = arcState();
    if(a.ev >= ARC_EV_CAP || !concept) return;
    g.evSeen = g.evSeen || {};
    if(g.evSeen[concept]) return;
    g.evSeen[concept] = 1;
    a.ev++;
    recordEvidence(concept, 'prod', true, clampN(250 + 70*(d||1), 250, 460));
  }catch(e){ console.warn('arcade cqr', e); }
}
function arcGrantXP(xp){
  const a = arcState();
  const ok = clampN(Math.floor(xp||0), 0, Math.max(0, ARC_XP_CAP - a.xp));
  a.xp += ok;
  if(ok > 0) addXP(ok);
  return ok;
}

/* ---------- Nivel del aprendiz (rung + CQR) ---------- */
function arcLevel(){
  let cqr = 1, rg = 3;
  try{ cqr = computeCQR(); }catch(e){}
  try{ const r = state.rung||{}, ks = Object.keys(r); if(ks.length) rg = ks.reduce((s,k)=>s+(+r[k]||3),0)/ks.length; }catch(e){}
  if(cqr >= 200 || rg >= 6) return 3;
  if(cqr >= 60 || rg >= 4.5) return 2;
  return 1;
}

/* ---------- Tarjetas de la pestaña Jugar ---------- */
function renderArcadeCards(){
  const box = document.getElementById('arcadeList'); if(!box) return;
  box.innerHTML = '';
  Object.keys(ARC).forEach(id=>{
    const d = ARC[id], ok = isReady(id);
    const rec = state.log && state.log.mini && state.log.mini[id];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mission mg-card arc-card'+(ok?'':' mg-locked'); b.dataset.game = id; b.disabled = !ok;
    const best = d.bestText ? d.bestText(rec) : (rec && rec.best ? (id==='batalla' ? '⭐ '+rec.best : '🏆 '+rec.best) : '');
    b.innerHTML = '<span class="m-ic">'+d.icon+'</span><span class="m-body"><span class="m-title">'+esc(d.name)+'</span>'+
      '<span class="m-desc">'+esc(ok ? d.desc : 'Aún no hay suficiente contenido')+'</span></span>'+
      '<span class="m-reward">'+esc(best)+'</span><span class="m-go">'+(ok?'→':'🔒')+'</span>';
    b.onclick = ()=>{ sfx('click'); startMiniGame(id); };
    box.appendChild(b);
  });
}
window.renderArcadeCards = renderArcadeCards;
(function(){
  const prev = window.renderMiniCards;
  window.renderMiniCards = function(){ if(prev) prev.apply(this, arguments); renderArcadeCards(); };
})();

/* ---------- Ciclo de vida: mismo overlay que los minijuegos ---------- */
(function(){
  const prev = window.startMiniGame;
  window.startMiniGame = function(id, opts){
    if(!ARC[id]) return prev.apply(this, arguments);
    startArc(id, opts||{});
  };
})();
const paused = g => g.paused || g.userPause || g.quitAsk;
function startArc(id, opts){
  const def = ARC[id];
  if(!isReady(id)){ toast('Aún no hay suficiente contenido','info'); return; }
  if(window.miniGame) window.closeMiniGame();
  const o = document.createElement('div');
  o.id = 'miniGame'; o.className = 'mg-overlay arc-overlay'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label', def.name);
  o.innerHTML = '<div class="mg-sheet arc-sheet"><div class="mg-head"><b class="mg-title">'+def.icon+' '+esc(def.name)+'</b>'+
    '<span class="mg-stat" id="mgStat" aria-live="off"></span>'+
    '<button type="button" class="btn btn-ghost btn-sm arc-pausebtn" id="mgPause" aria-pressed="false" aria-label="Pausa">⏸</button>'+
    '<button type="button" class="btn btn-ghost mg-quit" id="mgQuit" aria-label="Salir del minijuego">✕</button></div>'+
    '<div class="mg-bar" aria-hidden="true"><i id="mgBar"></i></div><div id="mgBody" class="mg-body arc-body"></div></div>';
  document.body.appendChild(o);
  const g = window.miniGame = {id, opts, def, timeouts:new Set(), iv:0, dead:false, o, prevFocus:document.activeElement, arc:true,
    paused:false, userPause:false, quitAsk:false, started:false, over:false, missed:[]};
  g.body = o.querySelector('#mgBody'); g.stat = o.querySelector('#mgStat'); g.bar = o.querySelector('#mgBar');
  g.onKey = e=>{
    if(e.key !== 'Escape'){ g.edEsc = false; return; }
    if(e.target && e.target.classList && e.target.classList.contains('ed-ta') && !g.edEsc){ g.edEsc = true; return; }   // el editor usa Esc+Tab para salir
    g.edEsc = false;
    e.preventDefault(); e.stopPropagation();
    askQuit(g);
  };
  document.addEventListener('keydown', g.onKey, true);
  o.querySelector('#mgQuit').onclick = ()=>askQuit(g);
  o.querySelector('#mgPause').onclick = ()=>setPause(g, !g.userPause);
  const launch = ()=>{ g.started = true; (def.run || ({comandorush:runRush, batalla:runBatalla, bitrunner:runRunner})[id])(g); };
  g.launch = launch;
  if(typeof uxMiniHelp==='function') uxMiniHelp(o, id, launch); else launch();
}
function setBar(g, f){ if(g.bar) g.bar.style.width = clampN(f, 0, 1)*100+'%'; }
function setStat(g, t){ if(g.stat) g.stat.textContent = t; }
function tickLoop(g, fn){
  if(g.iv) clearInterval(g.iv);
  g.iv = setInterval(()=>{ if(g.dead || g.over || paused(g)) return; fn(TICK); }, TICK);
}
function stopLoop(g){ if(g.iv){ clearInterval(g.iv); g.iv = 0; } }
function setPause(g, on){
  if(g.dead || g.over) return;
  g.userPause = !!on;
  const b = g.o.querySelector('#mgPause'); if(b){ b.setAttribute('aria-pressed', String(!!on)); b.textContent = on ? '▶' : '⏸'; b.setAttribute('aria-label', on ? 'Seguir jugando' : 'Pausa'); }
  syncPauseUI(g);
}
function syncPauseUI(g){
  const st = g.o.querySelector('.arc-stage');
  let pn = g.o.querySelector('#arcPause');
  const stopped = g.userPause;
  if(stopped && st && !pn){
    pn = document.createElement('div'); pn.id = 'arcPause'; pn.className = 'arc-pause'; pn.setAttribute('role','status');
    pn.innerHTML = '<b>⏸ En pausa</b><span class="dim">Nada se mueve. Respira y sigue cuando quieras.</span><button type="button" class="btn btn-primary" id="arcResume">▶ Seguir</button>';
    st.appendChild(pn);
    pn.querySelector('#arcResume').onclick = ()=>setPause(g, false);
  } else if(!stopped && pn) pn.remove();
  const inp = g.o.querySelector('.arc-in'); if(inp){ inp.disabled = !!stopped; if(!stopped && g.started && !g.over){ try{ inp.focus(); }catch(e){} } }
  if(g.onPause) g.onPause(!!stopped);
}
function askQuit(g){
  if(g.dead) return;
  if(!g.started || g.over){ window.closeMiniGame(); return; }
  if(g.quitAsk){ resumeFromQuit(g); return; }
  g.quitAsk = true;
  const box = document.createElement('div'); box.id = 'arcQuit'; box.className = 'arc-quit'; box.setAttribute('role','alertdialog'); box.setAttribute('aria-label','¿Salir de la partida?');
  box.innerHTML = '<p><b>¿Salir de la partida?</b><br><span class="dim">No pasa nada, puedes volver cuando quieras.</span></p>'+
    '<div class="row mg-actions"><button type="button" class="btn btn-primary" id="arcQuitNo">Seguir jugando</button><button type="button" class="btn" id="arcQuitYes">Salir</button></div>';
  g.o.querySelector('.mg-sheet').appendChild(box);
  box.querySelector('#arcQuitNo').onclick = ()=>resumeFromQuit(g);
  box.querySelector('#arcQuitYes').onclick = ()=>window.closeMiniGame();
  const inp = g.o.querySelector('.arc-in'); if(inp) inp.disabled = true;
  if(g.onPause) g.onPause(true);
  box.querySelector('#arcQuitNo').focus();
}
function resumeFromQuit(g){
  g.quitAsk = false;
  const b = g.o.querySelector('#arcQuit'); if(b) b.remove();
  const inp = g.o.querySelector('.arc-in'); if(inp && !g.userPause){ inp.disabled = false; try{ inp.focus(); }catch(e){} }
  if(g.onPause && !g.userPause) g.onPause(false);
}

/* ---------- Campo de texto con barra de símbolos (sin pegar ni autocompletar) ---------- */
const SYM_ORDER = '(){}[];:"\'`=<>/.,_!+-*%#&|$@\\?';
function symbolsOn(){ try{ return matchMedia('(pointer: coarse)').matches || window.innerWidth < 700; }catch(e){ return true; } }
function mountTyper(g, host, opts){
  const wrap = document.createElement('div'); wrap.className = 'arc-typer';
  wrap.innerHTML = '<form class="arc-form" autocomplete="off"><input class="arc-in" id="arcIn" type="text" inputmode="text" enterkeyhint="send" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="'+(opts.maxlength||90)+'" aria-label="'+esc(opts.label||'Escribe el comando')+'" placeholder="'+esc(opts.placeholder||'Escribe y pulsa Enter')+'">'+
    '<button type="submit" class="btn btn-primary arc-go" id="arcGo">Enter ⏎</button></form>'+
    (symbolsOn() ? '<div class="arc-sym" id="arcSym" role="group" aria-label="Símbolos"></div>' : '');
  host.appendChild(wrap);
  const inp = wrap.querySelector('.arc-in'), form = wrap.querySelector('form'), sym = wrap.querySelector('#arcSym');
  form.addEventListener('submit', e=>{ e.preventDefault(); if(!paused(g) && !g.over) opts.onSubmit(inp.value); });
  inp.addEventListener('input', ()=>{ if(opts.onInput) opts.onInput(inp.value); });
  inp.addEventListener('paste', e=>{ e.preventDefault(); toast('Aquí se teclea a mano: ¡así se aprende!','info'); });
  inp.addEventListener('drop', e=>e.preventDefault());
  let symKey = '';
  const api = {
    inp,
    value: () => inp.value,
    clear(){ inp.value = ''; if(opts.onInput) opts.onInput(''); },
    focus(){ try{ inp.focus(); }catch(e){} },
    symbols(texts){
      if(!sym) return;
      const set = {};
      texts.forEach(t=>String(t).split('').forEach(c=>{ if(/[^\w\s]/.test(c) && SYM_ORDER.indexOf(c) >= 0) set[c] = 1; }));
      let list = Object.keys(set).sort((a,b)=>SYM_ORDER.indexOf(a)-SYM_ORDER.indexOf(b)).slice(0, 14);
      if(!list.length) list = ['(', ')', ';', '"'];
      const key = list.join('');
      if(key === symKey) return;
      symKey = key;
      sym.innerHTML = '';
      list.forEach(c=>{ const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.dataset.sym = c; b.setAttribute('aria-label', 'Símbolo '+c); sym.appendChild(b); });
    }
  };
  if(sym){
    const keep = e=>{ if(e.target.closest('button')) e.preventDefault(); };
    sym.addEventListener('mousedown', keep); sym.addEventListener('pointerdown', keep);
    sym.addEventListener('click', e=>{
      const b = e.target.closest('button'); if(!b || inp.disabled) return;
      const s = inp.selectionStart == null ? inp.value.length : inp.selectionStart, en = inp.selectionEnd == null ? s : inp.selectionEnd;
      inp.value = inp.value.slice(0, s) + b.dataset.sym + inp.value.slice(en);
      const c = s + b.dataset.sym.length;
      try{ inp.setSelectionRange(c, c); inp.focus(); }catch(err){}
      if(opts.onInput) opts.onInput(inp.value);
    });
  }
  return api;
}
function commonPrefix(a, b){ let i = 0; while(i < a.length && i < b.length && a[i] === b[i]) i++; return i; }
function prefixHTML(code, k){ return k > 0 ? '<b class="arc-ok">'+esc(code.slice(0,k))+'</b>'+esc(code.slice(k)) : esc(code); }
function diffMsg(typed, code){
  const t = arcNormTyped(typed), c = arcNormTyped(code), k = commonPrefix(t, c);
  if(k >= t.length) return 'Vas bien, pero te falta: «'+c.slice(k)+'»';
  return 'Casi: en el carácter '+(k+1)+' iba «'+c.charAt(k)+'»';
}

/* ---------- Pantalla de resultados compartida ---------- */
function learnedHTML(list, okText){
  if(!list || !list.length) return '<div class="mg-learned arc-learned" id="mgLearned"><h4>📚 Lo que practicaste</h4><p class="dim">'+esc(okText||'¡Todo tecleado sin fallos!')+'</p></div>';
  const seen = {}, rows = [];
  list.forEach(m=>{ const k = m.code; if(seen[k] || rows.length >= 6) return; seen[k] = 1; rows.push(m); });
  return '<div class="mg-learned arc-learned" id="mgLearned"><h4>📚 Lo que practicaste</h4><ul>'+rows.map(m=>
    '<li><code>'+esc(m.code)+'</code>'+(m.typed ? ' <span class="dim">(escribiste <code>'+esc(m.typed)+'</code>)</span>' : '')+
    '<span class="arc-whytag">Por qué</span> '+esc(m.why||'')+'</li>').join('')+'</ul></div>';
}
function arcadeResults(g, o){
  if(g.dead || g.over) return;
  g.over = true; stopLoop(g);
  if(g.editor){ try{ g.editor.destroy(); }catch(e){} g.editor = null; }
  g.timeouts.forEach(t=>clearTimeout(t)); g.timeouts.clear();
  const score = Math.max(0, Math.floor(o.score||0));
  if(!state.log || typeof state.log!=='object') state.log = {};
  if(!state.log.mini || typeof state.log.mini!=='object') state.log.mini = {};
  const rec = state.log.mini[g.id] = Object.assign({best:0, plays:0}, state.log.mini[g.id]);
  const value = o.best != null ? Math.max(0, Math.floor(o.best)) : score;
  const isRecord = value > rec.best;
  if(isRecord) rec.best = value;
  rec.plays++;
  if(o.rec) Object.keys(o.rec).forEach(k=>{ const v = o.rec[k]; if(typeof v === 'function') rec[k] = v(rec[k]); else rec[k] = v; });
  const xp = arcGrantXP(o.xp), gems = Math.max(0, Math.floor(o.gems||0));
  if(gems > 0 && typeof addGems === 'function') addGems(gems);
  if(typeof checkBadges === 'function') checkBadges();
  save();
  if(isRecord) sfx('level'); else if(o.win) sfx('win');
  setBar(g, 0); setStat(g, '');
  const title = String(o.title||'Fin de la partida').replace('%XP%', xp);
  g.body.innerHTML = '<div id="mgResults" class="mg-results arc-results" tabindex="-1"><span class="arc-rbit">'+mascotSVG(o.win||isRecord?'cheer':'happy', 64, true)+'</span>'+
    '<h3>'+esc(title)+'</h3><p class="mg-big">'+esc(o.big != null ? o.big : score+' puntos')+'</p>'+
    (isRecord ? '<p class="pill ok">🏆 ¡Nuevo récord!</p>' : '<p class="dim">Récord: '+rec.best+'</p>')+
    '<p>'+esc(o.detail||'')+'</p><p><b>+'+xp+' XP</b>'+(gems?' · +'+gems+' 💎':'')+(xp < Math.floor(o.xp||0) ? ' <span class="dim">(tope diario del arcade)</span>' : '')+'</p>'+
    learnedHTML(o.learned, o.okText)+
    '<div class="row mg-actions arc-actions"><button type="button" class="btn btn-primary" id="mgAgain">'+esc(o.againLabel||'Jugar otra vez')+'</button>'+
    (o.extra ? '<button type="button" class="btn" id="mgExtra">'+esc(o.extra.label)+'</button>' : '')+
    '<button type="button" class="btn" id="mgBack">Volver</button></div></div>';
  g.body.querySelector('#mgAgain').onclick = ()=>{ if(o.again) o.again(); else { const id = g.id, op = g.opts; window.closeMiniGame(); startMiniGame(id, op); } };
  const ex = g.body.querySelector('#mgExtra'); if(ex) ex.onclick = o.extra.fn;
  g.body.querySelector('#mgBack').onclick = ()=>window.closeMiniGame();
  g.body.querySelector('#mgAgain').focus();
  if(typeof hfAfter==='function') hfAfter('game');
  return {xp, isRecord};
}
window.arcadeResults = arcadeResults;

/* ---------- Sprites cartoon (SVG, estilo Bit) ---------- */
const LANG_COLOR = {js:'#ffd04d', html:'#ff9f43', css:'#38e0ff', py:'#2ee6a8', sql:'#b985ff'};
function arcMonster(kind, lang, px, gold){
  const ink = '#1a1b3d', c = gold ? '#ffe14d' : (LANG_COLOR[lang] || '#ffd04d');
  const eyes = '<circle cx="38" cy="50" r="7" fill="#fff" stroke="'+ink+'" stroke-width="2"/><circle cx="62" cy="50" r="7" fill="#fff" stroke="'+ink+'" stroke-width="2"/>'+
    '<circle cx="40" cy="52" r="3.2" fill="'+ink+'"/><circle cx="60" cy="52" r="3.2" fill="'+ink+'"/><path d="M29 38 L45 44 M71 38 L55 44" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/>';
  const mouth = '<path d="M38 68 Q50 76 62 68" fill="none" stroke="'+ink+'" stroke-width="3.5" stroke-linecap="round"/>';
  let body;
  const k = kind % 4;
  if(k === 0) body = '<path d="M34 20 L26 8 M66 20 L74 8" stroke="'+ink+'" stroke-width="3.5" stroke-linecap="round"/><circle cx="26" cy="7" r="4" fill="'+ink+'"/><circle cx="74" cy="7" r="4" fill="'+ink+'"/>'+
    '<path d="M18 74 L8 86 M82 74 L92 86 M30 84 L26 94 M70 84 L74 94" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="54" rx="34" ry="32" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5"/>';
  else if(k === 1) body = '<path d="M16 88 V50 Q16 14 50 14 Q84 14 84 50 V88 L72 80 L61 90 L50 80 L39 90 L28 80 Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/>';
  else if(k === 2) body = '<path d="M12 84 Q8 58 26 40 Q38 14 56 20 Q82 24 88 54 Q96 82 84 88 Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><circle cx="74" cy="34" r="5" fill="#fff" opacity=".7"/>';
  else body = '<path d="M50 6 V16 M50 94 V84" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/><rect x="16" y="20" width="68" height="64" rx="16" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5"/><circle cx="24" cy="28" r="2.6" fill="'+ink+'"/><circle cx="76" cy="28" r="2.6" fill="'+ink+'"/><circle cx="24" cy="76" r="2.6" fill="'+ink+'"/><circle cx="76" cy="76" r="2.6" fill="'+ink+'"/>';
  return '<svg class="arc-mon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="'+px+'" height="'+px+'" aria-hidden="true" focusable="false">'+body+eyes+mouth+(gold?'<path d="M82 14 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff"/>':'')+'</svg>';
}
function arcBoss(px){
  const ink = '#1a1b3d';
  return '<svg class="arc-mon arc-bossmon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="'+px+'" height="'+px+'" aria-hidden="true" focusable="false">'+
    '<path d="M24 26 L32 8 L42 22 L50 6 L58 22 L68 8 L76 26 Z" fill="#ffd04d" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/>'+
    '<ellipse cx="50" cy="58" rx="40" ry="34" fill="#ff6f8f" stroke="'+ink+'" stroke-width="3.5"/>'+
    '<circle cx="36" cy="52" r="9" fill="#fff" stroke="'+ink+'" stroke-width="2.5"/><circle cx="64" cy="52" r="9" fill="#fff" stroke="'+ink+'" stroke-width="2.5"/>'+
    '<circle cx="38" cy="54" r="4" fill="'+ink+'"/><circle cx="62" cy="54" r="4" fill="'+ink+'"/><path d="M24 38 L44 46 M76 38 L56 46" stroke="'+ink+'" stroke-width="5" stroke-linecap="round"/>'+
    '<path d="M30 74 L38 82 L46 74 L54 82 L62 74 L70 82" fill="#fff" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/></svg>';
}
function arcLoopHint(){ return reduced(); }

/* =====================================================================
   1. COMANDO RUSH
   ===================================================================== */
const RUSH_WAVES = 5, RUSH_COUNTS = [3, 4, 5, 5, 2];
function runRush(g){
  const lvl = arcLevel();
  const R = g.r = {wave:0, lives:3, enemies:[], queue:[], spawnCd:0, wdelay:900, combo:0, maxCombo:0, kills:0, score:0, slow:0, nid:0,
    bannerMs:0, whyMs:0, shake:0, baseMs:0, errs:0, bossWin:false, used:{}, golds:0, rf:0, lvl:lvl};
  const pool0 = ARC_SNIPPETS.filter(s=>!g.opts.lang || s.lang === g.opts.lang);
  g.body.innerHTML = '<div class="arc-stage"><div class="arc-lane arc-rush" id="arcLane" role="img" aria-label="Zona de juego: los bichos llegan por la derecha con un comando">'+
    '<div class="arc-base" id="arcBase"></div></div><div class="arc-banner" id="arcBanner" role="status" aria-live="polite"></div></div>'+
    '<div class="arc-why" id="arcWhy" role="status" aria-live="polite"></div><div class="arc-msg" id="arcMsg" role="status" aria-live="polite"></div>';
  const lane = g.body.querySelector('#arcLane'), baseEl = g.body.querySelector('#arcBase'), banner = g.body.querySelector('#arcBanner');
  const whyEl = g.body.querySelector('#arcWhy'), msg = g.body.querySelector('#arcMsg');
  const typer = mountTyper(g, g.body, {label:'Escribe el comando del bicho', onSubmit:submit, onInput:onInput});
  let laneW = lane.clientWidth || 320;
  const setBase = mood => { baseEl.innerHTML = mascotSVG(mood, 46, true); };
  setBase('happy');
  const say = (t, ms) => { R.banner = t; R.bannerMs = ms || 1600; banner.textContent = t; };
  const alive = () => R.enemies.filter(e=>!e.dead);
  const status = () => {
    setStat(g, 'Oleada '+Math.min(Math.max(R.wave,1), RUSH_WAVES)+'/'+RUSH_WAVES+' · '+'❤️'.repeat(R.lives)+'🖤'.repeat(3-R.lives)+' · '+R.score+' pts'+(R.combo>=2?' · combo ×'+R.combo:'')+(R.slow>0?' · 🐢':''));
    setBar(g, (R.wave-1 + (R.queue.length ? 0 : 0.5)) / RUSH_WAVES);
  };
  const pickSnippet = (maxD, minD) => {
    let c = pool0.filter(s=>s.d <= maxD && s.d >= minD && !R.used[s.id]);
    if(!c.length) c = pool0.filter(s=>s.d <= maxD && !R.used[s.id]);
    if(!c.length){ R.used = {}; c = pool0.filter(s=>s.d <= maxD); }
    if(!c.length) c = pool0;
    const s = pick(c); R.used[s.id] = 1; return s;
  };
  function startWave(){
    R.wave++;
    if(R.wave > RUSH_WAVES){ finishRush(true); return; }
    const maxD = Math.min(3, R.lvl + (R.wave >= 4 ? 1 : 0)), minD = Math.max(1, maxD - 1);
    R.queue = [];
    for(let i = 0; i < RUSH_COUNTS[R.wave-1]; i++) R.queue.push({snip:pickSnippet(maxD, minD), gold: R.wave > 1 && Math.random() < 0.12});
    if(R.wave === RUSH_WAVES){ R.queue.unshift({boss:true, snips:[pickSnippet(maxD, maxD), pickSnippet(maxD, maxD), pickSnippet(maxD, maxD)]}); }
    R.spawnCd = 500;
    say(R.wave === RUSH_WAVES ? '👹 ¡OLEADA FINAL: el jefe!' : 'Oleada '+R.wave, 1800);
    status();
  }
  const travel = boss => boss ? 36000 : Math.max(9500, 21000 - 2400*(R.wave-1));
  const gap = () => Math.max(2300, 3900 - 320*R.wave);
  function spawn(q){
    const row = q.boss ? 1 : (function(){ const rows = [0,1,2].filter(r=>!alive().some(e=>e.row===r && e.t > 0.55)); return rows.length ? pick(rows) : -1; })();
    if(row < 0) return false;
    const e = {id:++R.nid, row, t:1, dur:travel(q.boss), boss:!!q.boss, gold:!!q.gold, dead:false, deadMs:0, k:0};
    if(q.boss){ e.snips = q.snips.slice(); e.hp = 3; e.snip = e.snips[0]; } else e.snip = q.snip;
    const el = document.createElement('div');
    el.className = 'arc-en'+(e.boss?' arc-boss':'')+(e.gold?' arc-gold':'')+' arc-row'+row;
    el.dataset.id = e.id;
    el.innerHTML = '<span class="arc-spr">'+(e.boss ? arcBoss(54) : arcMonster(R.nid + rnd(4), e.snip.lang, 40, e.gold))+'</span>'+
      '<span class="arc-bub"><span class="arc-lang">'+esc(ARC_LANG[e.snip.lang]||'')+(e.boss?' · 3 golpes':'')+'</span><code class="arc-code">'+esc(e.snip.code)+'</code></span>';
    lane.appendChild(el);
    e.el = el; e.codeEl = el.querySelector('.arc-code'); e.w = el.offsetWidth || 140;
    R.enemies.push(e);
    place(e);
    return true;
  }
  function place(e){
    const bw = 58, x = bw + Math.max(0, laneW - bw - e.w) * e.t;
    e.el.style.transform = 'translateX('+Math.round(x)+'px)';
  }
  function onInput(v){
    const typed = String(v).replace(/^\s+/, '');
    let best = null;
    alive().forEach(e=>{
      const k = typed ? commonPrefix(typed, e.snip.code) : 0;
      const kk = (typed && k === typed.length) ? k : 0;
      if(kk !== e.k){ e.k = kk; e.codeEl.innerHTML = prefixHTML(e.snip.code, kk); }
      if(kk > 0 && (!best || e.t < best.t)) best = e;
      e.el.classList.remove('arc-lock');
    });
    if(best) best.el.classList.add('arc-lock');
    msg.textContent = '';
    typer.symbols(alive().map(e=>e.snip.code));
  }
  function noteMiss(sn, typed){ if(!R.missed) R.missed = []; if(!R.missed.some(m=>m.code === sn.code)) R.missed.push({code:sn.code, why:sn.why, typed:typed||''}); }
  function showWhy(sn){ whyEl.innerHTML = '<b>Qué hace</b> <code>'+esc(sn.code)+'</code> → '+esc(sn.why); R.whyMs = 7000; }
  function submit(v){
    const typed = arcNormTyped(v);
    if(!typed) return;
    const hits = alive().filter(e=>arcSame(typed, e.snip.code)).sort((a,b)=>a.t - b.t);
    if(hits.length){ kill(hits[0]); typer.clear(); typer.focus(); return; }
    // fallo: sin castigo duro (rompe el combo y muestra la diferencia)
    R.combo = 0; R.errs++; sfx('bad');
    let near = null, nk = -1;
    alive().forEach(e=>{ const k = commonPrefix(typed, arcNormTyped(e.snip.code)); if(k > nk || (k === nk && near && e.t < near.t)){ nk = k; near = e; } });
    if(near){ msg.textContent = '✗ '+diffMsg(typed, near.snip.code); noteMiss(near.snip, typed); }
    else msg.textContent = '✗ No hay ningún bicho con ese comando.';
    if(!reduced()){ lane.classList.remove('arc-shake'); void lane.offsetWidth; lane.classList.add('arc-shake'); R.shake = 350; }
    status();
  }
  function kill(e){
    const sn = e.snip;
    const mult = 1 + Math.floor(R.combo/5)*0.5;
    let pts = Math.round((10 + sn.code.length) * mult * (e.gold ? 3 : 1));
    R.combo++; R.maxCombo = Math.max(R.maxCombo, R.combo);
    R.kills++; if(e.gold){ R.golds++; }
    arcEvidence(g, sn.concept, sn.d);
    showWhy(sn);
    sfx('ok');
    if(e.boss && e.hp > 1){
      e.hp--; e.snips.shift(); e.snip = e.snips[0]; e.k = 0; e.t = Math.min(1, e.t + 0.12);
      e.codeEl.innerHTML = esc(e.snip.code);
      e.el.querySelector('.arc-lang').textContent = ARC_LANG[e.snip.lang]+' · '+e.hp+(e.hp===1?' golpe':' golpes');
      R.score += pts; e.w = e.el.offsetWidth;
      say('💥 ¡Golpe al jefe!', 900);
    } else {
      if(e.boss){ pts += 60; R.bossWin = true; say('👹 ¡Jefe derrotado! +60', 1800); }
      R.score += pts;
      e.dead = true; e.deadMs = reduced() ? 120 : 320;
      e.el.classList.add('arc-boom'); e.codeEl.textContent = '💥';
    }
    if(R.combo > 0 && R.combo % 5 === 0){ R.slow = 6000; say('🐢 ¡Tiempo lento! (combo ×'+R.combo+')', 1800); sfx('big'); }
    setBase('cheer'); R.baseMs = 700;
    onInput('');
    status();
  }
  function arrive(e){
    e.dead = true; e.deadMs = 1; R.lives--; R.combo = 0;
    noteMiss(e.snip, ''); sfx('bad');
    setBase('oops'); R.baseMs = 900;
    if(!reduced()){ lane.classList.remove('arc-shake'); void lane.offsetWidth; lane.classList.add('arc-shake'); R.shake = 350; }
    say(e.boss ? '👹 El jefe llegó a la base' : '💔 Un bicho llegó: −1 corazón', 1500);
    status();
    if(R.boss || R.lives <= 0 || e.boss) finishRush(false);
  }
  function finishRush(win){
    if(g.over) return;
    const c = R.kills;
    const xp = Math.min(60, c*2 + (win ? 15 : 0) + (R.bossWin ? 10 : 0) + Math.floor(R.maxCombo/5)*2);
    arcadeResults(g, {win, score:R.score, xp, gems:Math.floor(c/10) + R.golds,
      title: win ? '¡Base a salvo! +%XP% XP' : '¡Casi! +%XP% XP',
      detail: c+' bichos destruidos · mejor combo ×'+R.maxCombo+(R.bossWin?' · jefe derrotado':''),
      learned:R.missed || [], okText:'¡Todo tecleado sin fallos!',
      rec:{kills:v=>(v||0)+c, maxCombo:v=>Math.max(v||0, R.maxCombo), bossWins:v=>(v||0)+(R.bossWin?1:0)}});
  }
  const renderEvery = reduced() ? 5 : 1;
  tickLoop(g, dt=>{
    if(R.slow > 0) R.slow = Math.max(0, R.slow - dt);
    const sc = R.slow > 0 ? 0.4 : 1;
    if(R.bannerMs > 0){ R.bannerMs -= dt; if(R.bannerMs <= 0){ banner.textContent = ''; } }
    if(R.whyMs > 0){ R.whyMs -= dt; if(R.whyMs <= 0) whyEl.innerHTML = ''; }
    if(R.shake > 0){ R.shake -= dt; if(R.shake <= 0) lane.classList.remove('arc-shake'); }
    if(R.baseMs > 0){ R.baseMs -= dt; if(R.baseMs <= 0) setBase('happy'); }
    R.enemies.forEach(e=>{ if(e.dead && e.deadMs > 0){ e.deadMs -= dt; if(e.deadMs <= 0){ e.el.remove(); } } });
    R.enemies = R.enemies.filter(e=>!(e.dead && e.deadMs <= 0));
    if(R.wdelay > 0){ R.wdelay -= dt; if(R.wdelay <= 0) startWave(); }
    else {
      if(R.queue.length){ R.spawnCd -= dt; if(R.spawnCd <= 0 && spawn(R.queue[0])){ R.queue.shift(); R.spawnCd = gap(); } }
      alive().forEach(e=>{ e.t -= dt*sc/e.dur; if(e.t <= 0 && !g.over) arrive(e); });
      if(!g.over && !R.queue.length && !alive().length && R.wave > 0){
        if(R.wave >= RUSH_WAVES) finishRush(true);
        else { const b = R.wave*5; R.score += b; say('✅ Oleada '+R.wave+' superada +'+b, 1600); R.wdelay = 1700; status(); }
      }
    }
    if(!g.over && (++R.rf % renderEvery === 0)){ laneW = lane.clientWidth || laneW; alive().forEach(place); typer.symbols(alive().map(e=>e.snip.code)); }
  });
  status(); typer.symbols([]); typer.focus();
  g.rush = R;
}

/* =====================================================================
   2. BATALLA DE BOTS
   ===================================================================== */
const BATTLE_CONCEPT = ['core.funciones','core.condicionales','core.condicionales','core.condicionales','core.bucles','core.bucles','core.funciones','core.funciones','core.arrays','core.arrays','core.arrays','core.algoritmos-simples'];
function randName(p){ return p + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
/* El worker solo devuelve la lista de acciones; el resultado lo decide battleReplay (hilo principal). */
async function simulateBattle(defIn, code){
  const def = JSON.parse(JSON.stringify(defIn));
  const out = {ok:false, error:null, runtimeError:null, rp:null};
  code = String(code == null ? '' : code);
  if(code.length > 8000){ out.error = 'Tu programa es demasiado largo.'; return out; }
  try{ new Function(code); }catch(e){ out.error = 'Error de sintaxis: '+String((e && e.message) || e); return out; }
  const getter = randName('__b'), brain = randName('__c');
  let r;
  try{ r = await runJS(battleWrap(code, brain), {tests:[{name:'b', call:getter+'()', want:null}], timeoutMs:1500, prelude:battlePrelude(def, getter, brain)}); }
  catch(e){ out.error = String((e && e.message) || e); return out; }
  if(r.timedOut){ out.error = 'Tu código tardó demasiado (¿un bucle que no termina?). Revisa la condición del while.'; return out; }
  if(!r.ok){ out.error = 'Error: '+String(r.error||'desconocido'); return out; }
  const res = r.results && r.results[0], raw = res && res.got;
  if(!raw || !Array.isArray(raw.acts)){ out.error = 'No se obtuvo ninguna acción.'; return out; }
  out.runtimeError = typeof raw.err === 'string' && raw.err ? raw.err : null;
  out.rp = battleReplay(def, raw.acts.slice(0, def.maxTicks));
  out.ok = true;
  return out;
}
window.simulateBattle = simulateBattle;
const lastCode = {};
function batRec(){ const r = state.log.mini.batalla = Object.assign({best:0, plays:0}, state.log.mini.batalla); if(!r.stars || typeof r.stars!=='object' || Array.isArray(r.stars)) r.stars = {}; if(!r.tries || typeof r.tries!=='object' || Array.isArray(r.tries)) r.tries = {}; return r; }
function batStars(){ const r = batRec(); return ARC_BATTLES.reduce((s,b)=>s+(+r.stars[b.id]||0), 0); }
function batUnlocked(i){ return i === 0 || (+batRec().stars[ARC_BATTLES[i-1].id]||0) >= 1; }
const starsTxt = n => '★'.repeat(n)+'☆'.repeat(3-n);

function runBatalla(g){
  if(g.opts.battle){ const i = ARC_BATTLES.findIndex(b=>b.id === g.opts.battle); if(i >= 0){ batScreen(g, i); return; } }
  batList(g);
}
function batReset(g){
  g.stopReplay && g.stopReplay();
  if(g.editor){ try{ g.editor.destroy(); }catch(e){} g.editor = null; }
  g.over = false;
}
function batList(g){
  batReset(g);
  const rec = batRec();
  setStat(g, '⭐ '+batStars(g)+'/'+ARC_BATTLES.length*3); setBar(g, batStars(g)/(ARC_BATTLES.length*3));
  g.body.innerHTML = '<div class="arc-bats" id="batList"><p class="dim arc-lead">Elige un combate. Ganar uno abre el siguiente. ⭐⭐⭐ = ganar con buena vida y en pocos turnos.</p>'+
    ARC_BATTLES.map((b,i)=>{
      const ok = batUnlocked(i), s = +rec.stars[b.id]||0;
      return '<button type="button" class="mission mg-card arc-bat'+(ok?'':' mg-locked')+'" data-i="'+i+'" data-bat="'+b.id+'"'+(ok?'':' disabled')+'><span class="m-ic">'+(i+1)+'</span><span class="m-body"><span class="m-title">'+esc(b.title)+'</span><span class="m-desc">'+esc(b.skill)+'</span></span><span class="m-reward" aria-label="'+s+' estrellas">'+starsTxt(s)+'</span><span class="m-go">'+(ok?'→':'🔒')+'</span></button>';
    }).join('')+'</div>';
  g.body.querySelector('#batList').onclick = e=>{ const b = e.target.closest('.arc-bat'); if(!b || b.disabled) return; sfx('click'); batScreen(g, +b.dataset.i); };
}
function robotSVG(px, kind, color){
  const ink = '#1a1b3d';
  return '<svg class="arc-mon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="'+px+'" height="'+px+'" aria-hidden="true" focusable="false">'+
    '<path d="M50 8 V20" stroke="'+ink+'" stroke-width="4"/><circle cx="50" cy="7" r="5" fill="#ff6f8f" stroke="'+ink+'" stroke-width="2.5"/>'+
    '<rect x="18" y="20" width="64" height="58" rx="14" fill="'+color+'" stroke="'+ink+'" stroke-width="3.5"/>'+
    '<circle cx="38" cy="44" r="8" fill="#fff" stroke="'+ink+'" stroke-width="2"/><circle cx="62" cy="44" r="8" fill="#fff" stroke="'+ink+'" stroke-width="2"/>'+
    '<circle cx="40" cy="46" r="3.5" fill="'+ink+'"/><circle cx="60" cy="46" r="3.5" fill="'+ink+'"/>'+
    '<path d="M28 31 L44 37 M72 31 L56 37" stroke="'+ink+'" stroke-width="4.5" stroke-linecap="round"/>'+
    (kind === 'archer' ? '<path d="M82 40 Q96 56 82 72" fill="none" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/>' : kind === 'guard' ? '<rect x="4" y="44" width="16" height="26" rx="6" fill="#d8dcff" stroke="'+ink+'" stroke-width="3"/>' : '<path d="M30 64 L38 70 L46 64 L54 70 L62 64 L70 70" fill="none" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/>')+
    '<rect x="30" y="82" width="14" height="10" rx="4" fill="'+ink+'"/><rect x="56" y="82" width="14" height="10" rx="4" fill="'+ink+'"/></svg>';
}
const KIND_COLOR = {guard:'#ff9f43', archer:'#b985ff', chaser:'#ff6f8f', slow:'#ffd04d', sleeper:'#38e0ff'};
function batScreen(g, idx){
  batReset(g);
  const def = ARC_BATTLES[idx], rec = batRec();
  const concept = BATTLE_CONCEPT[idx] || 'core.funciones';
  let hintN = 0, replaying = false, editor = null;
  setStat(g, 'Combate '+(idx+1)+'/'+ARC_BATTLES.length); setBar(g, 0);
  g.body.innerHTML = '<div class="arc-bscreen"><div class="arc-btop"><button type="button" class="btn btn-ghost btn-sm" id="batBack">← Combates</button><b class="arc-btitle">'+(idx+1)+'. '+esc(def.title)+'</b><span class="pill">'+esc(def.skill)+'</span></div>'+
    '<p class="arc-story">'+esc(def.story)+'</p>'+
    '<p class="arc-mode tiny">'+(def.mode === 'tick' ? '🔁 Tu código se ejecuta <b>en cada turno</b> (cuenta la primera orden).' : '▶️ Tu código se ejecuta <b>una vez</b>: cada orden es un turno. Usa bucles.')+'</p>'+
    '<div class="arc-stage"><div class="arc-arena" id="batArena" role="img" aria-label="Arena de combate"></div></div>'+
    '<div class="arc-log" id="batLog" role="status" aria-live="polite">Pulsa Luchar para ver el combate.</div>'+
    '<div class="row mg-actions arc-bactions"><button type="button" class="btn btn-primary" id="batRun">⚔️ Luchar</button><button type="button" class="btn" id="batHint">💡 Pista (0/3)</button><button type="button" class="btn btn-ghost" id="batSkip" hidden>⏭ Saltar animación</button></div>'+
    '<div id="batEd" class="arc-ed"></div>'+
    '<div id="batErr" class="arc-err" role="alert" hidden></div>'+
    '<div id="batHints" class="arc-hints" aria-live="polite"></div>'+
    '<details class="arc-api"'+(idx < 1 ? ' open' : '')+'><summary>📖 Órdenes de tu robot</summary><p class="tiny">'+ARC_API.map(a=>'<code>'+esc(a)+'</code>').join(' ')+'</p>'+
    '<p class="tiny dim">atacar() golpea al más cercano; atacar(2) golpea al enemigo número 2 (se cuenta desde 0). Alcance: '+(def.range||1)+(def.range>1?' casillas.':' casilla.')+'</p></details>'+
    '</div>';
  const arena = g.body.querySelector('#batArena'), logEl = g.body.querySelector('#batLog'), errEl = g.body.querySelector('#batErr');
  const runBtn = g.body.querySelector('#batRun'), skipBtn = g.body.querySelector('#batSkip');
  editor = mountEditor(g.body.querySelector('#batEd'), {lang:'js', minLines:7});
  editor.setValue(lastCode[def.id] != null ? lastCode[def.id] : def.starter);
  g.editor = editor;
  g.body.querySelector('#batBack').onclick = ()=>{ lastCode[def.id] = editor.getValue(); batList(g); };
  /* arena */
  const drawArena = (st, evs) => {
    let h = '<div class="arc-cells" style="grid-template-columns:repeat('+def.len+',minmax(0,1fr))">';
    for(let x = 0; x < def.len; x++) h += '<i class="arc-cell"></i>';
    h += '</div>';
    const unit = (x, inner, hp, max, cls, name) => '<div class="arc-unit '+cls+'" style="left:'+(x*100/def.len)+'%;width:'+(100/def.len)+'%"><div class="arc-hpbar" aria-hidden="true"><i style="width:'+(max>0?Math.max(0,hp)/max*100:0)+'%"></i></div><span class="arc-hpnum">'+hp+'</span>'+inner+'<span class="arc-uname">'+esc(name)+'</span></div>';
    h += unit(st.me.x, '<span class="arc-spr">'+mascotSVG(st.me.hp <= 0 ? 'oops' : st.over === 'win' ? 'cheer' : 'happy', 40, true)+'</span>', st.me.hp, def.me.hp, 'arc-me'+(evs && evs.some(e=>e.k==='hurt') ? ' arc-hurt' : ''), 'Tú');
    def.enemies.forEach((c, i)=>{ const e = st.es[i]; if(e.hp <= 0) return; h += unit(e.x, '<span class="arc-spr">'+robotSVG(38, c.kind, KIND_COLOR[c.kind]||'#ff6f8f')+'</span>', e.hp, c.hp, 'arc-foe'+(evs && evs.some(v=>v.k==='hit' && v.who==='e'+i) ? ' arc-hurt' : ''), c.name); });
    if(st.me.pot > 0 || def.potions) h += '<div class="arc-pots" aria-hidden="true">🧪×'+st.me.pot+'</div>';
    arena.innerHTML = h;
  };
  const evLine = (evs, act, t) => {
    const parts = [];
    evs.forEach(e=>{
      if(e.k === 'hit') parts.push('Atacas: −'+e.n+' al enemigo '+(+e.who.slice(1)+1));
      else if(e.k === 'hurt') parts.push('Te golpean: −'+e.n);
      else if(e.k === 'heal') parts.push('Te curas +'+e.n);
      else if(e.k === 'miss') parts.push(act+' sin efecto');
      else if(e.k === 'move') parts.push(act === 'huir' ? 'Retrocedes' : 'Avanzas');
    });
    return 'Turno '+t+' · '+(parts.join(' · ') || (act === 'esperar' ? 'Esperas' : act));
  };
  drawArena(battleStart(def));
  /* pistas */
  g.body.querySelector('#batHint').onclick = e=>{
    if(hintN >= 3){ return; }
    sfx('click'); hintN++;
    g.body.querySelector('#batHints').innerHTML = def.hints.slice(0, hintN).map((h,i)=>'<p class="arc-hint"><b>Pista '+(i+1)+':</b> '+esc(h)+'</p>').join('');
    e.currentTarget.textContent = '💡 Pista ('+hintN+'/3)';
    if(hintN >= 3) e.currentTarget.disabled = true;
  };
  /* ejecución */
  let replayIv = 0;
  g.stopReplay = () => { if(replayIv){ clearInterval(replayIv); if(g.iv === replayIv) g.iv = 0; replayIv = 0; } replaying = false; };
  const finishBattle = (sim) => {
    g.stopReplay();
    const rp = sim.rp, win = rp.win, stars = battleStars(def, rp);
    const r = batRec();
    const prev = +r.stars[def.id] || 0;
    r.tries[def.id] = (+r.tries[def.id]||0) + 1;
    let xp = 0, gems = 0;
    if(win && stars > prev){
      xp = (prev === 0 ? 30 : 0) + 10*(stars - prev);
      if(stars === 3 && prev < 3) gems = 2;
      r.stars[def.id] = stars;
      arcEvidence(g, concept, 2 + (idx > 7 ? 1 : 0));
    } else if(!win && r.tries[def.id] <= 3 && !sim.error) xp = 2;
    lastCode[def.id] = editor.getValue();
    const total = ARC_BATTLES.reduce((s,b)=>s+(+r.stars[b.id]||0), 0);
    const why = rp.over === 'time' ? 'Se acabó el tiempo: tu robot no terminó la pelea en '+def.maxTicks+' turnos.' : rp.over === 'lose' ? 'Tu robot se quedó sin vida en el turno '+rp.ticks+'.' : '';
    const hasNext = idx + 1 < ARC_BATTLES.length;
    arcadeResults(g, {win, score:win ? stars*100 + rp.hpLeft*5 : 0, big:win ? starsTxt(stars)+' '+stars+(stars===1?' estrella':' estrellas') : 'Aún no…', best:total,
      title: win ? (stars >= 3 ? '¡Victoria perfecta! +%XP% XP' : '¡Victoria! +%XP% XP') : '¡Casi! +%XP% XP',
      detail: win ? 'Ganaste en '+rp.ticks+' turnos con '+rp.hpLeft+' de vida'+(stars<3 ? ' (par: '+def.par+' turnos y media vida para ⭐⭐⭐)' : '')+(prev>=stars ? ' · ya tenías '+prev+' ⭐: sin XP extra' : '')+'.' : why+' Usa 💡 Pista y prueba otra vez.',
      xp, gems, learned:[{code:def.skill, why:def.learn}], okText:'',
      againLabel: win ? 'Mejorar mis estrellas' : 'Reintentar',
      again:()=>{ const o = g; batScreen(o, idx); },
      extra: win && hasNext ? {label:'Siguiente combate →', fn:()=>batScreen(g, idx+1)} : {label:'Todos los combates', fn:()=>batList(g)}});
  };
  const startReplay = (sim) => {
    const rp = sim.rp;
    let i = 0;
    replaying = true; skipBtn.hidden = false; runBtn.disabled = true;
    const showErr = () => {
      if(sim.runtimeError){ errEl.hidden = false; errEl.textContent = 'Tu código dio un error: '+sim.runtimeError; }
    };
    showErr();
    const step = () => {
      if(g.dead) return;
      if(i >= rp.acts.length || i + 1 >= rp.states.length){ finishBattle(sim); return; }
      i++;
      const st = rp.states[i], evs = rp.evs[i], act = rp.acts[i-1];
      drawArena(st, evs); logEl.textContent = evLine(evs, act, i);
      setBar(g, i/Math.max(1, rp.acts.length));
      if(act === 'atacar' || /^atacar_/.test(act)) sfx('click');
    };
    const fast = reduced();
    replayIv = g.iv = setInterval(()=>{ if(g.dead || paused(g)) return; step(); if(fast) { /* con movimiento reducido: mismos pasos, sin transición */ } }, fast ? 250 : 420);
    g.skipReplay = ()=>{ while(g.iv && !g.over && i < rp.acts.length && i + 1 < rp.states.length) step(); if(!g.over) finishBattle(sim); };
    skipBtn.onclick = g.skipReplay;
  };
  runBtn.onclick = async () => {
    if(replaying || g.over) return;
    sfx('click');
    errEl.hidden = true; errEl.textContent = '';
    runBtn.disabled = true; logEl.textContent = 'Preparando el combate…';
    const sim = await simulateBattle(def, editor.getValue());
    if(g.dead || g.over) return;
    if(!sim.ok){ errEl.hidden = false; errEl.textContent = sim.error; runBtn.disabled = false; logEl.textContent = 'Corrige el código y vuelve a pulsar Luchar.'; sfx('bad'); return; }
    startReplay(sim);
  };
  g.curBattle = def;
}

/* =====================================================================
   3. BIT RUNNER
   ===================================================================== */
const RUN_GOAL = 500;
function runRunner(g){
  const R = g.r = {m:0, hearts:3, streak:0, bestStreak:0, obst:[], cleared:0, score:0, slow:0, nid:0, cp:0, free:2, bannerMs:0, actMs:0,
    whyMs:0, rf:0, missed:[], last:null, tiers:{}};
  g.body.innerHTML = '<div class="arc-stage"><div class="arc-lane arc-run" id="arcLane" role="img" aria-label="Pista: los obstáculos llegan por la derecha con el comando que los supera">'+
    '<div class="arc-ground" aria-hidden="true"></div><div class="arc-bit" id="arcBit"></div></div><div class="arc-banner" id="arcBanner" role="status" aria-live="polite"></div></div>'+
    '<div class="arc-why" id="arcWhy" role="status" aria-live="polite"></div><div class="arc-msg" id="arcMsg" role="status" aria-live="polite"></div>';
  const lane = g.body.querySelector('#arcLane'), bit = g.body.querySelector('#arcBit'), banner = g.body.querySelector('#arcBanner');
  const whyEl = g.body.querySelector('#arcWhy'), msg = g.body.querySelector('#arcMsg');
  const typer = mountTyper(g, g.body, {label:'Escribe el comando del obstáculo', onSubmit:submit, onInput:onInput});
  let laneW = lane.clientWidth || 320;
  const BITX = 70;
  const setBit = mood => { bit.innerHTML = mascotSVG(mood, 50, true); };
  setBit('happy');
  const say = (t, ms) => { banner.textContent = t; R.bannerMs = ms || 1500; };
  const tierOf = m => m < 100 ? 1 : m < 200 ? 2 : m < 300 ? 3 : 4;
  const speed = () => 5 + Math.min(7, R.streak*0.5);
  const status = () => setStat(g, Math.floor(R.m)+' m · '+'❤️'.repeat(R.hearts)+'🖤'.repeat(3-R.hearts)+(R.streak>=2?' · ×'+R.streak:'')+(R.slow>0?' · 🐢':''));
  const place = o => {
    const f = clampN(o.left/o.total, 0, 1);
    const x = BITX + 18 + Math.max(0, laneW - BITX - 18 - o.w) * f;
    o.el.style.transform = 'translateX('+Math.round(x)+'px)';
  };
  function spawn(){
    const t = tierOf(R.m);
    let c = ARC_OBSTACLES.filter(o=>o.tier === t || (t > 1 && o.tier === t-1 && Math.random() < 0.2));
    if(R.last) c = c.filter(o=>o.id !== R.last);
    const def = pick(c.length ? c : ARC_OBSTACLES);
    R.last = def.id;
    const prev = R.obst[R.obst.length-1];
    let ttl = clampN(8200 - 150*R.streak, 4300, 8200) + 130*Math.max(0, def.show.length - 8);
    if(prev) ttl = Math.max(ttl, prev.left + 1900);
    const el = document.createElement('div');
    el.className = 'arc-ob arc-tier'+def.tier;
    el.innerHTML = '<code class="arc-obcode">'+esc(def.show)+'</code><span class="arc-ico" aria-hidden="true">'+def.icon+'</span>';
    lane.appendChild(el);
    const o = {id:++R.nid, def, left:ttl, total:ttl, el, codeEl:el.querySelector('.arc-obcode'), w:el.offsetWidth || 110, free:2, k:0};
    R.obst.push(o); place(o);
  }
  function onInput(v){
    const typed = String(v).replace(/^\s+/, '');
    R.obst.forEach((o, i)=>{
      const k = (i === 0 && typed) ? commonPrefix(typed, o.def.show) : 0;
      const kk = (typed && k === typed.length) ? k : 0;
      if(kk !== o.k){ o.k = kk; o.codeEl.innerHTML = prefixHTML(o.def.show, kk); }
      o.el.classList.toggle('arc-target', i === 0);
    });
    msg.textContent = '';
    typer.symbols(R.obst.slice(0,2).map(o=>o.def.show));
  }
  const anim = def => {
    if(reduced()) return;
    const s = def.show;
    const cls = /agach/.test(s) ? 'act-duck' : /nadar/.test(s) ? 'act-swim' : /trepar/.test(s) ? 'act-climb' : /correr|esquivar/.test(s) ? 'act-dash' : 'act-jump';
    bit.className = 'arc-bit '+cls; R.actMs = 450;
  };
  const noteMiss = (def, typed) => { if(!R.missed.some(m=>m.code === def.show)) R.missed.push({code:def.show, why:def.why, typed:typed||''}); };
  function submit(v){
    const typed = arcNormTyped(v);
    const o = R.obst[0];
    if(!typed || !o) return;
    if(arcRunnerSame(typed, o.def)){
      clear(o); typer.clear(); typer.focus(); return;
    }
    const near = commonPrefix(arcRunnerNorm(typed), arcRunnerNorm(o.def.show)) >= Math.max(2, arcRunnerNorm(o.def.show).length - 2);
    if(near && o.free > 0){ o.free--; msg.textContent = '✗ '+diffMsg(typed, o.def.show)+' (reintento gratis)'; sfx('bad'); return; }
    stumble(o, typed, false);
    typer.clear();
  }
  function clear(o){
    R.obst.shift(); o.el.classList.add('arc-gone'); const el = o.el; if(reduced()) el.remove(); else { o.gone = 260; R.gone = (R.gone||[]).concat([o]); }
    R.streak++; R.bestStreak = Math.max(R.bestStreak, R.streak); R.cleared++;
    R.score += 10 + R.streak; sfx('ok'); anim(o.def);
    arcEvidence(g, ['','core.funciones','core.operadores','core.condicionales','core.bucles'][o.def.tier], o.def.tier);
    whyEl.innerHTML = '<b>Qué hace</b> <code>'+esc(o.def.show)+'</code> → '+esc(o.def.why); R.whyMs = 6000;
    if(R.streak > 0 && R.streak % 6 === 0){ R.slow = 5000; say('🐢 ¡Tiempo lento! (racha ×'+R.streak+')', 1800); sfx('big'); }
    setBit('cheer'); R.mood = 600;
    onInput(''); status();
  }
  function stumble(o, typed, timeout){
    R.hearts--; R.streak = 0; sfx('bad');
    noteMiss(o.def, typed);
    R.obst.shift(); o.el.remove();
    if(!reduced()){ bit.className = 'arc-bit act-oops'; R.actMs = 500; }
    setBit('oops'); R.mood = 900;
    say(timeout ? '💥 ¡Tropezaste! Te quedan '+R.hearts : '✗ Ese no era: '+ o.def.show, 1600);
    status(); onInput('');
    if(R.hearts <= 0) finishRun(false);
  }
  function finishRun(win){
    if(g.over) return;
    const m = Math.floor(R.m), score = m + R.cleared*5;
    const xp = Math.min(50, Math.floor(m/12) + Math.floor(R.cleared/2) + (win ? 15 : 0));
    arcadeResults(g, {win, score, xp, gems:Math.floor(m/200),
      title: win ? '¡Maratón completada! +%XP% XP' : '¡Casi! +%XP% XP',
      detail:'Llegaste a '+m+' m · '+R.cleared+' obstáculos superados · mejor racha ×'+R.bestStreak,
      learned:R.missed, okText:'¡Todos los comandos bien tecleados!',
      rec:{bestM:v=>Math.max(v||0, m), cleared:v=>(v||0)+R.cleared}});
  }
  const renderEvery = reduced() ? 5 : 1;
  tickLoop(g, dt=>{
    const sc = R.slow > 0 ? 0.5 : 1;
    if(R.slow > 0) R.slow = Math.max(0, R.slow - dt);
    if(R.bannerMs > 0){ R.bannerMs -= dt; if(R.bannerMs <= 0) banner.textContent = ''; }
    if(R.whyMs > 0){ R.whyMs -= dt; if(R.whyMs <= 0) whyEl.innerHTML = ''; }
    if(R.actMs > 0){ R.actMs -= dt; if(R.actMs <= 0) bit.className = 'arc-bit'; }
    if(R.mood > 0){ R.mood -= dt; if(R.mood <= 0) setBit('happy'); }
    if(R.gone){ R.gone.forEach(o=>{ o.gone -= dt; if(o.gone <= 0) o.el.remove(); }); R.gone = R.gone.filter(o=>o.gone > 0); }
    const dts = dt*sc;
    const prevM = R.m;
    R.m += speed()*dts/1000;
    if(Math.floor(R.m/100) > Math.floor(prevM/100) && R.m < RUN_GOAL){
      R.cp++; R.hearts = Math.min(3, R.hearts + 1); R.score += 25;
      say('🏁 Checkpoint '+Math.floor(R.m/100)*100+' m'+' · ❤️ recuperada', 2000); sfx('big');
    }
    if(R.m >= RUN_GOAL){ finishRun(true); return; }
    R.obst.forEach(o=>{ o.left -= dts; });
    if(R.obst.length < 3){ const last = R.obst[R.obst.length-1]; if(!last || last.left/last.total <= 0.5) spawn(); }
    const first = R.obst[0];
    if(first && first.left <= 0) stumble(first, '', true);
    if(!g.over && (++R.rf % renderEvery === 0)){ laneW = lane.clientWidth || laneW; R.obst.forEach(place); status(); setBar(g, R.m/RUN_GOAL); typer.symbols(R.obst.slice(0,2).map(o=>o.def.show)); R.obst.forEach((o,i)=>o.el.classList.toggle('arc-target', i===0)); }
  });
  status(); spawn(); onInput(''); typer.focus();
  g.run = R;
}

/* ---------- Kit compartido para los juegos del Arcade 2 (53-arcade2.js) ---------- */
window.ARC_KIT = {
  register(id, def){ ARC[id] = def; },
  readyIds: () => Object.keys(ARC).filter(isReady),
  def: id => ARC[id],
  ready: () => Object.keys(ARC).filter(isReady).map(id => ({id, name:ARC[id].name, icon:ARC[id].icon})),
  mountTyper, arcEvidence, arcGrantXP, arcadeResults, arcState, arcLevel, setStat, setBar, tickLoop, stopLoop, paused, setPause, askQuit,
  clampN, reduced, rnd, pick, commonPrefix, prefixHTML, diffMsg, learnedHTML
};

/* ---------- Insignias del arcade ---------- */
(function(){
  const rec = (s, k) => (s.log && s.log.mini && s.log.mini[k]) || {};
  const nb = s => { const st = rec(s,'batalla').stars || {}; return Object.keys(st).filter(k=>st[k] >= 1).length; };
  [
   ['rush25','⌨️','Mecanógrafo','Destruye 25 bichos en Comando Rush.',s=>(rec(s,'comandorush').kills||0)>=25],
   ['rushboss','👹','Cazajefes de comandos','Derrota al jefe de Comando Rush.',s=>(rec(s,'comandorush').bossWins||0)>=1],
   ['combo15','🔥','Combo ×15','Encadena 15 comandos seguidos sin fallar.',s=>(rec(s,'comandorush').maxCombo||0)>=15],
   ['bots3','🤖','Programador de robots','Gana 3 batallas de bots.',s=>nb(s)>=3],
   ['bots12','🏆','Campeón de bots','Gana las 12 batallas de bots.',s=>nb(s)>=12],
   ['run300','🏃','Corredor de código','Llega a 300 m en Bit Runner.',s=>(rec(s,'bitrunner').bestM||0)>=300],
   ['arcade3','🕹️','Arcade completo','Juega una partida de cada juego del Arcade.',s=>['comandorush','batalla','bitrunner'].every(k=>(rec(s,k).plays||0)>=1)]
  ].forEach(a=>BADGES.push({id:a[0],emoji:a[1],icon:a[1],name:a[2],desc:a[3],check:a[4]}));
})();
})();
