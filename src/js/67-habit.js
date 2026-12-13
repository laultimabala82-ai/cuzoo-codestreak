/* Hábito, recordatorios y compromiso opcional. Todo local; sin dinero, depósitos ni penalizaciones.
   Recordatorios: NO hay servidor push. Son "lo mejor posible": (a) con la app abierta, un temporizador
   avisa a la hora del plan; (b) si el navegador soporta Notification.showTrigger se programa un aviso;
   (c) la opción realmente fiable en segundo plano es el calendario (.ics) o una alarma del teléfono. */
const HABIT_DAYS = ['dom','lun','mar','mié','jue','vie','sáb'];
const HABIT_ICS = ['SU','MO','TU','WE','TH','FR','SA'];
const HABIT_DEFAULT = {days:[1,2,3,4,5], time:'19:00', where:''};
let habitTimer = null, habitStatus = null, habitMsg = '';

function habitClean(s, max){
  return String(s==null?'':s).replace(/[<>\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,max);
}
function habitDays(d){
  const set = {};
  (Array.isArray(d)?d:[]).forEach(x=>{ if(Number.isInteger(x) && x>=0 && x<=6) set[x]=1; });
  return Object.keys(set).map(Number).sort((a,b)=>a-b);
}
function habitTime(t){
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t==null?'':t).trim());
  if(!m) return '19:00';
  const h=+m[1], mi=+m[2];
  return (h>23||mi>59) ? '19:00' : pad(h)+':'+pad(mi);
}
function habitState(){
  if(!state.habit || typeof state.habit!=='object' || Array.isArray(state.habit)) state.habit={};
  const h = state.habit;
  const p = h.plan;
  if(p && typeof p==='object' && !Array.isArray(p)){
    const days = habitDays(p.days);
    h.plan = {days: days.length?days:HABIT_DEFAULT.days.slice(), time: habitTime(p.time), where: habitClean(p.where,40)};
  } else h.plan = null;
  const g = h.pledge;
  if(g && typeof g==='object' && !Array.isArray(g) && habitClean(g.text,140)) h.pledge={text:habitClean(g.text,140), friend:habitClean(g.friend,20)};
  else h.pledge = null;
  h.remind = h.remind===true;
  h.lastWelcome = typeof h.lastWelcome==='string' ? h.lastWelcome : null;
  if(typeof h.lastNotified!=='string') delete h.lastNotified;
  return h;
}

/* ---------- Plan "cuándo y dónde" ---------- */
function planHabit(when, where){
  const h = habitState(), w = when && typeof when==='object' ? when : {};
  const days = habitDays(w.days);
  h.plan = {days: days.length?days:HABIT_DEFAULT.days.slice(), time: habitTime(w.time), where: habitClean(where,40)};
  save();
  if(typeof renderHabitChip==='function') renderHabitChip();
  if(h.remind) habitArm();
}
function habitDaysText(days){
  if(days.length===7) return 'cada día';
  return days.map(d=>HABIT_DAYS[d]).join(', ');
}
function habitSentence(){
  const p = habitState().plan; if(!p) return '';
  return 'Cuando '+habitDaysText(p.days)+' '+p.time+(p.where?' en '+p.where:'')+', haré mi bloque de 20 min';
}
function habitChipText(){
  const p = habitState().plan; if(!p) return '';
  const now = new Date(); let label = '';
  for(let i=0;i<7;i++){
    const d = (now.getDay()+i)%7;
    if(p.days.indexOf(d)>=0){ label = i===0?'Hoy':i===1?'Mañana':HABIT_DAYS[d]; break; }
  }
  return label+' '+p.time+(p.where?' · '+p.where:'');
}
function renderHabitChip(){
  let el = document.getElementById('habitChip');
  const txt = habitChipText();
  if(!txt){ if(el) el.remove(); return; }
  const host = document.getElementById('mapIslands'); if(!host || !host.parentNode) return;
  if(!el){
    el = document.createElement('div'); el.id='habitChip'; el.className='habit-chip';
    el.setAttribute('role','note');
    host.parentNode.insertBefore(el, host);
  }
  el.textContent = '🗓️ '+txt.replace(/ · ([^·]*)$/, (m,w)=>' · '+(/^(en )/.test(w)?w:'en '+w));
}

