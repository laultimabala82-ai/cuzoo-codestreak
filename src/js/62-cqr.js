/* ============================================================
   CQR — CodeQuest Rating (1–1000)
   160 conceptos con peso; dominio M = 0.35·rec + 0.65·prod;
   puntos = w · min(1, M/0.70) · (0.70 + 0.30·exp(−días/estabilidad)).
   Hitos verificados (100/250/450/700/900) fijan un techo hasta superarlos.
   ============================================================ */

/* Temas por pista: 'slug|Nombre'. `nb` = cuántos son del núcleo (Constructor, w=2.8). */
const CQR_TOPICS = [
  {t:'core', nb:12, l:['variables|Variables','tipos|Tipos de datos','operadores|Operadores','condicionales|Condicionales','bucles|Bucles','funciones|Funciones','arrays|Listas y arrays','objetos|Objetos y claves','strings|Texto y cadenas','booleanos|Lógica booleana','entrada-salida|Entrada y salida','algoritmos-simples|Algoritmos simples']},
  {t:'js', nb:10, l:['sintaxis|Sintaxis de JavaScript','scope|Ámbito de variables','arrow|Funciones flecha','metodos-array|Métodos de array','objetos-literal|Objetos literales','json|JSON','eventos|Eventos','dom-seleccion|DOM: seleccionar','dom-modificar|DOM: modificar','timers|Temporizadores',
    'closures|Closures','this|La palabra this','prototipos|Prototipos','promesas|Promesas','async-await|Async/await','modulos|Módulos','destructuring|Desestructuración','spread|Spread y rest','errores|Errores y try/catch','regex|Expresiones regulares','generadores|Generadores','iteradores|Iteradores','map-set|Map y Set','inmutabilidad|Inmutabilidad']},
  {t:'html', nb:6, l:['etiquetas|Etiquetas y estructura','texto-enlaces|Texto y enlaces','imagenes-listas|Imágenes y listas','formularios|Formularios','tablas|Tablas','semantica|HTML semántico','accesibilidad|Accesibilidad','meta-seo|Meta y SEO','media|Audio y vídeo','canvas|Canvas']},
  {t:'css', nb:6, l:['selectores|Selectores','caja|Modelo de caja','color-tipografia|Color y tipografía','flexbox|Flexbox','posicion|Posicionamiento','especificidad|Especificidad','grid|CSS Grid','responsive|Diseño responsive','variables-css|Variables CSS','transiciones|Transiciones','animaciones|Animaciones','pseudoclases|Pseudoclases y pseudoelementos']},
  {t:'api', nb:3, l:['http|HTTP básico','json-fetch|JSON y fetch','rest|REST','status|Códigos de estado','headers|Cabeceras','auth|Autenticación','cors|CORS','rutas|Rutas de servidor','middleware|Middleware','paginacion|Paginación','websockets|WebSockets']},
  {t:'dbg', nb:3, l:['leer-errores|Leer mensajes de error','console-log|Depurar con console.log','depurador|Usar el depurador','biseccion|Bisección del fallo','tests-unitarios|Tests unitarios','reproducir|Reproducir un bug','logs|Registros y logs','perfilado|Perfilado de rendimiento','tdd|Desarrollo guiado por tests']},
  {t:'py', nb:0, l:['variables|Variables en Python','tipos|Tipos en Python','condicionales|Condicionales en Python','bucles|Bucles en Python','funciones|Funciones en Python','listas|Listas','dicts|Diccionarios','tuplas-sets|Tuplas y conjuntos','strings|Cadenas en Python','comprensiones|Comprensiones','archivos|Archivos','excepciones|Excepciones','modulos|Módulos y paquetes','clases|Clases en Python','decoradores|Decoradores','generadores|Generadores en Python','venv|Entornos virtuales','typing|Anotaciones de tipos','stdlib|Biblioteca estándar','pytest|Pruebas con pytest']},
  {t:'data', nb:0, l:['select|SELECT','where|WHERE y filtros','order-by|ORDER BY y LIMIT','group-by|GROUP BY','joins|JOIN','subconsultas|Subconsultas','insert-update|INSERT y UPDATE','delete|DELETE','ddl|Crear tablas (DDL)','claves|Claves primarias y foráneas','normalizacion|Normalización','indices|Índices','transacciones|Transacciones','vistas|Vistas','agregaciones|Funciones de agregación','ventanas|Funciones de ventana','cte|CTE y WITH','modelado|Modelado de datos']},
  {t:'oop', nb:0, l:['clases|Clases','objetos|Objetos e instancias','encapsulacion|Encapsulación','herencia|Herencia','polimorfismo|Polimorfismo','abstraccion|Abstracción','composicion|Composición','interfaces|Interfaces','solid-s|SOLID: responsabilidad única','solid-o|SOLID: abierto/cerrado','singleton|Patrón Singleton','factory|Patrón Factory','observer|Patrón Observer','strategy|Patrón Strategy','decorator|Patrón Decorator','inyeccion|Inyección de dependencias']},
  {t:'algo', nb:0, l:['complejidad|Complejidad (Big-O)','busqueda-lineal|Búsqueda lineal','busqueda-binaria|Búsqueda binaria','orden-simple|Ordenación simple','merge-sort|Merge sort','quick-sort|Quick sort','recursion|Recursión','pilas|Pilas','colas|Colas','listas-enlazadas|Listas enlazadas','hash|Tablas hash','arboles|Árboles','bst|Árboles de búsqueda','grafos|Grafos','bfs|Búsqueda en anchura','dfs|Búsqueda en profundidad','dp|Programación dinámica','greedy|Algoritmos voraces']},
  {t:'world', nb:0, l:['movimiento|Mundo: moverse','sensores|Mundo: sensores','bucles-mundo|Mundo: bucles','funciones-mundo|Mundo: funciones','estado-mundo|Mundo: estado','planificacion|Mundo: planificar rutas']},
  {t:'lab', nb:0, l:['proyecto-web|Proyecto web','proyecto-juego|Proyecto de juego','proyecto-js|Proyecto de JavaScript','integracion|Integrar piezas']}
];

