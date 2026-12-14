/* En un iframe (p. ej. la vista previa de Claude) el navegador registra un error si se llama a
   focus() sin gesto del usuario ("focus-without-user-activation"). Se omite el foco automático
   hasta que haya interacción; el foco por teclado/clic funciona igual. */
(function(){
  try{
    if(window.top===window || !navigator.userActivation) return;
    const orig = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function(){
      if(!navigator.userActivation.hasBeenActive) return;
      return orig.apply(this, arguments);
    };
  }catch(e){ /* sin shim */ }
})();
/* ============================================================
   CodeQuest V6 — Núcleo
   ============================================================ */
'use strict';

const APP = 'codequest_v7';
const PREV = 'codequest_v6';
const LEGACY = 'codestreak_v4';

/* Acceso a localStorage que nunca lanza (modo privado, cuota llena, bloqueado). */
let storageWarned = false;
const safeStorage = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set(k,v){
    try{ localStorage.setItem(k,v); return true; }
    catch(e){
      /* Cuota llena o modo privado: se avisa una sola vez, sin culpas y con una salida (exportar). */
      if(!storageWarned && typeof toast==='function' && typeof document!=='undefined' && document.getElementById('toasts')){
        storageWarned = true;
        try{ toast('No se puede guardar en este navegador. Tu progreso sigue contigo: usa Ajustes > Exportar para guardarlo en un archivo.','info',7000); }catch(e2){}
      }
      return false;
    }
  }
};

const TRACKS = {
  core:{name:'Fundamentos', short:'FUND', icon:'🧱', color:'#9ef01a', desc:'Variables, lógica y algoritmos'},
  js:  {name:'JavaScript',  short:'JS',   icon:'🟨', color:'#ffc857', desc:'El lenguaje de la web'},
  py:  {name:'Python',     short:'PY',   icon:'🐍', color:'#2ee6a8', desc:'El más legible de todos'},
  css: {name:'CSS & Web',  short:'CSS',  icon:'🎨', color:'#ff8ec7', desc:'Diseño, layout y responsive'},
  data:{name:'Datos',       short:'SQL',  icon:'🗄️', color:'#38e0ff', desc:'SQL y bases de datos'},
  api: {name:'APIs',        short:'API',  icon:'🌐', color:'#ff8a3d', desc:'HTTP, REST y backend'},
  oop: {name:'POO',         short:'POO',  icon:'🏛️', color:'#ff5d7e', desc:'Clases, patrones y diseño'},
};
const TRACK_KEYS = Object.keys(TRACKS);
/* Registro de contenido extensible (beats y actividades); ver 32-beats.js */
const BEAT_TYPES = {};
const ACTIVITIES = {};

const PHASE_NAMES = ['Calentamiento','Construcción','Jefe final','Cierre'];
const PHASE_EMOJI = ['🔥','🛠️','⚔️','🏁'];
const PHASE_COLORS = ['#2ee6a8','#38e0ff','#ff7ab8','#ffc857'];

