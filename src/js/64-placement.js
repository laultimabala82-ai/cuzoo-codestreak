/* ============================================================
   PRUEBA DE COLOCACIÓN + RUTA ENFOCADA
   - runPlacement(): ~8 min, 16 beats adaptativos de las pistas del núcleo.
     Arranca en el peldaño 4; acierto => siguiente más difícil, fallo => más fácil.
   - Sin XP, sin gemas, sin SM-2, sin totales de quizzes y sin completar nodos:
     solo fija dominio de conceptos (e.pl, tope 0.70) y peldaños por pista.
     El dominio de colocación vale como máximo el 70 % de los puntos CQR de la práctica real
     (CQR_PLACEMENT_FACTOR en 62-cqr.js); la práctica real lo supera cuando llega.
   - focusedPath(goal): camino mínimo de nodos hacia CQR 100 / 300, saltando lo dominado.
   - Los nodos saltados NO se marcan como hechos: se respeta la regla de desbloqueo del mapa
     (nodo anterior hecho). Si el siguiente de la ruta está bloqueado se sugiere otro nodo
     de la ruta desbloqueado o, si no hay, el prerrequisito que lo bloquea.
   ============================================================ */
const PLACEMENT_SLOTS = ['core','js','html','css','api','dbg','algo','core','js','html','css','api','dbg','algo','core','js'];
const PLACEMENT_START_RUNG = 4;
const PLACEMENT_PL = 0.70;          // dominio que fija la colocación en un concepto demostrado
const PLACEMENT_TYPES = {predict:1, bug:1, fill:1};
const MASTERED = 0.70;
const PATH_REST_ORDER = ['oop','algo','py','data','world','lab'];

/* ---------- Estado tolerante ---------- */
function placementState(){
  if(!state.placement || typeof state.placement!=='object' || Array.isArray(state.placement)) return null;
  return state.placement;
}

/* ---------- Conceptos de un nivel ---------- */
function _plQBeat(q, track){ return {type:'q', q:q, id:q.id, track:q.track||track}; }
function levelRawBeats(l){
  const out=[];
  const pushAct=(id)=>{ const a=ACTIVITIES[id]; if(a) out.push(a); };
  if(l.steps){
    l.steps.forEach(st=>{
      if(st.ref) pushAct(st.ref);
      else if(st.type==='q' && QBY_ID[st.id]) out.push(_plQBeat(QBY_ID[st.id], l.track));
    });
  } else {
    if(l.block){ const p=BLOCKS.filter(b=>b.id===l.block)[0]; if(p) out.push({type:'block', puzzle:p}); }
    (l.qids||[]).forEach(id=>{ if(QBY_ID[id]) out.push(_plQBeat(QBY_ID[id], l.track)); });
  }
  return out;
}
/* Conceptos que toca un nivel (jefes: los de sus rondas; proyectos: ninguno). */
function levelConcepts(l){
  if(l && typeof CQR_WARMUP_TRACKS!=='undefined' && CQR_WARMUP_TRACKS[l.track]) return [];   // calentamiento: fuera del CQR
  const set={};
  levelRawBeats(l).forEach(b=>{
    if(b.type==='boss'){
      (Array.isArray(b.rounds)?b.rounds:[]).forEach(r=>{ const a=r&&ACTIVITIES[r.ref]; if(a && a.type!=='boss' && a.type!=='project') set[conceptForBeat(a)]=1; });
    } else if(b.type!=='project') set[conceptForBeat(b)]=1;
  });
  return Object.keys(set);
}
function _levelMastered(cs){ return cs.length>0 && cs.every(id=>conceptMastery(id)>=MASTERED); }