const CONCEPTS = (()=>{
  const core=[], rest=[];
  CQR_TOPICS.forEach(g=>g.l.forEach((s,i)=>{
    const p=s.split('|');
    (i<g.nb?core:rest).push({id:g.t+'.'+p[0], track:g.t, w:i<g.nb?2.8:7.4, name:p[1]});
  }));
  return core.concat(rest);
})();
const CONCEPT_BY_ID = {};
CONCEPTS.forEach(c=>{ CONCEPT_BY_ID[c.id]=c; });
const CONCEPTS_BY_TRACK = {};
CONCEPTS.forEach(c=>{ (CONCEPTS_BY_TRACK[c.track]=CONCEPTS_BY_TRACK[c.track]||[]).push(c); });

const HITOS = {
  100:'Constructor: proyecto web interactivo + un juego jugable (Mi página interactiva y Piedra, papel o tijera)',
  250:'Desarrollador: derrota a los jefes de Datos y APIs',
  450:'Desarrollador sólido: jefes de POO y Depuración y todos los proyectos del laboratorio',
  700:'Senior: jefes de Algoritmos y Mundo vivo, además de JavaScript y Python',
  900:'Ingeniero de sistemas: derrota a los jefes de todas las islas'
};
const HITO_KEYS = [100,250,450,700,900];
const CQR_BANDS = [
  {name:'Aprendiz', min:1, max:99},
  {name:'Constructor', min:100, max:100},
  {name:'Junior', min:101, max:249},
  {name:'Desarrollador', min:250, max:449},
  {name:'Desarrollador sólido', min:450, max:699},
  {name:'Senior', min:700, max:899},
  {name:'Ingeniero de sistemas', min:900, max:1000}
];

/* Tolerante con guardados antiguos / importados. */
function cqrState(){
  if(!state.cqr || typeof state.cqr!=='object' || Array.isArray(state.cqr)) state.cqr={};
  const c=state.cqr;
  if(typeof c.peak!=='number' || !(c.peak>=0)) c.peak=0;
  if(!c.hitos || typeof c.hitos!=='object' || Array.isArray(c.hitos)) c.hitos={};
  if(!c.snap || typeof c.snap!=='object' || Array.isArray(c.snap)) c.snap={};
  if(!state.concepts || typeof state.concepts!=='object' || Array.isArray(state.concepts)) state.concepts={};
  return c;
}
function cqrConcept(id, create){
  cqrState();
  let e=state.concepts[id];
  if(!e || typeof e!=='object'){ if(!create) return null; e=state.concepts[id]={rec:0,prod:0,stab:1,last:null}; }
  if(!(e.rec>=0)) e.rec=0; if(!(e.prod>=0)) e.prod=0; if(!(e.stab>0)) e.stab=1;
  if(e.last===undefined) e.last=null;
  return e;
}