/* Icono SVG de la hoja de símbolos (template.html): ic('flame','cls'). */
function ic(n,c){ return '<svg class="ico'+(c?' '+c:'')+'" aria-hidden="true" focusable="false"><use href="#i-'+n+'"/></svg>'; }
const $  = (s,r)=> (r||document).querySelector(s);
const $$ = (s,r)=> Array.from((r||document).querySelectorAll(s));
const clamp = (v,a,b)=> Math.max(a,Math.min(b,v));
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const pad = n => String(n).padStart(2,'0');
const todayStr = ()=> dateStr(new Date());
function dateStr(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function parseDate(s){ if(!s) return null; const p=String(s).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); }
function dayGap(a,b){ const A=parseDate(a),B=parseDate(b); if(!A||!B) return 0; return Math.round((B-A)/86400000); }
function fmt(s){ const m=Math.floor(s/60); return m>=60 ? Math.floor(m/60)+'h '+pad(m%60) : pad(m)+':'+pad(Math.floor(s%60)); }
function shuffle(a){ const b=a.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function permOrder(n){ return shuffle(Array.from({length:n},(_,i)=>i)); }
function shuffleOpts(q){ const ix=q.opts.map((_,i)=>i); const sh=shuffle(ix); return Object.assign({},q,{opts:sh.map(i=>q.opts[i]), ans:sh.indexOf(q.ans)}); }

/* ---------------- Estado ---------------- */
function freshState(){
  const s={
    xp:0, gems:0, shields:0,
    todayDate:null, todaySeconds:0, goalSeconds:3600, goalHit:false, presenceToday:false,
    streak:0, lastActiveDate:null,
    history:{}, xpLog:{}, log:{mini:{},storySeen:{}}, badges:[], counts:{code:0,webcode:0,bug:0,fill:0,world:0,chests:0,bonus:0},
    skills:{}, lastPractice:{},
    sm2:{}, progress:{},
    totalQuizzes:0, totalCorrect:0, levelsDone:0, bossesDone:0,
    checkpoints:[], examScores:[],
    codeCount:0, codeDate:null, drillsToday:0, drillsDate:null,
    arenaDay:null, arenaCount:0, arenaWins:0,
    createdAt:Date.now(), lastSeen:Date.now(),
    settings:{sound:true, motion:false, haptic:true, timer:true, theme:'dark', goalSeconds:3600, intensive:false, focus:true, tourDone:false},
    help:{seen:{}}, seenIntro:false, mistakes:[],
    rung:{}, rungStreak:{}, bonus:{date:null,open:false,chests:0,xpEarned:0}, chestPity:0,
    sessionStart:0, lastBreakAt:0, blocks:{date:null,count:0,workSec:0}, projects:{}, worldProgress:{}, cqr:{peak:0, hitos:{}}, concepts:{}, placement:null, squad:{code:null,name:'',ghosts:[],friends:[],league:{},lastRun:null}, habit:{plan:null,pledge:null,remind:false,lastWelcome:null}, metrics:{sessions:{},signals:{},suggested:{},cqr:{}}, hiper:{on:false,interest:null,notes:[],goal:{n:3,min:10}}, schema:7
  };
  TRACK_KEYS.forEach(k=>{ s.skills[k]=0; s.lastPractice[k]=null; s.rung[k]=3; });
  return s;
}
let state = freshState();

/* ---- Saneado de datos guardados o importados (comparten ruta: load()) ---- */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isBadKey = k => k==='__proto__' || k==='constructor' || k==='prototype';
const isDateStr = v => typeof v==='string' && DATE_RE.test(v);
const dateOrNull = v => isDateStr(v) ? v : null;
const numOr = (v,d) => { const n = (typeof v==='number'||typeof v==='string') && v!=='' ? +v : NaN; return Number.isFinite(n) ? n : (d||0); };
const isObj = v => !!v && typeof v==='object' && !Array.isArray(v);
/* Copia profunda sin __proto__/constructor/prototype (JSON.parse los crea como claves propias). */
function stripBadKeys(v, depth){
  depth = depth||0;
  if(depth>24) return null;
  if(Array.isArray(v)) return v.map(x=>stripBadKeys(x,depth+1));
  if(v && typeof v==='object'){
    const o = {};
    Object.keys(v).forEach(k=>{ if(!isBadKey(k)) o[k] = stripBadKeys(v[k],depth+1); });
    return o;
  }
  return v;
}
function numMap(m, dateKeys){
  const o = {};
  if(!isObj(m)) return o;
  Object.keys(m).forEach(k=>{ if(dateKeys && !isDateStr(k)) return; o[k] = Math.max(0, numOr(m[k],0)); });
  return o;
}
function cqSanitize(raw){
  const s = stripBadKeys(raw);
  if(!isObj(s)) return null;
  ['xp','gems','shields','streak','todaySeconds','goalSeconds','totalQuizzes','totalCorrect','levelsDone','bossesDone','codeCount','drillsToday','arenaCount','arenaWins','chestPity','sessionStart','lastBreakAt','momentum','rev'].forEach(k=>{
    if(k in s) s[k] = Math.max(0, numOr(s[k],0));
  });
  ['createdAt','lastSeen'].forEach(k=>{ if(k in s) s[k] = numOr(s[k], Date.now()); });
  ['todayDate','lastActiveDate','codeDate','drillsDate','arenaDay'].forEach(k=>{ if(k in s) s[k] = dateOrNull(s[k]); });
  if('skills' in s) s.skills = numMap(s.skills);
  if('history' in s) s.history = numMap(s.history, true);
  if('xpLog' in s) s.xpLog = numMap(s.xpLog, true);
  if('rung' in s) s.rung = numMap(s.rung);
  if('rungStreak' in s) s.rungStreak = numMap(s.rungStreak);
  if('counts' in s) s.counts = numMap(s.counts);
  if(isObj(s.lastPractice)){ const o={}; Object.keys(s.lastPractice).forEach(k=>{ o[k]=dateOrNull(s.lastPractice[k]); }); s.lastPractice=o; } else if('lastPractice' in s) delete s.lastPractice;
  if(isObj(s.log)){
    const o = {};
    Object.keys(s.log).forEach(k=>{
      if(k==='mini' || k==='storySeen') o[k] = isObj(s.log[k]) ? s.log[k] : {};
      else if(isDateStr(k)) o[k] = String(s.log[k]).slice(0,500);
    });
    s.log = o;
  } else if('log' in s) delete s.log;
  if(isObj(s.sm2)){
    const o = {};
    Object.keys(s.sm2).forEach(k=>{
      const c = s.sm2[k]; if(!isObj(c)) return;
      o[k] = {ef:Math.max(1.3,numOr(c.ef,2.5)), interval:Math.max(0,numOr(c.interval,0)), reps:Math.max(0,numOr(c.reps,0)), due:isDateStr(c.due)?c.due:todayStr(), last:dateOrNull(c.last), lapses:Math.max(0,numOr(c.lapses,0))};
    });
    s.sm2 = o;
  } else if('sm2' in s) delete s.sm2;
  if('mistakes' in s) s.mistakes = Array.isArray(s.mistakes) ? s.mistakes.filter(m=>isObj(m) && typeof m.id==='string' && m.id.length>0 && m.id.length<80).slice(-30).map(m=>({id:m.id, t:numOr(m.t,0), k:typeof m.k==='string'?m.k.slice(0,12):'', p:typeof m.p==='string'?m.p.slice(0,120):''})) : [];
  if('badges' in s) s.badges = Array.isArray(s.badges) ? s.badges.filter(b=>typeof b==='string').slice(0,200) : [];
  if('checkpoints' in s){
    s.checkpoints = (Array.isArray(s.checkpoints)?s.checkpoints:[]).filter(isObj).map(c=>({date:isDateStr(c.date)?c.date:todayStr(), quality:numOr(c.quality), funcionalidad:numOr(c.funcionalidad), understanding:numOr(c.understanding), notes:typeof c.notes==='string'?c.notes.slice(0,500):''}));
  }
  if('examScores' in s) s.examScores = (Array.isArray(s.examScores)?s.examScores:[]).map(x=>isObj(x)?x:numOr(x));
  return s;
}

/* ---- Varias pestañas: cada guardado sube una revisión; gana la más nueva ---- */
const REV_KEY = APP+'_rev';
const storedRev = () => Math.max(0, +safeStorage.get(REV_KEY)||0);
function persistState(){
  if(safeStorage.set(APP, JSON.stringify(state))) safeStorage.set(REV_KEY, String(state.rev||0));
}
function save(){
  const sr = storedRev();
  if(sr > (state.rev||0) && window.__cqLoaded) adoptStored();   // otra pestaña guardó antes: no la pisamos con datos viejos
  state.rev = Math.max(state.rev||0, sr) + 1;
  persistState();
}
/* Guardado "de cortesía" (ocultar/cerrar): solo escribe si esta pestaña no está por detrás. */
function saveIfCurrent(){
  if(storedRev() > (state.rev||0)) return;
  persistState();
}
/* Recarga el estado guardado si es más nuevo que el de esta pestaña. Devuelve true si cambió. */
function adoptStored(){
  if(storedRev() <= (state.rev||0)) return false;
  const fresh = freshState();
  Object.keys(state).forEach(k=>{ delete state[k]; });
  Object.assign(state, fresh);
  load();
  return true;
}
function parseSaved(raw){
  try{ const o = JSON.parse(raw); return isObj(o) ? o : null; }catch(e){ return null; }
}
function load(){
  let saved = null, fromPrev = false, corrupt = false;
  const rawV7 = safeStorage.get(APP);
  if(rawV7){
    saved = parseSaved(rawV7);
    if(!saved){ corrupt = true; safeStorage.set(APP+'_corrupt', rawV7); }   // copia de rescate: nunca se pierde el original
  }
  if(!saved){
    const rawPrev = safeStorage.get(PREV);
    if(rawPrev){ saved = parseSaved(rawPrev); fromPrev = !!saved; }
  }
  if(saved){
    try{
      saved = cqSanitize(saved) || {};
      const base = freshState();
      Object.assign(state, base, saved);
      // Objetos anidados nuevos: completar lo que falte sin pisar lo guardado.
      state.bonus = Object.assign(base.bonus, saved.bonus&&typeof saved.bonus==='object'?saved.bonus:{});
      state.rungStreak = Object.assign(base.rungStreak, saved.rungStreak&&typeof saved.rungStreak==='object'?saved.rungStreak:{});
      state.rung = Object.assign(base.rung, saved.rung&&typeof saved.rung==='object'?saved.rung:{});
      ['projects','worldProgress'].forEach(k=>{ if(!state[k]||typeof state[k]!=='object') state[k]={}; });
      if(typeof cqrState==='function') cqrState(); else { if(!state.cqr||typeof state.cqr!=='object') state.cqr={peak:0,hitos:{}}; if(!state.concepts||typeof state.concepts!=='object') state.concepts={}; }
      if(typeof squadState==='function') squadState(); else if(!state.squad||typeof state.squad!=='object'||Array.isArray(state.squad)) state.squad={code:null,name:'',ghosts:[],friends:[],league:{},lastRun:null};
      if(typeof habitState==='function') habitState(); else if(!state.habit||typeof state.habit!=='object'||Array.isArray(state.habit)) state.habit={plan:null,pledge:null,remind:false,lastWelcome:null};
      if(typeof metricsState==='function') metricsState(); else if(!state.metrics||typeof state.metrics!=='object'||Array.isArray(state.metrics)) state.metrics={sessions:{},signals:{},suggested:{},cqr:{}};
      if(typeof hiperState==='function') hiperState(); else state.hiper=freshState().hiper;
      if(typeof wsState==='function') wsState();
      state.schema = 7;
      if(fromPrev||corrupt) save();
    }catch(e){ state = freshState(); }
  } else {
    // Migración: el progreso del CodeStreak v5 (clave codestreak_v4) no se pierde.
    const legacy = safeStorage.get(LEGACY);
    if(legacy){
      try{
        const old = parseSaved(legacy) || {};
        state.xp = numOr(old.xp);
        state.todaySeconds = numOr(old.todaySeconds);
        state.history = numMap(old.history, true);
        state.xpLog = numMap(old.xpLog, true);
        const lg = cqSanitize({log:old.log||{}}); state.log = lg&&lg.log||{};
        state.sm2 = (cqSanitize({sm2:old.sm2||{}})||{}).sm2||{};
        state.totalQuizzes = numOr(old.totalQuizzes);
        state.totalCorrect = numOr(old.totalCorrect);
        state.checkpoints = (cqSanitize({checkpoints:old.checkpoints})||{}).checkpoints||[];
        state.examScores = (cqSanitize({examScores:old.examScores})||{}).examScores||[];
        state.streak = numOr(old.streakFull);
        state.lastActiveDate = dateOrNull(old.lastFullDate);
        if(isObj(old.skills)){ state.skills.js=numOr(old.skills.js); state.skills.py=numOr(old.skills.python); state.skills.css=numOr(old.skills.css); state.skills.core=numOr(old.skills.general); }
        if(isObj(old.lastPractice)){ state.lastPractice.js=dateOrNull(old.lastPractice.js); state.lastPractice.py=dateOrNull(old.lastPractice.python); state.lastPractice.css=dateOrNull(old.lastPractice.css); state.lastPractice.core=dateOrNull(old.lastPractice.general); }
        state.goalSeconds = old.settings&&numOr(old.settings.goalSeconds)||3600;
        state.settings.goalSeconds = state.goalSeconds;
        state.migratedFrom = LEGACY;
        save();
      }catch(e){ state = freshState(); }
    }
  }
  const st = state.settings || (state.settings={});
  st.sound = st.sound!==false; st.motion = !!st.motion; st.haptic = st.haptic!==false; st.timer = st.timer!==false;
  st.theme = st.theme==='light'?'light':'dark';
  st.goalSeconds = state.goalSeconds||3600;
  st.intensive = st.intensive===true;
  st.focus = st.focus!==false;
  st.tourDone = st.tourDone===true;
  /* V9 UX: perfiles que ya tenían progreso antes de la bienvenida y los consejos no los reciben solos. */
  if(saved && !('help' in saved) && (state.totalQuizzes>0 || state.xp>0 || state.levelsDone>0)){ st.tourDone = true; state.help = {seen:{}, skipAuto:true}; }
  if(typeof helpMigrate==='function') helpMigrate(); else if(!state.help||typeof state.help!=='object') state.help={seen:{}};
  if(!state.placement || typeof state.placement!=='object' || Array.isArray(state.placement)) state.placement=null;
  if(!state.blocks || typeof state.blocks!=='object' || Array.isArray(state.blocks)) state.blocks = {date:null,count:0,workSec:0};
  state.blocks.count = Math.max(0,+state.blocks.count||0); state.blocks.workSec = Math.max(0,+state.blocks.workSec||0);
  TRACK_KEYS.forEach(k=>{ if(state.skills[k]==null) state.skills[k]=0; if(!(k in state.lastPractice)) state.lastPractice[k]=null; });
  if(!state.log || typeof state.log!=='object' || Array.isArray(state.log)) state.log={};
  if(!state.log.mini || typeof state.log.mini!=='object' || Array.isArray(state.log.mini)) state.log.mini={};
  if(!state.log.storySeen || typeof state.log.storySeen!=='object' || Array.isArray(state.log.storySeen)) state.log.storySeen={};
  state.counts = Object.assign(freshState().counts, state.counts&&typeof state.counts==='object'&&!Array.isArray(state.counts)?state.counts:{});
  if(!Array.isArray(state.badges)) state.badges=[];
  if(!state.progress) state.progress={};
  if(!state.sm2) state.sm2={};
  state.goalSeconds = st.goalSeconds;
}

/* ---------------- Racha, escudos y metas ---------------- */
function rollover(){
  const t = todayStr();
  if(state.todayDate === t) return;
  if(state.todayDate && t < state.todayDate) return;   // reloj atrasado (viaje, ajuste): no se reinicia el día ni se repite la racha
  const prev = state.todayDate;
  if(prev){
    const gap = dayGap(prev, t);
    const active = (state.history[prev]||0) > 0 || (state.xpLog[prev]||0) > 0;
    if(gap===1 && active){ state.streak = (state.streak||0)+1; }
    else if(gap===2 && active){ state.streak = (state.streak||0)+1; }
    else if(gap===2 && state.shields>0){ state.shields--; /* escudo consumido: la racha sobrevive */ }
    else if(gap>1){ state.streak = 0; }
    if(state.streak>0 && state.streak%3===0 && state.shields<3){ state.shields++; toast('🛡️ Escudo de racha ganado','info'); }
  }
  state.todayDate = t;
  state.todaySeconds = 0;
  state.goalHit = false;
  for(let i=0;i<4;i++) delete state['_m'+i];   // los hitos de minutos se reinician cada día
  state.blocks = {date:null,count:0,workSec:0};
  state.bonus = {date:null,open:false,chests:0,xpEarned:0};
  state.presenceToday = false;
  state.drillsToday = 0; state.drillsDate = t;
  state.lastSeen = Date.now();
  save();
}

/* ---------------- XP / gemas / nivel ---------------- */
/* El nivel arranca en 0: se sube al completar los primeros 500 XP, no antes. */
const levelFromXP = xp => Math.floor(xp/500);
function addXP(n){
  if(n<=0) return;
  if(typeof bonusMultiplier==='function') n = Math.round(n*bonusMultiplier());
  const before = levelFromXP(state.xp);
  state.xp += n;
  const t = todayStr();
  state.xpLog[t] = (state.xpLog[t]||0)+n;
  const after = levelFromXP(state.xp);
  if(after>before){ toast('⬆️ ¡Nivel '+after+'!','big'); sfx('levelup'); burstAt(window.innerWidth/2, 90, '#ffc857', 26); }
  renderHUD(); save();
}
function addGems(n){ state.gems = Math.max(0, state.gems+n); if(n>0){ renderHUD(); save(); } }
function spendGems(n){ if(state.gems<n) return false; state.gems-=n; renderHUD(); save(); return true; }
function renderHUD(){
  $('#hudLvl').textContent = levelFromXP(state.xp);
  $('#hudXp').textContent = state.xp;
  $('#hudStreak').textContent = state.streak||0;
  $('#hudGems').textContent = state.gems||0;
  if(typeof renderCqrHud==='function') renderCqrHud();
}

/* ---------------- Feedback: toast, sonido, confeti ---------------- */
let actx=null;
function beep(freqs,dur){
  if(!state.settings.sound) return;
  try{
    if(!actx) actx = new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state==='suspended') actx.resume();
    freqs.forEach((f,i)=>{
      const o=actx.createOscillator(), g=actx.createGain();
      o.type='sine'; o.frequency.value=f;
      o.connect(g); g.connect(actx.destination);
      const t=actx.currentTime+i*.08;
      g.gain.setValueAtTime(.0001,t);
      g.gain.exponentialRampToValueAtTime(.10,t+.012);
      g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.start(t); o.stop(t+dur+.03);
    });
  }catch(e){}
}
const SFX = {
  ok:()=>beep([660,880]), bad:()=>beep([300,190]), click:()=>beep([520],.05),
  big:()=>beep([523,659,784,1047],.16), level:()=>beep([392,523,659,784,1047],.2),
  drop:()=>beep([240,340],.07), win:()=>beep([659,784,988,1319],.2),
  pop:()=>beep([700,1000],.05), chest:()=>beep([392,494,587,784,988],.13), levelup:()=>beep([440,554,659,880,1109,1319],.16)
};
function sfx(k){ if(SFX[k]) SFX[k](); }
function haptic(ms){ if(state.settings.haptic && navigator.vibrate){ try{ navigator.vibrate(ms||12); }catch(e){} } }
function toast(msg,type,ms){
  const wrap = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast'+(type?' '+type:'');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),320); }, ms||2600);
  const all = $$('#toasts .toast'); if(all.length>4) all[0].remove();
}
function confetti(n){
  if(state.settings.motion) return;
  const box = document.createElement('div'); box.className='confetti';
  const cols=['#2ee6a8','#38e0ff','#ff7ab8','#ffc857','#ff5d7e','#9ef01a'];
  for(let i=0;i<(n||46);i++){
    const p=document.createElement('i');
    p.style.left=Math.random()*100+'%'; p.style.top='-24px';
    p.style.background=cols[(Math.random()*cols.length)|0];
    p.style.animationDuration=(1.9+Math.random()*1.8)+'s';
    p.style.animationDelay=(Math.random()*.35)+'s';
    p.style.borderRadius=Math.random()>.55?'50%':'2px';
    p.style.transform='rotate('+(Math.random()*360)+'deg)';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(()=>box.remove(),4600);
}
function burstAt(x,y,color,n){
  if(state.settings.motion) return;
  for(let i=0;i<(n||12);i++){
    const b=document.createElement('div'); b.className='burst';
    b.style.left=x+'px'; b.style.top=y+'px'; b.style.background=color;
    const a=Math.random()*Math.PI*2, d=40+Math.random()*90;
    b.style.setProperty('--dx', Math.cos(a)*d+'px');
    b.style.setProperty('--dy', Math.sin(a)*d+'px');
    document.body.appendChild(b);
    setTimeout(()=>b.remove(),720);
  }
}
function burstFrom(el,color,n){
  if(!el) return;
  const r=el.getBoundingClientRect();
  burstAt(r.left+r.width/2, r.top+r.height/2, color, n||10);
}

/* ---------------- Modal accesible ---------------- */
let lastFocus=null;
function openSheet(html, opts){
  const ov=$('#overlay'), sheet=$('#sheet');
  lastFocus = document.activeElement;
  sheet.innerHTML = html;
  ov.classList.add('on');
  if(!opts || opts.focus!==false){
    const f = sheet.querySelector('[data-autofocus]') || sheet.querySelector('button,input,textarea,select');
    if(f) setTimeout(()=>{ try{ f.focus(); }catch(e){} },50);
  }
}
function closeSheet(){
  $('#overlay').classList.remove('on','runner');
  $('#sheet').innerHTML='';
  if(lastFocus && lastFocus.focus){ try{ lastFocus.focus(); }catch(e){} }
  lastFocus=null;
}
document.addEventListener('keydown', e=>{
  if(e.key==='Escape'){
    const ay=document.querySelector('[data-ay]');
    if(ay){ ay.remove(); return; }
    const ov=$('#overlay');
    if(ov.classList.contains('on')){
      if(e.target && e.target.closest && e.target.closest('.ed')) return;   // Esc dentro del editor: solo sale de la trampa del Tab
      if(ov.classList.contains('runner') && typeof quitRunner==='function') quitRunner(); else closeSheet();
    }
  }
  if(e.key==='Tab' && $('#overlay').classList.contains('on')){
    const f=$$('#sheet button,#sheet input,#sheet textarea,#sheet select,#sheet [tabindex]:not([tabindex="-1"])').filter(x=>x.offsetParent!==null);
    if(!f.length) return;
    const first=f[0], last=f[f.length-1];
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});
$('#overlay').addEventListener('click', e=>{ if(e.target===$('#overlay')) closeSheet(); });

/* ---------------- SM-2 ---------------- */
function initSM2(){
  if(!state.sm2) state.sm2={};
  let changed=false;
  ALL_QUESTIONS.forEach(q=>{
    if(!state.sm2[q.id]){ state.sm2[q.id]={ef:2.5,interval:0,reps:0,due:todayStr(),last:null,lapses:0}; changed=true; }
  });
  Object.keys(ACTIVITIES).forEach(id=>{
    if(!state.sm2[id]){ state.sm2[id]={ef:2.5,interval:0,reps:0,due:todayStr(),last:null,lapses:0}; changed=true; }
  });
  if(changed) save();
}
function updateSM2(id, quality){
  if(!state.sm2) state.sm2={};
  if(!state.sm2[id] && ACTIVITIES[id] && !NO_REVIEW_TYPES[ACTIVITIES[id].type]) state.sm2[id]={ef:2.5,interval:0,reps:0,due:todayStr(),last:null,lapses:0};
  const c = state.sm2[id]; if(!c) return;
  if(quality < 3){
    c.reps=0; c.interval=0; c.due=todayStr(); c.lapses=(c.lapses||0)+1;
  } else {
    if(c.reps===0) c.interval=1;
    else if(c.reps===1) c.interval=6;
    else c.interval=Math.max(1, Math.round(c.interval*c.ef));
    c.reps++;
  }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5-quality)*(0.08 + (5-quality)*0.02)));
  const d=new Date(); d.setDate(d.getDate()+c.interval);
  c.due = dateStr(d); c.last = todayStr();
}
/* Una tarjeta solo cuenta tras la primera exposición (c.last) y los jefes, proyectos y ejemplos no se repasan. */
const NO_REVIEW_TYPES = {boss:1, project:1, example:1};
function dueCards(){
  const t = todayStr();
  const isDue=q=>{ const c=state.sm2[q.id]; return !!(c && c.last!=null && c.due<=t); };
  return ALL_QUESTIONS.filter(isDue).concat(Object.keys(ACTIVITIES).map(id=>ACTIVITIES[id]).filter(a=>a && !NO_REVIEW_TYPES[a.type] && isDue(a)));
}
function dueByTrack(){
  const m={}; TRACK_KEYS.forEach(k=>m[k]=0);
  dueCards().forEach(q=>{ if(m[q.track]!=null) m[q.track]++; });
  return m;
}

