/* ============================================================
   MAPA
   ============================================================ */
function levelById(id){ return LEVELS.filter(l=>l.id===id)[0]; }
function trackLevels(t){ return LEVELS.filter(l=>l.track===t); }
/* «Dominado»: nodo normal (no jefe) cuyos conceptos están todos dominados (>=0.70, colocación o práctica real).
   Cuenta como superado para desbloquear, pero no se marca hecho ni da estrellas/XP: sigue jugable. */
function levelMasteredByPlacement(l){
  if(!l || l.boss || typeof levelConcepts!=='function') return false;
  if((state.progress[l.id]||{}).done) return false;
  try{ return _levelMastered(levelConcepts(l)); }catch(e){ return false; }
}
function isUnlocked(level, prevLevel){
  if(!prevLevel) return true;
  return !!(state.progress[prevLevel.id] && state.progress[prevLevel.id].done) || levelMasteredByPlacement(prevLevel);
}
/* Orden clásico: primer nodo sin completar en el orden de las islas. */
function legacyNextLevel(){
  for(const t of TRACK_KEYS){
    if(t==='cero' && !ceroActive()) continue;
    const ls = trackLevels(t);
    for(let i=0;i<ls.length;i++){
      const p = state.progress[ls[i].id];
      if(!p || !p.done) return {level:ls[i], track:t, index:i};
    }
  }
  return null;
}
/* Isla «Primeros pasos» (cero): se recomienda primero a quien empieza de cero. Deja de empujarla quien ya
   avanzó en otra isla o hizo la prueba de colocación (que puede saltarla). Sigue en el mapa para quien quiera. */
function ceroActive(){
  if(!TRACKS.cero) return false;
  const ls = ceroCoreLevels();   // solo los 13 niveles base son la ruta obligada; los cz2 (práctica con sabores) son opcionales
  if(!ls.some(l=>!(state.progress[l.id]||{}).done)) return false;
  if(state.placement && state.placement.done) return false;
  return !LEVELS.some(l=>l.track!=='cero' && (state.progress[l.id]||{}).done);
}
function ceroNextLevel(){
  const ls = ceroCoreLevels();
  for(let i=0;i<ls.length;i++) if(!(state.progress[ls[i].id]||{}).done) return {level:ls[i], track:'cero', index:i};
  return null;
}
/* Ruta enfocada (64-placement.js) salvo que se desactive en Ajustes; sin ruta, orden clásico. */
function nextLevel(){
  if(ceroActive()) return ceroNextLevel();
  if(state.settings && state.settings.focus===false) return legacyNextLevel();
  let n=null;
  if(typeof focusedNextLevel==='function'){ try{ n=focusedNextLevel(); }catch(e){ console.warn('ruta enfocada', e); } }
  return n || legacyNextLevel();
}
function trackProgress(t){
  const ls = trackLevels(t);
  const done = ls.filter(l=>(state.progress[l.id]||{}).done).length;
  const stars = ls.reduce((a,l)=>a+((state.progress[l.id]||{}).stars||0),0);
  return {done, total:ls.length, stars, max:ls.length*3};
}
/* Historias de isla (2 frases, Bit el robot). Se muestran una vez al abrir la isla. */
const TRACK_STORY = {
  cero:'¡Bienvenida, bienvenido! Bit te enseña desde cero: qué es un programa, qué es una variable y cómo se leen los errores. Sin prisas y con ejemplos de la vida diaria.',
  core:'Bit despierta en la Isla Fundamentos con un tornillo suelto y muchas ganas de aprender. Ayúdale a entender variables y lógica: ¡son los ladrillos de todo lo demás!',
  js:'En la Isla JavaScript todo se mueve: botones que saltan y páginas que reaccionan. Bit ha encontrado una chispa amarilla y no sabe qué hace, ¿le enseñas?',
  py:'La Isla Python es tranquila y está llena de serpientes amistosas que odian el desorden. Bit promete escribir código tan limpio que hasta ellas lo entenderán.',
  css:'En la Isla CSS el mundo es gris hasta que alguien le pone color. Bit lleva una brocha en el brazo y necesita tu ojo de diseñador para no pintarlo todo de rosa.',
  data:'Bajo la Isla Datos hay un archivo gigante que Bit no consigue ordenar. Con SQL puedes preguntarle lo que quieras y encontrar cualquier dato en un santiamén.',
  api:'La Isla APIs es un puerto donde llegan mensajes de todo el mundo en barquitos de datos. Bit hace de cartero, pero necesita saber cómo se piden y se entregan.',
  oop:'En la Isla POO viven los objetos: cada uno con su forma y sus trucos. Bit quiere fabricar un ejército de robots amigos, y para eso necesita planos: las clases.',
  html:'La Isla HTML y DOM es un esqueleto enorme esperando carne. Bit sabe poner etiquetas, pero a veces se le olvida cerrarlas y la página se vuelve un lío.',
  dbg:'La Isla Depuración está infestada de bichos, y Bit trae una lupa nueva. Cada bug que atrapes te hará más difícil de engañar, ¡a cazar!',
  algo:'En la Isla Lógica y algoritmos los acertijos van antes que el teclado. Bit descubrió que pensar un buen plan ahorra mil errores: ¿le ayudas a trazar el suyo?',
  world:'¡Mundo vivo! Aquí tú programas a Bit de verdad: avanzar, girar, repetir y llegar a la meta. Si te equivocas, él se ríe y vuelve a intentarlo.',
  lab:'El Laboratorio de Bit huele a cables quemados y a ideas nuevas. Aquí no solo practicas: construyes mini-proyectos que podrás descargar y enseñar a tus amigos.'
};
const mapOpen = {};
function islandOpen(t, nxt){
  if(t in mapOpen) return !!mapOpen[t];
  return !!(nxt && nxt.track===t);
}
function markStorySeen(t){
  if(!state.log || typeof state.log!=='object') state.log={};
  if(!state.log.storySeen || typeof state.log.storySeen!=='object') state.log.storySeen={};
  if(!state.log.storySeen[t]){ state.log.storySeen[t]=true; save(); }
}
function openIsland(t){
  mapOpen[t]=true;
  go('map');
  setTimeout(()=>{ const el=document.querySelector('section.island[data-track="'+t+'"]'); if(el) el.scrollIntoView({block:'start', behavior:state.settings.motion?'auto':'smooth'}); },60);
}
function scrollMapToCurrent(){
  requestAnimationFrame(()=>{
    const el=document.querySelector('#mapIslands .map-node.current');
    if(!el || !document.querySelector('#view-map.on')){ window.scrollTo({top:0}); return; }
    const r=el.getBoundingClientRect();
    window.scrollTo({top:Math.max(0, window.scrollY + r.top - window.innerHeight/2), behavior:state.settings.motion?'auto':'smooth'});
  });
}
function renderMap(){
  const box = $('#mapIslands');
  box.innerHTML = '';
  const nxt = nextLevel();
  const frag = document.createDocumentFragment();
  TRACK_KEYS.forEach(t=>{
    const cfg = TRACKS[t];
    const ls = trackLevels(t);
    const pr = trackProgress(t);
    const open = islandOpen(t, nxt);
    const sec = document.createElement('section');
    sec.className = 'island'+(open?'':' collapsed');
    sec.dataset.track = t;
    sec.style.setProperty('--tr', cfg.color);
    sec.innerHTML =
      '<div class="island-head" role="button" tabindex="0" aria-expanded="'+open+'">'+
        '<span class="ic">'+cfg.icon+'</span>'+
        '<div class="ih-txt"><h3>'+cfg.name+'</h3><div class="meta">'+pr.done+'/'+pr.total+' nodos · ⭐'+pr.stars+(pr.total-pr.done===1?' · ¡Te falta 1!':'')+'</div></div>'+
        '<div class="bar"><i style="width:'+(pr.total?Math.round(pr.done/pr.total*100):0)+'%"></i></div>'+
        '<span class="chev" aria-hidden="true">'+(open?'▾':'▸')+'</span>'+
      '</div>';
    {
      if(open && TRACK_STORY[t] && !(state.log&&state.log.storySeen&&state.log.storySeen[t])){
        const card = document.createElement('div');
        card.className = 'story-card'; card.dataset.track = t;
        card.innerHTML = '<span class="story-bit">'+mascotSVG('happy',52,true)+'</span>'+
          '<div class="story-txt"><b>'+esc(cfg.name)+'</b><p>'+esc(TRACK_STORY[t])+'</p>'+
          '<button type="button" class="btn btn-sm story-ok">¡Vamos!</button></div>';
        sec.appendChild(card);
      }
      const track = document.createElement('div');
      track.className = 'map-track';
      ls.forEach((l,i)=>{
        const p = state.progress[l.id]||{};
        const unlocked = isUnlocked(l, i?ls[i-1]:null);
        const isNext = nxt && nxt.level.id===l.id;
        const step = document.createElement('div');
        step.className = 'map-step';
        step.style.setProperty('--col', [2,1,2,3][i%4]);
        const mastered = !p.done && levelMasteredByPlacement(l);
        const stars = mastered ? '<span class="mastered-tag">Dominado ✓</span>' : [0,1,2].map(k=>'<i class="'+(k<(p.stars||0)?'on':'')+'">★</i>').join('');
        step.innerHTML =
          '<div class="map-link '+(p.done?'done':'')+'"></div>'+
          '<button class="map-node '+(p.done?'done':'')+(unlocked?'':' locked')+(isNext?' current':'')+(l.boss?' boss':'')+(mastered?' mastered':'')+'" '+
            'data-level="'+l.id+'" aria-label="'+esc(l.title)+'" '+(unlocked?'':'aria-disabled="true"')+'>'+
            '<span class="idx">'+(i+1)+'</span><span class="em">'+(l.boss?ic('crown'):l.icon)+'</span>'+(unlocked?'':ic('lock','lk'))+(p.done?'<span class="ck">'+ic('check')+'</span>':'')+
          '</button>'+
          '<div class="stars'+(mastered?' mastered':'')+'">'+stars+'</div>'+
          (isNext?'<span class="you-bit" aria-hidden="true">'+mascotSVG('happy',46,true)+'</span><span class="next-tag" aria-hidden="true">'+(state.levelsDone>0?'Siguiente paso':'Empieza aquí')+'</span>':'');
        track.appendChild(step);
      });
      if(typeof idScene==='function') track.style.backgroundImage = idScene(t, cfg.color);
      sec.appendChild(track);
      if(t==='lab' && open){
        const note = document.createElement('p');
        note.className = 'tiny dim lab-portfolio'; note.style.margin = 'var(--sp-3) 0 0';
        note.textContent = '🗂️ Tus proyectos terminados se juntan en «Mi portafolio» (Perfil) para que los enseñes.';
        sec.appendChild(note);
      }
    }
    frag.appendChild(sec);
  });
  box.appendChild(frag);
  $('#btnContinue').innerHTML = nxt ? ('<span class="jg-big">'+ic('play')+'¡JUGAR!</span><span class="jg-sub">'+(state.levelsDone>0?'Siguiente paso: ':'Empieza aquí: ')+esc(nxt.level.title)+'</span>') : '<span class="jg-big">'+ic('star')+'¡Aventura completada!</span>';
  $('#btnContinue').classList.toggle('pulse-next', !!nxt);
  $('#btnContinue').disabled = !nxt;
  if(typeof renderBonusBanner==='function') renderBonusBanner();
  if(typeof renderFocusBanner==='function') renderFocusBanner();
  if(typeof renderHabitChip==='function') renderHabitChip();
  if(typeof idAfterMap==='function') idAfterMap();
}
$('#mapIslands').addEventListener('click', e=>{
  const ok = e.target.closest('.story-ok');
  if(ok){ const c=ok.closest('.story-card'); markStorySeen(c.dataset.track); c.remove(); sfx('click'); return; }
  const head = e.target.closest('.island-head');
  if(head){
    const t = head.parentNode.dataset.track;
    mapOpen[t] = head.getAttribute('aria-expanded')!=='true';
    sfx('click'); renderMap(); return;
  }
  const b = e.target.closest('.map-node');
  if(!b) return;
  if(b.classList.contains('locked')){ toast('🔒 Completa el nodo anterior','warn'); sfx('bad'); return; }
  sfx('click');
  const l = levelById(b.dataset.level); if(l) markStorySeen(l.track);
  startLevel(b.dataset.level);
});
$('#mapIslands').addEventListener('keydown', e=>{
  if((e.key==='Enter'||e.key===' ') && e.target.classList && e.target.classList.contains('island-head')){ e.preventDefault(); e.target.click(); }
});
$('#btnContinue').addEventListener('click', ()=>{ if(typeof hfOn==='function' && hfOn() && window.hf){ hf.go(); return; } const n=nextLevel(); if(n) startLevel(n.level.id); else toast('🏆 ¡Te has completado todas las islas!','big'); });
$('#btnArcade').addEventListener('click', ()=>{ go('play'); const a=document.getElementById('arcadeList'); if(a) a.scrollIntoView({block:'start'}); });
$('#btnQuick').addEventListener('click', ()=>{
  const due = dueCards();
  if(due.length) runSession(due.slice(0,5).map(reviewBeat), {title:'Reto rápido', onEnd:()=>go('play')});
  else {
    const t = TRACK_KEYS.find(k=>(k!=='cero'||ceroActive()) && trackProgress(k).done<trackLevels(k).total) || 'core';
    const ls = trackLevels(t).filter(l=>!(state.progress[l.id]||{}).done);
    const l = ls[0];
    if(l) startLevel(l.id); else mascotSay('sleep','Nada pendiente por ahora.');
  }
});