/* ---------- Recordatorios (opt-in) ---------- */
function habitNext(from){
  const p = habitState().plan; if(!p) return null;
  const t = p.time.split(':'), now = from||new Date();
  for(let i=0;i<8;i++){
    const d = new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,+t[0],+t[1],0);
    if(p.days.indexOf(d.getDay())>=0 && d.getTime()>now.getTime()) return d;
  }
  return null;
}
function habitNotify(){
  const title='CodeQuest', body='Es la hora de tu bloque de 20 min. Entra cuando quieras, sin prisa.';
  try{ new Notification(title,{body:body,tag:'cq-habit',icon:'icon.svg'}); return true; }
  catch(e){
    try{
      if(navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r=>{ if(r.active) r.active.postMessage({type:'cq-notify',title:title,body:body}); }).catch(()=>{});
      return true;
    }catch(e2){ return false; }
  }
}
function habitTick(){
  const h = habitState(), p = h.plan;
  if(!h.remind || !p || typeof Notification==='undefined' || Notification.permission==='denied') return;
  const now = new Date(), t = todayStr();
  if(h.lastNotified===t || p.days.indexOf(now.getDay())<0) return;
  const pt = p.time.split(':'), due = new Date(now.getFullYear(),now.getMonth(),now.getDate(),+pt[0],+pt[1],0).getTime();
  const late = now.getTime()-due;
  if(late>=0 && late<=60*60000){ if(window.hfGate && hfGate('habit')==='wait') return; h.lastNotified=t; save(); habitNotify(); }
}
function habitArm(){
  if(habitTimer){ clearInterval(habitTimer); habitTimer=null; }
  if(!habitState().remind) return;
  habitTimer = setInterval(habitTick, 30000);
  habitTick();
  try{                                              // mejor esfuerzo: aviso programado si el navegador lo soporta
    if(typeof TimestampTrigger!=='undefined' && navigator.serviceWorker && navigator.serviceWorker.ready){
      const when = habitNext();
      if(when) navigator.serviceWorker.ready.then(r=>r.showNotification('CodeQuest',{tag:'cq-habit-sched',body:'Es la hora de tu bloque de 20 min.',showTrigger:new TimestampTrigger(when.getTime())})).catch(()=>{});
    }
  }catch(e){}
}
async function scheduleReminders(){
  const h = habitState();
  let res;
  try{
    if(typeof Notification==='undefined'||!Notification) res='unsupported';
    else{
      const r = await Notification.requestPermission();
      res = r==='granted' ? 'granted' : 'denied';
    }
  }catch(e){ res = 'denied'; }
  habitStatus = res;
  if(res==='granted'){ h.remind=true; save(); habitArm(); }
  else { h.remind=false; save(); if(habitTimer){ clearInterval(habitTimer); habitTimer=null; } }
  renderHabitPanel();
  return res;
}
function stopReminders(){
  habitState().remind=false; habitStatus=null; save();
  if(habitTimer){ clearInterval(habitTimer); habitTimer=null; }
  renderHabitPanel();
}

/* ---------- Calendario (.ics), reutiliza icsEscape/icsFold de 66-squad.js ---------- */
function exportCalendar(from){
  const p = habitState().plan || HABIT_DEFAULT, now = from||new Date(), t = p.time.split(':');
  let start = null;
  for(let i=0;i<8&&!start;i++){
    const d = new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,+t[0],+t[1],0);
    if(p.days.indexOf(d.getDay())>=0 && (i>0||d.getTime()>now.getTime())) start=d;
  }
  if(!start) start = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,+t[0],+t[1],0);
  const end = new Date(start.getTime()+20*60000);
  const loc = d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
  const stamp = now.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const rule = p.days.length===7 ? 'RRULE:FREQ=DAILY' : 'RRULE:FREQ=WEEKLY;BYDAY='+p.days.map(d=>HABIT_ICS[d]).join(',');
  const lines = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CodeQuest//Habito//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'BEGIN:VEVENT','UID:cq-habito-'+loc(start)+'@codequest.local','DTSTAMP:'+stamp,'DTSTART:'+loc(start),'DTEND:'+loc(end),
    'SUMMARY:'+icsEscape('Mi bloque de CodeQuest (20 min)'),
    'DESCRIPTION:'+icsEscape('Mi momento para practicar código, a mi ritmo y sin presión.')
  ];
  if(p.where) lines.push('LOCATION:'+icsEscape(p.where));
  lines.push(rule,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEscape('En 10 minutos: tu bloque de CodeQuest'),'TRIGGER:-PT10M','END:VALARM','END:VEVENT','END:VCALENDAR');
  return lines.map(icsFold).join('\r\n')+'\r\n';
}
function downloadCalendar(){
  try{
    const url = URL.createObjectURL(new Blob([exportCalendar()],{type:'text/calendar;charset=utf-8'}));
    const a = document.createElement('a'); a.href=url; a.download='codequest-habito.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    return true;
  }catch(e){ toast('No se pudo crear el archivo de calendario','warn'); return false; }
}

