/* Metricas de producto: aburrimiento, abandono y "hora diaria". Todo local, sin red ni identificadores.
   Almacen: state.metrics = {sessions:{<fecha>:[{minutes,reason,fun}]}, signals:{<fecha>:{skips,fastWrong}},
   suggested:{<fecha>:n}, cqr:{<fecha>:CQR}}. Vive en su propia clave de primer nivel (NO dentro de state.log,
   que es un mapa fecha->texto mas claves especiales). Se conservan como maximo 90 dias; migracion tolerante.
   Clasificacion (modelo de sim/RESULTADOS_V8.md): didNotKeepHour(dia) =
     null        -> el dia llego a la meta (o aun no hay datos del dia / es hoy sin sesiones),
     'bored'     -> alguna sesion termino por aburrimiento,
     'other'     -> cansancio o "cosas de la vida",
     'unwilling' -> solo senales de salida rapida (<3 min) sin motivo dicho: poca gana,
     'unknown'   -> sin motivo registrado: NO se adivina, va a su propio grupo.
   Sin culpa: nada es obligatorio y todo se puede cerrar. */
const METRICS_SCHEMA = 1, METRICS_MAX_DAYS = 90, METRICS_QUICK_MIN = 3, METRICS_FAST_MS = 2000;
const METRICS_REASONS = ['goal','tired','bored','life','unknown'];
const METRICS_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const METRICS_REASON_LABEL = {bored:'Aburrimiento', unwilling:'Poca gana', other:'Cansancio o vida', unknown:'Sin motivo'};
let _msess = {start:Date.now(), beats:[], skips:0, suggested:false, ended:false, lastIdx:-1};

function _mNum(n, lo, hi, dec){ n=+n; if(!isFinite(n)) n=0; n=Math.max(lo,Math.min(hi,n)); return dec?Math.round(n*10)/10:Math.round(n); }
function metricsState(){
  if(!state.metrics || typeof state.metrics!=='object' || Array.isArray(state.metrics)) state.metrics={};
  const m = state.metrics;
  ['sessions','signals','suggested','cqr'].forEach(k=>{ if(!m[k] || typeof m[k]!=='object' || Array.isArray(m[k])) m[k]={}; });
  Object.keys(m.sessions).forEach(d=>{
    if(!METRICS_DATE_RE.test(d) || !Array.isArray(m.sessions[d])){ delete m.sessions[d]; return; }
    m.sessions[d] = m.sessions[d].filter(s=>s && typeof s==='object').slice(-50).map(s=>({
      minutes:_mNum(s.minutes,0,600,true), reason:METRICS_REASONS.indexOf(s.reason)>=0?s.reason:'unknown', fun:_mNum(s.fun,0,5)}));
  });
  Object.keys(m.signals).forEach(d=>{
    const s = m.signals[d];
    if(!METRICS_DATE_RE.test(d) || !s || typeof s!=='object') delete m.signals[d];
    else m.signals[d] = {skips:_mNum(s.skips,0,999), fastWrong:_mNum(s.fastWrong,0,999)};
  });
  Object.keys(m.suggested).forEach(d=>{ if(!METRICS_DATE_RE.test(d)) delete m.suggested[d]; else m.suggested[d]=_mNum(m.suggested[d],0,99); });
  Object.keys(m.cqr).forEach(d=>{ if(!METRICS_DATE_RE.test(d) || !isFinite(+m.cqr[d])) delete m.cqr[d]; else m.cqr[d]=_mNum(m.cqr[d],0,1000); });
  ['sessions','signals','suggested','cqr'].forEach(k=>{
    const keys = Object.keys(m[k]).sort();
    keys.slice(0, Math.max(0, keys.length-METRICS_MAX_DAYS)).forEach(d=>{ delete m[k][d]; });
  });
  return m;
}