/* ---------------- Dominio por tema ---------------- */
function markPractice(track){
  if(!TRACKS[track]) track='core';
  state.lastPractice[track]=todayStr();
  state.skills[track]=(state.skills[track]||0)+1;
}
function freshness(track){
  const last=state.lastPractice[track];
  if(!last) return .25;
  const g=dayGap(last, todayStr());
  if(g<=0) return 1;
  return Math.max(.25, Math.exp(-g/4));
}
function overallFreshness(){
  return TRACK_KEYS.reduce((a,k)=>a+freshness(k),0)/TRACK_KEYS.length;
}

/* ---------------- Contador pasivo ---------------- */
let running=false, lastTick=Date.now(), lastAct=Date.now(), tickInt=null;
/* Segundos ACTIVOS de la sesión (pestaña visible y con actividad del usuario): base del descanso de 50 min y de la guarda de agotamiento. */
let sessionActiveSec=0, lastBreakActiveSec=null;
function resetSession(){ sessionActiveSec=0; lastBreakActiveSec=null; state.sessionStart=Date.now(); }
function startTicker(){
  if(tickInt) clearInterval(tickInt);
  lastTick=Date.now(); lastAct=Date.now();
  tickInt = setInterval(tick, 1000);
}
/* Meta diaria en segundos: viene de dailyGoalMinutes() (63-blocks.js: 60 min, o 180 con Modo Intensivo). */
function goalSecs(){
  return (typeof dailyGoalMinutes==='function' ? dailyGoalMinutes() : (state.goalSeconds||3600)/60)*60;
}
function tick(){
  const now=Date.now();
  const dt=Math.min(2,(now-lastTick)/1000); lastTick=now;
  /* El descanso activo (63-blocks.js) no suma al total diario: solo cuenta tiempo de trabajo. */
  const onBreak = typeof blockOnBreak==='function' && blockOnBreak();
  const active = state.settings.timer && !document.hidden && !onBreak && (now-lastAct)<60000;
  if(active!==running){ running=active; renderTimer(); }
  if(!active) return;   // inactiva u oculta: no se guarda (no pisa a otra pestaña)
  sessionActiveSec += dt;
  creditSeconds(dt);
}
/* Suma segundos de trabajo al total del dia (todas las sesiones/bloques del dia se acumulan aqui). */
function creditSeconds(dt){
  if(state.todayDate!==todayStr()) rollover();
  state.todaySeconds += dt;
  const t=state.todayDate||todayStr();
  state.history[t]=Math.max(state.history[t]||0, state.todaySeconds);
  const mins=Math.floor(state.todaySeconds/60);
  const marks=[[5,20,5],[15,30,5],[30,50,8],[45,70,10]];
  marks.forEach((m,i)=>{
    if(mins>=m[0] && !state['_m'+i]){ state['_m'+i]=true; addXP(m[1]); addMomentum(m[2]); toast('⚡ +'+m[1]+' XP','info',1500); sfx('ok'); }
  });
  if(state.todaySeconds>=600 && !state.presenceToday){
    state.presenceToday=true; addXP(100); addMomentum(10); addGems(1);
    toast('⚡ +100 XP · Presencia','info'); sfx('ok');
  }
  if(state.todaySeconds>=goalSecs() && !state.goalHit){
    state.goalHit=true; addXP(500); addMomentum(30); addGems(3);
    toast('🏆 ¡Meta del día conseguida! +500 XP','big'); sfx('big'); confetti(60); haptic(30);
    if(typeof openBonusHour==='function') openBonusHour();
  }
  renderTimer(); save();
}
['pointerdown','keydown','wheel','touchstart','scroll','input'].forEach(ev=>{
  addEventListener(ev, ()=>{ lastAct=Date.now(); }, {passive:true, capture:true});
});
/* El movimiento del ratón también cuenta, pero como mucho una vez por segundo. */
let lastMove=0;
addEventListener('mousemove', ()=>{
  const n=Date.now(); if(n-lastMove<1000) return; lastMove=n; lastAct=n;
}, {passive:true, capture:true});
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden) saveIfCurrent();
  else { lastTick=Date.now(); lastAct=Date.now(); syncFromOtherTab(true); }
});
addEventListener('pagehide', saveIfCurrent);
addEventListener('beforeunload', saveIfCurrent);
/* Otra pestaña guardó: se adopta su estado (gana el más nuevo) y se repinta sin interrumpir una actividad. */
function syncFromOtherTab(full){
  if(typeof window==='undefined' || !window.__cqLoaded) return;
  if(!adoptStored()) return;
  try{
    if(typeof applyTheme==='function') applyTheme();
    if(typeof applyMotion==='function') applyMotion();
    renderHUD();
    const busy = $('#overlay').classList.contains('on') || document.querySelector('[data-ay]');
    if(full && !busy && typeof renderAll==='function') renderAll();
  }catch(e){}
}
addEventListener('storage', e=>{ if(e.key===REV_KEY || e.key===APP) syncFromOtherTab(!document.hidden); });