/* ---------- Compromiso (público, opcional, sin dinero) ---------- */
function pledge(text, friend){
  const t = habitClean(text,140);
  if(!t) return false;
  habitState().pledge = {text:t, friend:habitClean(friend,20)};
  save(); renderHabitPanel();
  return true;
}
function pledgeShareText(){
  const g = habitState().pledge; if(!g) return '';
  return (g.friend?g.friend+', ':'')+'Me comprometo a '+g.text.replace(/^me comprometo a\s*/i,'').replace(/[.!\s]+$/,'')+'… ¿me acompañas? Lo hacemos a nuestro ritmo, sin presión.';
}
async function sharePledge(){
  const txt = pledgeShareText(); if(!txt) return 'none';
  try{
    if(typeof navigator.share==='function'){ await navigator.share({title:'Mi compromiso en CodeQuest',text:txt}); return 'share'; }
  }catch(e){ if(e && e.name==='AbortError') return 'cancel'; }
  try{ await navigator.clipboard.writeText(txt); return 'copy'; }catch(e){}
  return 'none';
}

/* ---------- Bienvenida sin culpa ---------- */
function welcomeBack(daysAway){
  const d = Math.max(0, Math.floor(+daysAway||0));
  if(d<2) return {msg:'', bonus:0};
  const bonus = 20+10*Math.min(d,5);
  return {msg:'¡Qué alegría verte! Tu mapa te esperaba tal como lo dejaste. Aquí tienes '+bonus+' XP de bienvenida para arrancar con un reto cortito.', bonus:bonus};
}
function claimWelcome(daysAway){
  const h = habitState(), t = todayStr();
  if(h.lastWelcome===t) return 0;
  const w = welcomeBack(daysAway);
  if(w.bonus<=0) return 0;
  h.lastWelcome = t; save();
  const before = state.xp; addXP(w.bonus);
  return state.xp-before;
}
function habitBoot(awayDays){
  habitState();
  if(state.habit.remind) habitArm();
  if(awayDays>=2 && state.habit.lastWelcome!==todayStr()){
    const w = welcomeBack(awayDays);
    openSheet('<div id="habitWelcome" class="habit-welcome" role="dialog" aria-label="Bienvenida">'+
      '<h3>👋 ¡Bienvenido de vuelta!</h3><p>'+esc(w.msg)+'</p>'+
      '<div class="row"><button class="btn btn-primary" id="habitClaim" type="button" data-autofocus>Recoger bonus</button>'+
      '<button class="btn btn-ghost" id="habitSkip" type="button">Ahora no</button></div></div>');
    document.getElementById('habitClaim').onclick=()=>{ const n=claimWelcome(awayDays); closeSheet(); toast('+'+n+' XP de bienvenida','info'); };
    document.getElementById('habitSkip').onclick=()=>closeSheet();
  }
}

