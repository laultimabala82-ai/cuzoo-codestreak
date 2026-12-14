/* ============================================================
   IDENTIDAD "ISLA PEGATINA": pantalla de título (Bit tocable), camino serpenteante
   y paisaje por isla. Solo presentación: no toca el estado salvo tourDone.
   ============================================================ */
function idReduced(){
  return !!(state.settings && state.settings.motion) || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
}
/* Dibujos de isla: cajas de ~50x50, se pintan 4 veces por baldosa de 360x440. */
const ID_DOODLE = {
  core:c=>'<path d="M2 24h22v12H2zM26 24h22v12H26zM14 10h22v14H14z" fill="'+c+'"/>',
  cero:c=>'<path d="M25 48V22" fill="none"/><path d="M25 26C10 28 6 16 8 8c14 0 20 6 17 18zM25 30c10 0 18-6 17-16-12 0-19 6-17 16z" fill="'+c+'"/>',
  js:c=>'<path d="M28 0 8 28h14l-4 22 24-32H28z" fill="'+c+'"/>',
  py:c=>'<path d="M4 42q22-6 10-18T40 8" fill="none" stroke-width="9"/><circle cx="42" cy="8" r="5" fill="'+c+'"/>',
  css:c=>'<path d="M2 42a23 23 0 0 1 46 0M10 42a15 15 0 0 1 30 0" fill="none" stroke-width="7" style="stroke:'+c+'"/>',
  data:c=>'<path d="M5 12v26a20 8 0 0 0 40 0V12" fill="'+c+'"/><ellipse cx="25" cy="12" rx="20" ry="8" fill="'+c+'"/>',
  api:c=>'<path d="M4 44h42l-9 8H13z" fill="'+c+'"/><path d="M25 4v38M25 8l16 28H25z" fill="'+c+'"/>',
  oop:c=>'<path d="M8 48V16h8v-6h6v6h6v-6h6v6h8v32z" fill="'+c+'"/><path d="M20 48v-12h10v12" fill="none"/>',
  html:c=>'<path d="M16 6 3 25l13 19M34 6l13 19-13 19" fill="none" stroke-width="8" style="stroke:'+c+'"/>',
  dbg:c=>'<ellipse cx="25" cy="30" rx="14" ry="16" fill="'+c+'"/><circle cx="25" cy="12" r="7" fill="'+c+'"/><path d="M11 24 2 20M11 34 2 38M39 24l9-4M39 34l9 4M25 20v24" fill="none"/>',
  algo:c=>'<circle cx="25" cy="25" r="17" fill="none" stroke-width="9" stroke-dasharray="7 6" style="stroke:'+c+'"/><circle cx="25" cy="25" r="10" fill="'+c+'"/>',
  world:c=>'<rect x="8" y="14" width="34" height="30" rx="8" fill="'+c+'"/><path d="M25 14V4M17 28v2M33 28v2" fill="none"/><circle cx="25" cy="3" r="3" fill="'+c+'"/>',
  lab:c=>'<path d="M19 4h12v14l13 24a5 5 0 0 1-4 8H10a5 5 0 0 1-4-8l13-24z" fill="'+c+'"/><path d="M13 36h24" fill="none"/>'
};
function idScene(t, color){
  const c = color || '#3bdca4', d = (ID_DOODLE[t] || ID_DOODLE.core)(c);
  const at = (x,y,r,k)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+k+')" opacity=".6">'+d+'</g>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="440" viewBox="0 0 360 440">'+
    '<g fill="'+c+'" opacity=".16"><circle cx="330" cy="70" r="62"/><circle cx="20" cy="250" r="58"/><circle cx="340" cy="400" r="50"/></g>'+
    '<g stroke="#2a1a14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+
      at(14,26,-10,1.15)+at(296,176,9,1.05)+at(10,300,7,.95)+at(300,372,-8,.8)+'</g>'+
    '<g fill="#2a1a14" opacity=".22"><circle cx="120" cy="40" r="3"/><circle cx="250" cy="118" r="3"/><circle cx="90" cy="214" r="3"/><circle cx="260" cy="290" r="3"/><circle cx="130" cy="400" r="3"/><path d="M180 90l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM60 350l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
/* Camino serpenteante: una curva por isla que pasa por el centro de cada nodo. */
function idPaths(){
  document.querySelectorAll('#mapIslands .map-track').forEach(tr=>{
    const old = tr.querySelector('.road'); if(old) old.remove();
    const nodes = Array.from(tr.querySelectorAll('.map-node'));
    const R = tr.getBoundingClientRect();
    if(nodes.length<2 || !R.width) return;
    const pts = nodes.map(n=>{ const r=n.getBoundingClientRect(); return [Math.round(r.left-R.left+r.width/2), Math.round(r.top-R.top+r.height/2)]; });
    const curve = a=>a.map((p,i)=>{
      if(!i) return 'M'+p[0]+' '+p[1];
      const q=a[i-1], m=Math.round((q[1]+p[1])/2);
      return 'C'+q[0]+' '+m+' '+p[0]+' '+m+' '+p[0]+' '+p[1];
    }).join('');
    let last = -1; nodes.forEach((n,i)=>{ if(n.classList.contains('done')) last = i; });
    tr.insertAdjacentHTML('afterbegin',
      '<svg class="road" width="'+Math.round(R.width)+'" height="'+Math.round(R.height)+'" aria-hidden="true" focusable="false">'+
      '<path class="rd-edge" d="'+curve(pts)+'"/><path class="rd-top" d="'+curve(pts)+'"/>'+
      (last>0?'<path class="rd-done" d="'+curve(pts.slice(0,last+1))+'"/>':'')+'</svg>');
  });
}
/* Bit de la pantalla de título. */
let idBitTimer = 0;
function idBit(mood){
  const h = document.getElementById('bitHost'); if(!h) return;
  h.innerHTML = mascotSVG(mood || 'happy', 128, true);
}
function idFirst(){ return !state.settings.tourDone && !(state.levelsDone>0) && !(state.totalQuizzes>0) && !(state.xp>0); }
function idAfterMap(){
  const ts = document.getElementById('titleScreen'); if(!ts) return;
  ts.classList.toggle('first', idFirst());
  const away = typeof prevSeenDays==='function' ? prevSeenDays() : 0;
  if(!ts.classList.contains('busy')) idBit(away>=2 ? 'sleep' : 'happy');
  idPaths();
}
function idTapLines(){
  const n = nextLevel(), due = typeof dueCards==='function' ? dueCards().length : 0, L = [];
  if(n) L.push('Tu próxima misión: «'+n.level.title+'». ¡Es cortita!');
  if(state.streak>0) L.push('Llevas '+state.streak+(state.streak===1?' día':' días')+' de racha. ¡Que no se apague!');
  if(due>0) L.push('Tienes '+due+(due===1?' repaso':' repasos')+' para no olvidar lo aprendido.');
  L.push('Un reto de 2 minutos ya cuenta. ¡Vamos!','¡Hey! Me haces cosquillas.');
  return L;
}
let idTapN = 0;
function idBitTap(){
  const ts = document.getElementById('titleScreen'), btn = document.getElementById('bitBtn');
  if(!ts) return;
  const fresh = idFirst();
  ts.classList.remove('tap'); void ts.offsetWidth; ts.classList.add('tap');
  clearTimeout(idBitTimer); ts.classList.add('busy');
  idBit('cheer'); sfx('pop'); haptic(15);
  if(fresh) return idReward(ts);
  const rect = btn.getBoundingClientRect();
  if(typeof burstAt==='function' && !idReduced()) burstAt(rect.left+rect.width/2, rect.top+30, '#ffc61a', 8);
  const L = idTapLines(), p = document.getElementById('mapSub');
  if(p) p.textContent = L[idTapN++ % L.length];
  idBitTimer = setTimeout(()=>{ ts.classList.remove('busy'); idBit('happy'); }, 1400);
}
/* Primera vez: tocar a Bit escribe un primer código y da una recompensa visual antes de cualquier texto largo. */
function idReward(ts){
  state.settings.tourDone = true; save();
  const box = document.getElementById('tsReward'), code = 'print("¡Hola, mundo!")';
  ts.classList.add('rewarded');
  box.hidden = false;
  box.innerHTML = '<code class="ts-code"></code><b class="ts-win">¡Eso es programar!</b><span>Le diste una orden a Bit y la cumplió. Pulsa JUGAR.</span>';
  const el = box.querySelector('.ts-code');
  sfx('win'); if(typeof confetti==='function') confetti(idReduced()?14:46);
  if(idReduced()){ el.textContent = code; }
  else { let i = 0; const iv = setInterval(()=>{ el.textContent = code.slice(0, ++i); if(i>=code.length) clearInterval(iv); }, 45); }
  idBitTimer = setTimeout(()=>{ ts.classList.remove('busy'); idBit('happy'); }, 4000);
  const hit = document.getElementById('btnContinue'); if(hit) hit.classList.add('shine');
}
document.getElementById('bitBtn').addEventListener('click', idBitTap);
/* Paralaje suave del paisaje del título; se apaga con movimiento reducido. */
addEventListener('scroll', ()=>{
  const ts = document.getElementById('titleScreen'); if(!ts || idReduced()) return;
  ts.style.setProperty('--py', Math.min(window.scrollY, 260));
}, {passive:true});
let idRz = 0;
addEventListener('resize', ()=>{ clearTimeout(idRz); idRz = setTimeout(idPaths, 150); });