/* ---------------- Confirmación sin bloquear la pantalla ---------------- */
function askYesNo(title, text, yesLabel, onYes){
  const d=document.createElement('div');
  d.className='overlay on'; d.style.zIndex='200'; d.dataset.ay='1';
  d.innerHTML='<div class="sheet" style="max-width:440px">'+
    '<h3>'+title+'</h3><p class="tiny dim" style="margin-bottom:16px;line-height:1.6">'+text+'</p>'+
    '<div class="row-actions"><button class="btn btn-ghost" id="ayNo">Cancelar</button>'+
    '<button class="btn btn-danger" id="ayYes">'+yesLabel+'</button></div></div>';
  document.body.appendChild(d);
  d.addEventListener('click', e=>{ if(e.target===d) d.remove(); });
  d.querySelector('#ayNo').onclick=()=>d.remove();
  d.querySelector('#ayYes').onclick=()=>{ d.remove(); onYes(); };
}

/* ---------------- Router ---------------- */
let currentView='map';
function go(view){
  if(currentView==='arena' && view!=='arena' && typeof arenaAbort==='function') arenaAbort();
  currentView=view;
  $$('.view').forEach(v=>v.classList.remove('on'));
  const el=$('#view-'+view);
  if(el) el.classList.add('on');
  $$('.nav button').forEach(b=>b.setAttribute('aria-selected', String(b.dataset.view===view)));
  renderAll();
  window.scrollTo({top:0, behavior: state.settings.motion?'auto':'smooth'});
}
document.addEventListener('click', e=>{
  const b = e.target.closest('.nav button');
  if(b){ sfx('click'); go(b.dataset.view); }
});

/* ---------------- Momentum (mide lo que haces, no castiga) ---------------- */
function addMomentum(n){ state.momentum = clamp((state.momentum||0)+n, 0, 100); renderMomentum(); save(); }
function renderMomentum(){ /* el momentum vive en el header del mapa */ }

