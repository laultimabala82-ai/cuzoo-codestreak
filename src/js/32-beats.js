/* ============================================================
   REGISTRO DE BEATS Y API DE CONTENIDO (V7)
   ============================================================ */
function registerBeat(type, render){
  if(typeof render!=='function') throw new Error('beat inválido: '+type);
  BEAT_TYPES[type] = render;
}
// Los beats V6 conservan su UI: levantan su propio shell de runner.
registerBeat('q', (b)=>renderQBeat(b.q));
registerBeat('block', (b)=>renderBlockBeat(b.puzzle));

function addActivities(list){
  list.forEach(a=>{ if(ACTIVITIES[a.id]) throw new Error('actividad duplicada: '+a.id); });
  list.forEach(a=>{ ACTIVITIES[a.id]=a; });
  if(window.__cqLoaded) initSM2();   // antes de boot() el estado aún es el de fábrica: initSM2 guardaría encima del progreso guardado
}
function addQuestions(list){
  const seen={};
  list.forEach(q=>{
    if(QBY_ID[q.id] || seen[q.id]) throw new Error('pregunta duplicada: '+q.id);
    seen[q.id]=1;
  });
  list.forEach(q=>{ ALL_QUESTIONS.push(q); QBY_ID[q.id]=q; });
  if(window.__cqLoaded) initSM2();   // antes de boot() el estado aún es el de fábrica: initSM2 guardaría encima del progreso guardado
}
function addLevels(list){
  list.forEach(l=>{
    if(!TRACKS[l.track]) throw new Error('track inexistente: '+l.track+' (nivel '+l.id+')');
    if(levelById(l.id)) throw new Error('nivel duplicado: '+l.id);
  });
  list.forEach(l=>LEVELS.push(l));
}
function addTrack(key, meta){
  if(TRACKS[key]) return;
  TRACKS[key] = meta;
  if(meta && meta.first) TRACK_KEYS.unshift(key); else TRACK_KEYS.push(key);   // first: la isla va antes que las demás en el mapa
  if(typeof state!=='undefined' && state){
    if(state.skills && state.skills[key]==null) state.skills[key]=0;
    if(state.lastPractice && !(key in state.lastPractice)) state.lastPractice[key]=null;
    if(state.rung && state.rung[key]==null) state.rung[key]=3;
  }
}