/* ---------- Ruta enfocada ---------- */
function _feederTracks(){
  const seen={}, out=[];
  CONCEPTS.slice(0,40).forEach(c=>{ if(!seen[c.track]){ seen[c.track]=1; out.push(c.track); } });
  return TRACK_KEYS.filter(t=>seen[t]);   // orden del mapa
}
function focusedPath(goal){
  const feeders=_feederTracks();
  const core40={}; CONCEPTS.slice(0,40).forEach(c=>{ core40[c.id]=1; });
  const info={};
  const cs=(l)=>info[l.id]||(info[l.id]=levelConcepts(l));
  /* minCore: nº mínimo de conceptos del núcleo sin dominar que debe tener un nivel para entrar en la ruta (r4: 2; los niveles que
     solo repiten un concepto casi dominado rendían 0.5-1.5 CQR por ~10 min). Si no queda ninguno así, se usa el criterio de 1. */
  const pick=(tracks, needCore, minCore)=>{
    const out=[];
    tracks.forEach(t=>trackLevels(t).forEach(l=>{
      const c=cs(l);
      if(_levelMastered(c)) return;
      if(needCore && c.filter(id=>core40[id] && conceptMastery(id)<MASTERED).length<(minCore||1)) return;
      out.push(l.id);
    }));
    return out;
  };
  let p100=pick(feeders, true, 2);
  if(!p100.length) p100=pick(feeders, true, 1);
  if(goal!=='cqr300'){
    /* El hito CQR 100 pide dos proyectos del Laboratorio (isla «lab», al final del mapa). Sin esto, al llegar a 99 la ruta
       mandaba a recorrer media docena de islas antes de llegar a ellos (el simulador V10 medía ~1000 retos de rodeo). */
    const seen100={}; p100.forEach(id=>{ seen100[id]=1; });
    const ls=trackLevels('lab'); let last=-1;
    ls.forEach((l,i)=>{ if((l.steps||[]).some(st=>/^v8-e-hito-(web|juego)-proj$/.test(st.ref||''))) last=i; });
    ls.slice(0,last+1).forEach(l=>{ if(!seen100[l.id] && !_levelMastered(cs(l))) p100.push(l.id); });
    return p100;
  }
  const seen={}; p100.forEach(id=>{ seen[id]=1; });
  const out=p100.slice();
  /* Tramo 100->300: primero los niveles con >=2 conceptos sin dominar (mismo criterio que arriba); los que solo repasan un concepto suelto van al final. */
  const ext=pick(feeders.concat(PATH_REST_ORDER.filter(t=>feeders.indexOf(t)<0 && TRACKS[t])), false).filter(id=>!seen[id]);
  const multi=id=>cs(levelById(id)).filter(c=>conceptMastery(c)<MASTERED).length>=2;
  ext.filter(multi).concat(ext.filter(id=>!multi(id))).forEach(id=>{ seen[id]=1; out.push(id); });
  return out;
}
function _focusGoal(){ return computeCQR()>=100 ? 'cqr300' : 'cqr100'; }
function _levelInfo(l){ const ls=trackLevels(l.track); return {level:l, track:l.track, index:ls.indexOf(l)}; }
function _levelUnlocked(l){ const ls=trackLevels(l.track), i=ls.indexOf(l); return isUnlocked(l, i?ls[i-1]:null); }
function focusedNextLevel(){
  const todo=focusedPath(_focusGoal()).map(levelById).filter(l=>l && !(state.progress[l.id]||{}).done);
  if(!todo.length) return null;
  for(let i=0;i<todo.length;i++) if(_levelUnlocked(todo[i])) return _levelInfo(todo[i]);
  // Todo lo que queda en la ruta está bloqueado: sugiere el prerrequisito (primer nodo sin hacer de su isla).
  const ls=trackLevels(todo[0].track);
  for(let i=0;i<ls.length;i++) if(!(state.progress[ls[i].id]||{}).done) return _levelInfo(ls[i]);
  return null;
}
function focusedPathRemaining(){
  return focusedPath(_focusGoal()).filter(id=>!(state.progress[id]||{}).done).length;
}

/* ---------- Candidatos de la prueba ---------- */
function _plItemRung(it, li, si, nl, ns){
  const raw=+it.rung||+it.difficulty;
  if(raw>0) return raw<=8 ? Math.round(raw) : clamp(Math.round(raw/125),1,8);
  return clamp(1+Math.round(7*((li+si/Math.max(1,ns))/Math.max(1,nl))),1,8);
}
function _plCandidates(){
  const by={}, seen={};
  PLACEMENT_SLOTS.forEach(t=>{ if(!by[t]) by[t]=[]; });
  Object.keys(by).forEach(t=>{
    const ls=trackLevels(t).filter(l=>!l.boss);
    ls.forEach((l,li)=>{
      const raw=levelRawBeats(l).filter(b=>b.type==='q' || PLACEMENT_TYPES[b.type]);
      raw.forEach((b,si)=>{
        const id=b.id||(b.q&&b.q.id); if(!id || seen[id]) return;
        seen[id]=1;
        by[t].push({beat:b, id:id, track:t, d:_plItemRung(b.type==='q'?b.q:b, li, si, ls.length, raw.length)});
      });
    });
  });
  return by;
}

