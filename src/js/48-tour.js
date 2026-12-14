/* ============================================================
   BIENVENIDA (V9 UX): recorrido de 5 pasos con Bit para perfiles nuevos.
   - Se muestra solo si el perfil es nuevo (sin progreso) y state.settings.tourDone es false.
   - Saltable en cualquier momento (botón Saltar o Escape). Se puede repetir desde Ajustes.
   - Teclado y lector de pantalla: diálogo modal con foco atrapado; al cambiar de paso el
     foco va al título. Botones de al menos 44 px. Respeta movimiento reducido.
   ============================================================ */
const TOUR_STEPS = [
  {mood:'cheer', icon:'👋', title:'¡Hola! Soy Bit',
   text:['CodeQuest es un juego para aprender a programar desde cero.','No necesitas saber nada. Aquí aprendes poco a poco, con retos cortos y sin exámenes.']},
  {mood:'think', icon:'🎯', title:'Cómo es una misión',
   text:['Cada misión tiene tres pasos muy simples:','1. Lees una explicación corta. 2. Pruebas tú mismo. 3. Te digo si está bien y por qué.','Si te equivocas, no pasa nada: sirve para aprender.']},
  {mood:'happy', icon:'🗺️', title:'El mapa y las islas',
   text:['El mapa tiene islas. Cada isla enseña un tema.','Cada círculo es una misión corta.','Empieza por la isla 🌱 «Primeros pasos»: explica todo desde cero y con calma.']},
  {mood:'cheer', icon:'⭐', title:'Puntos, racha y vidas',
   text:['XP son los puntos que ganas al aprender. Nunca se pierden.','La racha 🔥 cuenta los días seguidos que practicas. Si faltas un día, puedes retomarla sin culpa.','Los errores nunca te quitan nada: solo te enseñan.']},
  {mood:'happy', icon:'⏱️', title:'Tu meta: una hora al día',
   text:['La meta es jugar una hora al día, pero puedes parar cuando quieras.','Todo se guarda solo en tu navegador.','Si algo no se entiende, toca el botón ❓ o abre el Diccionario en Perfil.']}
];
let _tour = null;
function tourIsFresh(){
  return !state.settings.tourDone && !(state.levelsDone>0) && !(state.totalQuizzes>0) && !(state.xp>0);
}
function tourMaybeStart(){
  /* Perfil nuevo: primero la pantalla de título (toca a Bit); la guía de 5 pasos solo sale si pasan 6 s sin tocar. */
  if(uxAutoOn() && tourIsFresh()) setTimeout(()=>{ if(tourIsFresh() && !document.getElementById('tourOverlay')) tourStart(false); }, 6000);
}
function tourFinish(){
  const d = document.getElementById('tourOverlay');
  if(d) d.remove();
  const prev = _tour && _tour.prevFocus;
  _tour = null;
  if(!state.settings.tourDone){ state.settings.tourDone = true; save(); }
  if(typeof renderAll==='function') renderAll();
  if(prev && prev.focus && document.contains(prev)){ try{ prev.focus(); }catch(e){} }
  else { const b = document.getElementById('btnContinue'); if(b) try{ b.focus(); }catch(e){} }
}
function tourPaint(){
  const d = document.getElementById('tourOverlay'); if(!d || !_tour) return;
  const s = TOUR_STEPS[_tour.i], last = _tour.i===TOUR_STEPS.length-1;
  d.querySelector('.tour-bit').innerHTML = mascotSVG(s.mood, 84, true);
  const t = d.querySelector('#tourTitle'); t.textContent = s.icon+' '+s.title;
  d.querySelector('.tour-text').innerHTML = s.text.map(p=>'<p>'+esc(p)+'</p>').join('');
  d.querySelector('.tour-step').textContent = 'Paso '+(_tour.i+1)+' de '+TOUR_STEPS.length;
  d.querySelector('.tour-dots').innerHTML = TOUR_STEPS.map((_,k)=>'<i class="'+(k===_tour.i?'on':'')+'"></i>').join('');
  d.querySelector('#tourBack').hidden = _tour.i===0;
  d.querySelector('#tourNext').textContent = last ? '¡Empezar! 🚀' : 'Siguiente →';
  d.querySelector('#tourSkip').hidden = last;
  try{ t.focus(); }catch(e){}
}
function tourStart(replay){
  const old = document.getElementById('tourOverlay'); if(old) old.remove();
  _tour = {i:0, replay:!!replay, prevFocus:document.activeElement};
  const d = document.createElement('div');
  d.id = 'tourOverlay'; d.className = 'overlay on tour-overlay'; d.style.zIndex = '240';
  d.innerHTML = '<div class="sheet tour-sheet" role="dialog" aria-modal="true" aria-labelledby="tourTitle" aria-describedby="tourText">'+
    '<div class="tour-top"><span class="tour-step tiny dim" aria-live="polite"></span>'+
    '<button type="button" class="btn btn-ghost btn-sm" id="tourSkip">Saltar</button></div>'+
    '<div class="tour-bit"></div>'+
    '<h3 id="tourTitle" tabindex="-1"></h3>'+
    '<div class="tour-text" id="tourText" aria-live="polite"></div>'+
    '<div class="tour-dots" aria-hidden="true"></div>'+
    '<div class="row tour-actions"><button type="button" class="btn btn-ghost" id="tourBack">← Atrás</button>'+
    '<button type="button" class="btn btn-primary" id="tourNext">Siguiente →</button></div></div>';
  document.body.appendChild(d);
  d.querySelector('#tourNext').onclick = ()=>{ sfx('click'); if(_tour.i>=TOUR_STEPS.length-1) tourFinish(); else { _tour.i++; tourPaint(); } };
  d.querySelector('#tourBack').onclick = ()=>{ sfx('click'); if(_tour.i>0){ _tour.i--; tourPaint(); } };
  d.querySelector('#tourSkip').onclick = ()=>{ sfx('click'); tourFinish(); };
  d.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); tourFinish(); return; }
    if(e.key==='ArrowRight' && e.target.tagName!=='BUTTON'){ d.querySelector('#tourNext').click(); }
    if(e.key==='Tab'){
      const f = Array.from(d.querySelectorAll('button')).filter(x=>!x.hidden && !x.disabled);
      if(!f.length) return;
      const first=f[0], last=f[f.length-1];
      if(e.shiftKey && (document.activeElement===first || document.activeElement===d.querySelector('#tourTitle'))){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });
  tourPaint();
}
/* Ajustes: botones de ayuda. */
document.addEventListener('click', e=>{
  const r = e.target.closest && e.target.closest('#btnTour');
  if(r){ sfx('click'); tourStart(true); return; }
  const h = e.target.closest && e.target.closest('#btnHelpReset');
  if(h){ sfx('click'); helpReset(); toast('Volverás a ver los consejos de cada actividad','info',2600); }
});
