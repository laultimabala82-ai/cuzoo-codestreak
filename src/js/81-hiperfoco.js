/* ============================================================
   MODO HIPERFOCO (opt-in): encadena retos y juegos del arcade sin menús, meta pequeña con anillo,
   avisos solo en las pausas naturales, libreta de pensamientos y compañero (fantasma del escuadrón).
   Reutiliza: runSession/startLevel/nextLevel, arcade (ARC_KIT.ready), squadState, openSheet, mascotSay.
   ============================================================ */
const HF_INTERESTS = [
  {id:'juegos',   icon:'🎮', name:'Videojuegos',    color:'#b985ff', next:'Siguiente nivel',   lines:['¡Combo! Subes de nivel.','Misión superada, jugador.','Otro nivel desbloqueado.']},
  {id:'espacio',  icon:'🚀', name:'Espacio',        color:'#38e0ff', next:'Siguiente órbita',  lines:['Órbita alcanzada.','Despegue perfecto.','Otra estrella en tu mapa.']},
  {id:'musica',   icon:'🎵', name:'Música',         color:'#ff6f8f', next:'Siguiente pista',   lines:['¡Qué ritmo!','Esa nota sonó perfecta.','Sigue la melodía.']},
  {id:'deportes', icon:'⚽', name:'Deportes',       color:'#a6f23a', next:'Siguiente jugada',  lines:['¡Gol!','Buena jugada.','Calentando para la siguiente.']},
  {id:'animales', icon:'🐾', name:'Animales',       color:'#ff9f43', next:'Siguiente huella',  lines:['Rastro seguido con éxito.','¡Qué manada tan lista!','Otra huella más.']},
  {id:'cocina',   icon:'🍳', name:'Cocina',         color:'#ffd04d', next:'Siguiente receta',  lines:['En su punto.','Receta clavada.','Huele a éxito.']},
  {id:'hacker',   icon:'💻', name:'Terminal hacker', color:'#2ee6a8', next:'Siguiente nodo',    lines:['Acceso concedido.','Nodo comprometido.','> exit 0 ✓']}
];
const HF_GOALS = [{n:3,min:10},{n:2,min:5},{n:4,min:15},{n:1,min:3}];   // metas pequeñas; tocar el anillo rota y reinicia
const HF_WIND_MS = 90*60000, HF_AUTO = 3;
const hfS = {start:0, gStart:0, done:0, q:0, gi:0, nx:null, cd:0, cdTimer:0, windAt:0, iv:0, paused:null, noteTimer:0};

function hiperState(){
  let h = state.hiper; if(!isObj(h)) h = state.hiper = {};
  h.on = h.on === true;
  if(!HF_INTERESTS.some(i=>i.id===h.interest)) h.interest = null;
  h.notes = (Array.isArray(h.notes)?h.notes:[]).filter(n=>n && typeof n.t==='string' && n.t.trim()).slice(-50).map(n=>({t:n.t.slice(0,200), at:numOr(n.at)}));
  const g = isObj(h.goal) ? h.goal : {};
  h.goal = HF_GOALS.find(x=>x.n===g.n && x.min===g.min) || HF_GOALS[0];
  return h;
}
const hfOn = () => hiperState().on;
const hfInt = () => HF_INTERESTS.find(i=>i.id===hiperState().interest) || null;
/* Ocupado = en pleno reto (runner o minijuego sin pantalla de resultados). Pausa natural = lo contrario. */
function hfBusy(){
  const ov = document.getElementById('overlay');
  if(ov && ov.classList.contains('runner')) return true;
  return !!(window.miniGame && !window.miniGame.dead && !document.getElementById('mgResults'));
}
/* Compuerta de avisos (descanso, burnout, hábito): null = no aplica; 'wait' = reintentar luego; 'soft' = aviso no modal mostrado. */
window.hfGate = function(kind){
  if(!hfOn()) return null;
  if(hfBusy()) return 'wait';
  hfNote(kind==='habit' ? '⏰ Es la hora de tu bloque de hábito, cuando quieras.' : '🌿 Buen momento para estirarte y beber agua. Sin prisa.');
  return 'soft';
};

