/* Rebalanceo: ningún nivel encadena más de 3 preguntas/puzles seguidos ni pasa de 4 pasos sin un descanso arcade (V10 r4: era 2 y 3;
   el simulador medía ~23 % de beats arcade; menos descansos = menos tiempo hasta la meta, sin quitar el opcional «Saltar»).
   Se aplica al construir los beats (levelBeats), así no hay que tocar cientos de niveles. El beat 'arcade' es opcional:
   al terminar o saltarlo se SACA de runner.beats, así estrellas, XP del nodo, CQR, SM-2 y adaptRung no lo ven. */
const PUZZLE_BEATS = {q:1, predict:1, trace:1, parsons:1, bug:1, fill:1};
/* Minijuegos que encajan con cada isla (el primero listo gana, rotando por nivel para variar). */
const ARC_BY_TRACK = {
  cero:['comandorush','bitrunner'], core:['cafe','comandorush','fabrica'], js:['fabrica','comandorush','ritmo','bitrunner'],
  py:['fabrica','comandorush','cafe','bitrunner'], css:['ritmo','comandorush'], html:['ritmo','comandorush'], data:['fabrica','cafe','comandorush'],
  api:['aventura','comandorush'], oop:['batalla','aventura'], dbg:['aventura','bitrunner'], algo:['fabrica','batalla','ritmo'],
  world:['aventura','bitrunner'], lab:['aventura','ritmo']
};
function arcadeBeatFor(level, n){ return {type:'arcade', track:level.track, levelId:level.id, n:n||0}; }
function rebalanceBeats(beats, level){
  if(!level || beats.length < 3 || window.__cqNoArcadeBeats) return beats;   // __cqNoArcadeBeats: solo lo pone el arnés de pruebas
  const out = []; let run = 0, since = 0, n = 0;
  beats.forEach(b=>{
    const pz = !!PUZZLE_BEATS[b.type];
    if(out.length && (run >= 3 && pz || since >= 4)){ out.push(arcadeBeatFor(level, n++)); run = 0; since = 0; }
    out.push(b); since++; run = pz ? run+1 : 0;
  });
  return out;
}
/* Ruta enfocada hacia CQR 100 (solo al JUGAR un nivel de la ruta): los puzles de ordenar líneas (parsons) rinden la
   mitad de CQR por segundo que el resto (medido: ~0.10 CQR/beat y ~65 s vs 0.25-0.5 en preguntas/código), así que en niveles
   largos (>= 9 retos) de la ruta se omiten. Fuera de la ruta (o con la ruta enfocada desactivada) el nivel conserva todos sus retos. */
function leanBeats(beats, l){
  try{
    if(!l || l.boss || l.track==='cero' || beats.length<9 || !(state.settings && state.settings.focus!==false) || typeof focusedPath!=='function') return beats;
    if(focusedPath(_focusGoal()).indexOf(l.id)<0) return beats;
    /* Ejemplos guiados: se omiten si ya dominas la mitad de los conceptos del nivel (>= 0.35: crédito de Primeros pasos o colocación). */
    const cs = typeof levelConcepts==='function' ? levelConcepts(l) : [];
    const seen = cs.length && cs.filter(id=>conceptMastery(id)>=0.35).length*2 >= cs.length;
    const out = beats.filter(b=>b.type!=='parsons' && !(seen && b.type==='example'));
    return out.length>=6 ? out : beats;
  }catch(e){ return beats; }
}
function levelBeats(l, lean){ const raw = levelBeatsRaw(l); return rebalanceBeats(lean ? leanBeats(raw, l) : raw, l); }

registerBeat('arcade', (beat, ctx) => {
  const ready = (window.ARC_KIT && ARC_KIT.readyIds) ? ARC_KIT.readyIds() : [];
  const pref = (ARC_BY_TRACK[beat.track] || []).filter(id=>ready.indexOf(id)>=0);
  const pool = pref.length ? pref : ready;
  const skip = ()=>{ const i = runner.beats.indexOf(beat); if(i>=0) runner.beats.splice(i, 1); nextBeat(); };
  if(!pool.length){ skip(); return; }
  let h = 0; String(beat.levelId||'').split('').forEach(c=>{ h = (h*31 + c.charCodeAt(0)) >>> 0; });
  const id = pool[(h + (beat.n||0)) % pool.length];
  const g = {icon:'🎮', name:id};
  try{ const d = window.ARC_KIT.def(id); if(d) Object.assign(g, d); }catch(e){}
  $('#sheet').innerHTML = runnerHTML(
    '<div class="center" style="text-align:center;padding:18px 6px"><div style="font-size:48px" aria-hidden="true">'+g.icon+'</div>'+
    '<h3 class="q-stem">Descanso arcade: '+esc(g.name)+'</h3>'+
    '<p class="dim">Respira de las preguntas y juega una partida. No cuenta para las estrellas del nivel, es solo para pasarlo bien (y practicar).</p>'+
    '<div class="row" style="justify-content:center;gap:8px;margin-top:14px"><button type="button" class="btn btn-primary" id="rArcGo" data-autofocus>🎮 Jugar una partida</button>'+
    '<button type="button" class="btn btn-ghost" id="rArcSkip">Saltar →</button></div></div>');
  let fired = false;
  const next = ()=>{ if(fired) return; fired = true; skip(); };
  $('#rArcSkip').onclick = ()=>{ sfx('click'); next(); };
  $('#rArcGo').onclick = ()=>{ sfx('click'); startMiniGame(id, {onClose: next}); };
});