/* ---------- Estado de la prueba ---------- */
const _pl = {active:false, token:0, i:0, D:PLACEMENT_START_RUNG, results:[], used:{}, cands:null, cur:null};
function placementInfo(){
  const c=_pl.cur;
  return {active:_pl.active, i:_pl.i, total:PLACEMENT_SLOTS.length, rung:_pl.D, type:c?c.beat.type:null, track:c?c.track:null, id:c?c.id:null};
}
function _plPick(){
  for(let k=0;k<PLACEMENT_SLOTS.length;k++){
    const t=PLACEMENT_SLOTS[(_pl.i+k)%PLACEMENT_SLOTS.length];
    const pool=_pl.cands[t].filter(c=>!_pl.used[c.id]);
    if(!pool.length) continue;
    const best=Math.min.apply(null, pool.map(c=>Math.abs(c.d-_pl.D)));
    const ties=pool.filter(c=>Math.abs(c.d-_pl.D)===best);
    return ties[Math.floor(Math.random()*ties.length)];
  }
  return null;
}

/* ---------- Aplicar resultados ---------- */
/* results: [{beat, ok, d?}]. No toca XP, SM-2, totales, progreso ni insignias. */
function applyPlacement(results){
  results=(results||[]).filter(r=>r && r.beat);
  const byC={}, byT={};
  results.forEach(r=>{
    const id=conceptForBeat(r.beat);
    const c=byC[id]||(byC[id]={ok:0,n:0}); c.n++; if(r.ok) c.ok++;
    const t=(r.beat.track||(r.beat.q&&r.beat.q.track)||(CONCEPT_BY_ID[id]&&CONCEPT_BY_ID[id].track)||'core');
    const d=+r.d>0 ? +r.d : PLACEMENT_START_RUNG;
    const g=byT[t]||(byT[t]={hiOk:0, loBad:0});
    if(r.ok) g.hiOk=Math.max(g.hiOk,d); else g.loBad=g.loBad?Math.min(g.loBad,d):d;
  });
  const today=todayStr(), placed=[];
  Object.keys(byC).forEach(id=>{
    const t=byC[id];
    if(t.ok>0 && t.ok/t.n>=0.5){
      const e=cqrConcept(id,true);
      e.pl=Math.max(+e.pl||0, PLACEMENT_PL); e.plAt=today;
      placed.push(id);
    }
  });
  // Evidencia real de lo acertado (los fallos no se registran: nunca penaliza).
  results.forEach(r=>{ if(r.ok){ try{ recordEvidence(conceptForBeat(r.beat), cqrKind(r.beat), true, cqrDifficulty(r.beat, cqrKind(r.beat))); }catch(e){} } });
  // Peldaño por pista según lo que se demostró.
  if(!state.rung || typeof state.rung!=='object') state.rung={};
  if(!state.rungStreak || typeof state.rungStreak!=='object') state.rungStreak={};
  Object.keys(byT).forEach(t=>{
    if(!TRACKS[t]) return;
    const g=byT[t];
    const r = g.hiOk>0 ? Math.min(RUNG_MAX, g.hiOk) : Math.max(RUNG_MIN, (g.loBad||3)-1);
    state.rung[t]=r; state.rungStreak[t]={f:0,s:0};
  });
  const total=results.length, correct=results.filter(r=>r.ok).length;
  const score=total?Math.round(100*correct/total):0;
  state.placement={done:true, at:today, score:score, correct:correct, total:total, placed:placed.slice(0,80)};
  updateCqr(); save();
  return {score:score, correct:correct, total:total, placed:placed};
}