/* ============================================================
   RUNNER (pantalla de reto)
   ============================================================ */
const runner = {beats:[], i:0, results:[], correct:0, perfect:0, title:'', onEnd:null, nodeId:null, wrongIds:[]};

function runSession(beats, opts){
  runner.beats = beats; runner.i = 0; runner.results = []; runner.correct = 0; runner.perfect = 0;
  runner.title = (opts&&opts.title)||'Reto'; runner.onEnd = (opts&&opts.onEnd)||null; runner.nodeId = (opts&&opts.nodeId)||null;
  runner.wrongIds = []; runner.xpEarned = 0;
  runner.cqr0 = (typeof computeCQRPrecise==='function') ? computeCQRPrecise() : 0;
  if(typeof metricsStart==='function') metricsStart();
  const ov = $('#overlay');
  ov.classList.add('on','runner');
  nextBeat();
}
function runnerHTML(inner){
  return '<div class="play-shell">'+
    '<div class="play-head">'+
      '<button class="btn btn-ghost btn-sm" id="rQuit" aria-label="Salir del reto">✕</button>'+
      '<div class="bar"><i id="rBar" style="width:'+Math.round(runner.i/runner.beats.length*100)+'%"></i></div>'+
      '<span class="pill" id="rCount">'+(runner.i+1)+'/'+runner.beats.length+'</span>'+
    '</div>'+
    '<div id="rBody">'+inner+'</div>'+
  '</div>';
}
function updateRunnerBar(){
  const b=$('#rBar'); if(b) b.style.width = Math.round(runner.i/runner.beats.length*100)+'%';
  const c=$('#rCount'); if(c) c.textContent = Math.min(runner.i+1,runner.beats.length)+'/'+runner.beats.length;
}
function nextBeat(){
  if(runner.i >= runner.beats.length){ return finishRunner(); }
  updateRunnerBar();
  const b = runner.beats[runner.i];
  const def = BEAT_TYPES[b.type];
  if(!def){ console.warn('beat desconocido: '+b.type); runner.i++; return nextBeat(); }
  def(b, makeBeatCtx(b));
  if(typeof uxBeatShown==='function'){ try{ uxBeatShown(b); }catch(e){ console.warn('ux', e); } }
}
/* ctx de un beat registrado: body = #rBody del runner; done es idempotente por beat */
function makeBeatCtx(beat){
  let finished=false; const t0=Date.now();
  if(!$('#rBody')) $('#sheet').innerHTML = runnerHTML('');
  const done=(r)=>{
    if(finished) return; finished=true;
    r = r||{};
    const ok = !!r.ok, hints = +r.hints||0, first = ok && r.firstTry!==false && !hints;
    state.totalQuizzes++;
    if(ok){
      const xp = r.hintsUsed ? 15 : 25;
      addXP(xp); runner.xpEarned += xp; addMomentum(r.hintsUsed?2:5);
      if(beat.track) markPractice(beat.track);
      state.totalCorrect++; runner.correct++;
      if(state.counts && beat.type && beat.type in state.counts) state.counts[beat.type]++;
      if(first) runner.perfect++;
    } else if(beat.id) runner.wrongIds.push(beat.id);
    if(typeof cqNoteResult==='function') cqNoteResult(beat.id, ok);
    const rec = hints?{ok, first, hints}:{ok, first};
    if(ok && r.extraStar) rec.extraStar = true;
    runner.results.push(rec);
    cqrFromBeat(beat, ok, hints||r.hintsUsed);
    if(typeof metricsBeat==='function') metricsBeat(ok, Date.now()-t0);
    if(beat.id) updateSM2(beat.id, ok ? (r.hintsUsed?3:5) : 1);
    runner.i++; nextBeat();
  };
  return {body:$('#rBody'), done};
}
function reviewBeat(c){
  return ACTIVITIES[c.id] ? Object.assign({}, ACTIVITIES[c.id]) : {type:'q', q:shuffleOpts(c)};
}
function quitRunner(onLeft){
  const leave=()=>{
    $('#overlay').classList.remove('on','runner');
    $('#sheet').innerHTML='';
    renderAll();
    if(typeof metricsRunnerEnd==='function') metricsRunnerEnd('quit');
    if(typeof onLeft==='function') onLeft();
  };
  if(!runner.nodeId || runner.i===0){ leave(); return; }
  askYesNo('¿Sales del reto?',
    'Lo que lleves hasta aquí no se guarda en este nodo, pero todo tu resto de progreso se queda intacto.',
    'Salir', leave);
}
document.addEventListener('click', e=>{
  if(e.target.id==='rQuit') quitRunner();
});