const hfEl = id => document.getElementById(id);
function hfDock(){
  let d = hfEl('hfDock');
  if(!d){
    d = document.createElement('div'); d.id = 'hfDock'; d.className = 'hf-dock';
    d.innerHTML = '<div id="hfNotes" class="hf-stack" aria-live="polite"></div><div id="hfChain"></div><div id="hfParkBox"></div>'+
      '<div class="hf-hud"><button type="button" id="hfRing" class="hf-ring"></button><button type="button" id="hfPark" class="hf-park" aria-expanded="false"></button></div>';
    document.body.appendChild(d);
    hfEl('hfRing').onclick = ()=>{ const h = hiperState(), i = HF_GOALS.findIndex(x=>x===h.goal); h.goal = HF_GOALS[(i+1)%HF_GOALS.length]; hfResetGoal(); save(); hfRing(); };
    hfEl('hfPark').onclick = ()=>hfParkToggle();
  }
  return d;
}
function hfNote(text, btns){
  hfDock(); const box = hfEl('hfNotes'); clearTimeout(hfS.noteTimer);
  box.innerHTML = '';
  const n = document.createElement('div'); n.className = 'hf-note';
  n.appendChild(Object.assign(document.createElement('span'), {textContent:text}));
  (btns || [['Vale', null]]).forEach(([label, fn])=>{
    const b = Object.assign(document.createElement('button'), {type:'button', className:'btn btn-sm', textContent:label});
    b.onclick = ()=>{ n.remove(); if(fn) fn(); };
    n.appendChild(b);
  });
  box.appendChild(n);
  if(!btns) hfS.noteTimer = setTimeout(()=>n.remove(), 12000);
}
function hfResetGoal(){ hfS.done = 0; hfS.gStart = Date.now(); }
function hfRing(){
  const b = hfEl('hfRing'); if(!b) return;
  const g = hiperState().goal, left = Math.max(0, Math.ceil((g.min*60000 - (Date.now()-hfS.gStart))/60000));
  const frac = Math.min(1, hfS.done/g.n), C = 94.2;
  b.setAttribute('aria-label', 'Meta: '+g.n+' retos en '+g.min+' min. Llevas '+hfS.done+'. Quedan '+left+' min. Pulsa para cambiar la meta.');
  b.innerHTML = '<svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true"><circle cx="18" cy="18" r="15" class="hf-r-bg"/><circle cx="18" cy="18" r="15" class="hf-r-fg" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-frac)).toFixed(1)+'" transform="rotate(-90 18 18)"/></svg>'+
    '<span class="hf-r-txt" aria-hidden="true">'+hfS.done+'/'+g.n+'<small>'+left+' min</small></span>';
}
function hfParkRender(){
  const b = hfEl('hfPark'); if(!b) return;
  const n = hiperState().notes.length;
  b.setAttribute('aria-label', 'Libreta de pensamientos: anotar una idea ('+n+' guardadas)');
  b.innerHTML = '<span aria-hidden="true">📝</span>'+(n?'<i class="hf-badge" aria-hidden="true">'+n+'</i>':'');
}
function hfParkToggle(force){
  const box = hfEl('hfParkBox'), open = force==null ? !box.firstChild : force;
  if(!open){
    box.innerHTML = ''; hfEl('hfPark').setAttribute('aria-expanded','false');
    const g = hfS.paused; hfS.paused = null; if(g && !g.dead && window.ARC_KIT) ARC_KIT.setPause(g, false);
    try{ (hfS.prevFocus||hfEl('hfPark')).focus(); }catch(e){} hfS.prevFocus = null;
    return;
  }
  hfS.prevFocus = document.activeElement;
  const g = window.miniGame; if(g && g.arc && !g.over && !g.userPause && window.ARC_KIT){ ARC_KIT.setPause(g, true); hfS.paused = g; }
  hfEl('hfPark').setAttribute('aria-expanded','true');
  box.innerHTML = '<form class="hf-park-form" role="group" aria-label="Libreta de pensamientos"><label class="sr-only" for="hfParkIn">Anota la idea y vuelve al reto</label>'+
    '<input id="hfParkIn" maxlength="200" autocomplete="off" placeholder="Anota la idea y sigue (Enter)"><button class="btn btn-primary btn-sm" type="submit">Guardar</button></form>';
  const f = box.firstChild, inp = hfEl('hfParkIn');
  f.onsubmit = e=>{ e.preventDefault(); const t = inp.value.trim(); if(t){ hiperState().notes.push({t:t.slice(0,200), at:Date.now()}); hiperState().notes = hiperState().notes.slice(-50); save(); hfParkRender(); toast('📝 Anotado. Sigue a lo tuyo.','info',1200); } hfParkToggle(false); };
  f.onkeydown = e=>{ if(e.key==='Escape'){ e.stopPropagation(); e.preventDefault(); hfParkToggle(false); } };
  inp.focus();
}
function hfSummary(){
  const h = hiperState(), mins = Math.round((Date.now()-hfS.start)/60000);
  const items = h.notes.map((n,i)=>'<li>'+esc(n.t)+' <button type="button" class="btn btn-ghost btn-sm" data-hfdel="'+i+'" aria-label="Quitar: '+esc(n.t)+'">✕</button></li>').join('');
  openSheet('<h3 id="sheetTitle">📝 Tu libreta de pensamientos</h3>'+(hfS.start?'<p class="tiny dim">Sesión: '+mins+' min · '+hfS.done+' retos en la meta actual.</p>':'')+
    (items ? '<ul class="hf-notes-list">'+items+'</ul>' : '<p class="dim">Está vacía: las ideas que te distraigan se guardan aquí.</p>')+
    '<div class="row-actions"><button class="btn btn-primary" id="hfClose" data-autofocus>Seguir</button>'+(h.on?'<button class="btn" id="hfOff">Terminar Hiperfoco</button>':'')+'</div>');
  $('#sheet').querySelectorAll('[data-hfdel]').forEach(b=>b.onclick=()=>{ h.notes.splice(+b.dataset.hfdel,1); save(); hfParkRender(); hfSummary(); });
  hfEl('hfClose').onclick = closeSheet;
  if(hfEl('hfOff')) hfEl('hfOff').onclick = ()=>{ closeSheet(); hfSet(false); };
}
function hfBuddy(){
  try{ const gh = (squadState().ghosts||[]).find(x=>squadGhostAge(x)<=7); if(gh) return '👻 '+gh.name+' practica contigo'; }catch(e){}
  return '🤖 Bit practica contigo';
}
/* Siguiente elemento: nunca más de 2 preguntas/misiones seguidas; entre medias, un juego del arcade. */
function hfPick(){
  const games = window.ARC_KIT && ARC_KIT.ready ? ARC_KIT.ready() : [];
  const lv = hfS.q < 2 ? nextLevel() : null;
  if(lv) return {kind:'mission', id:lv.level.id, label:lv.level.title};
  if(games.length){ const g = games[hfS.gi++ % games.length]; return {kind:'game', id:g.id, label:g.icon+' '+g.name}; }
  const l2 = nextLevel(); return l2 ? {kind:'mission', id:l2.level.id, label:l2.level.title} : null;
}
function hfChainClear(){ clearInterval(hfS.cdTimer); hfS.cdTimer = 0; hfS.cd = 0; const c = hfEl('hfChain'); if(c) c.innerHTML = ''; }
function hfChainShow(msg, auto){
  hfDock(); hfChainClear(); const nx = hfS.nx, it = hfInt(), c = hfEl('hfChain');
  if(!nx){ c.innerHTML = '<div class="hf-chain" role="region" aria-label="Hiperfoco">'+esc(msg)+'</div>'; return; }
  c.innerHTML = '<div class="hf-chain" role="region" aria-label="Hiperfoco: siguiente"><p class="hf-msg">'+esc(msg)+' <span class="dim">'+esc(hfBuddy())+'</span></p>'+
    '<div class="row"><button type="button" class="btn btn-primary" id="hfNext" data-autofocus>'+esc(it?it.next:'Siguiente')+': '+esc(nx.label)+(auto?' <span id="hfCd" aria-hidden="true">· '+HF_AUTO+'</span>':'')+'</button>'+
    (auto?'<button type="button" class="btn btn-ghost btn-sm" id="hfStay">Cancelar</button>':'')+'<button type="button" class="btn btn-ghost btn-sm" id="hfEnd" aria-label="Ver la libreta y terminar">Fin</button></div></div>';
  hfEl('hfNext').onclick = ()=>hfGo();
  hfEl('hfEnd').onclick = ()=>{ hfChainClear(); hfSummary(); };
  const stay = ()=>{ clearInterval(hfS.cdTimer); hfS.cdTimer = 0; const s = hfEl('hfStay'); if(s) s.remove(); const cd = hfEl('hfCd'); if(cd) cd.remove(); };
  if(auto){
    hfEl('hfStay').onclick = stay;
    c.onkeydown = e=>{ if(e.key==='Escape') stay(); };
    hfS.cd = HF_AUTO;
    hfS.cdTimer = setInterval(()=>{ hfS.cd--; if(hfS.cd<=0){ hfGo(); return; } const cd = hfEl('hfCd'); if(cd) cd.textContent = '· '+hfS.cd; }, 1000);
  }
  try{ hfEl('hfNext').focus(); }catch(e){}
}
function hfGo(){
  const nx = hfS.nx; hfChainClear(); hfS.nx = null; if(!nx) return;
  if(hfEl('overlay').classList.contains('on')) closeSheet();
  if(window.miniGame) window.closeMiniGame();
  if(nx.kind==='mission') startLevel(nx.id);
  else if(nx.kind==='game') startMiniGame(nx.id);
  else if(nx.kind==='warm'){
    const q = ALL_QUESTIONS.find(x=>x.track==='core') || ALL_QUESTIONS[0];
    if(q) runSession([{type:'q', q:shuffleOpts(q)}], {title:'Calentamiento'});
  }
}
/* Llamado al terminar un reto o juego (pantalla de resultados = pausa natural). */
window.hfAfter = function(kind){
  if(!hfOn()) return;
  const g = hiperState().goal, it = hfInt();
  if(Date.now()-hfS.gStart > g.min*60000) hfResetGoal();   // meta caducada: se reinicia sin culpa
  hfS.done++; hfS.q = kind==='game' ? 0 : hfS.q+1;
  const hit = hfS.done >= g.n;
  if(hit){ hfResetGoal(); sfx('win'); }
  hfRing();
  if(it && typeof mascotSay==='function') mascotSay('cheer', it.lines[state.levelsDone % it.lines.length], 2000);
  hfS.nx = hfPick();
  hfChainShow(hit ? '🎯 ¡Meta cumplida! Nueva meta lista.' : '¡Hecho!', !!hfS.nx);
};
function hfTick(){
  if(!hfOn()) return;
  hfRing();
  if(hfS.windAt && Date.now() >= hfS.windAt && !hfBusy() && !hfEl('hfChain').firstChild){
    hfS.windAt = Date.now()+30*60000;
    hfNote('🌙 Llevas unos 90 min. Buen momento para ir cerrando.', [['Seguir', null], ['Ver libreta', hfSummary]]);
  }
}
function hfApply(){
  const h = hiperState(), it = hfInt(), root = document.documentElement;
  if(h.on){ root.setAttribute('data-hf','on'); if(it) root.style.setProperty('--hf-accent', it.color); else root.style.removeProperty('--hf-accent'); }
  else { root.removeAttribute('data-hf'); root.style.removeProperty('--hf-accent'); }
  const d = hfDock(); d.hidden = !h.on;
  hfParkRender(); hfRing();
}
function hfSync(){
  const h = hiperState(), sw = hfEl('swHiper'); if(!sw) return;
  sw.setAttribute('aria-checked', String(h.on)); const b = hfEl('btnHiper'); b.setAttribute('aria-pressed', String(h.on)); b.classList.toggle('hf-on', h.on);
  const it = hfInt(); hfEl('btnHfInterest').textContent = '🎯 Interés: '+(it ? it.icon+' '+it.name : 'elegir');
  hfEl('btnHfNotes').textContent = '📝 Libreta ('+h.notes.length+')';
  hfApply();
}
/* Activa/desactiva. Al activar: sesión nueva y calentamiento de 1 reto fácil (al arrancar con el modo ya activo solo se ofrece). */
function hfSet(on, fresh){
  const h = hiperState(); h.on = !!on; save();
  clearInterval(hfS.iv); hfS.iv = 0; hfChainClear(); hfS.nx = null;
  if(h.on){
    Object.assign(hfS, {start:Date.now(), done:0, q:0, gi:0, windAt:Date.now()+HF_WIND_MS}); hfResetGoal();
    hfS.iv = setInterval(hfTick, 1000);
    hfApply(); hfSync();
    hfS.nx = {kind:'warm', label:'Calentamiento de 1 min (una pregunta fácil)'};
    if(fresh) hfGo(); else hfChainShow('🎯 Hiperfoco activo.', false);
  } else { hfParkToggle(false); hfSync(); }
}
function hfPicker(then){
  const cur = hiperState().interest;
  openSheet('<h3 id="sheetTitle">🎯 Elige tu interés</h3><p class="tiny dim">Cambia los colores y las frases de Bit. Puedes cambiarlo cuando quieras.</p>'+
    '<div class="hf-picker" role="group" aria-label="Interés">'+HF_INTERESTS.map(i=>'<button type="button" class="btn hf-int" data-hfint="'+i.id+'" aria-pressed="'+(i.id===cur)+'">'+i.icon+' '+esc(i.name)+'</button>').join('')+'</div>'+
    '<div class="row-actions"><button type="button" class="btn btn-ghost" id="hfSkip">Sin tema</button></div>');
  const done = id=>{ hiperState().interest = id; save(); closeSheet(); hfSync(); if(then) then(); };
  $('#sheet').querySelectorAll('[data-hfint]').forEach(b=>b.onclick=()=>done(b.dataset.hfint));
  hfEl('hfSkip').onclick = ()=>done(null);
}
function hfToggle(){ if(hfOn()) hfSet(false); else if(!hiperState().interest) hfPicker(()=>hfSet(true,true)); else hfSet(true,true); }
hfEl('swHiper').onclick = hfToggle;
hfEl('btnHiper').onclick = hfToggle;
hfEl('btnHfInterest').onclick = ()=>hfPicker();
hfEl('btnHfNotes').onclick = hfSummary;
window.hf = {S:hfS, state:hiperState, tick:hfTick, pick:hfPick, go:hfGo, set:hfSet, busy:hfBusy};
/* Al arrancar con el modo ya activo: sesión nueva (sin lanzar nada solo). */
addEventListener('load', ()=>{ if(hfOn()) hfSet(true,false); else hfApply(); });