/* ---------- Sesiones ---------- */
function trackSessionEnd(info){
  info = info && typeof info==='object' ? info : {};
  const m = metricsState(), day = todayStr();
  const e = {minutes:_mNum(info.minutes,0,600,true),
    reason: METRICS_REASONS.indexOf(info.reason)>=0 ? info.reason : 'unknown',
    fun: _mNum(info.funSignal,0,5)};
  (m.sessions[day] = m.sessions[day]||[]).push(e);
  if(m.sessions[day].length>50) m.sessions[day].shift();
  metricsSnapshot();
  metricsState(); save();
  return e;
}
function metricsSnapshot(){
  try{ const m = metricsState(); if(typeof computeCQR==='function') m.cqr[todayStr()] = _mNum(computeCQR(),0,1000); }catch(e){}
}
function metricsStart(){ _msess = {start:Date.now(), beats:[], skips:0, suggested:false, ended:false, lastIdx:-1}; }
function metricsBeat(ok, ms){
  _msess.beats.push({ok:!!ok, ms:+ms||0});
  if(_msess.beats.length>10) _msess.beats.shift();
  metricsSignalsSave();
  if(boredomSignals().level>=1) suggestVariety();
}
function metricsSkip(){
  _msess.skips++;
  metricsSignalsSave();
  if(boredomSignals().level>=1) suggestVariety();
}
function metricsSignalsSave(){
  const s = boredomSignals(), m = metricsState(), d = todayStr(), p = m.signals[d]||{skips:0,fastWrong:0};
  m.signals[d] = {skips:Math.max(p.skips,s.skips), fastWrong:Math.max(p.fastWrong,s.fastWrong)};
}
/* fin de un reto (sesion): registra los minutos con motivo 'unknown' y ofrece la tarjeta opcional */
function metricsRunnerEnd(kind){
  if(_msess.ended) return;
  _msess.ended = true;
  const minutes = (Date.now()-_msess.start)/60000;
  const e = trackSessionEnd({minutes, reason:'unknown', funSignal:0});
  const arr = metricsState().sessions[todayStr()];
  _msess.lastIdx = arr.length-1;
  /* La tarjeta nunca tapa la pantalla de resultados: espera a que se cierre la hoja/descanso. */
  const idx = _msess.lastIdx, busy = ()=>$('#overlay').classList.contains('on') || document.getElementById('blockBreak') || document.getElementById('miniGame') || _varCard;
  if(!busy()){ showSessionCard(idx); return; }
  let tries = 0;
  const iv = setInterval(()=>{
    if(++tries>600 || _sessCard){ clearInterval(iv); return; }
    if(!busy()){ clearInterval(iv); showSessionCard(idx); }
  }, 1000);
}

/* ---------- Senales de aburrimiento ---------- */
function boredomSignals(){
  const beats = _msess.beats.slice(-10);
  let run = 0, best = 0;
  beats.forEach(b=>{ if(!b.ok && b.ms<METRICS_FAST_MS){ run++; if(run>best) best=run; } else run = 0; });
  const m = metricsState(), skips = _msess.skips;
  const cut = new Date(); cut.setDate(cut.getDate()-6);
  const from = dateStr(cut);
  let quick = 0;
  Object.keys(m.sessions).forEach(d=>{ if(d>=from) m.sessions[d].forEach(s=>{ if(s.minutes<METRICS_QUICK_MIN) quick++; }); });
  let level = 0;
  if(best>=4 || skips>=3 || quick>=2) level = 1;
  if(best>=8 || skips>=6 || quick>=4) level = 2;
  return {fastWrong:best, skips, quickExits:quick, level};
}

/* ---------- Tarjetas (no bloqueantes, descartables, Escape las cierra) ---------- */
let _sessCard = null, _varCard = null;
function closeSessionCard(){ if(_sessCard){ _sessCard.remove(); _sessCard = null; } }
function closeVarietyCard(){ if(_varCard){ _varCard.remove(); _varCard = null; } }
/* La tarjeta de variedad nunca flota sobre los controles del reto: con el overlay abierto va EN FLUJO, como primer
   elemento de la hoja (encima del reto, empujándolo); sin overlay, flotante arriba. Se oculta con un editor de código. */
