/* Escuadrón, fantasmas asíncronos y cohorte. Todo local: no se envía nada a ningún servidor.
   AVISO: los fantasmas NO están autenticados. El checksum solo detecta texto dañado o editado a
   mano por descuido; no es seguridad (cualquiera puede fabricar un fantasma válido). Son solo para jugar. */
const SQUAD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.replace('O','');   // sin 0/O/1/I
const SQUAD_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const SQUAD_MAX_GHOSTS = 12, SQUAD_MAX_BYTES = 20480, SQUAD_MAX_ANSWERS = 200;
let squadChannel = null;

function squadState(){
  if(!state.squad || typeof state.squad!=='object' || Array.isArray(state.squad)) state.squad={};
  const q=state.squad;
  if(typeof q.code!=='string' || !SQUAD_CODE_RE.test(q.code)) q.code=null;
  q.name = typeof q.name==='string' ? squadCleanName(q.name, true) : '';
  if(!Array.isArray(q.ghosts)) q.ghosts=[];
  q.ghosts = q.ghosts.filter(g=>g && typeof g==='object' && Array.isArray(g.answers) && typeof g.ck==='string' && typeof g.name==='string').slice(0,SQUAD_MAX_GHOSTS);
  if(!Array.isArray(q.friends)) q.friends=[];
  q.friends = q.friends.filter(c=>typeof c==='string' && SQUAD_CODE_RE.test(c)).slice(0,SQUAD_MAX_GHOSTS);
  if(!q.league || typeof q.league!=='object' || Array.isArray(q.league)) q.league={};
  if(!q.lastRun || typeof q.lastRun!=='object' || !Array.isArray(q.lastRun.answers)) q.lastRun=null;
  return q;
}