/* ---------- Beat: pregunta ---------- */
function renderQBeat(rawQ){
  const q = shuffleOpts(rawQ);
  const stem = q.isText ? '<div class="q-text">'+esc(q.code)+'</div>' : '<div class="q-code">'+esc(q.code)+'</div>';
  const keys = ['A','B','C','D'];
  const html = runnerHTML(
    '<span class="q-lang">'+esc(q.lang||'')+' · '+esc(TRACKS[q.track]?TRACKS[q.track].name:'')+'</span>'+
    '<h3 class="q-stem">¿Cuál es la respuesta?</h3>'+
    stem+
    '<div class="opts" id="rOpts">'+
      q.opts.map((o,i)=>'<button class="opt" data-i="'+i+'"><span class="k">'+keys[i]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+
    '</div>'+
    '<div class="row" style="margin-top:14px"><button class="btn btn-ghost btn-sm" id="rHint">💡 Pista</button></div>'+
    '<div class="fb" id="rFb"></div>'+
    '<div class="row" style="margin-top:14px"><button class="btn btn-primary btn-block hidden" id="rNext">Siguiente →</button></div>'
  );
  $('#sheet').innerHTML = html;
  let answered=false, tries=0, hinted=false; const t0=Date.now(); let wrongAt=0;
  const fb=$('#rFb');
  $('#rHint').onclick=()=>{
    hinted=true;
    fb.className='fb show'; fb.innerHTML=mascotFb('think')+'<b>Pista:</b> '+esc(q.exp||'Piensa en el comportamiento, no en la sintaxis.');
    sfx('click');
  };
  $('#rOpts').addEventListener('click', e=>{
    const b=e.target.closest('.opt'); if(!b||answered) return;
    answered=true; tries++;
    state.totalQuizzes++;      // cuenta el intento, acierte o no
    const i=+b.dataset.i;
    const ok = i===q.ans;
    const all = $$('#rOpts .opt');
    all.forEach(x=>x.disabled=true);
    if(ok){
      b.classList.add('good'); sfx('ok'); haptic(12);
      const xp = hinted ? 15 : 25;
      addXP(xp); runner.xpEarned += xp; addMomentum(hinted?2:5); markPractice(q.track);
      state.totalCorrect++;
      updateSM2(q.id, hinted?3:5);
      runner.results.push({ok:true, first:tries===1});
      cqrFromBeat({type:'q',q:q,id:q.id,track:q.track}, true, hinted);
      if(typeof metricsBeat==='function') metricsBeat(true, Date.now()-t0);
      if(tries===1) runner.perfect++;
      burstFrom(b,'#2ee6a8',8);
      fb.className='fb show ok';
      fb.innerHTML=mascotFb('cheer')+'<span class="xp">✓ +'+xp+' XP</span>'+(hinted?' <span class="dim">(con pista)</span>':'')+cqWhyHTML({item:{type:'q',q:q}, ok:true, first:tries===1&&!hinted});
      cqNoteResult(q.id, true);
      const nxt=$('#rNext'); nxt.classList.remove('hidden'); nxt.textContent='Entendido →'; try{ nxt.focus(); }catch(e){}
      if(typeof cqAutoNext==='function') cqAutoNext(nxt, {item:{type:'q',q:q}, ok:true, first:tries===1&&!hinted});
    } else {
      b.classList.add('bad'); sfx('bad'); haptic(30);
      if(all[q.ans]) all[q.ans].classList.add('good');
      runner.results.push({ok:false, first:false});
      cqrFromBeat({type:'q',q:q,id:q.id,track:q.track}, false, false);
      wrongAt=Date.now();
      if(typeof metricsBeat==='function') metricsBeat(false, wrongAt-t0);
      updateSM2(q.id, tries>=2?1:2);
      fb.className='fb show bad';
      cqRecordMistake({type:'q',q:q}, q.opts[i]);
      fb.innerHTML=mascotFb('oops')+'La correcta está marcada en verde.'+cqWhyHTML({item:{type:'q',q:q}, ok:false, picked:q.opts[i]})+
        '<div class="row" style="margin-top:10px"><button class="btn btn-primary btn-block" id="rSkip">Entendido →</button></div>';
      const sk=$('#rSkip'); if(sk){ try{ sk.focus(); }catch(e){} }
      if(sk) sk.onclick=()=>{ if(Date.now()-wrongAt<METRICS_FAST_MS && typeof metricsSkip==='function') metricsSkip(); runner.i++; nextBeat(); };
      $('#rNext').classList.add('hidden');
    }
    updateRunnerBar();
  });
  $('#rNext').onclick=()=>{ runner.i++; nextBeat(); };
}

/* ---------- Beat: ordenar bloques ---------- */
const BS = {puzzle:null, order:[], sel:null};
function renderBlockBeat(puzzle){
  BS.puzzle = puzzle; BS.order = new Array(puzzle.blocks.length).fill(null); BS.sel = null; BS.wrongNoted = false;
  const html = runnerHTML(
    '<span class="q-lang">🧩 Bloques · '+esc(TRACKS[puzzle.track]?TRACKS[puzzle.track].name:'')+'</span>'+
    '<h3 class="q-stem">'+esc(puzzle.title)+'</h3>'+
    '<p class="hint-line">'+esc(puzzle.prompt)+'</p>'+
    '<p class="tiny muted" style="margin:-8px 0 12px">Toca un bloque y luego una ranura (o arrástralo con el dedo).</p>'+
    '<div id="rSlots"></div>'+
    '<div class="card-title" style="margin:18px 0 8px">Bloques sueltos</div>'+
    '<div class="blocks" id="rTray"></div>'+
    '<div class="row" style="margin-top:8px"><button class="btn btn-ghost btn-sm" id="bHint">💡 Pista</button>'+
    '<button class="btn btn-ghost btn-sm" id="bReset">↺ Reiniciar</button></div>'+
    '<div class="fb" id="rFb"></div>'+
    '<div class="row" style="margin-top:14px"><button class="btn btn-primary btn-block" id="bOk">Comprobar orden</button></div>'
  );
  $('#sheet').innerHTML = html;
  drawBlocks();
  $('#bReset').onclick=()=>{ BS.order=new Array(puzzle.blocks.length).fill(null); BS.sel=null; drawBlocks(); };
  $('#bHint').onclick=()=>{
    const fb=$('#rFb');
    const firstEmpty = BS.order.indexOf(null);
    if(firstEmpty>=0){ BS.order[firstEmpty]=firstEmpty; drawBlocks(); }
    fb.className='fb show'; fb.innerHTML=mascotFb('think')+'<b>Pista:</b> '+esc(puzzle.exp);
    sfx('click');
  };
  $('#bOk').onclick=()=>{
    const fb=$('#rFb');
    if(BS.order.some(x=>x===null)){ fb.className='fb show bad'; fb.innerHTML='Coloca todos los bloques antes de comprobar.'; sfx('bad'); return; }
    let ok=true;
    BS.order.forEach((v,i)=>{ if(v!==i) ok=false; });
    if(ok){
      sfx('big'); haptic(20); confetti(30);
      addXP(40); runner.xpEarned += 40; addMomentum(6); markPractice(puzzle.track);
      runner.results.push({ok:true, first:true}); runner.perfect++;
      cqrFromBeat({type:'block',puzzle:BS.puzzle,track:BS.puzzle&&BS.puzzle.track,id:BS.puzzle&&BS.puzzle.id}, true, false);
      state.totalQuizzes++; state.totalCorrect++;
      fb.className='fb show ok';
      fb.innerHTML=mascotFb('cheer')+'<span class="xp">✓ ¡Orden correcto! +40 XP</span>'+cqWhyHTML({item:{type:'block',puzzle:puzzle}, ok:true, first:true});
      $('#bOk').classList.add('hidden');
      $('#bHint').classList.add('hidden');
      $('#bReset').classList.add('hidden');
      const nx=document.createElement('button');
      nx.className='btn btn-primary btn-block'; nx.id='rNext'; nx.textContent='Siguiente →'; nx.style.marginTop='14px';
      nx.textContent='Entendido →';
      nx.onclick=()=>{ runner.i++; nextBeat(); };
      $('#rBody').appendChild(nx); try{ nx.focus(); }catch(e){}
    } else {
      sfx('bad');
      $$('#rSlots .slot').forEach((s,i)=>{
        const block = s.querySelector('.block');
        if(block) block.classList.add(BS.order[i]===i?'good':'bad');
      });
      fb.className='fb show bad';
      if(!BS.wrongNoted){ BS.wrongNoted=true; cqRecordMistake({type:'block',puzzle:puzzle}); }
      fb.innerHTML=mascotFb('oops')+'<b>✗ Casi.</b> Hay bloques en posición incorrecta.'+cqWhyHTML({item:{type:'block',puzzle:puzzle}, ok:false, answer:''});
    }
  };
}
function drawBlocks(){
  const slots=$('#rSlots'), tray=$('#rTray');
  if(!slots||!tray) return;
  slots.innerHTML = BS.puzzle.blocks.map((_,i)=>{
    const v=BS.order[i];
    if(v===null) return '<div class="slot" data-slot="'+i+'"><span class="num">'+(i+1)+'</span><span>Elige un bloque</span></div>';
    const b=BS.puzzle.blocks[v];
    return '<div class="slot filled" data-slot="'+i+'"><span class="num">'+(i+1)+'</span>'+
      '<div class="block" data-idx="'+v+'" data-kind="'+b.kind+'"><span class="grab">⠿</span><span>'+esc(b.t)+'</span></div></div>';
  }).join('');
  const used = BS.order.filter(x=>x!==null);
  tray.innerHTML = BS.puzzle.blocks.map((b,i)=>{
    if(used.indexOf(i)>=0) return '';
    return '<div class="block '+(BS.sel===i?'sel':'')+'" data-idx="'+i+'" data-kind="'+b.kind+'"><span class="grab">⠿</span><span>'+esc(b.t)+'</span></div>';
  }).join('');
}
function bsPlace(idx, fromSlot, toSlot){
  const has=v=>v!==null && v!==undefined;
  if(has(fromSlot)){
    // Si el destino ya tenía un bloque, se intercambian: nada se pierde.
    const displaced = has(toSlot) ? BS.order[toSlot] : null;
    BS.order[fromSlot] = has(displaced) ? displaced : null;
  }
  if(has(toSlot)) BS.order[toSlot]=idx;
  BS.sel=null;
  sfx('drop');
  drawBlocks();
}
function bsSelect(idx){
  if(BS.sel===idx){ BS.sel=null; drawBlocks(); return; }
  BS.sel=idx; sfx('click'); drawBlocks();
}
document.addEventListener('click', e=>{
  const slot = e.target.closest('#rSlots .slot');
  if(slot && $('#overlay').classList.contains('on') && BS.puzzle){
    const to = +slot.dataset.slot;
    if(BS.sel!==null){ bsPlace(BS.sel, null, to); return; }
    const blk = slot.querySelector('.block');
    if(blk){ bsPlace(+blk.dataset.idx, to, null); }
    return;
  }
  const blk = e.target.closest('#rTray .block');
  if(blk && BS.puzzle){ bsSelect(+blk.dataset.idx); }
});
/* Arrastrar y soltar (ratón y táctil) */
(function initDrag(){
  let dragEl=null, ghost=null, startX=0, startY=0, moving=false, srcIdx=null, fromSlot=null;
  document.addEventListener('pointerdown', e=>{
    const b=e.target.closest('.block'); if(!b || !BS.puzzle) return;
    if(e.button!==undefined && e.button!==0) return;
    srcIdx=+b.dataset.idx;
    const sl=b.closest('.slot');
    fromSlot=sl?+sl.dataset.slot:null;
    startX=e.clientX; startY=e.clientY; moving=false; dragEl=b;
  });
  document.addEventListener('pointermove', e=>{
    if(!dragEl) return;
    const dx=e.clientX-startX, dy=e.clientY-startY;
    if(!moving && Math.abs(dx)+Math.abs(dy)>7){
      moving=true;
      const r=dragEl.getBoundingClientRect();
      ghost=dragEl.cloneNode(true);
      ghost.style.position='fixed'; ghost.style.zIndex='400'; ghost.style.pointerEvents='none';
      ghost.style.width=r.width+'px'; ghost.style.left=r.left+'px'; ghost.style.top=r.top+'px';
      ghost.style.opacity='.92';
      document.body.appendChild(ghost);
      dragEl.classList.add('dragging'); dragEl.style.pointerEvents='none';
    }
    if(moving && ghost){ ghost.style.left=(e.clientX-ghost.offsetWidth/2)+'px'; ghost.style.top=(e.clientY-ghost.offsetHeight/2)+'px'; }
  });
  const end= e=>{
    if(!dragEl) return;
    if(ghost){ ghost.remove(); ghost=null; }
    dragEl.classList.remove('dragging'); dragEl.style.pointerEvents='';
    const wasMoving=moving, idx=srcIdx, fs=fromSlot;
    dragEl=null; moving=false; srcIdx=null; fromSlot=null;
    if(!wasMoving) return;                       // fue un clic: lo gestiona el click
    const el=document.elementFromPoint(e.clientX,e.clientY);
    const slot=el&&el.closest?el.closest('#rSlots .slot'):null;
    const tray=el&&el.closest?el.closest('#rTray'):null;
    if(slot) bsPlace(idx, fs, +slot.dataset.slot);
    else if(tray) bsPlace(idx, fs, null);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

/* ---------- Fin del reto ---------- */
function finishRunner(){
  if(typeof metricsRunnerEnd==='function') metricsRunnerEnd('finish');
  const total = runner.beats.length;
  const good = runner.results.filter(r=>r.ok).length;
  const perfect = runner.perfect;
  let stars = 0;
  if(good===total) stars=3; else if(good/total>=0.6) stars=2; else if(good>0) stars=1;
  const base = runner.nodeId ? (30 + total*15 + perfect*10) : 0;
  if(base){ addXP(base); addGems(stars); }
  addMomentum(stars*5);
  if(runner.nodeId){
    const l=levelById(runner.nodeId);
    const prev=state.progress[runner.nodeId]||{stars:0,done:false};
    state.progress[runner.nodeId]={done:true, stars:Math.max(prev.stars||0,stars), best:Math.max(prev.best||0,good)};
    // bossWon: solo cuenta una victoria real (el nodo sigue "hecho" para desbloquear, sin culpa)
    if(l && l.boss){
      const hasBossBeat = runner.beats.some(b=>b&&b.type==='boss');
      const won = hasBossBeat ? runner.results.some((r,i)=>r.ok && runner.beats[i] && runner.beats[i].type==='boss') : stars>=2;
      state.progress[runner.nodeId].bossWon = !!(prev.bossWon || won);
    }
    state.levelsDone = Object.keys(state.progress).filter(k=>(state.progress[k]||{}).done).length;
    state.bossesDone = LEVELS.filter(l=>l.boss && (state.progress[l.id]||{}).done).length;
  }
  /* Dificultad adaptativa por resultado y cofre tras nodo completado. */
  const nodeTrack = runner.nodeId && levelById(runner.nodeId) ? levelById(runner.nodeId).track : null;
  runner.results.forEach((r,i)=>{ const b=runner.beats[i]; const tr=(b&&b.track)||nodeTrack; if(tr) adaptRung(tr, !!r.ok, !!r.first); });
  if(runner.nodeId) awardChest(rollChest());
  updateCqr();
  checkBadges();
  save(); renderAll();
  if(typeof blockRunnerFinished==='function' && blockRunnerFinished()) return;
  const l = runner.nodeId?levelById(runner.nodeId):null;
  const next = nextLevel();
  const cqrGain = (typeof computeCQRPrecise==='function' && runner.cqr0>0) ? Math.max(0, computeCQRPrecise()-runner.cqr0) : null;
  const html =
    '<div class="center">'+
      '<div class="fb-finish">'+mascotSVG(stars===3?'cheer':stars===2?'happy':'oops',104)+'</div>'+
      '<h3 style="font-size:24px;margin:10px 0 4px">'+(l?esc(l.title):esc(runner.title||'Reto completado'))+'</h3>'+
      (runner.nodeId?('<div class="stars-big" style="font-size:34px;letter-spacing:4px;color:var(--amber)">'+[0,1,2].map(k=>'<i style="--k:'+k+'" class="'+(k<stars?'pop':'off')+'">★</i>').join('')+'</div>'):'')+
      '<p class="tiny dim" style="margin-top:8px">'+good+' de '+total+' retos a la primera</p>'+
      '<p style="font-size:var(--fs-xl);font-weight:900;color:var(--t-amber);margin:14px 0">'+
        (runner.nodeId? ('+'+base+' XP · +'+stars+' 💎') : ('+'+runner.xpEarned+' XP'))+
        (cqrGain!==null ? ' · <span id="fCqr" class="cqr-gain">+'+cqrGain.toFixed(1)+' CQR</span>' : '')+'</p>'+
      '<div class="row" style="justify-content:center">'+
        '<button class="btn btn-ghost" id="fMap">🗺️ Al mapa</button>'+
        (next? '<button class="btn btn-primary" id="fNext">Siguiente: '+esc(next.level.title)+' →</button>':'')+
      '</div>'+
    '</div>';
  $('#sheet').innerHTML = html;
  $('#overlay').classList.remove('runner');
  if(stars===3){ confetti(70); sfx('win'); }
  else { confetti(30); sfx('big'); }
  $('#fMap').onclick=()=>{ closeSheet(); go('map'); };
  if($('#fNext')) $('#fNext').onclick=()=>{ closeSheet(); startLevel(next.level.id); };
  if(typeof hfAfter==='function') hfAfter('mission');
}

/* ---------- Nodo del mapa ---------- */
function levelBeatsRaw(l){
  const beats=[];
  if(l.steps){
    const rung = (state.rung&&state.rung[l.track])||3;
    l.steps.forEach(st=>{
      if(st.minRung!=null && rung<st.minRung) return;
      if(st.maxRung!=null && rung>st.maxRung) return;
      if(st.ref){
        const a=ACTIVITIES[st.ref];
        if(!a){ console.warn('actividad no encontrada: '+st.ref); return; }
        beats.push(Object.assign({}, a));
      } else if(st.type==='q'){
        const q=QBY_ID[st.id];
        if(!q){ console.warn('pregunta no encontrada: '+st.id); return; }
        beats.push({type:'q', q:shuffleOpts(q)});
      }
    });
    return beats;
  }
  if(l.block){
    const p = BLOCKS.filter(b=>b.id===l.block)[0];
    if(p) beats.push({type:'block', puzzle:p});
  }
  let qs = l.qids.map(q=>QBY_ID[q]).filter(Boolean).map(shuffleOpts);
  if(qs.length<2){
    const extra = shuffle(ALL_QUESTIONS.filter(q=>q.track===l.track && l.qids.indexOf(q.id)<0)).slice(0,3-qs.length);
    qs = qs.concat(extra);
  }
  if(!qs.length) qs = shuffle(ALL_QUESTIONS).slice(0,3);
  qs.forEach(q=>beats.push({type:'q', q}));
  return beats;
}
function startLevel(id){
  const l=levelById(id);
  if(!l) return;
  const beats=levelBeats(l, true);
  if(!beats.length){ toast('Nodo sin contenido para tu nivel','info'); return; }
  runSession(beats, {title:l.title, nodeId:id});
}

/* ============================================================
   JUGAR — misiones, repasos, bloques, escribidor, drills
   ============================================================ */
function renderPlay(){
  const missions=[
    {ic:'⚡', t:'Calentamiento 10 min', d:'Juega 10 minutos seguidos; el contador va solo', r:'+100 XP', done:state.presenceToday, act:()=>toast('Sigue jugando: el contador va solo ⏱','info')},
    {ic:'🧩', t:'Repaso SM-2', d:dueCards().length+' tarjetas para no olvidar lo aprendido', r:'XP según dominio', done:dueCards().length===0, act:()=>runReview()},
    {ic:'🗺️', t:'Aventura', d:'Vuelve al mapa y sigue con tu siguiente misión', r:'⭐ y gemas', done:false, act:()=>go('map')},
    {ic:'⌨️', t:'Modo escribidor', d:'3 retos donde escribes código tú mismo', r:'+40-80 XP c/u', done:state.codeDate===todayStr()&&(state.codeCount||0)>=3, act:()=>runCodeChallenge()},
    {ic:'🤖', t:'Mundo vivo', d:'Dale órdenes a Bit con código hasta que llegue a la meta', r:'⭐ y gemas', done:trackLevels('world').length>0&&trackProgress('world').done>=trackLevels('world').length, act:()=>{ const l=trackLevels('world').filter(x=>!(state.progress[x.id]||{}).done)[0]; if(l){ markStorySeen('world'); startLevel(l.id); } else openIsland('world'); }},
    {ic:'🧪', t:'Laboratorio', d:'Construye mini-proyectos que puedes enseñar', r:'Insignias', done:false, act:()=>openIsland('lab')},
    {ic:'🛠️', t:'Desafío de práctica', d:'Un problema real para resolver con tu código', r:'+60-100 XP', done:(state.drillsDate===todayStr()&&state.drillsToday>=1), act:()=>openDrill()},
  ];
  const ml=$('#missionList'); ml.innerHTML='';
  missions.forEach(m=>{
    const b=document.createElement('button');
    b.className='mission'+(m.done?' done':'');
    b.innerHTML='<span class="m-ic">'+m.ic+'</span><span class="m-body"><span class="m-title">'+esc(m.t)+'</span><span class="m-desc">'+esc(m.d)+'</span></span>'+
                '<span class="m-reward">'+esc(m.r)+'</span><span class="m-go">'+(m.done?'✓':'→')+'</span>';
    b.onclick=()=>{ if(m.done){ toast('Ya lo tienes hecho ✓','info'); return; } sfx('click'); m.act(); };
    ml.appendChild(b);
  });

  const due=dueCards();
  $('#dueSummary').textContent = due.length ? 'Tienes '+due.length+' tarjetas que repasan justo cuando estás a punto de olvidarlas.' : 'Todo al día: no hay nada pendiente. Puedes practicar de más o avisar al mapa.';
  $('#pillDue').textContent = due.length+' repasos';
  const bt=dueByTrack();
  const tr=$('#dueTracks'); tr.innerHTML='';
  TRACK_KEYS.forEach(k=>{
    if(!bt[k]) return;
    const cfg=TRACKS[k];
    const row=document.createElement('div');
    row.className='row'; row.style.justifyContent='space-between';
    row.innerHTML='<span class="pill" style="border-color:'+cfg.color+'55">'+cfg.icon+' '+cfg.short+'</span><b class="tiny">'+bt[k]+' pendientes</b>';
    tr.appendChild(row);
  });

  const bl=$('#blockList'); bl.innerHTML='';
  TRACK_KEYS.forEach(k=>{
    const p = BLOCKS.filter(b=>b.track===k)[0];
    if(!p) return;
    const cfg=TRACKS[k];
    const b=document.createElement('button');
    b.className='mission';
    b.innerHTML='<span class="m-ic">🧩</span><span class="m-body"><span class="m-title">'+esc(p.title)+'</span><span class="m-desc">'+cfg.icon+' '+cfg.name+' · '+p.blocks.length+' bloques</span></span><span class="m-go">→</span>';
    b.onclick=()=>{ sfx('click'); runSession([{type:'block',puzzle:p}], {title:p.title}); };
    bl.appendChild(b);
  });

  const cl=$('#codeList'); cl.innerHTML='';
  const mk=document.createElement('button');
  mk.className='mission';
  mk.innerHTML='<span class="m-ic">⌨️</span><span class="m-body"><span class="m-title">Escribir código de verdad</span><span class="m-desc">3 retos · con pistas y sin castigos</span></span><span class="m-go">→</span>';
  mk.onclick=()=>{ sfx('click'); runCodeChallenge(); };
  cl.appendChild(mk);

  const dl=$('#drillList'); dl.innerHTML='';
  shuffle(DRILLS).slice(0,3).forEach(d=>{
    const b=document.createElement('button');
    b.className='mission';
    b.innerHTML='<span class="m-ic">🛠️</span><span class="m-body"><span class="m-title">'+esc(d.skill)+' · '+esc(d.lang)+'</span><span class="m-desc">'+esc(d.prompt)+'</span></span><span class="m-reward">+'+d.xp+'</span>';
    b.onclick=()=>{ sfx('click'); openDrill(d); };
    dl.appendChild(b);
  });

  if(typeof renderMiniCards==='function') renderMiniCards();

  const mg=$('#masteryGrid'); mg.innerHTML='';
  TRACK_KEYS.forEach(k=>{
    const cfg=TRACKS[k];
    const pct=Math.round(freshness(k)*100);
    const el=document.createElement('div');
    el.className='mt';
    el.innerHTML='<div class="v" style="color:'+cfg.color+'">'+esc(state.skills[k])+'</div><div class="l">'+cfg.short+'</div>'+
      '<div class="trackbar"><i style="width:'+pct+'%;background:'+cfg.color+'"></i></div>';
    mg.appendChild(el);
  });
}
$('#btnReview').onclick=()=>runReview();

function runReview(){
  const beats = typeof interleavedReview==='function' ? interleavedReview(5) : [];
  if(!beats.length){ mascotSay('sleep','Nada pendiente hoy: descansa o juega un reto libre.'); sfx('ok'); return; }
  runSession(beats, {title:'Repaso espaciado'});
}

/* ---------- Drill ---------- */
function openDrill(d){
  if(!d) d = DRILLS[Math.floor(Math.random()*DRILLS.length)];
  openSheet(
    '<h3>🛠️ Desafío de práctica</h3>'+
    '<span class="q-lang">'+esc(d.lang)+' · '+esc(d.skill)+'</span>'+
    '<div class="q-text">'+esc(d.prompt)+'</div>'+
    '<p class="tiny dim" style="margin-bottom:10px">💡 '+esc(d.hint)+'</p>'+
    '<p class="tiny dim" style="margin-bottom:16px">Resuélvelo en tu editor y marca cómo te fue (sin castigo):</p>'+
    '<div class="opts">'+
      '<button class="opt" id="dOk"><span class="k">✓</span><span class="txt">Lo resolví sin ayuda</span></button>'+
      '<button class="opt" id="dMid"><span class="k">~</span><span class="txt">Necesité la pista</span></button>'+
      '<button class="opt" id="dBad"><span class="k">✗</span><span class="txt">No lo conseguí (sigo practicando)</span></button>'+
    '</div>'
  );
  const done=(mult,txt)=>{
    const xp=Math.round(d.xp*mult);
    if(xp>0){ addXP(xp); markPractice(d.lang==='JS'?'js':d.lang==='Python'?'py':d.lang==='CSS'?'css':'data'); addMomentum(6); }
    state.drillsToday=(state.drillsDate===todayStr()?state.drillsToday:0)+1; state.drillsDate=todayStr();
    save(); renderAll(); toast(txt+' '+(xp?'+'+xp+' XP':''),'info'); sfx('ok'); closeSheet();
  };
  $('#dOk').onclick=()=>done(1,'🛠️ ¡Bien!');
  $('#dMid').onclick=()=>done(.6,'👍 Con pista');
  $('#dBad').onclick=()=>done(0,'💪 Sigue');
}

/* ---------- Modo escribidor ---------- */
function runCodeChallenge(){
  const qs = shuffle(CODE_CH).slice(0,3);
  let i=0, gain=0, hits=0;
  const draw=()=>{
    if(i>=qs.length){
      addXP(gain);
      state.codeCount=(state.codeDate===todayStr()?state.codeCount:0)+hits; state.codeDate=todayStr();
      checkBadges(); save(); renderAll();
      openSheet('<div class="center"><div style="font-size:56px">'+(hits===qs.length?'🏆':'💪')+'</div>'+
        '<h3 style="justify-content:center">'+hits+'/'+qs.length+' bien escritos</h3>'+
        '<p style="color:var(--amber);font-weight:900;font-size:20px;margin:10px 0">+'+gain+' XP</p>'+
        '<button class="btn btn-primary" id="ccClose">Cerrar</button></div>');
      $('#ccClose').onclick=closeSheet;
      if(hits===qs.length){ confetti(60); sfx('win'); }
      return;
    }
    const c=qs[i]; let tries=0, hinted=false;
    openSheet(
      '<span class="q-lang">'+esc(c.lang)+' · '+esc(c.skill)+' · '+(i+1)+'/'+qs.length+'</span>'+
      '<h3>⌨️ Escribe el código</h3>'+
      '<div class="q-text">'+esc(c.p)+'</div>'+
      '<input id="cIn" class="code-in" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="escribe aquí…" data-autofocus>'+
      '<div class="chips" id="cCh"></div>'+
      '<div class="fb" id="cFb"></div>'+
      '<div class="row" style="margin-top:10px"><button class="btn btn-ghost" id="cHint">💡 Pista</button>'+
      '<button class="btn btn-primary" style="flex:1" id="cOk">Comprobar</button></div>'
    );
    const inp=$('#cIn'), fb=$('#cFb');
    c.ch.forEach(t=>{
      const b=document.createElement('button'); b.className='chip-code'; b.textContent=t.trim()||t;
      b.onclick=()=>{ inp.value+=t; inp.focus(); sfx('click'); };
      $('#cCh').appendChild(b);
    });
    $('#cHint').onclick=()=>{ hinted=true; fb.className='fb show'; fb.innerHTML=mascotFb('think')+esc(c.hint); };
    const norm=v=>v.toLowerCase().replace(/\s+/g,'');
    const go=()=>{
      const v=norm(inp.value); if(!v) return;
      if(c.ok.every(r=>r.test(v))){
        sfx('ok'); const x=Math.round(c.xp*(hinted?.6:1)*(tries?.7:1));
        gain+=x; hits++; markPractice(c.track); addMomentum(5);
        fb.className='fb show ok'; fb.innerHTML=mascotFb('cheer')+'<span class="xp">✓ ¡Funciona! +'+x+' XP</span>';
        inp.disabled=true;
        setTimeout(()=>{ if($('#overlay').classList.contains('on')){ i++; draw(); } },1100);
      } else {
        sfx('bad'); tries++;
        inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
        if(tries>=3){
          fb.className='fb show bad'; fb.innerHTML=mascotFb('oops')+'Solución: <code>'+esc(c.sol)+'</code>';
          inp.disabled=true;
          setTimeout(()=>{ if($('#overlay').classList.contains('on')){ i++; draw(); } },2800);
        } else {
          fb.className='fb show bad';
          fb.innerHTML = mascotFb(tries===1?'oops':'think')+(tries===1 ? 'Casi. Revisa símbolos y comillas.' : esc(c.hint));
        }
      }
    };
    $('#cOk').onclick=go;
    inp.onkeydown=e=>{ if(e.key==='Enter') go(); };
  };
  draw();
}

/* ============================================================
   ARENA
   ============================================================ */
const arenaChannel = ('BroadcastChannel' in window) ? new BroadcastChannel('codequest_arena_v6') : null;
const myId = 'p' + Math.random().toString(36).slice(2,8).toUpperCase();

const ARENA_GAMES = {
  duel:  {name:'Duelo de Código', emoji:'⚔️', desc:'Responde más rápido', rounds:5, color:'var(--cyan)'},
  memory:{name:'Memoria de Código', emoji:'🧠', desc:'Memoriza el patrón', rounds:4, color:'var(--violet)'},
  bugs:  {name:'Cacería de Bugs', emoji:'🐛', desc:'Encuentra el error', rounds:4, color:'var(--rose)'},
  match: {name:'Parejas de Conceptos', emoji:'🎯', desc:'Concepto ↔ función', rounds:5, color:'var(--amber)'},
};
const MEMORY_POOL = [
  ['const','let','var','function','return','class'],
  ['map','filter','reduce','find','some','every'],
  ['===','!==','==','!=','>','<='],
  ['[]','{}','()','=>','...','?.'],
  ['.push()','.pop()','.shift()','.unshift()','.slice()','.splice()'],
  ['async','await','then','catch','Promise','resolve'],
  ['null','undefined','NaN','false','0','""'],
  ['if','else','switch','case','default','break'],
  ['SELECT','INSERT','UPDATE','DELETE','JOIN','GROUP'],
  ['GET','POST','PUT','PATCH','DELETE','HEAD'],
  ['class','extends','super','this','static','constructor'],
  ['int','float','str','bool','list','dict'],
];

let arena = {mode:null, roomCode:null, opponentId:null, difficulty:null, game:null,
  questions:[], idx:0, myScore:0, oppScore:0, myTime:0, oppTime:0,
  qStartTime:0, showTimeout:null, qTimeout:null, waitingForOpp:false, oppDone:false, oppResult:null};

function arenaShuffle(a){ return shuffle(a); }
function arenaCode(){ const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s=''; for(let i=0;i<5;i++) s+=c[Math.floor(Math.random()*c.length)]; return s; }
function arenaRandSeed(){
  try{ const u=new Uint32Array(1); crypto.getRandomValues(u); return u[0]; }catch(e){ return Math.floor(Math.random()*4294967296)>>>0; }
}
function seededRandom(seed){ let a=seed>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
/* Con la misma semilla se obtienen las mismas preguntas y el mismo orden (duelos contra fantasma). */
function buildQuestions(gameId, seed){
  const s=(seed==null)?arenaRandSeed():(seed>>>0);
  arena.seed=s;
  const orig=Math.random; Math.random=seededRandom(s);
  try{ return buildQuestionsRaw(gameId); } finally { Math.random=orig; }
}
function buildQuestionsRaw(gameId){
  const cfg=ARENA_GAMES[gameId], n=cfg.rounds;
  if(gameId==='duel'){
    const pool=arenaShuffle(ALL_QUESTIONS).slice(0,n);
    return pool.map(q=>{
      const s=shuffleOpts(q);
      return {type:'duel', _id:q.id, lang:s.lang, code:s.code, isText:s.isText, question:'¿Cuál es la respuesta?', opts:s.opts, ans:s.ans, exp:s.exp||''};
    });
  }
  if(gameId==='bugs'){
    const pool=arenaShuffle(BUG_QS).slice(0,n);
    return pool.map(q=>{ const o=shuffle(q.opts); return {type:'bugs', _id:'bq:'+BUG_QS.indexOf(q), code:q.code, question:q.q, opts:o, ans:o.indexOf(q.opts[q.ans]), exp:q.exp, _a:o.indexOf(q.opts[q.ans])}; });
  }
  if(gameId==='match'){
    const pool=arenaShuffle(MATCH_QS).slice(0,n);
    return pool.map(q=>{ const o=shuffle(q.opts); return {type:'match', _id:'mq:'+MATCH_QS.indexOf(q), question:q.q, opts:o, ans:o.indexOf(q.opts[q.ans]), exp:q.exp, _a:o.indexOf(q.opts[q.ans])}; });
  }
  if(gameId==='memory'){
    const out=[];
    for(let i=0;i<n;i++){
      const pool=MEMORY_POOL[Math.floor(Math.random()*MEMORY_POOL.length)];
      const shown=arenaShuffle(pool.slice()).slice(0,4);
      const correct=shown[Math.floor(Math.random()*shown.length)];
      const distractors=arenaShuffle(MEMORY_POOL.flat().filter(t=>shown.indexOf(t)<0)).slice(0,3);
      const opts=arenaShuffle([correct].concat(distractors));
      out.push({type:'memory', showItems:shown, showDuration:4200, question:'¿Cuál viste en pantalla?', opts:opts, ans:opts.indexOf(correct), exp:'Eran: '+shown.join(', ')+'. Memorizar sintaxis entrena la memoria de trabajo: repetirla en voz baja ayuda a que se quede.'});
    }
    return out;
  }
  return [];
}
function renderArena(){
  const root=$('#arenaRoot');
  if(typeof uxArenaHelp==='function') uxArenaHelp();
  if(arena.mode===null){
    root.innerHTML =
      '<div class="card tight" style="margin-bottom:12px"><h4 style="font-size:var(--fs-md);margin-bottom:10px">🤖 Contra el bot</h4>'+
      '<div class="row">'+
        '<button class="btn btn-primary btn-sm" data-diff="easy">🟢 Fácil</button>'+
        '<button class="btn btn-amber btn-sm" data-diff="medium">🟡 Medio</button>'+
        '<button class="btn btn-violet btn-sm" data-diff="hard">🔴 Difícil</button>'+
      '</div></div>'+
      '<div class="card tight"><h4 style="font-size:var(--fs-md);margin-bottom:6px">👥 Con otra pestaña</h4>'+
      '<p class="tiny dim" style="margin-bottom:10px">Crea una sala y comparte el código de 5 caracteres con la otra pestaña del mismo navegador.</p>'+
      '<div class="row"><button class="btn btn-cyan btn-sm" id="arCreate">➕ Crear sala</button>'+
      '<button class="btn btn-ghost btn-sm" id="arJoin">🔗 Unirse a sala</button></div></div>'+
      '<div id="squadPanel"></div>';
    root.querySelectorAll('[data-diff]').forEach(b=> b.onclick=()=>{ arena.difficulty=b.dataset.diff; arenaChooseGame('bot'); });
    $('#arCreate').onclick=arenaCreateRoom;
    $('#arJoin').onclick=arenaJoinRoom;
    if(typeof renderSquadPanel==='function') renderSquadPanel();
    return;
  }
  if(arena.mode==='bot' && !arena.game){ arenaChooseGame('bot'); return; }
  if(arena.mode==='host'){ arenaRenderRoom(root); return; }
  if(arena.mode==='guest'){ arenaRenderGuest(root); return; }
}
function arenaChooseGame(mode){
  const root=$('#arenaRoot');
  root.innerHTML='<p class="tiny dim" style="margin-bottom:12px">Elige el juego:</p><div class="arena-grid">'+
    Object.entries(ARENA_GAMES).map(([id,g])=>'<button class="arena-card" data-game="'+id+'"><span class="em">'+g.emoji+'</span><div class="nm">'+g.name+'</div><div class="ds">'+g.desc+' · '+g.rounds+' rondas</div></button>').join('')+
    '</div><button class="btn btn-ghost btn-sm" style="margin-top:12px" id="arBack">← Volver</button>';
  root.querySelectorAll('[data-game]').forEach(b=> b.onclick=()=>{ arena.game=b.dataset.game; arenaStart(); });
  $('#arBack').onclick=()=>{ arena.mode=null; arena.game=null; renderArena(); };
}
function arenaCreateRoom(){
  arena.mode='host'; arena.roomCode=arenaCode();
  if(arenaChannel) arenaChannel.postMessage({type:'create',code:arena.roomCode,hostId:myId});
  renderArena();
}
function arenaRenderRoom(root){
  root.innerHTML =
    '<div class="center" style="padding:18px 0">'+
      '<p class="tiny dim">Código de sala</p>'+
      '<div style="font-size:40px;font-weight:900;letter-spacing:9px;color:var(--mint);margin:8px 0">'+arena.roomCode+'</div>'+
      '<p class="tiny dim" style="margin-bottom:16px">Abre otra pestaña, entra en la Arena y unite con este código.</p>'+
      '<p class="tiny" id="arWait" style="color:var(--amber);font-weight:800">Esperando rival…</p>'+
      '<div class="row" style="justify-content:center;margin-top:14px" id="arGames"></div>'+
      '<button class="btn btn-ghost btn-sm" style="margin-top:14px" id="arCancel">Cancelar</button>'+
    '</div>';
  $('#arCancel').onclick=()=>{ arena.mode=null; arena.roomCode=null; arena.opponentId=null; renderArena(); };
  if(!arena.opponentId){ $('#arGames').innerHTML=''; return; }
  $('#arWait').textContent='✅ Rival conectado: elige juego';
  $('#arGames').innerHTML = Object.entries(ARENA_GAMES).map(([id,g])=>'<button class="btn btn-cyan btn-sm" data-game="'+id+'">'+g.emoji+' '+g.name+'</button>').join('');
  $('#arGames').querySelectorAll('[data-game]').forEach(b=> b.onclick=()=>{
    arena.game=b.dataset.game;
    arena.questions=buildQuestions(arena.game);
    arena.idx=0; arena.myScore=0; arena.oppScore=0; arena.myTime=0; arena.oppTime=0;
    if(arenaChannel) arenaChannel.postMessage({type:'start',code:arena.roomCode,game:arena.game,seed:arena.seed,questions:arena.questions});
    arenaRenderGame();
  });
}
function arenaJoinRoom(){
  arena.mode='guest';
  const root=$('#arenaRoot');
  root.innerHTML='<h3 style="margin-bottom:10px">🔗 Unirse a sala</h3>'+
    '<input id="roomIn" class="code-in" maxlength="5" autocapitalize="characters" placeholder="CÓDIGO" style="text-align:center;letter-spacing:6px;font-size:20px;margin:10px 0">'+
    '<div class="row"><button class="btn btn-ghost btn-sm" id="arCancel">← Cancelar</button><button class="btn btn-primary" style="flex:1" id="arGo">Unirme</button></div>';
  const ri=$('#roomIn'); ri.focus();
  const go=()=>arenaJoinCode(ri.value);
  $('#arGo').onclick=go; ri.onkeydown=e=>{ if(e.key==='Enter') go(); };
  $('#arCancel').onclick=()=>{ arena.mode=null; arena.roomCode=null; renderArena(); };
}
function arenaJoinCode(code){
  const c=String(code||'').toUpperCase().trim();
  if(c.length!==5){ toast('El código tiene 5 caracteres','warn'); return; }
  arena.roomCode=c;
  const root=$('#arenaRoot');
  root.innerHTML='<div class="center" style="padding:26px 0"><div style="font-size:30px;font-weight:900;letter-spacing:7px;color:var(--cyan)">'+c+'</div>'+
    '<p class="tiny dim" style="margin-top:12px">Conectando con la sala…</p>'+
    '<button class="btn btn-ghost btn-sm" style="margin-top:14px" id="arCancel">Cancelar</button></div>';
  $('#arCancel').onclick=()=>{ arena.mode=null; arena.roomCode=null; renderArena(); };
  if(arenaChannel) arenaChannel.postMessage({type:'join',code:c,guestId:myId});
  clearTimeout(arena._joinT);
  arena._joinT=setTimeout(()=>{
    if(arena.mode==='guest' && !arena.opponentId){
      toast('No se encontró ninguna sala con ese código','warn');
      arena.mode=null; arena.roomCode=null; renderArena();
    }
  },6000);
}
if(arenaChannel){
  arenaChannel.onmessage=(e)=>{
    const m=e.data; if(!m) return;
    if(m.type==='create' && arena.mode==='guest' && m.code===arena.roomCode){
      arena.opponentId=m.hostId;
      arenaChannel.postMessage({type:'join-ack',code:arena.roomCode,guestId:myId,hostId:m.hostId});
      toast('✅ Sala encontrada','info'); renderArena();
    }
    if(m.type==='join' && arena.mode==='host' && m.code===arena.roomCode){
      arena.opponentId=m.guestId;
      arenaChannel.postMessage({type:'join-ack',code:arena.roomCode,hostId:myId,guestId:m.guestId});
      toast('✅ Rival conectado','info'); renderArena();
    }
    if(m.type==='join-ack'){
      if(arena.mode==='host' && m.hostId===myId){ arena.opponentId=m.guestId; renderArena(); }
      if(arena.mode==='guest' && m.guestId===myId){ arena.opponentId=m.hostId; clearTimeout(arena._joinT); toast('✅ Rival conectado','info'); }
    }
    if(m.type==='start' && arena.mode==='guest' && m.code===arena.roomCode && currentView==='arena'){
      arena.game=m.game; arena.questions=m.questions; arena.seed=(typeof m.seed==='number')?m.seed:null; arena.idx=0; arena.myScore=0; arena.oppScore=0; arena.myTime=0; arena.oppTime=0;
      arenaRenderGame();
    }
    if(m.type==='result' && m.code===arena.roomCode && m.playerId!==myId){
      arena.oppDone=true; arena.oppResult={score:m.score,time:m.time};
      if(arena.idx>=arena.questions.length) arenaFinishRemote();
    }
  };
}
/* Salir de la Arena a mitad de partida: se paran los temporizadores y la partida queda abandonada (no puntúa ni se guarda). */
function arenaAbort(){
  clearInterval(arena.qTimeout); clearTimeout(arena.showTimeout); clearTimeout(arena._advT);
  arena._gen = (arena._gen||0)+1;
  if(arena.live){
    arena.live=false; arena.rec=null; arena.questions=[]; arena.idx=0;
    arena.mode=null; arena.game=null; arena.ghost=null; arena.roomCode=null; arena.opponentId=null; arena.oppDone=false; arena.oppResult=null;
  }
}
function arenaStart(){
  arena.mode='bot'; arena.questions=buildQuestions(arena.game);
  arena.idx=0; arena.myScore=0; arena.oppScore=0; arena.myTime=0; arena.oppTime=0;
  arenaRenderGame();
}
function arenaRenderGame(){
  const root=$('#arenaRoot');
  if(arena.idx>=arena.questions.length){ arenaFinish(); return; }
  if(arena.idx===0){ arena.rec=[]; arena.missed=[]; }
  arena.live=true;
  const q=arena.questions[arena.idx];
  const cfg=ARENA_GAMES[arena.game];
  if(q.type==='memory'){
    root.innerHTML='<div class="center"><h3 style="justify-content:center">'+cfg.emoji+' '+cfg.name+'</h3>'+
      '<p class="tiny dim">Ronda '+(arena.idx+1)+'/'+arena.questions.length+' · Memoriza:</p>'+
      '<div class="mem-grid" id="memGrid">'+q.showItems.map((t,i)=>'<div class="mem-card" id="mc'+i+'" style="animation-delay:'+(i*.06)+'s">'+esc(t)+'</div>').join('')+'</div>'+
      '<p class="tiny dim">Se ocultará en <b id="memCount">4</b>s…</p></div>';
    let rem=4; const ci=setInterval(()=>{ rem--; const el=$('#memCount'); if(el) el.textContent=rem; if(rem<=0) clearInterval(ci); },1000);
    arena.showTimeout=setTimeout(()=>{ clearInterval(ci); arenaRenderQuestion(q); }, q.showDuration);
    return;
  }
  arenaRenderQuestion(q);
}
function arenaRenderQuestion(q){
  const root=$('#arenaRoot');
  const cfg=ARENA_GAMES[arena.game];
  const content = q.type==='bugs' ? '<div class="q-code">'+esc(q.code)+'</div>' : '';
  root.innerHTML =
    '<div class="row" style="justify-content:space-between;margin-bottom:10px">'+
      '<span class="q-lang">'+cfg.emoji+' '+cfg.name+' · '+(arena.idx+1)+'/'+arena.questions.length+'</span>'+
      '<span id="arenaTimer" style="font-weight:900;color:var(--amber);font-size:var(--fs-md)">15s</span>'+
    '</div>'+
    '<h3 style="margin-bottom:12px">'+esc(q.question||'¿Cuál es la respuesta?')+'</h3>'+
    content+
    '<div class="opts" id="arenaOpts">'+
      q.opts.map((o,i)=>'<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+
    '</div>'+
    '<div class="fb" id="arenaFb"></div>';
  arena.qStartTime=Date.now();
  let tl=15;
  clearInterval(arena.qTimeout);
  arena.qTimeout=setInterval(()=>{
    tl--; const el=$('#arenaTimer'); if(el){ el.textContent=tl+'s'; el.style.color = tl<=5?'var(--rose)':'var(--amber)'; }
    if(tl<=0){ clearInterval(arena.qTimeout); arenaAnswer(-1,null); }
  },1000);
  $('#arenaOpts').addEventListener('click', e=>{
    const b=e.target.closest('.opt'); if(!b||b.disabled) return;
    arenaAnswer(+b.dataset.i, b);
  });
}
function arenaExplItem(q){ return {type:'arena', opts:q.opts, ans:(q._a!=null?q._a:q.ans), exp:q.exp||''}; }
function arenaAnswer(i,btn){
  clearInterval(arena.qTimeout);
  const q=arena.questions[arena.idx];
  const all=$$('#arenaOpts .opt'); all.forEach(b=>b.disabled=true);
  const fb=$('#arenaFb');
  const correctIdx = (q._a!=null)? q._a : q.ans;
  const ok = i===correctIdx;
  const elapsed=Date.now()-arena.qStartTime; arena.myTime+=elapsed;
  (arena.rec||(arena.rec=[]))[arena.idx]={id:arena.game+arena.idx, ok:ok, ms:Math.max(0,Math.min(60000,Math.round(elapsed)))};
  if(ok){
    arena.myScore++; if(btn) btn.classList.add('good');
    fb.className='fb show ok'; fb.innerHTML=mascotFb('cheer')+'<span class="xp">✓ +1 · '+(elapsed/1000).toFixed(1)+'s</span>'+cqWhyHTML({item:arenaExplItem(q), ok:true, first:true});
    sfx('ok'); burstFrom(btn,'#2ee6a8',8);
  } else {
    if(btn) btn.classList.add('bad');
    if(all[correctIdx]) all[correctIdx].classList.add('good');
    fb.className='fb show bad'; fb.innerHTML=mascotFb('oops')+cqWhyHTML({item:arenaExplItem(q), ok:false, answer:q.opts[correctIdx], picked:(i>=0&&q.opts[i]!=null)?q.opts[i]:null});
    sfx('bad');
    (arena.missed||(arena.missed=[])).push({q:q, ans:q.opts[correctIdx]});
    if(q._id){ const it=cqMistakeItem(q._id); if(it) cqRecordMistake(it, (i>=0&&q.opts[i]!=null)?q.opts[i]:''); }
  }
  const gen=arena._gen||0;
  arena._advT=setTimeout(()=>{ if(gen!==(arena._gen||0)||!arena.live) return; arena.idx++; if(arena.idx>=arena.questions.length) arenaFinish(); else arenaRenderGame(); }, ok?1400:3600);
}
function arenaLearnedHTML(){
  const ms=(arena.missed||[]).slice(0,6);
  if(!ms.length) return '';
  return '<div class="arena-learned" id="arenaLearned"><h4>📚 Lo que aprendiste</h4><ul>'+ms.map(m=>'<li><b>'+esc(m.ans)+'</b>: '+cqFmt(m.q.exp||'')+'</li>').join('')+'</ul></div>';
}
function arenaFinish(){
  if(arena.mode==='ghost' && arena.ghost){
    arena.oppScore=arena.ghost.score; arena.oppTime=arena.ghost.answers.reduce((a,x)=>a+x.ms,0);
    arenaShowResult();
  } else if(arena.mode==='bot'){
    const acc = arena.difficulty==='easy'?0.5:arena.difficulty==='medium'?0.7:0.9;
    const speed= arena.difficulty==='easy'?5000:arena.difficulty==='medium'?3500:2000;
    arena.oppScore=0; arena.oppTime=0;
    for(let i=0;i<arena.questions.length;i++){ if(Math.random()<acc) arena.oppScore++; arena.oppTime+=speed+Math.random()*1500; }
    arenaShowResult();
  } else {
    if(arenaChannel) arenaChannel.postMessage({type:'result',code:arena.roomCode,playerId:myId,score:arena.myScore,time:arena.myTime});
    if(arena.oppDone) arenaFinishRemote();
    else $('#arenaRoot').innerHTML='<div class="center" style="padding:26px 0"><div style="font-size:44px">⏳</div>'+
      '<h3 style="justify-content:center">Tu puntaje: '+arena.myScore+'/'+arena.questions.length+'</h3>'+
      '<p class="tiny dim" style="margin-top:8px">Esperando a tu rival…</p></div>';
  }
}
function arenaFinishRemote(){
  if(!arena.oppResult) return;
  arena.oppScore=arena.oppResult.score; arena.oppTime=arena.oppResult.time;
  arenaShowResult();
}
function arenaShowResult(){
  if(currentView!=='arena' || !arena.live || !$('#arenaRoot')){ arenaAbort(); return; }   // partida abandonada: no puntúa ni pisa el fantasma
  const cfg=ARENA_GAMES[arena.game];
  arena.live=false;
  const isGhost = arena.mode==='ghost';
  if(typeof squadRecordRun==='function') squadRecordRun();
  const win = arena.myScore>arena.oppScore || (arena.myScore===arena.oppScore && arena.myTime<arena.oppTime);
  const tie = arena.myScore===arena.oppScore && Math.abs(arena.myTime-arena.oppTime)<1;
  if(state.arenaDay!==todayStr()){ state.arenaDay=todayStr(); state.arenaCount=0; }
  const rewarded=(state.arenaCount||0)<5;
  if(rewarded) state.arenaCount=(state.arenaCount||0)+1;
  const xp = rewarded ? (win?300:tie?150:80) : 0;
  if(xp) addXP(xp);
  if(win){ state.arenaWins=(state.arenaWins||0)+1; }
  checkBadges(); save();
  if($('#overlay').classList.contains('on')) renderHUD(); else renderAll();   // nunca repinta a mitad de una actividad
  $('#arenaRoot').innerHTML =
    '<div class="center">'+
      '<div style="font-size:58px">'+(win?'🏆':tie?'🤝':'💪')+'</div>'+
      '<h3 style="justify-content:center;color:'+(win?'var(--amber)':tie?'var(--cyan)':'var(--rose)')+'">'+(isGhost ? (win?'¡Superaste al fantasma!':tie?'Empate con el fantasma':'El fantasma ganó esta vez. ¡Buen intento!') : (win?'¡Victoria!':tie?'Empate':'Esta vez ganó el rival'))+'</h3>'+
      '<p class="tiny dim">'+cfg.emoji+' '+cfg.name+'</p>'+
      '<div class="vs"><div class="sc"><b style="color:var(--mint)">'+arena.myScore+'</b><small>TÚ</small></div>'+
        '<div class="mid">vs</div>'+
        '<div class="sc"><b style="color:var(--rose)">'+arena.oppScore+'</b><small>'+(isGhost?'FANTASMA':'RIVAL')+'</small></div></div>'+
      '<p class="tiny dim">Tu tiempo: '+((arena.myTime/1000).toFixed(1))+'s · Rival: '+((arena.oppTime/1000).toFixed(1))+'s</p>'+
      '<p style="color:var(--amber);font-weight:900;font-size:var(--fs-xl);margin:12px 0">'+(rewarded?'+'+xp+' XP':'Sin XP: límite de 5 partidas diarias')+'</p>'+
      arenaLearnedHTML()+
      '<div class="row" style="justify-content:center">'+
        '<button class="btn btn-primary" id="arAgain">🔄 Revancha</button>'+
        '<button class="btn btn-ghost" id="arMenu">← Arena</button>'+
      '</div>'+
    '</div>';
  $('#arAgain').onclick=()=>{
    arena.idx=0; arena.myScore=0; arena.oppScore=0; arena.myTime=0; arena.oppTime=0; arena.oppDone=false; arena.oppResult=null;
    arena.questions=buildQuestions(arena.game, arena.mode==='ghost'&&arena.ghost?arena.ghost.seed:undefined);
    if(arena.mode==='host' && arenaChannel) arenaChannel.postMessage({type:'start',code:arena.roomCode,game:arena.game,seed:arena.seed,questions:arena.questions});
    arenaRenderGame();
  };
  $('#arMenu').onclick=()=>{ arena.live=false; arena.mode=null; arena.game=null; arena.ghost=null; arena.roomCode=null; arena.opponentId=null; renderArena(); };
  if(win){ confetti(60); sfx('win'); } else sfx('ok');
}

/* ============================================================
   PERFIL — estadísticas, logros, checkpoint, registro
   ============================================================ */
function renderProfile(){
  const ps=$('#profileStats'); ps.innerHTML='';
  if(typeof cqMistakesCard==='function') cqMistakesCard();
  const today = state.todaySeconds||0;
  const total = Object.keys(state.history).reduce((a,k)=>a+(state.history[k]||0),0);
  const acc = state.totalQuizzes? Math.round(state.totalCorrect/state.totalQuizzes*100):0;
  const stats=[
    {l:'XP total', v:state.xp, c:'var(--amber)'},
    {l:'Nivel', v:levelFromXP(state.xp), c:'var(--mint)'},
    {l:'Racha', v:(state.streak||0)+'d', c:'var(--rose)'},
    {l:'Hoy', v:Math.round(today/60)+'m', c:'var(--cyan)'},
    {l:'Total', v:Math.round(total/60)+'m', c:'var(--violet)'},
    {l:'Precisión', v:acc+'%', c:'var(--lime)'},
    {l:'Nodos', v:(state.levelsDone||0)+'/'+LEVELS.length, c:'var(--mint)'},
    {l:'Gemas', v:state.gems, c:'var(--cyan)'},
  ];
  stats.forEach(s=>{
    const d=document.createElement('div'); d.className='mt';
    d.innerHTML='<div class="v" style="color:'+s.c+'">'+esc(s.v)+'</div><div class="l">'+esc(s.l)+'</div>';
    ps.appendChild(d);
  });

  const hm=$('#heatmap'); hm.innerHTML='';
  for(let i=29;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const k=dateStr(d);
    const s=state.history[k]||0;
    const cell=document.createElement('i');
    if(s>0) cell.classList.add('l1');
    if(s>=600) cell.classList.add('l2');
    if(s>=1800) cell.classList.add('l3');
    if(s>=state.goalSeconds) cell.classList.add('l4');
    if(i===0) cell.classList.add('today');
    cell.title=k+': '+Math.round(s/60)+' min';
    hm.appendChild(cell);
  }

  renderStrengths();
  const bg=$('#badges'); bg.innerHTML='';
  BADGES.forEach(b=>{
    const on=state.badges.indexOf(b.id)>=0;
    const d=document.createElement('div');
    d.className='badge'+(on?' on':'');
    d.innerHTML='<div class="em">'+b.emoji+'</div><small>'+esc(b.name)+'</small>';
    d.title = (b.desc?b.desc+' · ':'')+(on ? 'Desbloqueado' : 'Bloqueado');
    bg.appendChild(d);
  });

  const cp=$('#checkpointContent');
  if(!state.checkpoints.length){
    cp.innerHTML='<p class="tiny dim">Cada 7 días de racha se abre un checkpoint: valoras tu código y tu comprensión, y se desbloquea un examen.</p>';
  } else {
    const l=state.checkpoints[state.checkpoints.length-1];
    cp.innerHTML='<div class="tiny" style="line-height:1.8"><b>'+esc(l.date)+'</b><br>'+
      'Calidad '+esc(l.quality)+'/5 · Funcionalidad '+esc(l.funcionalidad)+'/5 · Comprensión '+esc(l.understanding)+'/5'+
      (l.notes?'<br><span class="dim">'+esc(l.notes)+'</span>':'')+'</div>';
  }
  const eb=$('#evalButtons'); eb.innerHTML='';
  if(Math.floor(state.checkpoints.length/7)>state.examScores.length){
    const b=document.createElement('button'); b.className='btn btn-primary btn-sm'; b.textContent='🎓 Examen semanal';
    b.onclick=openExam; eb.appendChild(b);
  }
  const w=document.createElement('button'); w.className='btn btn-ghost btn-sm'; w.textContent='📊 Resumen del mes';
  w.onclick=openWrapped; eb.appendChild(w);

  if(typeof renderPortfolioCard==='function') renderPortfolioCard();
  if(typeof renderMetricsCard==='function') renderMetricsCard();
  const ll=$('#logList');
  const keys=Object.keys(state.log).filter(k=>k!=='mini'&&k!=='storySeen').sort().reverse().slice(0,8);
  ll.innerHTML = keys.length ? keys.map(k=>'<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>'+esc(k)+'</b> — '+esc(state.log[k])+'</div>').join('') : 'Todavía no has escrito qué desbloqueaste hoy.';
}
const RUNG_LABELS = ['Calentando','Calentando','En ritmo','En ritmo','Retador','Retador','Experto','Experto'];
function rungLabel(r){ r=Math.max(1,Math.min(8,Math.round(+r||3))); return RUNG_LABELS[r-1]; }
function renderStrengths(){
  const box=$('#strengths'); if(!box) return;
  const rung=(state.rung&&typeof state.rung==='object')?state.rung:{};
  const sk=(state.skills&&typeof state.skills==='object')?state.skills:{};
  let sum=0;
  box.innerHTML = TRACK_KEYS.map(k=>{
    const cfg=TRACKS[k], v=+sk[k]||0, r=+rung[k]||3; sum+=r;
    return '<div class="str-row" style="--tr:'+cfg.color+'"><span class="str-name">'+cfg.icon+' '+esc(cfg.name)+'</span>'+
      '<span class="str-bar" role="img" aria-label="Fortaleza '+v+'"><i style="width:'+Math.min(100,v)+'%"></i></span>'+
      '<span class="str-val">'+v+'</span><span class="str-rung">'+rungLabel(r)+'</span></div>';
  }).join('');
  const avg = TRACK_KEYS.length? sum/TRACK_KEYS.length : 3;
  const el=$('#rungLabel'); if(el) el.textContent = rungLabel(avg);
  const rv=$('#rungVal'); if(rv) rv.textContent = avg.toFixed(1).replace(/\.0$/,'');
}
function checkBadges(){
  let changed=false;
  BADGES.forEach(b=>{
    if(state.badges.indexOf(b.id)<0){ try{ if(b.check(state)){ state.badges.push(b.id); toast('🏆 '+b.emoji+' '+b.name,'info',3400); sfx('ok'); changed=true; } }catch(e){} }
  });
  if(changed) save();
}

/* ---------- Examen ---------- */
function openExam(){
  const qs = shuffle(ALL_QUESTIONS).slice(0,10).map(shuffleOpts);
  let idx=0, correct=0, timer=null;
  const intro=()=>{
    openSheet('<div class="center"><div style="font-size:52px">🎓</div><h3 style="justify-content:center">Examen semanal</h3>'+
      '<p class="tiny dim" style="margin:10px 0">10 preguntas · 30 s cada una · necesitas 8 para aprobar</p>'+
      '<button class="btn btn-primary" id="exStart" data-autofocus>▶ Empezar</button></div>');
    $('#exStart').onclick=render;
  };
  const render=()=>{
    if(idx>=qs.length) return finish();
    const q=qs[idx]; let tl=30;
    const content = q.isText ? '<div class="q-text">'+esc(q.code)+'</div>' : '<div class="q-code">'+esc(q.code)+'</div>';
    openSheet('<div class="row" style="justify-content:space-between;margin-bottom:10px">'+
      '<span class="q-lang">'+esc(q.lang||'')+' · '+(idx+1)+'/'+qs.length+'</span>'+
      '<span id="exT" style="font-weight:900;color:var(--amber)">30s</span></div>'+
      '<h3 style="margin-bottom:12px">¿Cuál es la respuesta?</h3>'+content+
      '<div class="opts" id="exOpts">'+q.opts.map((o,i)=>'<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'+
      '<div class="fb" id="exFb"></div>');
    const fb=$('#exFb');
    const answer=(i,btn)=>{
      clearInterval(timer);
      const all=$$('#exOpts .opt'); all.forEach(b=>b.disabled=true);
      const ok=i===q.ans;
      if(ok){ correct++; if(btn) btn.classList.add('good'); sfx('ok'); }
      else { if(btn) btn.classList.add('bad'); if(all[q.ans]) all[q.ans].classList.add('good'); sfx('bad'); }
      fb.className='fb show '+(ok?'ok':'bad');
      fb.innerHTML=mascotFb(ok?'cheer':'oops')+(ok?'<span class="xp">✓ Correcto</span>':'<b>✗ No era esa</b>')+'<div class="why">'+esc(q.exp||'')+'</div>';
      setTimeout(()=>{ if(!$('#overlay').classList.contains('on')) return; idx++; if(idx<qs.length) render(); else finish(); }, ok?700:1400);
    };
    $('#exOpts').addEventListener('click', e=>{
      const b=e.target.closest('.opt'); if(!b||b.disabled) return;
      answer(+b.dataset.i,b);
    });
    clearInterval(timer);
    timer=setInterval(()=>{
      tl--; const el=$('#exT'); if(el){ el.textContent=tl+'s'; el.style.color=tl<=10?'var(--rose)':'var(--amber)'; }
      if(tl<=0){ clearInterval(timer); answer(-1,null); }
    },1000);
  };
  const finish=()=>{
    clearInterval(timer);
    const grade = correct>=8?'A':correct>=6?'B':'C';
    const xp = correct>=8?1200:correct>=6?600:120;
    addXP(xp); state.examScores.push({date:todayStr(),score:correct,total:qs.length,grade});
    state.totalQuizzes+=qs.length; state.totalCorrect+=correct;
    checkBadges(); save(); renderAll();
    openSheet('<div class="center"><div style="font-size:56px">'+(correct>=8?'🥇':correct>=6?'🎉':'💪')+'</div>'+
      '<h3 style="justify-content:center">'+correct+'/'+qs.length+' · Nota '+grade+'</h3>'+
      '<p style="color:var(--amber);font-weight:900;font-size:22px;margin:10px 0">+'+xp+' XP</p>'+
      '<button class="btn btn-primary" id="exClose">Cerrar</button></div>');
    $('#exClose').onclick=closeSheet;
    if(correct>=8){ confetti(70); sfx('win'); }
  };
  intro();
}

/* ---------- Resumen mensual ---------- */
function openWrapped(){
  const mk=todayStr().slice(0,7);
  let secs=0, xp=0, days=0;
  Object.keys(state.history).forEach(k=>{ if(k.indexOf(mk)===0){ secs+=state.history[k]; if(state.history[k]>0) days++; } });
  Object.keys(state.xpLog).forEach(k=>{ if(k.indexOf(mk)===0) xp+=state.xpLog[k]; });
  const ratio = state.totalQuizzes? Math.round(state.totalCorrect/state.totalQuizzes*100):0;
  const nodes = Object.keys(state.progress).filter(k=>state.progress[k].done).length;
  openSheet('<div class="center">'+
    '<div style="font-size:60px">🎉</div>'+
    '<h3 style="justify-content:center">Tu mes en CodeQuest</h3>'+
    '<div style="font-size:46px;font-weight:900;background:linear-gradient(135deg,var(--mint),var(--cyan));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;margin:10px 0">'+
      Math.floor(secs/3600)+'h '+pad(Math.floor((secs%3600)/60))+'m</div>'+
    '<p class="tiny dim">en '+days+' días activos</p>'+
    '<div class="card tight" style="text-align:left;margin-top:18px">'+
      '<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span class="tiny">⭐ XP del mes</span><b>'+xp+'</b></div>'+
      '<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span class="tiny">🎯 Precisión</span><b>'+ratio+'%</b></div>'+
      '<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span class="tiny">🗺️ Nodos superados</span><b>'+nodes+'/'+LEVELS.length+'</b></div>'+
      '<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span class="tiny">🏆 Logros</span><b>'+state.badges.length+'/'+BADGES.length+'</b></div>'+
      '<div class="row" style="justify-content:space-between;padding:7px 0"><span class="tiny">🔥 Racha</span><b>'+(state.streak||0)+' días</b></div>'+
    '</div>'+
    '<button class="btn btn-primary" style="margin-top:16px" id="wpClose">Cerrar</button></div>');
  $('#wpClose').onclick=closeSheet;
  confetti(50); sfx('big');
}

/* ---------- Checkpoint ---------- */
function openCheckpoint(){
  openSheet('<h3>📊 Checkpoint semanal</h3>'+
    '<p class="tiny dim" style="margin-bottom:14px">Sé honesto contigo: es para ver tu progreso real, no para puntuar.</p>'+
    '<label class="tiny" style="font-weight:800">Calidad del código (1-5)</label><input type="range" id="qQ" min="1" max="5" value="3">'+
    '<label class="tiny" style="font-weight:800">Funcionalidad (1-5)</label><input type="range" id="qF" min="1" max="5" value="3">'+
    '<label class="tiny" style="font-weight:800">Comprensión (1-5)</label><input type="range" id="qU" min="1" max="5" value="3">'+
    '<textarea id="qN" placeholder="Notas: ¿qué se te atraviesa? ¿qué te costó más?"></textarea>'+
    '<div class="row-actions"><button class="btn btn-ghost" id="cpCancel">Cancelar</button><button class="btn btn-primary" id="cpSave">Guardar</button></div>');
  $('#cpCancel').onclick=closeSheet;
  $('#cpSave').onclick=()=>{
    state.checkpoints.push({date:todayStr(), quality:+$('#qQ').value, funcionalidad:+$('#qF').value, understanding:+$('#qU').value, notes:$('#qN').value.trim()});
    checkBadges(); save(); renderAll(); closeSheet();
    toast('📊 Checkpoint guardado','info'); sfx('big');
    if(Math.floor(state.checkpoints.length/7)>state.examScores.length) setTimeout(()=>toast('🎓 Ya puedes hacer el examen semanal en Perfil','info',4000),600);
  };
}

/* ============================================================
   AJUSTES
   ============================================================ */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', state.settings.theme==='light'?'light':'dark');
  const m=$('meta[name=theme-color]');
  if(m) m.setAttribute('content', state.settings.theme==='light'?'#f2f4fb':'#07070f');
}
function applyMotion(){
  document.documentElement.setAttribute('data-motion', state.settings.motion?'off':'on');
}
$('#btnTheme').onclick=()=>{ state.settings.theme = state.settings.theme==='light'?'dark':'light'; applyTheme(); save(); toast('Tema: '+(state.settings.theme==='light'?'claro':'oscuro'),'info',1500); };
$('#swMotion').onclick=function(){ state.settings.motion=!state.settings.motion; this.setAttribute('aria-checked',String(state.settings.motion)); applyMotion(); save(); };
$('#swSound').onclick=function(){ state.settings.sound=!state.settings.sound; this.setAttribute('aria-checked',String(state.settings.sound)); save(); if(state.settings.sound) sfx('ok'); };
$('#swHaptic').onclick=function(){ state.settings.haptic=!state.settings.haptic; this.setAttribute('aria-checked',String(state.settings.haptic)); save(); };
$('#swIntensive').onclick=function(){
  state.settings.intensive=!state.settings.intensive; this.setAttribute('aria-checked',String(state.settings.intensive)); save();
  $('#selGoal').disabled = !!state.settings.intensive; renderTimer();
  toast(state.settings.intensive?'Modo Intensivo: meta opcional de 3 h, a tu ritmo':'Modo Intensivo desactivado','info',2200);
};
$('#swTimer').onclick=function(){ state.settings.timer=!state.settings.timer; this.setAttribute('aria-checked',String(state.settings.timer)); save(); toast(state.settings.timer?'Contador activo':'Contador pausado','info',1800); };
$('#selGoal').onchange=function(){
  state.goalSeconds=+this.value; state.settings.goalSeconds=+this.value; save(); renderTimer(); renderAll();
  toast('Meta diaria: '+(this.value/60)+' min','info',1800);
};
$('#btnShield').onclick=()=>{
  if(!state.shields){ toast('No tienes escudos. Ganas 1 por cada 3 días de racha.','warn'); return; }
  openSheet('<h3>🛡️ Usar escudo</h3><p class="tiny dim" style="margin-bottom:14px">El escudo consume un día de racha perdido y lo convierte en un día de gracia. Tienes '+state.shields+'.</p>'+
    '<div class="row-actions"><button class="btn btn-ghost" id="shCancel">Cancelar</button><button class="btn btn-primary" id="shOk">Usar ahora</button></div>');
  $('#shCancel').onclick=closeSheet;
  $('#shOk').onclick=()=>{ state.shields--; state.streak=Math.max(1,(state.streak||0)); save(); renderAll(); closeSheet(); toast('🛡️ Escudo gastado: tu racha está a salvo','info'); };
};
$('#hudSound').onclick=()=>{ state.settings.sound=!state.settings.sound; $('#hudSound').innerHTML=ic(state.settings.sound?'sound':'mute'); save(); if(state.settings.sound) sfx('ok'); };
$('#btnExport').onclick=()=>{
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='codequest-progreso-'+todayStr()+'.json'; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  toast('⬇ Progreso exportado','info');
};
const btnImportDo=document.createElement('button');
btnImportDo.className='btn btn-primary btn-sm'; btnImportDo.textContent='Importar'; btnImportDo.classList.add('hidden');
btnImportDo.onclick=()=>{
  try{
    const data=cqSanitize(JSON.parse($('#importBox').value));
    if(!data) throw new Error('formato');
    // Misma ruta que al arrancar: se guarda y se vuelve a cargar con load() (migración y saneado).
    data.rev = storedRev()+1;
    if(!safeStorage.set(APP, JSON.stringify(data))) throw new Error('almacenamiento');
    safeStorage.set(REV_KEY, String(data.rev));
    Object.keys(state).forEach(k=>{ delete state[k]; });
    Object.assign(state, freshState());
    load();
    save(); applyTheme(); applyMotion(); renderAll();
    $('#importBox').classList.add('hidden'); btnImportDo.classList.add('hidden');
    toast('⬆ Progreso importado','info'); sfx('ok');
  }catch(e){ toast('El JSON no es válido','bad'); }
};
$('#importBox').parentNode.appendChild(btnImportDo);
$('#btnImport').onclick=()=>{
  const box=$('#importBox');
  const hidden=box.classList.toggle('hidden');
  btnImportDo.classList.toggle('hidden', hidden);
  if(!hidden){ box.focus(); toast('Pega tu JSON y pulsa "Importar"','info',3000); }
};
$('#btnReset').onclick=()=>{
  openSheet('<h3>🗑 Borrar progreso</h3><p class="tiny dim" style="margin-bottom:14px">Se borrará TODO: XP, racha, nodos, repasos y ajustes. No hay vuelta atrás. Si quieres, exporta antes.</p>'+
    '<div class="row-actions"><button class="btn btn-ghost" id="rsCancel">Cancelar</button><button class="btn btn-danger" id="rsOk">Borrar todo</button></div>');
  $('#rsCancel').onclick=closeSheet;
  $('#rsOk').onclick=()=>{
    try{ localStorage.removeItem(APP); }catch(e){}
    state=freshState(); state.rev=storedRev(); save(); applyTheme(); applyMotion(); closeSheet(); renderAll();
    toast('Progreso borrado','info');
  };
};

/* ============================================================
   TIMER / HUD
   ============================================================ */
function renderTimer(){
  const s=state.todaySeconds||0;
  const goal=goalSecs();
  const el=$('#goalArc');
  if(el){
    const C=263.9; const p=clamp(s/goal,0,1);
    el.style.strokeDashoffset = C*(1-p);
    const ph = p<1/6?0:p<2/3?1:p<11/12?2:3;
    el.style.stroke = PHASE_COLORS[ph];
  }
  const g=$('#goalMin'); if(g) g.textContent = Math.min(goal,Math.round(s/60));
  const gp=$('#goalPhase'); if(gp) gp.textContent = s>=goal?'¡Hecho!':PHASE_NAMES[currentPhase(s)];
  const gl=$('#goalLabel'); if(gl) gl.textContent=(goal/60)+' minutos';
  const sl=$('#shieldLabel'); if(sl) sl.textContent=(state.shields||0)+' disponibles';
  if(typeof renderBlockToday==='function') renderBlockToday();
}
function currentPhase(s){
  const goal=goalSecs(), p=s/goal;
  if(p<1/6) return 0; if(p<2/3) return 1; if(p<11/12) return 2; return 3;
}
function renderAll(){
  renderHUD(); renderTimer(); renderMap(); renderPlay(); renderProfile(); if(typeof renderAdv==='function') renderAdv();
  if(currentView==='arena') renderArena();
  $('#swMotion').setAttribute('aria-checked', String(state.settings.motion));
  $('#swSound').setAttribute('aria-checked', String(state.settings.sound));
  $('#swHaptic').setAttribute('aria-checked', String(state.settings.haptic));
  $('#swTimer').setAttribute('aria-checked', String(state.settings.timer));
  $('#selGoal').value = String(state.goalSeconds||3600);
  $('#selGoal').disabled = !!state.settings.intensive;
  $('#swIntensive').setAttribute('aria-checked', String(!!state.settings.intensive));
  $('#hudSound').innerHTML = ic(state.settings.sound?'sound':'mute');
  if(typeof syncFocusUI==='function') syncFocusUI();
  if(typeof hfSync==='function') hfSync();
  if(typeof renderHabitPanel==='function') renderHabitPanel();
}

/* ============================================================
   ARRANQUE
   ============================================================ */
/* Última visita ANTES de que rollover() actualice state.lastSeen (se captura en boot). */
let prevSeen = 0;
function prevSeenDays(){ return prevSeen ? Math.max(0, dayGap(dateStr(new Date(prevSeen)), todayStr())) : 0; }
function greet(){
  const h=new Date().getHours();
  const n=nextLevel();
  let s = h<6?'Buenas noches,':h<12?'Buenos días,':h<20?'Buenas,':'Buenas noches,';
  $('#mapGreeting').textContent = s+' explorador.';
  const lastSeen = prevSeenDays();
  const sub=$('#mapSub');
  if(!state.levelsDone && !state.totalQuizzes){
    $('#mapGreeting').textContent='¡Hola! Soy Bit.';
    sub.textContent='Tócame y escribe tu primer código en 10 segundos.';
  } else if(lastSeen>=2){
    sub.textContent='Han pasado '+lastSeen+' días. No pasa nada: elige el reto más corto y vuelve a entrar sin culpa.';
  } else if(n){
    sub.textContent='Sigue con «'+n.level.title+'» en '+TRACKS[n.track].name+'. Todo lo que haces se guarda solo.';
  } else {
    sub.textContent='Has completado todas las islas. Ahora el juego es repasar para que no se te olvide.';
  }
}
function boot(){
  load();
  window.__cqLoaded = true;
  prevSeen = +state.lastSeen || 0;
  const awayDays = prevSeenDays();
  rollover();
  if(typeof metricsSnapshot==='function') metricsSnapshot();
  initSM2();
  applyTheme(); applyMotion();
  startTicker();
  startEngagement();
  greet();
  renderAll();
  if(typeof squadBoot==='function') squadBoot();
  if(typeof habitBoot==='function') habitBoot(awayDays);
  checkBadges();
  save();
  setInterval(()=>{ greet(); }, 60000);
  setInterval(()=>{ renderTimer(); }, 5000);
  if(typeof tourMaybeStart==='function') tourMaybeStart();
  if(state.migratedFrom){
    toast('⬆ Progreso migrado desde CodeStreak v5','info',4000);
    state.migratedFrom=null; save();
  }
}
