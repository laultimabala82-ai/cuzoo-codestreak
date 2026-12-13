/* ============================================================
   BLOQUES DE TIEMPO REPARTIDOS + MODO INTENSIVO OPCIONAL
   Varios bloques cortos (con descanso activo) rinden mas que una sesion larga.
   Sin culpa y sin bloqueos: nada obliga, todo se puede saltar o cerrar.
   Tiempo que cuenta: SOLO tiempo de trabajo (el contador pasivo de 00-core.js);
   el descanso activo no suma al total diario (blockOnBreak() pausa el contador).
   ============================================================ */
const BLOCK_BEATS_PER_10MIN = 4;
const GUARD_WARN_MIN = 180, GUARD_STOP_MIN = 240;
const BREAK_ACTIVITIES = [
  'Estira los brazos hacia arriba y respira hondo tres veces.',
  'Bebe un vaso de agua, despacito.',
  'Mira algo lejano por la ventana durante 20 segundos.',
  'Respira en cuadrado: inhala 4, sostén 4, exhala 4. Repite cinco veces.',
  'Gira suavemente el cuello y los hombros, sin forzar.',
  'Levántate y camina un minuto por la habitación.',
  'Abre y cierra las manos 10 veces para soltar los dedos.'
];

/* 60 min por defecto (o la meta elegida en Ajustes); 180 con Modo Intensivo. */
function dailyGoalMinutes(){
  if(state.settings && state.settings.intensive) return 180;
  const m = Math.round((+state.goalSeconds||3600)/60);
  return m>0 ? m : 60;
}
function _blocksToday(){
  const b = state.blocks;
  return (b && b.date===todayStr()) ? b : {date:todayStr(), count:0, workSec:0};
}
function blockSummary(){
  const minutesToday = Math.floor((state.todaySeconds||0)/60);
  const blocksToday = _blocksToday().count;
  const goal = dailyGoalMinutes();
  let nextSuggested;
  if(minutesToday >= goal) nextSuggested = 'Meta cumplida. Otro bloque de 20 min solo si te apetece';
  else if(typeof dueCards==='function' && dueCards().length && nextLevel()) nextSuggested = 'Bloque de 20 min: repaso + 1 nodo nuevo';
  else if(typeof dueCards==='function' && dueCards().length) nextSuggested = 'Bloque de 20 min: repaso';
  else nextSuggested = 'Bloque de 20 min: 1 nodo nuevo';
  return {minutesToday, blocksToday, nextSuggested};
}

/* ---------- Bloque guiado ---------- */
const _blk = {active:false, beats:null, minutes:20, startSec:0};
let _breakCard = null, _breakTimer = null;
function blockOnBreak(){ return !!_breakCard; }

function startBlock(minutes){
  minutes = Math.max(5, Math.min(60, +minutes||20));
  closeBlockBreak();
  const n = Math.max(3, Math.round(minutes/10*BLOCK_BEATS_PER_10MIN));
  const node = nextLevel();
  const nodeBeats = node ? levelBeats(node.level) : [];
  const due = shuffle(dueCards());
  /* Repasos primero (calentamiento), luego el nodo nuevo; el nodo no se recorta para poder completarse. */
  let nRev = Math.max(0, n - nodeBeats.length);
  if(due.length && nRev<2) nRev = Math.min(2, due.length);
  const beats = due.slice(0, nRev).map(c=>Object.assign(reviewBeat(c), {track:c.track})).concat(nodeBeats);
  if(!beats.length) shuffle(ALL_QUESTIONS).slice(0,n).forEach(q=>beats.push({type:'q', q:shuffleOpts(q), track:q.track}));
  _blk.active = true; _blk.minutes = minutes; _blk.startSec = state.todaySeconds||0; _blk.date = todayStr();
  _blk.beats = beats;
  runSession(beats, {title:'Bloque de '+minutes+' min', nodeId:nodeBeats.length?node.level.id:null});
}
/* Gancho de finishRunner: si el reto terminado era un bloque, enseña el descanso en vez del resumen. */
function blockRunnerFinished(){
  if(!_blk.active || runner.beats!==_blk.beats) return false;
  _blk.active = false;
  const day = todayStr();
  let b = state.blocks;
  if(!b || b.date!==day) b = state.blocks = {date:day, count:0, workSec:0};
  b.count++;
  b.workSec += (_blk.date===day) ? Math.max(0, (state.todaySeconds||0)-_blk.startSec) : 0;
  save();
  $('#overlay').classList.remove('on','runner'); $('#sheet').innerHTML = '';
  renderAll();
  showBlockBreak(_blk.minutes);
  return true;
}