/* ---------- Código de escuadrón ---------- */
function squadRandomBytes(n){
  const u=new Uint8Array(n);
  try{ crypto.getRandomValues(u); }catch(e){ for(let i=0;i<n;i++) u[i]=Math.floor(Math.random()*256); }
  return u;
}
function squadCode(){
  const q=squadState();
  if(q.code) return q.code;
  const len=SQUAD_ALPHABET.length, lim=256-(256%len);
  let s='';
  while(s.length<6){
    const b=squadRandomBytes(12);
    for(let i=0;i<b.length && s.length<6;i++) if(b[i]<lim) s+=SQUAD_ALPHABET[b[i]%len];
  }
  q.code=s; save();
  return s;
}
function squadLink(){ return String(location.href).split(/[?#]/)[0]+'?squad='+squadCode(); }
function squadAddFriend(code, quiet){
  const c=String(code||'').toUpperCase().trim();
  const q=squadState();
  if(!SQUAD_CODE_RE.test(c) || c===q.code) return false;
  if(q.friends.indexOf(c)>=0) return false;
  q.friends.unshift(c); q.friends=q.friends.slice(0,SQUAD_MAX_GHOSTS); save();
  if(!quiet) toast('Código de escuadrón recibido','info');
  return true;
}
function squadBoot(){
  try{
    squadState();
    const m=/[?&]squad=([A-Za-z0-9]+)/.exec(location.search||'');
    if(m) squadAddFriend(m[1]);
    if(m && history.replaceState){ try{ history.replaceState(null,'',location.href.split(/[?#]/)[0]); }catch(e){} }
  }catch(e){}
  try{
    if(typeof BroadcastChannel==='undefined') return;
    squadChannel=new BroadcastChannel('codequest-squad');
    squadChannel.onmessage=ev=>{
      const d=ev.data; if(!d || typeof d!=='object' || typeof d.code!=='string') return;
      if(d.type==='announce'){ if(squadAddFriend(d.code) && squadChannel) squadChannel.postMessage({type:'join',code:squadCode()}); }
      else if(d.type==='join') squadAddFriend(d.code);
    };
    squadChannel.postMessage({type:'announce',code:squadCode()});
  }catch(e){ squadChannel=null; }
}

/* ---------- Fantasmas ---------- */
function squadCleanName(n, keepEmpty){
  const s=String(n==null?'':n).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g,' ').replace(/\s+/g,' ').trim().slice(0,20).trim();
  return s || (keepEmpty?'':'Jugador');
}
function squadHash(s){
  let h=0x811c9dc5;
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; }
  return h.toString(36).padStart(7,'0');
}
function squadCk(g){
  return squadHash([g.name,g.cqr,g.date,g.seed,g.game,g.score,g.answers.map(a=>a.id+':'+(a.ok?1:0)+':'+a.ms).join(',')].join('|'));
}
function squadB64uEncode(str){
  const bytes=new TextEncoder().encode(str); let bin='';
  for(let i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function squadB64uDecode(txt){
  let b=txt.replace(/-/g,'+').replace(/_/g,'/'); while(b.length%4) b+='=';
  const bin=atob(b), bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
function squadCleanId(x){
  if(typeof x!=='string' && typeof x!=='number') return null;
  const s=String(x).replace(/[^\w:.-]/g,'').slice(0,24);
  return s||null;
}
const squadHas=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

/* Graba el último partido de Arena (se llama al terminar). */
function squadRecordRun(){
  try{
    if(typeof arena==='undefined' || arena.seed==null || !arena.rec || !arena.questions || arena.rec.length!==arena.questions.length) return;
    const answers=arena.rec.map(r=>({id:squadCleanId(r&&r.id)||'q', ok:!!(r&&r.ok), ms:clamp(Math.round(+(r&&r.ms)||0),0,60000)}));
    if(!answers.length || answers.length>SQUAD_MAX_ANSWERS) return;
    const q=squadState();
    q.lastRun={game:arena.game, seed:arena.seed>>>0, date:todayStr(), score:answers.filter(a=>a.ok).length, answers:answers};
    squadSaveLeague(); save();
  }catch(e){}
}
function exportGhost(){
  try{
    const q=squadState(), r=q.lastRun;
    if(!r || !r.answers.length) return '';
    const g={v:1, name:squadCleanName(q.name), cqr:clamp(Math.round(computeCQR())||1,1,1000), date:String(r.date), seed:r.seed>>>0,
      game:String(r.game), answers:r.answers.map(a=>({id:a.id,ok:!!a.ok,ms:a.ms})), score:r.answers.filter(a=>a.ok).length};
    g.ck=squadCk(g);
    return squadB64uEncode(JSON.stringify(g));
  }catch(e){ return ''; }
}
function squadParseGhost(text){
  if(typeof text!=='string') return null;
  const t=text.replace(/\s+/g,'');
  if(!t || t.length>SQUAD_MAX_BYTES || !/^[A-Za-z0-9_-]+={0,2}$/.test(t)) return null;
  const o=JSON.parse(squadB64uDecode(t.replace(/=+$/,'')));
  if(!o || typeof o!=='object' || Array.isArray(o) || squadHas(o,'__proto__') || squadHas(o,'constructor') || squadHas(o,'prototype')) return null;
  if(o.v!==1 || typeof o.name!=='string' || typeof o.ck!=='string' || typeof o.date!=='string' || typeof o.game!=='string') return null;
  if(!Array.isArray(o.answers) || !o.answers.length || o.answers.length>SQUAD_MAX_ANSWERS) return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(o.date) || !squadHas(ARENA_GAMES,o.game)) return null;
  const cqr=+o.cqr, seed=+o.seed, score=+o.score;
  if(!isFinite(cqr)||!isFinite(seed)||!isFinite(score)) return null;
  const answers=[];
  for(let i=0;i<o.answers.length;i++){
    const a=o.answers[i];
    if(!a || typeof a!=='object' || Array.isArray(a) || squadHas(a,'__proto__') || squadHas(a,'constructor')) return null;
    const id=squadCleanId(a.id);
    if(!id || typeof a.ok!=='boolean') return null;
    const ms=+a.ms; if(!isFinite(ms)) return null;
    answers.push({id:id, ok:a.ok, ms:clamp(Math.round(ms),0,60000)});
  }
  const g={v:1, name:squadCleanName(o.name), cqr:clamp(Math.round(cqr),1,1000), date:o.date, seed:clamp(Math.floor(seed),0,4294967295),
    game:o.game, answers:answers, score:clamp(Math.round(score),0,SQUAD_MAX_ANSWERS)};
  if(g.score!==answers.filter(a=>a.ok).length) return null;
  if(squadCk(g)!==o.ck) return null;
  g.ck=o.ck;
  return g;
}
function importGhost(text){
  try{
    const g=squadParseGhost(text);
    if(!g) return false;
    const q=squadState();
    if(q.ghosts.some(x=>x.ck===g.ck)) return true;     // ya estaba: no se duplica
    g.at=Date.now();
    q.ghosts.unshift(g); q.ghosts=q.ghosts.slice(0,SQUAD_MAX_GHOSTS);
    save();
    return true;
  }catch(e){ return false; }
}

/* ---------- Liga semanal ---------- */
function squadIsoWeek(d){
  const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y=t.getUTCFullYear(), w=Math.ceil(((t-Date.UTC(y,0,1))/86400000+1)/7);
  return y+'-W'+pad(w);
}
function squadGhostAge(g){ const gap=dayGap(g.date, todayStr()); return isNaN(gap)?999:gap; }
function squadArchived(){ return squadState().ghosts.filter(g=>squadGhostAge(g)>7); }
function squadSaveLeague(){
  const q=squadState(), k=squadIsoWeek(new Date());
  q.league[k]=clamp(Math.round(computeCQR())||1,1,1000);
  const keys=Object.keys(q.league).sort();
  while(keys.length>8) delete q.league[keys.shift()];
}
function weeklyLeague(){
  const q=squadState();
  const rows=[{name:squadCleanName(q.name), cqr:clamp(Math.round(computeCQR())||1,1,1000), me:true}];
  q.ghosts.forEach(g=>{ if(squadGhostAge(g)<=7) rows.push({name:g.name, cqr:g.cqr, me:false}); });
  rows.sort((a,b)=>b.cqr-a.cqr);
  return rows;
}

/* ---------- Cohorte (.ics) ---------- */
function icsEscape(s){ return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'); }
function icsFold(line){
  const out=[]; let cur='', bytes=0;
  for(const ch of line){
    const b=new TextEncoder().encode(ch).length;
    if(bytes+b>75){ out.push(cur); cur=' '; bytes=1; }
    cur+=ch; bytes+=b;
  }
  out.push(cur);
  return out.join('\r\n');
}
function cohortICS(from){
  const now=from||new Date();
  const days=(6-now.getDay()+7)%7||7;                      // próximo sábado
  const s=new Date(now.getFullYear(),now.getMonth(),now.getDate()+days,10,0,0);
  const e=new Date(s.getFullYear(),s.getMonth(),s.getDate(),11,0,0);
  const loc=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const code=squadCode();
  const lines=[
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CodeQuest//Escuadron//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'BEGIN:VEVENT','UID:cq-'+code+'-'+loc(s)+'@codequest.local','DTSTAMP:'+stamp,'DTSTART:'+loc(s),'DTEND:'+loc(e),
    'SUMMARY:'+icsEscape('Sesión semanal de CodeQuest'),
    'DESCRIPTION:'+icsEscape('Practicamos código juntos, sin presión. Código de escuadrón: '+code+'. Solo es una cita de calendario: no incluye mentoría en vivo dentro de la app.'),
    'RRULE:FREQ=WEEKLY','END:VEVENT','END:VCALENDAR'
  ];
  return lines.map(icsFold).join('\r\n')+'\r\n';
}
function cohortInvite(){
  return '¡Hola! Te invito a una sesión semanal para practicar código juntos, a tu ritmo y sin presión. '+
    'Mi código de escuadrón es '+squadCode()+' (enlace: '+squadLink()+'). '+
    'Guarda este evento en tu calendario: se repite cada sábado a las 10:00.\r\n\r\n'+cohortICS();
}
function downloadCohortICS(){
  try{
    const url=URL.createObjectURL(new Blob([cohortICS()],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='codequest-sesion-semanal.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    return true;
  }catch(e){ toast('No se pudo crear el archivo de calendario','warn'); return false; }
}

/* ---------- Duelo contra fantasma ---------- */
function squadPlayGhost(i){
  const g=squadState().ghosts[i];
  if(!g || !squadHas(ARENA_GAMES,g.game)){ toast('Ese fantasma no se puede jugar','warn'); return; }
  arena.mode='ghost'; arena.ghost=g; arena.game=g.game; arena.difficulty=null;
  arena.questions=buildQuestions(g.game, g.seed);
  arena.idx=0; arena.myScore=0; arena.oppScore=0; arena.myTime=0; arena.oppTime=0;
  arenaRenderGame();
}

/* ---------- UI ---------- */
function squadCopy(text, okMsg){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(()=>toast(okMsg,'info'),()=>toast('Selecciona el texto y cópialo a mano','warn')); return; }
  }catch(e){}
  toast('Selecciona el texto y cópialo a mano','warn');
}
function renderSquadPanel(){
  const root=document.getElementById('squadPanel'); if(!root) return;
  const q=squadState(), code=squadCode(), ghost=exportGhost();
  const league=weeklyLeague();
  const gl=q.ghosts.map((g,i)=>'<li class="sq-row"><span class="sq-nm">'+esc(g.name)+(squadGhostAge(g)>7?' <em class="sq-arch">archivado</em>':'')+
    ' <small>CQR '+esc(g.cqr)+' · '+esc(g.score)+'/'+esc(g.answers.length)+'</small></span>'+
    '<button class="btn btn-cyan btn-sm" data-ghost="'+i+'">👻 Duelo contra fantasma</button></li>').join('');
  root.innerHTML=
    '<div class="card tight squad">'+
    '<h4>🛡️ Escuadrón</h4>'+
    '<p class="tiny dim">Todo queda en tu dispositivo. No se envía nada a ningún servidor.</p>'+
    '<p class="sq-code-l tiny dim">Tu código</p><div class="sq-code" aria-label="Código de escuadrón">'+esc(code)+'</div>'+
    '<div class="row sq-row2"><button class="btn btn-ghost btn-sm" id="sqCopyLink">🔗 Copiar enlace</button></div>'+
    (q.friends.length?'<p class="tiny dim">Compañeros: '+q.friends.map(esc).join(' · ')+'</p>':'')+
    '<label class="tiny dim" for="sqName">Tu nombre en la liga (opcional)</label>'+
    '<input id="sqName" class="code-in sq-in" maxlength="20" placeholder="Jugador" value="'+esc(q.name)+'">'+
    '<h5>Tu fantasma</h5>'+
    '<p class="tiny dim sq-priv">Al compartir se incluye solo tu nombre (opcional), tu CQR y tus respuestas. Los fantasmas no están autenticados: son solo para divertirse.</p>'+
    (ghost
      ? '<textarea id="sqOut" class="code-in sq-ta" readonly rows="3">'+esc(ghost)+'</textarea><div class="row sq-row2"><button class="btn btn-primary btn-sm" id="sqCopyGhost">📋 Copiar mi fantasma</button></div>'
      : '<p class="tiny sq-none">Juega una partida de Arena primero para crear tu fantasma.</p>')+
    '<h5>Añadir fantasma de un amigo</h5>'+
    '<textarea id="sqIn" class="code-in sq-ta" rows="2" placeholder="Pega aquí el texto del fantasma"></textarea>'+
    '<div class="row sq-row2"><button class="btn btn-cyan btn-sm" id="sqAdd">➕ Añadir fantasma</button></div>'+
    (gl?'<ul class="sq-list">'+gl+'</ul>':'<p class="tiny dim">Aún no tienes fantasmas. Cuando un amigo te envíe el suyo, podrás retarlo cuando quieras.</p>')+
    '<h5>Liga de la semana</h5>'+
    '<ol class="sq-league">'+league.map(r=>'<li><span class="sq-nm">'+esc(r.name)+(r.me?' <small>(tú)</small>':'')+'</span><b>'+esc(r.cqr)+'</b></li>').join('')+'</ol>'+
    '<h5>Sesión semanal</h5>'+
    '<p class="tiny dim">Solo se crea la cita en tu calendario (sábados, 10:00): la mentoría en vivo queda fuera de la app.</p>'+
    '<div class="row sq-row2"><button class="btn btn-violet btn-sm" id="sqInvite">📅 Invitar a una sesión semanal</button>'+
    '<button class="btn btn-ghost btn-sm" id="sqCopyInv">📋 Copiar invitación</button></div>'+
    '</div>';
  const $q=id=>root.querySelector('#'+id);
  $q('sqCopyLink').onclick=()=>squadCopy(squadLink(),'Enlace copiado');
  $q('sqName').onchange=e=>{ q.name=squadCleanName(e.target.value,true); save(); renderSquadPanel(); };
  if(ghost) $q('sqCopyGhost').onclick=()=>squadCopy(ghost,'Fantasma copiado');
  $q('sqAdd').onclick=()=>{
    const ok=importGhost($q('sqIn').value);
    toast(ok?'Fantasma añadido: ¡a jugar!':'Ese texto no parece un fantasma. Pide que te lo envíen de nuevo.', ok?'info':'warn');
    if(ok) renderSquadPanel();
  };
  root.querySelectorAll('[data-ghost]').forEach(b=> b.onclick=()=>squadPlayGhost(+b.dataset.ghost));
  $q('sqInvite').onclick=()=>{ if(downloadCohortICS()) toast('Cita creada: ábrela para añadirla a tu calendario','info'); };
  $q('sqCopyInv').onclick=()=>squadCopy(cohortInvite(),'Invitación copiada');
}