/* ---------- UI de la prueba ---------- */
function _plShell(){
  openSheet(
    '<div class="play-shell placement-shell" id="plShell">'+
      '<div class="play-head">'+
        '<span class="pl-title">Prueba de colocación</span>'+
        '<div class="bar"><i id="plBar" style="width:0%"></i></div>'+
        '<span class="pill" id="plCount">1/'+PLACEMENT_SLOTS.length+'</span>'+
        '<button class="btn btn-ghost btn-sm" id="plSkip" type="button">Omitir</button>'+
      '</div>'+
      '<p class="tiny dim pl-note">Sin nota y sin prisa (unos 8 minutos): sirve para saltar lo que ya sabes. Si dudas, responde lo que creas.</p>'+
      '<div id="plBody"></div>'+
    '</div>', {focus:false});
  $('#overlay').classList.add('runner');
  $('#plSkip').onclick=skipPlacement;
}
function skipPlacement(){
  const wasActive=_pl.active;
  _pl.active=false; _pl.token++; _pl.cur=null;
  if(wasActive){
    if(typeof metricsSkip==='function') metricsSkip();
    const prev=placementState();
    if(!prev || !prev.done) state.placement={done:false, skipped:true, at:todayStr(), score:0};
    save();
  }
  closeSheet();
  if(typeof renderAll==='function') renderAll();
}
function _plRenderQ(body, beat, token){
  const q=beat.q, keys=['A','B','C','D'];
  body.innerHTML=
    '<span class="q-lang">'+esc(q.lang||'')+' · '+esc(TRACKS[q.track]?TRACKS[q.track].name:'')+'</span>'+
    '<h3 class="q-stem">¿Cuál es la respuesta?</h3>'+
    (q.isText?'<div class="q-text">'+esc(q.code)+'</div>':'<div class="q-code">'+esc(q.code)+'</div>')+
    '<div class="opts" id="plOpts">'+q.opts.map((o,i)=>'<button class="opt" type="button" data-i="'+i+'"><span class="k">'+keys[i]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'+
    '<div class="fb" id="plFb"></div>'+
    '<div class="row" style="margin-top:14px"><button class="btn btn-primary btn-block hidden" id="plNext" type="button">Siguiente →</button></div>';
  let answered=false;
  $('#plOpts').addEventListener('click', e=>{
    const b=e.target.closest('.opt'); if(!b || answered) return;
    answered=true;
    const ok=+b.dataset.i===q.ans;
    const all=Array.prototype.slice.call(body.querySelectorAll('.opt'));
    all.forEach(x=>{ x.disabled=true; });
    if(all[q.ans]) all[q.ans].classList.add('good');
    const fb=$('#plFb'); fb.className='fb show'+(ok?' ok':'');
    if(!ok) cqRecordMistake({type:'q',q:q}, q.opts[+b.dataset.i]);
    fb.innerHTML=(ok?'¡Anotado!':'Gracias, así sabremos por dónde empezar.')+cqWhyHTML({item:{type:'q',q:q}, ok:ok, first:true, picked:q.opts[+b.dataset.i]});
    const nx=$('#plNext'); nx.classList.remove('hidden'); nx.textContent='Entendido →'; nx.focus();
    nx.onclick=()=>placementAnswer(ok, token);
  });
}
function _plStep(){
  if(!_pl.active) return;
  if(_pl.i>=PLACEMENT_SLOTS.length) return _plFinish();
  const c=_plPick();
  if(!c) return _plFinish();
  _pl.used[c.id]=1; _pl.cur=c;
  const token=_pl.token;
  const bar=$('#plBar'); if(bar) bar.style.width=Math.round(_pl.i/PLACEMENT_SLOTS.length*100)+'%';
  const cnt=$('#plCount'); if(cnt) cnt.textContent=(_pl.i+1)+'/'+PLACEMENT_SLOTS.length;
  const body=$('#plBody'); if(!body) return;
  body.innerHTML='';
  if(c.beat.type==='q'){ _plRenderQ(body, Object.assign({}, c.beat, {q:shuffleOpts(c.beat.q)}), token); return; }
  const def=BEAT_TYPES[c.beat.type];
  if(!def){ _pl.cur=null; _pl.i++; return _plStep(); }
  let answered=false;
  const ctx={body:body, done:(r)=>{ if(answered) return; answered=true; placementAnswer(!!(r&&r.ok), token); }};
  try{ def(Object.assign({}, c.beat), ctx); }
  catch(e){ console.warn('colocación: error en '+c.id, e); if(!answered){ answered=true; _pl.cur=null; _pl.i++; _plStep(); } }
}
/* Registra la respuesta del beat actual y avanza (la UI y los tests pasan por aquí). */
function placementAnswer(ok, token){
  if(!_pl.active || !_pl.cur) return;
  if(token!=null && token!==_pl.token) return;
  ok=!!ok;
  _pl.results.push({beat:_pl.cur.beat, ok:ok, d:_pl.cur.d});
  _pl.D = clamp(_pl.D + (ok?1:-1), RUNG_MIN, RUNG_MAX);
  _pl.cur=null; _pl.i++;
  _plStep();
}
function _plFinish(){
  const results=_pl.results.slice();
  _pl.active=false; _pl.token++; _pl.cur=null;
  const out=applyPlacement(results);
  const names=out.placed.map(id=>CONCEPT_BY_ID[id]&&CONCEPT_BY_ID[id].name).filter(Boolean).slice(0,3);
  const n=nextLevel();
  const start=n?('«'+esc(n.level.title)+'» en '+esc(TRACKS[n.track].name)):'el mapa';
  const msg = names.length
    ? 'Ya dominas '+names.map(esc).join(', ')+(out.placed.length>names.length?' y '+(out.placed.length-names.length)+' más':'')+'; empezaremos en '+start+'.'
    : 'Empezaremos desde el principio, en '+start+'. Es un buen sitio para arrancar: iremos paso a paso.';
  const body=$('#plBody'); if(!body) return;
  const bar=$('#plBar'); if(bar) bar.style.width='100%';
  $('#overlay').classList.remove('runner');
  body.innerHTML=
    '<div class="center pl-result">'+
      '<div class="fb-finish">'+mascotSVG(names.length?'cheer':'happy',104)+'</div>'+
      '<h3 style="font-size:24px;margin:10px 0 6px">¡Prueba completada!</h3>'+
      '<p class="pl-msg">'+msg+'</p>'+
      '<p class="tiny dim">'+out.correct+' de '+out.total+' respuestas acertadas. Puedes repetirla cuando quieras desde Ajustes.</p>'+
      '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn btn-primary" id="plDone" type="button">'+(n?'Empezar en '+esc(n.level.title):'Al mapa')+'</button></div>'+
    '</div>';
  const b=$('#plDone'); if(b){ b.onclick=()=>{ closeSheet(); go('map'); }; b.focus(); }
  const hdr=$('#plSkip'); if(hdr) hdr.classList.add('hidden');
  if(typeof renderAll==='function') renderAll();
}
function runPlacement(){
  const cands=_plCandidates();
  _pl.active=true; _pl.token++; _pl.i=0; _pl.D=PLACEMENT_START_RUNG; _pl.results=[]; _pl.used={}; _pl.cands=cands; _pl.cur=null;
  _plShell();
  _plStep();
}
/* Escape cierra la hoja: equivale a Omitir (el manejador global de 00-core hace closeSheet). */
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && _pl.active){ _pl.active=false; _pl.token++; _pl.cur=null; const p=placementState(); if(!p||!p.done){ state.placement={done:false, skipped:true, at:todayStr(), score:0}; save(); } }
}, true);