function placeVarietyCard(){
  const d = _varCard; if(!d) return;
  const ov = document.getElementById('overlay'), sheet = document.getElementById('sheet');
  const open = !!(ov && sheet && ov.classList.contains('on'));
  if(open){
    d.classList.add('mt-inline');
    if(sheet.firstChild!==d) sheet.insertBefore(d, sheet.firstChild);
    d.hidden = !!sheet.querySelector('.ed');
  } else {
    d.classList.remove('mt-inline'); d.hidden = false;
    if(d.parentNode!==document.body) document.body.appendChild(d);
  }
}
(function watchVarietyCard(){
  const sheet = document.getElementById('sheet'), ov = document.getElementById('overlay');
  if(!sheet || !ov || typeof MutationObserver==='undefined') return;
  const mo = new MutationObserver(()=>{ if(_varCard) placeVarietyCard(); });
  mo.observe(sheet, {childList:true, subtree:true});
  mo.observe(ov, {attributes:true, attributeFilter:['class']});
})();
function showSessionCard(idx){
  closeSessionCard();
  const d = document.createElement('div');
  d.id = 'sessCard'; d.className = 'mt-card'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','¿Cómo estuvo?');
  d.innerHTML =
    '<div class="mt-head"><b>¿Cómo estuvo?</b><button type="button" class="btn btn-ghost btn-sm" id="mtClose" aria-label="Cerrar">✕</button></div>'+
    '<div class="mt-row" role="group" aria-label="Diversión">'+
      '<button type="button" class="mt-fun" data-fun="5" aria-label="Muy divertido">😀</button>'+
      '<button type="button" class="mt-fun" data-fun="3" aria-label="Bien">🙂</button>'+
      '<button type="button" class="mt-fun" data-fun="1" aria-label="Regular">😐</button></div>'+
    '<div class="mt-row" role="group" aria-label="Motivo">'+
      '<button type="button" class="mt-chip" data-r="goal">Cumplí mi meta</button>'+
      '<button type="button" class="mt-chip" data-r="tired">Cansado</button>'+
      '<button type="button" class="mt-chip" data-r="bored">Me aburrí</button>'+
      '<button type="button" class="mt-chip" data-r="life">Cosas de la vida</button></div>'+
    '<span class="tiny dim">Opcional. Solo se guarda en este dispositivo.</span>';
  document.body.appendChild(d); _sessCard = d;
  /* Compacta al principio (solo la cara): una tarjeta de 250 px tapaba el botón JUGAR en pantallas de 667 px. El motivo aparece tras elegir la cara. */
  const more = d.querySelectorAll('[aria-label="Motivo"], .tiny'); more.forEach(x=>{ x.style.display = 'none'; });
  let gotFun = false, gotReason = false;
  const apply = (patch)=>{
    const arr = metricsState().sessions[todayStr()]; if(!arr || !arr[idx]) return;
    Object.assign(arr[idx], patch); metricsState(); save();
    if(typeof renderMetricsCard==='function') renderMetricsCard();
    if(gotFun && gotReason) closeSessionCard();
  };
  d.querySelectorAll('.mt-fun').forEach(b=>b.onclick=()=>{ gotFun=true; more.forEach(x=>{ x.style.display = ''; }); d.querySelectorAll('.mt-fun').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); apply({fun:+b.dataset.fun}); });
  d.querySelectorAll('.mt-chip').forEach(b=>b.onclick=()=>{ gotReason=true; d.querySelectorAll('.mt-chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); apply({reason:b.dataset.r}); });
  d.querySelector('#mtClose').onclick = closeSessionCard;
}
function suggestVariety(){
  if(_msess.suggested || _varCard || _sessCard) return false;
  if(boredomSignals().level<1) return false;
  { const sh = document.getElementById('sheet'), ov = document.getElementById('overlay');
    if(ov && ov.classList.contains('on') && sh && sh.querySelector('.ed')) return false; }  // nunca durante un editor de código
  _msess.suggested = true;
  const m = metricsState(), day = todayStr();
  m.suggested[day] = (m.suggested[day]||0)+1; save();
  const d = document.createElement('div');
  d.id = 'varCard'; d.className = 'mt-card mt-variety'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Cambiar de ritmo');
  d.innerHTML =
    '<div class="mt-head"><b>¿Cambiamos de ritmo?</b><button type="button" class="btn btn-ghost btn-sm" id="mvClose" aria-label="Ahora no">✕</button></div>'+
    '<span class="tiny dim">A veces un cambio ayuda a volver con ganas. Tú eliges.</span>'+
    '<div class="mt-row">'+
      '<button type="button" class="btn btn-ghost btn-sm" id="mvGame">🎮 Un minijuego</button>'+
      '<button type="button" class="btn btn-ghost btn-sm" id="mvWorld">🤖 El Mundo vivo</button>'+
      '<button type="button" class="btn btn-ghost btn-sm" id="mvReview">🔁 Un repaso rápido</button></div>';
  document.body.appendChild(d); _varCard = d;
  placeVarietyCard();
  const leave = (fn)=>()=>{
    closeVarietyCard();
    if(typeof closeSheet==='function' && $('#overlay').classList.contains('on')){ _msess.ended = true; closeSheet(); }
    fn();
  };
  d.querySelector('#mvClose').onclick = closeVarietyCard;
  d.querySelector('#mvGame').onclick = leave(()=>go('play'));
  d.querySelector('#mvWorld').onclick = leave(()=>{
    const l = trackLevels('world').filter(x=>!(state.progress[x.id]||{}).done)[0];
    if(l) startLevel(l.id); else go('play');
  });
  d.querySelector('#mvReview').onclick = leave(()=>{ go('play'); if(typeof runReview==='function') runReview(); });
  return true;
}
window.addEventListener('keydown', e=>{
  if(e.key!=='Escape') return;
  if(_varCard){ e.stopImmediatePropagation(); e.preventDefault(); closeVarietyCard(); }
  else if(_sessCard && !document.getElementById('miniGame') && !document.querySelector('#overlay.on')){ e.stopImmediatePropagation(); e.preventDefault(); closeSessionCard(); }
}, true);

/* ---------- Clasificacion y reporte semanal ---------- */
function _dayMinutes(day){
  const s = day===todayStr() ? Math.max(state.todaySeconds||0, (state.history||{})[day]||0) : ((state.history||{})[day]||0);
  return Math.floor(s/60);
}
function didNotKeepHour(day){
  day = METRICS_DATE_RE.test(String(day)) ? String(day) : todayStr();
  const goal = typeof dailyGoalMinutes==='function' ? dailyGoalMinutes() : 60;
  if(_dayMinutes(day) >= goal) return null;
  const list = metricsState().sessions[day] || [];
  if(list.some(s=>s.reason==='bored')) return 'bored';
  if(list.some(s=>s.reason==='tired' || s.reason==='life')) return 'other';
  if(list.some(s=>s.reason==='goal')) return null;
  if(list.length && list.every(s=>s.minutes<METRICS_QUICK_MIN)) return 'unwilling';
  if(day===todayStr() && !list.length) return null;
  const created = dateStr(new Date(state.createdAt||Date.now()));
  if(day<created) return null;
  return 'unknown';
}
function weeklyReport(){
  const goal = typeof dailyGoalMinutes==='function' ? dailyGoalMinutes() : 60;
  const m = metricsState();
  let minutes = 0, daysWithGoal = 0; const reasonsShort = {};
  let first = null, last = null;
  for(let i=6;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i); const k = dateStr(d);
    const mins = _dayMinutes(k);
    minutes += mins;
    if(mins>=goal) daysWithGoal++;
    const c = didNotKeepHour(k);
    if(c) reasonsShort[c] = (reasonsShort[c]||0)+1;
    if(m.cqr[k]!=null){ if(first===null) first = m.cqr[k]; last = m.cqr[k]; }
  }
  let cur = last;
  try{ cur = _mNum(computeCQR(),0,1000); }catch(e){}
  const cqrDelta = (first===null || cur==null) ? 0 : cur-first;
  return {minutes, daysWithGoal, cqrDelta, reasonsShort};
}
/* JSON anonimo: solo conteos, minutos, motivos y CQR por fecha. Sin nombre, codigo de escuadron,
   compromiso, amigos, fantasmas ni texto libre. */
function exportMetrics(){
  const m = metricsState(), out = {schema:METRICS_SCHEMA, kind:'codequest-metrics', sessions:{}, minutesByDay:{}, signals:{}, cqr:{}};
  Object.keys(m.sessions).sort().forEach(d=>{ out.sessions[d] = m.sessions[d].map(s=>({minutes:s.minutes, reason:s.reason, fun:s.fun})); });
  Object.keys(state.history||{}).filter(d=>METRICS_DATE_RE.test(d)).sort().slice(-METRICS_MAX_DAYS).forEach(d=>{ out.minutesByDay[d] = Math.floor((+state.history[d]||0)/60); });
  Object.keys(m.signals).sort().forEach(d=>{ out.signals[d] = {skips:m.signals[d].skips, fastWrong:m.signals[d].fastWrong}; });
  Object.keys(m.cqr).sort().forEach(d=>{ out.cqr[d] = m.cqr[d]; });
  return JSON.stringify(out);
}
function downloadMetrics(){
  const blob = new Blob([exportMetrics()], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'codequest-metricas.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Perfil: "Tu semana" ---------- */
window.renderMetricsCard = function(){
  const view = document.getElementById('view-profile'); if(!view) return;
  let card = document.getElementById('metricsCard');
  if(!card){
    card = document.createElement('div'); card.className = 'card sect'; card.id = 'metricsCard';
    const log = document.getElementById('logList'), anchor = log && log.closest('.card');
    if(anchor) anchor.parentNode.insertBefore(card, anchor); else view.appendChild(card);
  }
  const w = weeklyReport();
  const reasons = Object.keys(w.reasonsShort).map(k=>(METRICS_REASON_LABEL[k]||k)+': '+w.reasonsShort[k]).join(' · ');
  card.innerHTML = '<div class="card-title">🗓️ Tu semana</div>'+
    '<p class="mt-week">'+w.minutes+' min · '+w.daysWithGoal+' día'+(w.daysWithGoal===1?'':'s')+' con meta · CQR '+(w.cqrDelta>=0?'+':'')+w.cqrDelta+'</p>'+
    '<p class="tiny dim">'+(reasons ? 'Días de menos tiempo: '+esc(reasons)+'. Todo normal: sirve para ajustar tu ritmo.' : 'Sin días pendientes. ¡Buen ritmo!')+'</p>'+
    '<div class="row" style="margin-top:var(--sp-3)"><button class="btn btn-ghost btn-sm" id="btnMetricsExport" type="button">Exportar mis métricas</button></div>'+
    '<p class="tiny dim">Se guarda solo en tu dispositivo. El archivo no incluye nombre ni datos personales.</p>';
  document.getElementById('btnMetricsExport').onclick = downloadMetrics;
};