/* ---------- Descanso activo ---------- */
function breakMinutesFor(workMin){ return workMin<=15 ? 3 : workMin<=30 ? 4 : 5; }
function closeBlockBreak(){
  if(_breakTimer){ clearInterval(_breakTimer); _breakTimer = null; }
  if(_breakCard){ _breakCard.remove(); _breakCard = null; }
}
function showBlockBreak(workMin, seconds){
  closeBlockBreak();
  const total = seconds || breakMinutesFor(workMin)*60;
  const startAt = Date.now(), end = startAt + total*1000;
  const d = document.createElement('div');
  d.id = 'blockBreak'; d.className = 'overlay on block-break';
  d.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="bbTitle" style="max-width:420px">'+
    '<h3 id="bbTitle">🌿 Descanso activo</h3>'+
    '<p class="tiny dim">Bloque hecho. Tu cabeza aprende mientras descansas.</p>'+
    '<p class="bb-act" id="bbAct"></p>'+
    '<div class="bb-count" id="bbCount" aria-hidden="true"></div>'+
    '<div class="bb-bar" aria-hidden="true"><i id="bbBar"></i></div>'+
    '<div class="row-actions" id="bbActions"><button class="btn btn-ghost" id="bbSkip">Saltar descanso</button></div></div>';
  document.body.appendChild(d); _breakCard = d;
  let idx = ((state.blocks&&state.blocks.count)||0) % BREAK_ACTIVITIES.length;
  const paint = ()=>{
    const left = Math.max(0, Math.ceil((end-Date.now())/1000));
    const elapsed = total-left;
    const want = (idx + Math.floor(elapsed/45)) % BREAK_ACTIVITIES.length;
    const a = $('#bbAct'); if(a && a.textContent!==BREAK_ACTIVITIES[want]) a.textContent = BREAK_ACTIVITIES[want];
    const c = $('#bbCount'); if(c) c.textContent = pad(Math.floor(left/60))+':'+pad(left%60);
    const bar = $('#bbBar'); if(bar) bar.style.width = Math.round(elapsed/total*100)+'%';
    if(left<=0) finishBlockBreak(true);
  };
  paint();
  _breakTimer = setInterval(paint, 1000);
  $('#bbSkip').onclick = ()=>finishBlockBreak(false);
  setTimeout(()=>{ const b=$('#bbSkip'); if(b) try{ b.focus(); }catch(e){} },30);
  d._start = startAt; d._total = total;
}
/* Si hay un reto en marcha no se rompe ni se reemplaza: se cierra con su confirmación y después se sigue. */
function whenRunnerClosed(next){
  const ov = $('#overlay');
  if(ov && ov.classList.contains('runner') && ov.classList.contains('on') && typeof quitRunner==='function') quitRunner(next);
  else next();
}
/* Fin del descanso (completo u omitido): ofrece otro bloque o terminar, sin presion. */
function finishBlockBreak(completed){
  if(!_breakCard) return;
  if(_breakTimer){ clearInterval(_breakTimer); _breakTimer = null; }
  const el = _breakCard;
  /* Un descanso de al menos 3 min rompe la actividad continua (reinicia la guarda de agotamiento). */
  if(Date.now()-el._start >= 180000) resetSession();
  const sum = blockSummary();
  el.querySelector('.sheet').innerHTML =
    '<h3 id="bbTitle">'+(completed?'✨ Descanso completo':'👍 Cuando quieras')+'</h3>'+
    '<p class="tiny dim" style="line-height:1.6">Hoy: '+sum.minutesToday+'/'+dailyGoalMinutes()+' min · '+sum.blocksToday+' bloque'+(sum.blocksToday===1?'':'s')+'. '+esc(sum.nextSuggested)+'.</p>'+
    '<div class="row-actions"><button class="btn btn-ghost" id="bbEnd">Terminar por hoy</button>'+
    '<button class="btn btn-primary" id="bbMore">Otro bloque</button></div>';
  $('#bbEnd').onclick = ()=>whenRunnerClosed(()=>{ closeBlockBreak(); closeSheet(); go('map'); toast('Buen trabajo hoy. Tu progreso está guardado 🌟','info',2500); });
  $('#bbMore').onclick = ()=>whenRunnerClosed(()=>{ closeBlockBreak(); startBlock(_blk.minutes||20); });
  try{ $('#bbMore').focus(); }catch(e){}
}