/* ---------- Ajustes y banner del mapa ---------- */
function syncFocusUI(){
  const an=$('#swAutoNext'); if(an) an.setAttribute('aria-checked', String(state.settings.autoNext!==false));
  const sw=$('#swFocus'); if(sw) sw.setAttribute('aria-checked', String(state.settings.focus!==false));
  const p=placementState(), b=$('#btnPlacement');
  if(b) b.textContent = p&&p.done ? 'Repetir prueba' : 'Hacer la prueba';
  const l=$('#placementLabel');
  if(l) l.textContent = p&&p.done ? 'Última vez: '+p.at+' ('+p.score+' %). Repetirla actualiza lo que ya dominas, sin quitarte nada.' : '8 minutos, sin nota: sirve para empezar donde toca.';
}
function renderFocusBanner(){
  let el=$('#focusBanner');
  if(state.settings.focus===false){ if(el) el.remove(); return; }
  const host=$('#mapIslands'); if(!host || !host.parentNode) return;
  if(!el){
    el=document.createElement('div'); el.id='focusBanner'; el.className='focus-banner';
    el.setAttribute('role','region'); el.setAttribute('aria-label','Ruta enfocada');
    host.parentNode.insertBefore(el, host);
  }
  const p=placementState(), goal=_focusGoal()==='cqr300'?'CQR 300':'CQR 100', left=focusedPathRemaining();
  el.innerHTML=
    '<div class="fb-txt"><strong>🎯 Ruta enfocada</strong>'+
    '<span class="tiny dim">Hacia '+goal+(left?': '+left+' nodo'+(left===1?'':'s')+' por delante.':'.')+(p&&p.done?'':' ¿Ya sabes algo? La prueba de 8 min salta lo que dominas.')+'</span></div>'+
    '<div class="fb-actions"><button class="btn btn-ghost btn-sm" id="fbPlace" type="button">'+(p&&p.done?'Repetir prueba':'Prueba de colocación')+'</button></div>';
  $('#fbPlace').onclick=()=>runPlacement();
}
(function(){
  const sw=$('#swFocus');
  if(sw) sw.onclick=function(){
    state.settings.focus = state.settings.focus===false;
    save(); syncFocusUI();
    if(typeof renderAll==='function') renderAll();
    toast(state.settings.focus?'Ruta enfocada activada':'Orden clásico de las islas','info',1800);
  };
  const an=$('#swAutoNext');
  if(an) an.onclick=function(){ state.settings.autoNext = state.settings.autoNext===false; save(); syncFocusUI(); toast(state.settings.autoNext!==false?'Avance automático activado':'Avance automático desactivado','info',1800); };
  const b=$('#btnPlacement');
  if(b) b.onclick=()=>runPlacement();
})();