/* ---------- Tarjeta en Ajustes ---------- */
function renderHabitPanel(){
  const root = document.getElementById('habitPanel'); if(!root) return;
  if(root.contains(document.activeElement) && document.activeElement!==root && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
  const h = habitState(), p = h.plan || HABIT_DEFAULT, g = h.pledge;
  const perm = typeof Notification==='undefined' ? 'unsupported' : '';
  const alt = habitStatus==='denied'||habitStatus==='unsupported'||perm
    ? '<p class="habit-alt" role="status">No pudimos activar avisos en este navegador. Sin problema: descarga el calendario (.ics) y se repetirá solo, o pon una alarma en tu teléfono.</p>' : '';
  root.innerHTML =
    '<div class="habit">'+
    '<div class="lbl"><b>🌱 Hábito</b><span>Elige cuándo y dónde: decidirlo de antemano hace que sea mucho más fácil empezar. Si un día no toca, nada se pierde.</span></div>'+
    '<div class="habit-days" role="group" aria-label="Días">'+HABIT_DAYS.map((n,i)=>'<button type="button" class="habit-day" data-day="'+i+'" aria-pressed="'+(p.days.indexOf(i)>=0)+'">'+n+'</button>').join('')+'</div>'+
    '<div class="habit-fields"><label>Hora<input type="time" id="habitTime" value="'+esc(p.time)+'"></label>'+
    '<label>Lugar<input type="text" id="habitWhere" maxlength="40" placeholder="en el escritorio" value="'+esc(p.where)+'"></label></div>'+
    '<div class="row habit-row"><button class="btn btn-primary btn-sm" id="habitSave" type="button">Guardar plan</button></div>'+
    (h.plan?'<p class="habit-sentence">“'+esc(habitSentence())+'”</p>':'')+
    '<div class="row habit-row"><button class="btn btn-ghost btn-sm" id="habitRemind" type="button">'+(h.remind?'🔔 Avisos activados · desactivar':'🔔 Activar avisos')+'</button>'+
    '<button class="btn btn-ghost btn-sm" id="habitIcs" type="button">📅 Descargar calendario</button></div>'+
    '<p class="tiny dim">Los avisos del navegador funcionan solo con la app abierta. Para recordatorios fiables en segundo plano usa el calendario.</p>'+alt+
    '<div class="habit-pledge"><div class="lbl"><b>🤝 Mi compromiso (opcional)</b><span>Una promesa amable que puedes compartir. Sin dinero ni castigos.</span></div>'+
    '<input type="text" id="habitPledge" maxlength="140" placeholder="practicar 20 min cuando pueda" value="'+esc(g?g.text:'')+'" aria-label="Mi compromiso">'+
    '<input type="text" id="habitFriend" maxlength="20" placeholder="Nombre de un amigo (opcional)" value="'+esc(g?g.friend:'')+'" aria-label="Amigo">'+
    '<div class="row habit-row"><button class="btn btn-ghost btn-sm" id="habitPledgeSave" type="button">Guardar</button>'+
    '<button class="btn btn-ghost btn-sm" id="habitShare" type="button"'+(g?'':' disabled')+'>Compartir</button></div></div>'+
    '<p class="tiny dim" id="habitMsg" role="status" aria-live="polite">'+esc(habitMsg)+'</p></div>';
  const msg = t=>{ habitMsg=t; const m=document.getElementById('habitMsg'); if(m) m.textContent=t; };
  root.querySelectorAll('.habit-day').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed')!=='true')));
  document.getElementById('habitSave').onclick=()=>{
    const days=[...root.querySelectorAll('.habit-day')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>+b.dataset.day);
    planHabit({days:days,time:document.getElementById('habitTime').value}, document.getElementById('habitWhere').value);
    habitMsg='Plan guardado.'; renderHabitPanel();
  };
  document.getElementById('habitRemind').onclick=()=>{
    if(h.remind){ stopReminders(); return; }
    scheduleReminders().then(r=>{ msg(r==='granted'?'Avisos activados mientras la app esté abierta.':'No se activaron los avisos.'); });
  };
  document.getElementById('habitIcs').onclick=()=>{ if(downloadCalendar()) msg('Calendario creado: ábrelo para añadirlo.'); };
  document.getElementById('habitPledgeSave').onclick=()=>{
    if(pledge(document.getElementById('habitPledge').value, document.getElementById('habitFriend').value)) msg('Compromiso guardado.');
    else msg('Escribe tu compromiso para guardarlo.');
  };
  document.getElementById('habitShare').onclick=()=>{ sharePledge().then(r=>msg(r==='share'?'Compartido.':r==='copy'?'Texto copiado: pégalo donde quieras.':r==='cancel'?'':'No se pudo compartir.')); };
}