/* ---------- Guarda de agotamiento: recomienda, nunca bloquea ---------- */
function _continuousMin(){
  return sessionActiveSec/60;   // minutos ACTIVOS, no de reloj
}
function burnoutGuard(){
  const m = _continuousMin();
  return m>=GUARD_STOP_MIN ? 'stop' : m>=GUARD_WARN_MIN ? 'warn' : 'ok';
}
const _GRANK = {ok:0, warn:1, stop:2};
let _guardShown = 'ok', _guardEl = null;
function closeGuardSheet(){
  if(!_guardEl) return;
  _guardEl.remove(); _guardEl = null;
}
function showGuardSheet(level){
  closeGuardSheet();
  const stop = level==='stop';
  const d = document.createElement('div');
  d.id = 'guardSheet'; d.className = 'guard-sheet';
  d.setAttribute('role','dialog'); d.setAttribute('aria-labelledby','gsTitle');
  d.innerHTML =
    '<b id="gsTitle">'+(stop?'🌙 Llevas 4 h seguidas':'🌿 Llevas 3 h seguidas')+'</b>'+
    '<span class="tiny dim">'+(stop
      ? 'Te recomendamos parar por hoy: descansar también es aprender. Si te apetece, puedes seguir; tu progreso ya está guardado.'
      : 'Buen ritmo. Un paseo corto o un poco de agua te ayudarán a seguir con ganas. Tú decides.')+'</span>'+
    '<div class="row-actions"><button class="btn btn-ghost btn-sm" id="gsGo">Seguir un rato</button>'+
    '<button class="btn btn-primary btn-sm" id="gsRest">Descansar</button></div>';
  document.body.appendChild(d); _guardEl = d;
  $('#gsGo').onclick = closeGuardSheet;
  $('#gsRest').onclick = ()=>{ closeGuardSheet(); whenRunnerClosed(()=>showBlockBreak(30)); };
}
window.addEventListener('keydown', e=>{
  if(e.key==='Escape' && _guardEl){ e.stopImmediatePropagation(); e.preventDefault(); closeGuardSheet(); }
  else if(e.key==='Escape' && _breakCard){ e.stopImmediatePropagation(); e.preventDefault(); if($('#bbSkip')) finishBlockBreak(false); else closeBlockBreak(); }
}, true);

/* Se llama desde engagementTick (cada 30 s). Muestra la recomendacion una vez por nivel alcanzado. */
function blocksTick(){
  const lv = burnoutGuard();
  if(lv==='ok'){ _guardShown = 'ok'; return; }
  if(_GRANK[lv] > _GRANK[_guardShown]){
    if(window.hfGate){ const r = hfGate('guard'); if(r==='wait') return; if(r==='soft'){ _guardShown = lv; return; } }
    _guardShown = lv;
    if(!document.hidden) showGuardSheet(lv);
  }
}

/* ---------- Mapa: "Hoy: 25/60 min" ---------- */
let _btLast = '';
function renderBlockToday(){
  const el = $('#blockToday'); if(!el) return;
  const sum = blockSummary(), goal = dailyGoalMinutes();
  const key = sum.minutesToday+'|'+sum.blocksToday+'|'+goal+'|'+sum.nextSuggested+'|'+(state.settings.intensive?1:0);
  if(key===_btLast && el.firstChild) return;
  _btLast = key;
  const pct = Math.max(0, Math.min(100, Math.round(sum.minutesToday/goal*100)));
  el.innerHTML =
    '<div class="bt-line"><b class="bt-text">Hoy: '+sum.minutesToday+'/'+goal+' min</b>'+
    '<span class="tiny dim">'+sum.blocksToday+' bloque'+(sum.blocksToday===1?'':'s')+(state.settings.intensive?' · Modo Intensivo':'')+'</span></div>'+
    '<div class="bt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+goal+'" aria-valuenow="'+Math.min(goal,sum.minutesToday)+'"><i style="width:'+pct+'%"></i></div>'+
    '<div class="bt-line"><span class="tiny dim">'+esc(sum.nextSuggested)+'</span>'+
    '<button class="btn btn-ghost btn-sm" id="btnBlock">⏱ Empezar bloque</button></div>';
  $('#btnBlock').onclick = ()=>startBlock(20);
}
