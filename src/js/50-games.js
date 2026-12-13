/* Minijuegos: bugblitz, syntaxsprint, towers. Overlay propio, independiente del runner/runSession. */
(function(){
const MINI_MIN = 8;
const MINI = {
  bugblitz:    {icon:'🐛', name:'Bug Blitz',     desc:'60 s para cazar bugs. +3 s por acierto y combo ×2 a la 3.ª seguida.', type:'bug'},
  syntaxsprint:{icon:'⚡', name:'Syntax Sprint', desc:'10 huecos seguidos. La barra se acorta con tu racha.',               type:'fill'},
  towers:      {icon:'🗼', name:'Towers',        desc:'Cada oleada es un hueco: acierta y la torre dispara. 3 enemigos que lleguen = fin.', type:'fill'}
};
const norm = s => String(s).replace(/\s+/g,'').toLowerCase();
const reduced = () => { try { if(state.settings && state.settings.motion) return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };

function simpleFill(a){
  return a && a.type==='fill' && typeof a.template==='string' && a.template.indexOf('___')>=0 &&
    !(a.tests && a.tests.length) && a.blanks && a.blanks[0] && Array.isArray(a.blanks[0].accept) && a.blanks[0].accept.length>0;
}
function miniPool(id, track){
  const def = MINI[id]; if(!def) return [];
  return Object.keys(ACTIVITIES).map(k=>ACTIVITIES[k]).filter(a=>{
    if(!a || a.type!==def.type) return false;
    if(track && a.track!==track) return false;
    if(def.type==='fill') return simpleFill(a);
    return Array.isArray(a.lines) && Array.isArray(a.fixes) && typeof a.bugLine==='number' && typeof a.correctFix==='number';
  });
}
function miniReady(id, track){ return miniPool(id, track).length >= MINI_MIN; }

/* ---- tarjetas en la pestaña Jugar ---- */
function renderMiniCards(){
  const box = document.getElementById('miniList'); if(!box) return;
  box.innerHTML = '';
  Object.keys(MINI).forEach(id=>{
    const d = MINI[id], ok = miniReady(id);
    const rec = state.log && state.log.mini && state.log.mini[id];
    const b = document.createElement('button');
    b.type='button'; b.className='mission mg-card'+(ok?'':' mg-locked'); b.dataset.game=id; b.disabled=!ok;
    b.innerHTML = '<span class="m-ic">'+d.icon+'</span><span class="m-body"><span class="m-title">'+esc(d.name)+'</span>'+
      '<span class="m-desc">'+esc(ok ? d.desc : 'Aún no hay suficiente contenido')+'</span></span>'+
      '<span class="m-reward">'+(ok&&rec?'🏆 '+esc(rec.best):'')+'</span><span class="m-go">'+(ok?'→':'🔒')+'</span>';
    b.onclick = ()=>{ sfx('click'); startMiniGame(id); };
    box.appendChild(b);
  });
}
window.renderMiniCards = renderMiniCards;

/* ---- ciclo de vida ---- */
window.miniGame = null;
function mgLater(fn, ms){
  const g = miniGame; if(!g) return 0;
  const t = setTimeout(()=>{ g.timeouts.delete(t); fn(); }, ms); g.timeouts.add(t); return t;
}
function closeMini(){
  const g = miniGame; miniGame = null;
  if(g){
    if(g.iv) clearInterval(g.iv);
    g.timeouts.forEach(t=>clearTimeout(t));
    g.timeouts.clear();
    g.dead = true;
    if(g.opts && typeof g.opts.onClose==='function'){ const cb = g.opts.onClose; g.opts.onClose = null; setTimeout(()=>{ if(!window.miniGame) try{ cb(); }catch(e){ console.warn(e); } else g.opts.onClose = cb; }, 0); }   // 'Otra vez' abre otra partida: el aviso espera a la última
    document.removeEventListener('keydown', g.onKey, true);
    if(g.prevFocus && g.prevFocus.focus){ try{ g.prevFocus.focus(); }catch(e){} }
  }
  const o = document.getElementById('miniGame'); if(o) o.remove();
  if(typeof currentView!=='undefined' && currentView==='play' && typeof renderPlay==='function') renderPlay();
}
window.closeMiniGame = closeMini;
function fillHTML(a){
  const parts = a.template.split('___');
  let h = '';
  for(let i=0;i<parts.length;i++){
    h += esc(parts[i]);
    if(i===0 && parts.length>1) h += '<input class="mg-in" type="text" aria-label="Hueco" autocomplete="off" autocapitalize="off" spellcheck="false" size="8">';
    else if(i<parts.length-1){ const b=a.blanks[i]; h += '<code class="mg-fixed">'+esc(b&&b.accept&&b.accept[0]!=null?b.accept[0]:'?')+'</code>'; }
  }
  return h;
}
const fillOK = (a, v) => a.blanks[0].accept.some(x=>norm(x)===norm(v));

window.startMiniGame = function(id, opts){
  opts = opts||{};
  const def = MINI[id];
  if(!def){ toast('Minijuego desconocido','bad'); return; }
  if(!miniReady(id, opts.track)){ toast('Aún no hay suficiente contenido','info'); return; }
  if(miniGame) closeMini();
  const o = document.createElement('div');
  o.id='miniGame'; o.className='mg-overlay'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label', def.name);
  o.innerHTML = '<div class="mg-sheet"><div class="mg-head"><b class="mg-title">'+def.icon+' '+esc(def.name)+'</b>'+
    '<span class="mg-stat" id="mgStat" aria-live="polite"></span>'+
    '<button type="button" class="btn btn-ghost mg-quit" id="mgQuit" aria-label="Salir del minijuego">✕</button></div>'+
    '<div class="mg-bar" aria-hidden="true"><i id="mgBar"></i></div><div id="mgBody" class="mg-body"></div></div>';
  document.body.appendChild(o);
  const g = miniGame = {id, opts, def, timeouts:new Set(), iv:0, dead:false, o, prevFocus:document.activeElement,
    pool:shuffle(miniPool(id, opts.track)), idx:0, cur:null, correct:0, total:0, score:0, streak:0, best:0};
  g.onKey = e=>{ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); closeMini(); } };
  document.addEventListener('keydown', g.onKey, true);
  o.querySelector('#mgQuit').onclick = closeMini;
  g.body = o.querySelector('#mgBody'); g.stat = o.querySelector('#mgStat'); g.bar = o.querySelector('#mgBar');
  const launch = ()=>({bugblitz:runBugBlitz, syntaxsprint:runSprint, towers:runTowers})[id](g);
  if(typeof uxMiniHelp==='function') uxMiniHelp(o, id, launch); else launch();
};

function setBar(g, frac){ g.bar.style.width = Math.max(0, Math.min(1, frac))*100+'%'; }
function tickEvery(g, fn){ g.iv = setInterval(()=>{ if(!g.dead && !g.paused) fn(); }, 100); }

/* ---- resultados ---- */
/* Aprendizaje de la partida: cada reto fallado con su explicación (no frena el juego: se lee al final). */
const shortWhy = a => { const e = explanationFor(a); const m = cqSplitText(e); return cqPlain(m.short); };
function noteMiss(g, a, picked){
  if(!a) return;
  (g.missed || (g.missed = [])).some(x=>x.a===a) || g.missed.push({a, ans:cqAnswerLine(a)});
  cqRecordMistake(a, picked);
}
function learnedHTML(g){
  const ms = (g.missed || []).slice(0, 6);
  if(!ms.length) return '';
  return '<div class="mg-learned" id="mgLearned"><h4>📚 Lo que aprendiste</h4><ul>'+ms.map(m=>'<li>'+(m.ans?'<b>'+esc(m.ans)+'</b>: ':'')+cqFmt(explanationFor(m.a))+'</li>').join('')+'</ul></div>';
}
function finish(g, o){
  if(g.dead) return;
  if(g.iv){ clearInterval(g.iv); g.iv=0; }
  g.timeouts.forEach(t=>clearTimeout(t)); g.timeouts.clear();
  const xp = Math.max(0, Math.floor(o.xp||0)), gems = Math.max(0, Math.floor(o.gems||0));
  const score = Math.max(0, Math.floor(o.score||0));
  if(!state.log || typeof state.log!=='object') state.log = {};
  if(!state.log.mini || typeof state.log.mini!=='object') state.log.mini = {};
  const rec = state.log.mini[g.id] = Object.assign({best:0, plays:0}, state.log.mini[g.id]);
  const isRecord = score > rec.best;
  if(isRecord) rec.best = score;
  rec.plays++;
  if(xp>0) addXP(xp);
  if(gems>0 && typeof addGems==='function') addGems(gems);
  save();
  if(isRecord) sfx('level');
  setBar(g, 0); g.stat.textContent = '';
  g.body.innerHTML = '<div id="mgResults" class="mg-results" tabindex="-1"><h3>'+esc(o.title||'Fin de la partida')+'</h3>'+
    '<p class="mg-big">'+score+' puntos</p>'+
    (isRecord?'<p class="pill ok">🏆 ¡Nuevo récord!</p>':'<p class="dim">Récord: '+rec.best+'</p>')+
    '<p>'+esc(o.detail||'')+'</p><p><b>+'+xp+' XP</b>'+(gems?' · +'+gems+' 💎':'')+'</p>'+learnedHTML(g)+
    '<div class="row mg-actions"><button type="button" class="btn btn-primary" id="mgAgain">Jugar otra vez</button>'+
    '<button type="button" class="btn" id="mgBack">Volver</button></div></div>';
  g.body.querySelector('#mgAgain').onclick = ()=>{ const id=g.id, op=g.opts; closeMini(); startMiniGame(id, op); };
  g.body.querySelector('#mgBack').onclick = closeMini;
  g.body.querySelector('#mgAgain').focus();
  if(typeof hfAfter==='function') hfAfter('game');
}
const rewards = (correct, bonus) => ({xp: correct*10 + (bonus||0), gems: Math.floor(correct/5)});

function nextAct(g){
  if(g.idx >= g.pool.length) return null;
  return (g.cur = g.pool[g.idx++]);
}

/* ---- bugblitz ---- */
function runBugBlitz(g){
  g.left = 60000; g.maxLeft = 60000;
  const status = () => { g.stat.textContent = '⏱ '+Math.ceil(g.left/1000)+' s · ×'+(g.streak>=3?2:1)+' · '+g.score+' pts'; setBar(g, g.left/g.maxLeft); };
  const end = () => finish(g, Object.assign({score:g.score, title:g.left<=0?'¡Se acabó el tiempo!':'¡Sin más bugs!',
    detail:g.correct+' bugs arreglados'}, rewards(g.correct, 0)));
  const round = () => {
    const a = nextAct(g); if(!a){ end(); return; }
    const lines = a.lines.map((l,i)=>'<button type="button" class="mg-line" data-i="'+i+'"><span class="mg-n">'+(i+1)+'</span><span>'+esc(l)+'</span></button>').join('');
    g.body.innerHTML = '<p class="mg-goal">'+esc(a.goal||'Toca la línea con el error')+'</p><div class="mg-code" role="group" aria-label="Código">'+lines+'</div>'+
      '<div id="mgFixes" class="mg-fixes"></div><div id="mgMsg" class="mg-msg" role="status" aria-live="polite">'+(g.msg?esc(g.msg):'')+'</div>';
    g.msg = '';
    const fixes = g.body.querySelector('#mgFixes'), msg = g.body.querySelector('#mgMsg');
    let stage = 'line';
    g.body.querySelector('.mg-code').onclick = e=>{
      const b = e.target.closest('.mg-line'); if(!b || stage!=='line') return;
      if(+b.dataset.i !== a.bugLine){
        g.streak = 0; g.left -= 2000; b.classList.add('bad'); b.disabled = true; msg.textContent = '✗ Esa línea está bien (−2 s)'; status(); noteMiss(g, a, a.lines[+b.dataset.i]);
        if(g.left<=0) end();
        return;
      }
      stage = 'fix'; b.classList.add('sel');
      g.body.querySelectorAll('.mg-line').forEach(x=>{ x.disabled=true; });
      const order = shuffle(a.fixes.map((f,k)=>k));
      fixes.innerHTML = order.map(k=>'<button type="button" class="btn mg-fix" data-k="'+k+'">'+esc(a.fixes[k])+'</button>').join('');
      fixes.querySelector('.mg-fix').focus();
    };
    fixes.onclick = e=>{
      const b = e.target.closest('.mg-fix'); if(!b || stage!=='fix') return;
      stage = 'done';
      if(+b.dataset.k === a.correctFix){
        g.score += 10 * (g.streak>=3?2:1); g.streak++; g.correct++; g.total++; g.left += 3000; g.maxLeft = Math.max(g.maxLeft, g.left);
        g.msg = '✓ ¡Bug arreglado! +3 s · '+shortWhy(a); sfx('ok');
      } else { g.streak = 0; g.total++; g.msg = '✗ Esa corrección no era. Era: '+a.fixes[a.correctFix]+' · '+shortWhy(a); sfx('bad'); noteMiss(g, a, a.fixes[+b.dataset.k]); }
      status(); round();
    };
    const first = g.body.querySelector('.mg-line'); if(first) first.focus();
  };
  status(); round();
  tickEvery(g, ()=>{ g.left -= 100; status(); if(g.left<=0) end(); });
}

/* ---- syntaxsprint ---- */
function runSprint(g){
  const N = Math.min(10, g.pool.length);
  let t = 0, tmax = 0, n = 0, maxStreak = 0;
  const limit = () => Math.max(5000, 12000 - 1000*g.streak);
  const status = () => { g.stat.textContent = (n)+'/'+N+' · racha '+g.streak+' · '+g.score+' pts'; };
  const end = () => finish(g, Object.assign({score:g.score, title:'¡Sprint terminado!', detail:g.correct+' de '+N+' correctos · mejor racha '+maxStreak}, rewards(g.correct, maxStreak>=5?10:0)));
  const answer = (v, timeout) => {
    const a = g.cur, ok = !timeout && fillOK(a, v);
    n++;
    if(ok){ g.score += 10 + Math.min(g.streak,5)*2; g.streak++; g.correct++; maxStreak = Math.max(maxStreak, g.streak); sfx('ok'); g.msg = '✓ Correcto · '+shortWhy(a); }
    else { g.streak = 0; sfx('bad'); g.msg = (timeout?'⏱ Se acabó el tiempo':'✗ No era')+': '+a.blanks[0].accept[0]+' · '+shortWhy(a); noteMiss(g, a, timeout?'':v); }
    round();
  };
  const round = () => {
    if(n>=N || !nextAct(g)){ end(); return; }
    const a = g.cur;
    g.body.innerHTML = '<p class="mg-goal">'+esc(a.goal||'Completa el hueco')+'</p><pre class="mg-fill">'+fillHTML(a)+'</pre>'+
      '<div class="row mg-actions"><button type="button" class="btn btn-primary" id="mgCheck">Comprobar</button></div>'+
      '<div class="mg-msg" role="status" aria-live="polite">'+esc(g.msg||'')+'</div>';
    g.msg = '';
    const inp = g.body.querySelector('.mg-in');
    const submit = () => answer(inp.value, false);
    g.body.querySelector('#mgCheck').onclick = submit;
    inp.addEventListener('keydown', e=>{ if(e.key==='Enter') submit(); });
    inp.focus();
    tmax = t = limit(); status(); setBar(g, 1);
  };
  round();
  tickEvery(g, ()=>{ t -= 100; setBar(g, t/tmax); if(t<=0) answer('', true); });
}

/* ---- towers ----
   Reglas: la base tiene 3 corazones. Cada oleada es un hueco; acierto = la torre dispara y el enemigo cae;
   fallo = el enemigo llega a la base (-1 corazón). Con 3 enemigos que lleguen termina la partida.
   Si se superan todas las oleadas (máx. 12) con la base en pie, victoria con bonus. */
function runTowers(g){
  const MAXF = 3, N = Math.min(12, g.pool.length);
  let fails = 0, wave = 0, last = '';
  const status = () => { g.stat.textContent = 'Oleada '+Math.min(wave,N)+'/'+N+' · '+'❤️'.repeat(MAXF-fails)+'🖤'.repeat(fails); setBar(g, (MAXF-fails)/MAXF); };
  const end = (win) => finish(g, Object.assign({score:g.score, title:win?'¡Base a salvo!':'¡La base cayó!', detail:g.correct+' enemigos derribados'}, rewards(g.correct, win?20:0)));
  const round = () => {
    if(fails>=MAXF){ end(false); return; }
    if(wave>=N || !nextAct(g)){ end(true); return; }
    wave++;
    const a = g.cur, anim = reduced() ? '' : ' mg-anim';
    const face = last==='hit' ? '💥' : last==='miss' ? '💀' : '👾';
    g.body.innerHTML = '<div class="mg-lane" aria-hidden="true"><span class="mg-tower">🗼</span><span class="mg-enemy'+(last&&anim?anim+' mg-'+last:'')+'">'+face+'</span><span class="mg-base">🏰</span></div>'+
      '<p class="mg-goal">'+esc(a.goal||'Completa el hueco para disparar')+'</p><pre class="mg-fill">'+fillHTML(a)+'</pre>'+
      '<div class="row mg-actions"><button type="button" class="btn btn-primary" id="mgCheck">Disparar</button></div>'+
      '<div class="mg-msg" role="status" aria-live="polite">'+esc(g.msg||'')+'</div>';
    g.msg = '';
    const inp = g.body.querySelector('.mg-in');
    const submit = () => {
      if(fillOK(a, inp.value)){ g.score += 15; g.correct++; last='hit'; g.msg='💥 ¡La torre acierta! '+shortWhy(a); sfx('ok'); }
      else { fails++; last='miss'; g.msg='✗ El enemigo llegó a la base. Era: '+a.blanks[0].accept[0]+' · '+shortWhy(a); sfx('bad'); noteMiss(g, a, inp.value); }
      status(); round();
    };
    g.body.querySelector('#mgCheck').onclick = submit;
    inp.addEventListener('keydown', e=>{ if(e.key==='Enter') submit(); });
    inp.focus(); status();
  };
  round();
}
})();