/* Colocación (64-placement.js): e.pl = dominio estimado por la prueba (<= 0.70) y e.plAt su fecha.
   Cuenta como dominio para saltar nodos, pero en puntos CQR vale como máximo CQR_PLACEMENT_FACTOR (70 %)
   de lo que daría práctica real; la práctica real lo supera cuando llega. */
const CQR_PLACEMENT_FACTOR = 0.7;
function conceptMastery(id){
  const e=cqrConcept(id,false); if(!e) return 0;
  const real=0.35*clamp(e.rec,0,1)+0.65*clamp(e.prod,0,1);
  return Math.max(real, clamp(+e.pl||0,0,0.7));
}

function recordEvidence(conceptId, kind, ok, difficulty){
  if(!CONCEPT_BY_ID[conceptId]) return;
  const e=cqrConcept(conceptId,true), d=clamp(+difficulty||300,1,1000), k=kind==='prod'?'prod':'rec';
  const alpha = ok ? 0.12+0.18*d/1000 : 0.12;
  e[k] = clamp(e[k] + alpha*((ok?1:0)-e[k]), 0, 1);
  const today=todayStr();
  const gap = e.last ? dayGap(e.last, today) : 0;
  if(ok){ if(gap>=1) e.stab = Math.min(365, e.stab*1.6+1); }
  else e.stab = Math.max(1, e.stab*0.6);
  e.last = today;
  updateCqr();
}

function cqrPoints(today){
  today = today || todayStr();
  cqrState();
  let sum=0;
  for(let i=0;i<CONCEPTS.length;i++){
    const c=CONCEPTS[i], e=state.concepts[c.id];
    if(!e || typeof e!=='object') continue;
    const m=0.35*clamp(+e.rec||0,0,1)+0.65*clamp(+e.prod||0,0,1);
    const stab = (+e.stab>0)?+e.stab:1;
    let pts=0;
    if(m>0){
      const days = e.last ? Math.max(0, dayGap(e.last, today)) : 0;
      pts = c.w*Math.min(1, m/0.70)*(0.70+0.30*Math.exp(-days/stab));
    }
    const pl=clamp(+e.pl||0,0,0.7);
    if(pl>0){
      const pd = e.plAt ? Math.max(0, dayGap(e.plAt, today)) : 0;
      pts = Math.max(pts, CQR_PLACEMENT_FACTOR*c.w*Math.min(1, pl/0.70)*(0.70+0.30*Math.exp(-pd/stab)));
    }
    sum += pts;
  }
  return sum;
}
function cqrCap(){
  const h=cqrState().hitos;
  for(let i=0;i<HITO_KEYS.length;i++) if(!h[HITO_KEYS[i]]) return HITO_KEYS[i]-1;
  return 1000;
}
function computeCQR(today){
  const raw=Math.round(cqrPoints(today));
  return clamp(Math.min(raw, cqrCap()), 1, 1000);
}

/* Valor fraccionario con el mismo techo de hitos; sirve para mostrar el avance temprano.
   Escala continua 1..1000: 1 + 0,999·puntos (con 0 puntos = 1, con 1000 puntos = 1000), de modo que ya los primeros
   puntos de práctica mueven el número en vez de quedarse en el suelo de 1. computeCQR() no cambia (entero). */
function computeCQRPrecise(today){
  return clamp(Math.min(1+0.999*cqrPoints(today), cqrCap()), 1, 1000);
}
/* Texto del HUD/Perfil: un decimal por debajo de 20 ("3.4"); entero a partir de ahí. */
function cqrDisplay(){
  const p=computeCQRPrecise();
  /* Nunca baja al subir los puntos: por encima del umbral el entero no puede quedar por debajo de 20. */
  return p<19.95 ? p.toFixed(1) : String(Math.max(20, computeCQR()));
}
function cqrPercentToNext(){
  const m=nextMilestone(), p=computeCQRPrecise();
  return {at:m.at, name:cqrBand(m.at).name, pct:clamp(Math.floor(p/m.at*100),0,99)};
}

function cqrBand(cqr){
  const n=clamp(Math.round(+cqr)||1,1,1000);
  for(let i=0;i<CQR_BANDS.length;i++) if(n>=CQR_BANDS[i].min && n<=CQR_BANDS[i].max) return Object.assign({}, CQR_BANDS[i]);
  return Object.assign({}, CQR_BANDS[0]);
}

/* ---------- Hitos ---------- */
function verifyHito(n){
  if(!HITOS[n]) return false;
  cqrState().hitos[n]=true; return true;
}
function bossDoneFor(track){
  return LEVELS.some(l=>{
    if(!(l.boss && l.track===track)) return false;
    const p=state.progress[l.id]||{};
    if(!p.done) return false;
    if(p.bossWon===undefined && (p.stars||0)>=1) p.bossWon=true;   // migración: saves previos con estrellas = victoria
    return p.bossWon===true;
  });
}
function projectClean(id){ const p=state.projects&&state.projects[id]; return !!(p&&p.done&&p.clean!==false); }
/* 100: los dos proyectos del laboratorio (web + juego) completados limpios (el código pasó los tests).
   250–900: aproximación con el contenido actual (no hay proyectos de API/colas): jefes de isla + proyectos. */
function checkHitos(){
  cqrState();
  const projs=Object.keys(state.projects||{}).filter(k=>projectClean(k)).length;
  const rules={
    100:()=>projectClean('v8-e-hito-web-proj') && projectClean('v8-e-hito-juego-proj'),
    250:()=>bossDoneFor('data') && bossDoneFor('api'),
    450:()=>bossDoneFor('oop') && bossDoneFor('dbg') && projs>=6,
    700:()=>bossDoneFor('algo') && bossDoneFor('world') && bossDoneFor('js') && bossDoneFor('py'),
    900:()=>TRACK_KEYS.every(t=>t==='lab'||t==='cero'||bossDoneFor(t))
  };
  HITO_KEYS.forEach(h=>{ if(!state.cqr.hitos[h]){ let ok=false; try{ ok=!!rules[h](); }catch(e){} if(ok) state.cqr.hitos[h]=true; } });
}

/* ---------- Seguimiento, HUD y ETA ---------- */
function updateCqr(){
  checkHitos();
  const c=cqrState(), v=computeCQR(), t=todayStr();
  if(v>c.peak) c.peak=v;
  c.snap[t]=v;
  const ks=Object.keys(c.snap).sort();
  while(ks.length>30) delete c.snap[ks.shift()];
  if(typeof renderCqrHud==='function') renderCqrHud();
}
function nextMilestone(){
  const cur=computeCQR(), c=cqrState();
  const marks=HITO_KEYS.concat([1000]);
  let at=1000;
  for(let i=0;i<marks.length;i++){ if(marks[i]>cur || (marks[i]===cur && !c.hitos[marks[i]] && marks[i]!==1000)){ at=marks[i]; break; } }
  const blocked = cur>=at-1 && at<1000 && !c.hitos[at] && Math.round(cqrPoints())>=at;
  const out={at, etaHours:null, needsProject:blocked};
  if(blocked || cur>=1000) return out;
  const days=Object.keys(c.snap).sort();
  if(!days.length) return out;
  const first=days[0], base = days.length>1 ? c.snap[first] : 1;
  const gain=cur-base;
  let secs=0; Object.keys(state.history||{}).forEach(d=>{ if(d>=first) secs+=+state.history[d]||0; });
  const hours=secs/3600;
  if(days.length<2 && gain<=0) return out;
  if(hours<0.1 || gain<=0) return out;
  const rate=gain/hours;
  out.etaHours = Math.max(0.1, Math.round((at-cur)/rate*10)/10);
  return out;
}
function cqrEtaText(){
  const m=nextMilestone(), cur=computeCQR();
  const nm = cqrBand(m.at).name;
  if(m.needsProject) return 'Te falta el proyecto para '+nm;
  const pts=Math.max(0,m.at-cur);
  return 'Te faltan '+pts+' puntos'+(m.etaHours!=null?' (~'+(m.etaHours<1?Math.round(m.etaHours*60)+' min':Math.round(m.etaHours)+' h')+')':'')+' para '+nm;
}
function renderCqrHud(){
  const el=document.getElementById('hudCqr');
  if(el) el.textContent=cqrDisplay();
  const card=document.getElementById('cqrCard');
  if(card){
    const v=computeCQR(), b=cqrBand(v);
    const nx=cqrPercentToNext();
    card.innerHTML='<div class="cqr-num">'+cqrDisplay()+'</div><div class="cqr-info"><b>'+esc(b.name)+'</b>'+
      '<div class="tiny dim cqr-pct">'+nx.pct+' % hacia '+esc(nx.name)+'</div>'+
      '<div class="tiny dim">'+esc(cqrEtaText())+'</div></div>';
  }
}

/* ---------- Mapeo contenido → concepto y dificultad ---------- */
function cqrHash(s){
  let h=2166136261;
  s=String(s);
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; }
  return h>>>0;
}
function conceptForBeat(beat){
  if(!beat) return CONCEPTS[0].id;
  const q=beat.q||null;
  const explicit=beat.concept||(q&&q.concept)||(beat.puzzle&&beat.puzzle.concept);
  if(explicit && CONCEPT_BY_ID[explicit]) return explicit;
  let track=beat.track||(q&&q.track)||(beat.puzzle&&beat.puzzle.track);
  if(!CONCEPTS_BY_TRACK[track]) track='core';
  const id=beat.id||(q&&q.id)||(beat.puzzle&&beat.puzzle.id)||beat.title||'';
  const list=CONCEPTS_BY_TRACK[track];
  return list[cqrHash(id)%list.length].id;
}
const CQR_PROD_TYPES={code:1,webcode:1,world:1,project:1};
function cqrKind(beat){
  if(beat.kind==='rec'||beat.kind==='prod') return beat.kind;
  if(CQR_PROD_TYPES[beat.type]) return 'prod';
  if(beat.type==='fill' && (beat.tests||beat.hiddenTests)) return 'prod';
  return 'rec';
}
function cqrDifficulty(beat, kind){
  if(+beat.difficulty>0) return clamp(+beat.difficulty,1,1000);
  const track=beat.track||(beat.q&&beat.q.track);
  const rung=(state.rung&&+state.rung[track])||3;
  return clamp(kind==='prod'?400+60*rung:200+50*rung,1,1000);
}
/* Punto de entrada común: beats de nivel, retos de jefe/proyecto y preguntas. */
const CQR_WARMUP_TRACKS={cero:1};
/* «Primeros pasos» enseña de verdad variables, condicionales, bucles, funciones... pero con ejemplos guiados y sin
   práctica espaciada: da CRÉDITO PARCIAL honesto. Cada nivel cero apunta a su concepto del núcleo y la evidencia
   que aporta tiene dificultad baja y un TECHO de dominio (CQR_WARMUP_CAP por eje, rec y prod) que la práctica real
   supera sin límite. Máximo posible desde cero: 0.35 de dominio = la mitad de los puntos de ~12 conceptos (~16 CQR). */
const CQR_WARMUP_CAP = 0.35;
const CERO_CONCEPT = {
  'cz-screen':'core.entrada-salida','cz-var':'core.variables','cz2-game':'core.variables','cz-types':'core.tipos',
  'cz-math':'core.operadores','cz2-space':'core.operadores','cz2-cook':'core.operadores',
  'cz-if':'core.condicionales','cz2-if2':'core.condicionales','cz2-elif':'core.condicionales','cz2-and':'core.booleanos',
  'cz-loop':'core.bucles','cz2-for':'core.bucles','cz2-while':'core.bucles',
  'cz-fn':'core.funciones','cz2-fn2':'core.funciones','cz2-ret':'core.funciones',
  'cz2-arr':'core.arrays','cz2-push':'core.arrays','cz2-obj':'core.objetos',
  'cz2-music':'core.strings','cz2-pets':'core.strings','cz2-str':'core.strings'
};
let _ceroBeatLevel = null;
function ceroLevelOfBeat(id){
  if(!_ceroBeatLevel){
    _ceroBeatLevel = {};
    LEVELS.forEach(l=>{ if(l.track==='cero') (l.steps||[]).forEach(st=>{ const k=st.ref||st.id; if(k) _ceroBeatLevel[k]=l.id; }); });
  }
  return _ceroBeatLevel[id] || null;
}
function cqrWarmupEvidence(beat, ok, hinted){
  const id = beat.id || (beat.q && beat.q.id) || '';
  const cid = CERO_CONCEPT[ceroLevelOfBeat(id)];
  if(!ok || !cid || !CONCEPT_BY_ID[cid]) return;   // un fallo en el calentamiento no resta ni suma: es práctica guiada
  const kind = cqrKind(beat), e = cqrConcept(cid, true), before = e[kind];
  recordEvidence(cid, kind, true, hinted ? 90 : 150);
  if(e[kind] > CQR_WARMUP_CAP) e[kind] = Math.max(before, CQR_WARMUP_CAP);
  updateCqr();
}

/* ---------- Medidor «Aventurero» (0–100) ----------
   Progreso de bienvenida: se llena con cada reto de los 13 niveles base de «Primeros pasos» (cz-*), desde el primer minuto.
   NO es CQR: es un contador de ánimo con hitos y recompensas propias (gemas), una sola vez cada uno. */
const ADV_MARKS = [{at:25, gems:5, msg:'¡Primer cuarto! Ya sabes leer código.'}, {at:50, gems:5, msg:'¡Mitad del camino! Ya usas variables y decisiones.'}, {at:75, gems:10, msg:'¡Casi! Bucles y funciones en tu mochila.'}, {at:100, gems:25, msg:'¡Aventurero completo! Ya puedes con las islas de verdad.'}];
function ceroCoreLevels(){ return LEVELS.filter(l=>l.track==='cero' && /^cz-/.test(l.id)); }
function advState(){
  if(!state.adv || typeof state.adv!=='object' || Array.isArray(state.adv)) state.adv={s:{}, rew:{}};
  if(!state.adv.s || typeof state.adv.s!=='object') state.adv.s={};
  if(!state.adv.rew || typeof state.adv.rew!=='object') state.adv.rew={};
  return state.adv;
}
function advMeter(){
  const a=advState(); let n=0, tot=0;
  ceroCoreLevels().forEach(l=>{
    const st=l.steps||[]; tot+=st.length;
    if((state.progress[l.id]||{}).done) n+=st.length;
    else st.forEach(x=>{ if(a.s[x.ref||x.id]) n++; });
  });
  return tot ? Math.min(100, Math.floor(100*n/tot)) : 0;
}
function advFeed(beat, ok){
  if(!ok) return;
  const id = beat.id || (beat.q && beat.q.id) || '';
  const lv = ceroLevelOfBeat(id);
  if(!lv || !/^cz-/.test(lv)) return;
  const a=advState(); a.s[id]=1;
  const m=advMeter();
  ADV_MARKS.forEach(k=>{
    if(m>=k.at && !a.rew[k.at]){
      a.rew[k.at]=1; addGems(k.gems);
      toast('🌱 Aventurero '+k.at+'/100: '+k.msg+' +'+k.gems+' 💎','big'); sfx('win');
      if(k.at===100 && typeof confetti==='function') confetti(30);
    }
  });
  save(); renderAdv();
}
function renderAdv(){
  const el=document.getElementById('advMeter'); if(!el) return;
  const m=advMeter(), show = m<100 && (m>0 || (typeof ceroActive==='function' && ceroActive()));
  el.hidden=!show; if(!show) return;
  const nx=ADV_MARKS.find(k=>k.at>m);
  el.innerHTML='<div class="adv-top"><b>🌱 Aventurero</b><span class="tiny dim">'+m+'/100'+(nx?' · próxima recompensa a los '+nx.at:'')+'</span></div>'+
    '<div class="adv-bar" role="progressbar" aria-label="Aventurero" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+m+'"><i style="width:'+m+'%"></i></div>';
}
function cqrFromBeat(beat, ok, hinted){
  try{
    if(!beat || beat.type==='boss' || beat.type==='project') return;
    if(CQR_WARMUP_TRACKS[beat.track||(beat.q&&beat.q.track)]){ cqrWarmupEvidence(beat, ok, hinted); advFeed(beat, ok); return; }   // «Primeros pasos»: crédito parcial con techo + medidor Aventurero
    const kind=cqrKind(beat);
    let d=cqrDifficulty(beat, kind);
    if(hinted) d=Math.round(d*0.6);
    recordEvidence(conceptForBeat(beat), kind, !!ok, d);
  }catch(e){ console.warn('cqr', e); }
}
