/* ============================================================
   TALLER DE JUEGOS: lienzo en blanco donde el jugador PROGRAMA todo (personaje, controles, física).
   El juego corre en un iframe sandbox="allow-scripts" (sin allow-same-origin, sin red por CSP): no ve cookies,
   localStorage ni la página. Lo que el iframe cuenta (informe) es solo una pista: los retos amistosos valen poco,
   tienen tope diario propio, usan el tope del arcade y dan evidencia CQR mínima. Fallar nunca resta.
   ============================================================ */
(function(){
const MAX_PROJ = 12, MAX_CODE = 20000, MAX_NAME = 40, XP_EACH = 10, XP_DAY = 40, EV_DAY = 3, UNLOCK = 100, CONCEPT = 'core.funciones';
const tplById = id => WS_TEMPLATES.find(t=>t.id===id);
const cqrNow = () => { try{ return computeCQR(); }catch(e){ return 1; } };
const uid = () => 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30) || 'juego';

function wsState(){
  let w = state.workshop; if(!isObj(w)) w = state.workshop = {};
  w.preview = w.preview === true;
  const seen = {};
  w.projects = (Array.isArray(w.projects)?w.projects:[]).filter(p=>isObj(p) && typeof p.code === 'string').slice(0, MAX_PROJ);
  w.projects.forEach(p=>{   // en el sitio: la pantalla abierta conserva su referencia al proyecto
    let id = String(p.id||'').replace(/[^\w-]/g,'').slice(0,24) || uid(); while(seen[id]) id = uid(); seen[id] = 1;
    p.id = id; p.name = String(p.name||'').slice(0,MAX_NAME) || 'Mi juego'; p.tpl = tplById(p.tpl) ? p.tpl : 'blanco'; p.code = p.code.slice(0,MAX_CODE); p.at = numOr(p.at);
  });
  const known = {}; WS_TEMPLATES.forEach(t=>t.challenges.forEach(c=>{ known[c.id] = 1; }));
  const done = {}; if(isObj(w.done)) Object.keys(w.done).forEach(k=>{ if(known[k] && w.done[k] === true) done[k] = true; });
  w.done = done;
  const t = todayStr();
  if(w.day !== t){ w.day = t; w.xp = 0; w.ev = 0; }
  w.xp = Math.max(0, Math.floor(+w.xp||0)); w.ev = Math.max(0, Math.floor(+w.ev||0));
  return w;
}
window.wsState = wsState;
const unlocked = () => cqrNow() >= UNLOCK || wsState().preview;
window.workshopUnlocked = unlocked;

/* ---------- Documento del juego (sandbox y exportación usan el mismo) ---------- */
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:";
const IFR_CSS = 'html,body{margin:0;height:100%}body{background:#0b1020;color:#fff;display:flex;flex-direction:column;align-items:center;overflow:auto;user-select:none;-webkit-user-select:none}' +
  'canvas{display:block;height:auto;width:min(100%,calc(62vh*360/420));aspect-ratio:360/420;background:#0b1020;touch-action:none}canvas:focus-visible{outline:2px solid #ffd04d}' +
  '#bar{display:flex;flex-wrap:wrap;gap:8px;padding:8px;justify-content:center}#bar button{min-height:48px;min-width:64px;font:700 16px sans-serif;border-radius:12px;border:2px solid #5b61a8;background:#2c2f62;color:#fff;padding:0 14px;touch-action:manipulation}' +
  '#bar button:active{background:#5b61a8}#bar button:focus-visible{outline:3px solid #ffd04d}#err{color:#ffb4c2;font:12px monospace;white-space:pre-wrap;margin:0;padding:4px 8px}';
function wsDoc(code, nonce, name, exportSrc){
  const safe = wsGuard(String(code)).replace(/<\/script/gi, '<\\/script');
  const head = '<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="'+CSP+'"><title>'+esc(name||'Juego')+'</title><style>'+IFR_CSS+'</style></head><body>' +
    '<canvas id="c" width="360" height="420" tabindex="0" role="img" aria-label="Pantalla del juego"></canvas><div id="bar" role="group" aria-label="Botones del juego"></div><pre id="err" role="alert"></pre>' +
    (exportSrc ? '<script type="application/json" id="cq-game-src">'+JSON.stringify(exportSrc).replace(/</g,'\\u003c')+'<\/script>' : '');
  const rt = n => '<script>('+wsRuntime+')('+JSON.stringify({nonce})+','+n+');<\/script>';
  const off = (head + rt(0)).split('\n').length - 1;   // líneas antes del script del jugador: para mostrar su número de línea real
  return head + rt(off) + '<script>' + safe + '<\/script></body></html>';
}
window.wsDoc = wsDoc;

/* ---------- Errores en español claro ---------- */
function wsFriendly(name, msg){
  let m;
  if(name === 'Taller') return msg;
  if(name === 'Bucle') return 'Tu código se quedó en un bucle infinito: un while o for que nunca termina. Asegúrate de que su condición cambie dentro del bucle.';
  if(name === 'SyntaxError'){
    if(/already been declared/.test(msg)) return 'Ya creaste algo con ese nombre. Usa otro nombre distinto.';
    return 'Hay un error de escritura: falta o sobra algún símbolo, como ( ) { } , o unas comillas. Mira la línea indicada y la anterior.';
  }
  if((m = /^(.+?) is not defined/.exec(msg))) return 'No sé qué es «'+m[1]+'». ¿Lo escribiste igual que cuando lo creaste? Recuerda crearlo antes con const o let.';
  if(/Cannot read propert|undefined|null/.test(msg) && name === 'TypeError') return 'Intentas usar algo que todavía no existe (undefined). Revisa que lo hayas creado antes, por ejemplo con game.sprite(...).';
  if(/is not a function/.test(msg)) return 'Intentas usar como función algo que no lo es. Revisa el nombre y los paréntesis.';
  if(/Assignment to constant/.test(msg)) return 'Esa variable es const y no se puede cambiar. Créala con let si quieres modificarla.';
  if(/Maximum call stack/.test(msg)) return 'Una función se llama a sí misma sin parar. Revisa que tenga una forma de terminar.';
  return 'Algo salió mal. Lee el detalle técnico y revisa esa línea.';
}
window.wsFriendly = wsFriendly;

/* ---------- Recompensas amistosas ---------- */
function wsReward(ch){
  const w = wsState();
  if(w.done[ch.id]) return;
  w.done[ch.id] = true;
  const K = window.ARC_KIT;
  let xp = 0;
  if(K) xp = K.arcGrantXP(Math.min(XP_EACH, Math.max(0, XP_DAY - w.xp)));   // arcGrantXP respeta el tope diario del arcade
  w.xp += xp;
  if(cqrNow() >= UNLOCK && K && w.ev < EV_DAY){   // vista previa: sin CQR
    const a = K.arcState();
    if(a.ev < 12){ a.ev++; w.ev++; try{ recordEvidence(CONCEPT, 'prod', true, 1); }catch(e){} }
  }
  save();
  toast('🎯 Reto superado: '+ch.text+(xp ? ' · +'+xp+' XP' : ' (tope diario: hoy sin XP)'), 'ok', 3200);
  sfx('win');
}

/* ---------- Pantalla ---------- */
let S = null;   // sesión abierta
const q = (sel) => S.root.querySelector(sel);

function openWorkshop(){
  if(!unlocked()){ lockedSheet(); return; }
  if(S) return;
  const o = document.createElement('div');
  o.id = 'workshop'; o.className = 'mg-overlay ws-overlay'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','Taller de juegos');
  document.body.appendChild(o);
  S = {root:o, prevFocus:document.activeElement, ed:null, proj:null, ifr:null, nonce:'', rep:null, live:null, saveT:0, errT:0};
  S.onMsg = e=>onMsg(e);
  S.onKey = e=>{ if(e.key==='Escape' && !(e.target && e.target.closest && e.target.closest('.ed'))){ e.preventDefault(); closeWorkshop(); } };
  window.addEventListener('message', S.onMsg);
  o.addEventListener('keydown', S.onKey);
  home();
}
function closeWorkshop(){
  if(!S) return;
  flushSave(); stopGame();
  if(S.ed){ try{ S.ed.destroy(); }catch(e){} }
  window.removeEventListener('message', S.onMsg);
  clearTimeout(S.saveT); clearTimeout(S.live);
  S.root.remove();
  const f = S.prevFocus; S = null;
  if(f && f.focus){ try{ f.focus(); }catch(e){} }
  renderWorkshopCard();
}
window.openWorkshop = openWorkshop; window.closeWorkshop = closeWorkshop;

function lockedSheet(){
  const c = Math.round(cqrNow());
  openSheet('<h3 id="sheetTitle">🔒 Taller de juegos</h3>'+
    '<p>Aquí no hay botones ni personajes hechos: tú programas el personaje, los controles y hasta la física. Es una isla avanzada, mejor cuando ya dominas lo básico.</p>'+
    '<p><b>Se abre con CQR '+UNLOCK+'.</b> Ahora tienes <b>'+c+'</b>. Sigue avanzando en el mapa y se abrirá sola.</p>'+
    '<p class="tiny dim">¿Tienes curiosidad? Puedes entrar con una vista previa: todo funciona, pero los retos de aquí no suman CQR hasta que llegues a '+UNLOCK+'.</p>'+
    '<div class="row" style="gap:8px;margin-top:12px"><button type="button" class="btn btn-primary" id="wsPrev" data-autofocus>👀 Probar la vista previa</button><button type="button" class="btn" id="wsNo">Ahora no</button></div>');
  $('#wsNo').onclick = closeSheet;
  $('#wsPrev').onclick = ()=>{ wsState().preview = true; save(); closeSheet(); renderWorkshopCard(); openWorkshop(); };
}

function home(){
  if(!S) return;
  stopGame(); if(S.ed){ try{ S.ed.destroy(); }catch(e){} S.ed = null; }
  S.proj = null;
  const w = wsState();
  S.root.innerHTML = '<div class="mg-sheet ws-sheet"><div class="mg-head"><b class="mg-title" id="wsTitle" tabindex="-1">🛠️ Taller de juegos</b>'+
    '<button type="button" class="btn btn-ghost mg-quit" id="wsClose" aria-label="Cerrar el taller">✕</button></div>'+
    '<div class="ws-home"><p class="dim">Empieza desde una plantilla casi vacía o con un lienzo en blanco. Todo lo programas tú.'+(w.preview && cqrNow()<UNLOCK ? ' <span class="pill">vista previa</span>' : '')+'</p>'+
    '<h3>Plantillas</h3><div class="ws-tpls" id="wsTpls"></div>'+
    '<h3>Mis proyectos <span class="pill" id="wsCount"></span></h3><div id="wsProjs" class="ws-projs"></div>'+
    '<div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn" id="wsImpBtn">📥 Importar juego (.html)</button>'+
    '<input type="file" id="wsImport" accept=".html,text/html" hidden aria-label="Importar un juego del Taller"></div></div></div>';
  q('#wsClose').onclick = closeWorkshop;
  const tp = q('#wsTpls');
  WS_TEMPLATES.forEach(t=>{
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mission ws-tpl'; b.dataset.tpl = t.id;
    b.innerHTML = '<span class="m-ic">'+t.icon+'</span><span class="m-body"><span class="m-title">'+esc(t.name)+'</span><span class="m-desc">'+esc(t.desc)+'</span></span><span class="m-go">→</span>';
    b.onclick = ()=>{ sfx('click'); newProject(t.id); };
    tp.appendChild(b);
  });
  renderProjects();
  q('#wsImpBtn').onclick = ()=>q('#wsImport').click();
  q('#wsImport').onchange = e=>{ const f = e.target.files && e.target.files[0]; if(f) importFile(f); e.target.value = ''; };
  q('#wsTitle').focus();
}

function renderProjects(){
  const w = wsState(), box = q('#wsProjs');
  q('#wsCount').textContent = w.projects.length+'/'+MAX_PROJ;
  box.innerHTML = w.projects.length ? '' : '<p class="tiny dim">Aún no tienes proyectos. Abre una plantilla y se guardará aquí sola.</p>';
  w.projects.forEach(p=>{
    const t = tplById(p.tpl), row = document.createElement('div'); row.className = 'ws-proj'; row.dataset.id = p.id;
    row.innerHTML = '<span class="ws-pic" aria-hidden="true">'+t.icon+'</span><span class="ws-pname" id="wsn-'+esc(p.id)+'">'+esc(p.name)+'</span>'+
      '<span class="ws-pact" role="group" aria-label="Acciones de '+esc(p.name)+'">'+
      '<button type="button" class="btn btn-sm" data-a="open">Abrir</button><button type="button" class="btn btn-sm btn-ghost" data-a="ren" aria-label="Renombrar '+esc(p.name)+'">✏️</button>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-a="exp" aria-label="Exportar '+esc(p.name)+' como .html">⬇️</button>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-a="del" aria-label="Eliminar '+esc(p.name)+'">🗑️</button></span>';
    row.querySelector('[data-a=open]').onclick = ()=>openProject(p.id);
    row.querySelector('[data-a=exp]').onclick = ()=>exportProject(p);
    const del = row.querySelector('[data-a=del]');
    del.onclick = ()=>{
      if(del.dataset.sure){ w.projects.splice(w.projects.indexOf(p), 1); save(); renderProjects(); toast('Proyecto eliminado','info'); return; }
      del.dataset.sure = '1'; del.textContent = '¿Seguro?'; del.classList.remove('btn-ghost');
      setTimeout(()=>{ if(del.isConnected){ delete del.dataset.sure; del.textContent = '🗑️'; del.classList.add('btn-ghost'); } }, 3500);
    };
    row.querySelector('[data-a=ren]').onclick = ()=>{
      const sp = row.querySelector('.ws-pname'), inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'ws-rename'; inp.value = p.name; inp.maxLength = MAX_NAME; inp.setAttribute('aria-label','Nuevo nombre');
      sp.replaceWith(inp); inp.focus(); inp.select();
      const done = ()=>{ p.name = inp.value.trim().slice(0,MAX_NAME) || p.name; save(); renderProjects(); };
      inp.onkeydown = e=>{ if(e.key==='Enter'){ e.preventDefault(); done(); } else if(e.key==='Escape'){ e.stopPropagation(); renderProjects(); } };
      inp.onblur = done;
    };
    box.appendChild(row);
  });
}

function newProject(tplId, fromImport){
  const w = wsState(), t = tplById(tplId) || tplById('blanco');
  if(w.projects.length >= MAX_PROJ){ toast('Ya tienes '+MAX_PROJ+' proyectos. Elimina alguno para crear otro.','info',3500); return null; }
  const p = fromImport || {id:uid(), name:t.name, tpl:t.id, code:t.code, at:Date.now()};
  w.projects.push(p); save();
  if(!fromImport) openProject(p.id);
  return p;
}

/* ---------- Editor ---------- */
function openProject(id){
  const w = wsState(), p = w.projects.find(x=>x.id===id); if(!p || !S) return;
  S.proj = p; S.rep = null;
  const t = tplById(p.tpl);
  S.root.innerHTML = '<div class="mg-sheet ws-sheet ws-root" data-tab="code"><div class="mg-head ws-head">'+
    '<button type="button" class="btn btn-sm" id="wsBack">← Proyectos</button>'+
    '<input type="text" id="wsName" class="ws-name" maxlength="'+MAX_NAME+'" aria-label="Nombre del proyecto">'+
    '<button type="button" class="btn btn-ghost mg-quit" id="wsClose" aria-label="Cerrar el taller">✕</button></div>'+
    '<div class="ws-bar row"><button type="button" class="btn btn-primary" id="wsRun">▶ Probar</button>'+
    '<button type="button" class="btn" id="wsStop">⏹ Parar</button>'+
    '<label class="ws-live"><input type="checkbox" id="wsLive" checked> Reiniciar al escribir</label>'+
    '<button type="button" class="btn btn-sm btn-ghost" id="wsExp" aria-label="Exportar como .html">⬇️ Exportar</button></div>'+
    '<div class="ws-tabs" role="tablist" aria-label="Secciones del taller">'+
    '<button type="button" role="tab" id="wsT-code" data-t="code" aria-controls="wsP-code" aria-selected="true">✏️ Código</button>'+
    '<button type="button" role="tab" id="wsT-play" data-t="play" aria-controls="wsP-play" aria-selected="false">▶ Juego</button>'+
    '<button type="button" role="tab" id="wsT-guide" data-t="guide" aria-controls="wsP-guide" aria-selected="false">📖 Guía y retos <span class="pill" id="wsProg"></span></button></div>'+
    '<div class="ws-body">'+
    '<div class="ws-p ws-p-code" id="wsP-code" role="tabpanel" aria-labelledby="wsT-code"><div id="wsEd"></div></div>'+
    '<div class="ws-p ws-p-play" id="wsP-play" role="tabpanel" aria-labelledby="wsT-play"><div id="wsErr" class="ws-err" role="alert" hidden></div>'+
    '<div id="wsStage" class="ws-stage"><p class="dim ws-empty">Pulsa «▶ Probar» para ver tu juego. Toca la pantalla del juego para usar el teclado.</p></div></div>'+
    '<div class="ws-p ws-p-guide" id="wsP-guide" role="tabpanel" aria-labelledby="wsT-guide"></div></div></div>';
  q('#wsName').value = p.name;
  q('#wsName').onchange = e=>{ p.name = e.target.value.trim().slice(0,MAX_NAME) || p.name; e.target.value = p.name; save(); };
  q('#wsBack').onclick = ()=>{ flushSave(); home(); };
  q('#wsClose').onclick = closeWorkshop;
  q('#wsRun').onclick = ()=>runGame(true);
  q('#wsStop').onclick = ()=>{ stopGame(); showTab('code'); };
  q('#wsExp').onclick = ()=>exportProject(p);
  q('.ws-tabs').querySelectorAll('[data-t]').forEach(b=>{
    b.onclick = ()=>showTab(b.dataset.t);
    b.onkeydown = e=>{
      const ts = [...q('.ws-tabs').querySelectorAll('[data-t]')], i = ts.indexOf(b);
      if(e.key==='ArrowRight' || e.key==='ArrowLeft'){ e.preventDefault(); const n = ts[(i+(e.key==='ArrowRight'?1:ts.length-1))%ts.length]; n.focus(); showTab(n.dataset.t); }
    };
  });
  S.ed = mountEditor(q('#wsEd'), {lang:'js', minLines:14, onChange:v=>{ p.code = v.slice(0,MAX_CODE); p.at = Date.now(); queueSave(); if(S.running && q('#wsLive').checked){ clearTimeout(S.live); S.live = setTimeout(()=>runGame(false), 900); } }});
  S.ed.setValue(p.code);
  renderGuide(t);
  showTab('code');
  q('#wsRun').focus();
}
function showTab(tab){
  const r = q('.ws-root'); if(!r) return;
  r.dataset.tab = tab;
  r.querySelectorAll('[data-t]').forEach(b=>{ b.setAttribute('aria-selected', String(b.dataset.t===tab)); b.tabIndex = b.dataset.t===tab ? 0 : -1; });
}
function queueSave(){ clearTimeout(S.saveT); S.saveT = setTimeout(flushSave, 500); }
function flushSave(){ if(!S) return; clearTimeout(S.saveT); if(S.proj) save(); }

function renderGuide(t){
  const w = wsState(), box = q('#wsP-guide');
  const n = t.challenges.filter(c=>w.done[c.id]).length;
  q('#wsProg').textContent = n+'/'+t.challenges.length;
  box.innerHTML = '<h3>🎯 Pruebas amistosas</h3><p class="tiny dim">Retos pequeños y opcionales: +'+XP_EACH+' XP la primera vez. Si no te salen, no pasa nada: nunca restan.</p>'+
    '<ul class="ws-chal" id="wsChal">'+t.challenges.map(c=>'<li data-id="'+c.id+'"'+(w.done[c.id]?' class="done"':'')+'><span aria-hidden="true">'+(w.done[c.id]?'✅':'⬜')+'</span> '+esc(c.text)+(w.done[c.id]?' <span class="sr-only">(hecho)</span>':'')+'</li>').join('')+'</ul>'+
    '<h3>🪜 Paso a paso</h3><p class="tiny dim">'+esc(WS_STEPS_COMMON)+'</p><ol class="ws-steps">'+t.steps.map((s,i)=>
      '<li><b>'+esc(s.t)+'</b><p>'+esc(s.d)+'</p><pre class="ws-snip"><code>'+esc(s.code)+'</code></pre><button type="button" class="btn btn-sm" data-ins="'+i+'" aria-label="Insertar el ejemplo del '+esc(s.t)+' en tu código">⤵ Insertar ejemplo</button></li>').join('')+'</ol>'+
    '<h3>📋 Chuleta de la API</h3><dl class="ws-api">'+WS_API.map(a=>'<dt><code>'+esc(a[0])+'</code></dt><dd>'+esc(a[1])+'</dd>').join('')+'</dl>';
  box.querySelectorAll('[data-ins]').forEach(b=>{
    b.onclick = ()=>{ const s = t.steps[+b.dataset.ins]; S.ed.setValue((S.ed.getValue().replace(/\s*$/,'')+'\n\n'+s.code+'\n')); S.proj.code = S.ed.getValue().slice(0,MAX_CODE); queueSave(); showTab('code'); toast('Ejemplo insertado en tu código','info'); };
  });
}

/* ---------- Ejecutar / parar ---------- */
function runGame(userClick){
  if(!S || !S.proj) return;
  stopGame(true);
  const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4))).map(n=>n.toString(36)).join('');
  S.nonce = nonce; S.rep = null; S.running = true; S.focusIt = !!userClick;
  const ifr = document.createElement('iframe');
  ifr.setAttribute('sandbox', 'allow-scripts'); ifr.title = 'Tu juego'; ifr.className = 'ws-frame';
  ifr.srcdoc = wsDoc(S.proj.code, nonce, S.proj.name);
  const st = q('#wsStage'); st.innerHTML = ''; st.appendChild(ifr); S.ifr = ifr;
  if(userClick){ try{ ifr.focus(); }catch(e){} }   // dentro del clic: el teclado llega al juego sin tocar la pantalla
  showErr(null); S.hb = Date.now(); clearInterval(S.wd);
  S.wd = setInterval(()=>{ if(S.running && S.ifr && !document.hidden && Date.now()-S.hb > 5000){ stopGame(true); showErr({name:'Bucle', msg:'sin respuesta', line:0}); } }, 1000);
  if(userClick && matchMedia('(max-width: 899px)').matches) showTab('play');
}
function stopGame(keepErr){
  if(!S) return;
  clearTimeout(S.live); clearInterval(S.wd);
  S.running = false;
  if(S.ifr){ S.ifr.remove(); S.ifr = null; }
  S.nonce = '';
  if(!keepErr && S.root.querySelector('#wsErr')) showErr(null);
  const st = S.root.querySelector('#wsStage'); if(st && !st.firstChild) st.innerHTML = '<p class="dim ws-empty">Juego detenido. Pulsa «▶ Probar» para empezar de nuevo.</p>';
}
function showErr(e){
  const box = S.root.querySelector('#wsErr'); if(!box) return;
  if(!e){ box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '<b>😅 Uy, algo no salió como esperabas'+(e.line ? ' (línea '+e.line+')' : '')+'</b><p>'+esc(wsFriendly(e.name, e.msg))+'</p><p class="tiny dim">Detalle técnico: '+esc(e.name+': '+e.msg)+'</p>';
}
function onMsg(e){
  if(!S || !S.ifr || e.source !== S.ifr.contentWindow) return;
  const d = e.data;
  if(!isObj(d) || d.cq !== S.nonce || !S.nonce) return;
  S.hb = Date.now();
  if(d.t === 'ready'){ if(S.focusIt){ try{ S.ifr.focus(); }catch(x){} S.focusIt = false; } }
  else if(d.t === 'err'){ showErr({name:String(d.name).slice(0,40), msg:String(d.msg).slice(0,300), line:Math.floor(+d.line)||0}); }
  else if(d.t === 'rep' && isObj(d.rep)){
    S.rep = d.rep;
    const t = tplById(S.proj.tpl), w = wsState();
    let any = false;
    t.challenges.forEach(c=>{ if(!w.done[c.id]){ let ok = false; try{ ok = !!c.ok(d.rep); }catch(x){} if(ok){ wsReward(c); any = true; } } });
    if(any) renderGuide(t);
  }
}
window.wsReport = () => S ? S.rep : null;
window.wsReward = wsReward;

/* ---------- Exportar / importar ---------- */
function exportProject(p){
  const html = wsDoc(p.code, '', p.name, {cqWorkshop:1, name:p.name, tpl:p.tpl, code:p.code});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], {type:'text/html'}));
  a.download = slug(p.name)+'.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  toast('Juego exportado: '+a.download, 'ok');
}
function importFile(f){
  if(f.size > 200000){ toast('Ese archivo es demasiado grande para ser un juego del Taller.','info',3500); return; }
  f.text().then(txt=>{
    let src = null;
    try{
      const el = new DOMParser().parseFromString(txt, 'text/html').getElementById('cq-game-src');
      src = el && JSON.parse(el.textContent);
    }catch(e){ src = null; }
    if(!isObj(src) || src.cqWorkshop !== 1 || typeof src.code !== 'string'){ toast('Este archivo no es un juego del Taller de juegos.','info',3500); return; }
    const p = newProject(src.tpl, {id:uid(), name:String(src.name||'Juego importado').slice(0,MAX_NAME) || 'Juego importado', tpl:tplById(src.tpl)?src.tpl:'blanco', code:src.code.slice(0,MAX_CODE), at:Date.now()});
    if(p && S && S.root.querySelector('#wsProjs')){ renderProjects(); toast('Juego importado: '+p.name,'ok'); }
  }).catch(()=>toast('No pude leer ese archivo.','info'));
}

/* ---------- Entradas: pestaña Jugar y mapa ---------- */
function renderWorkshopCard(){
  const box = document.getElementById('workshopList'); if(!box) return;
  const ok = unlocked(), n = wsState().projects.length;
  box.innerHTML = '';
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'mission mg-card ws-card'+(ok?'':' mg-locked'); b.id = 'wsOpen';
  b.innerHTML = '<span class="m-ic">🛠️</span><span class="m-body"><span class="m-title">Taller de juegos</span>'+
    '<span class="m-desc">'+(ok ? 'Programa tu propio juego: personaje, botones y física. Plantillas casi vacías.' : '🔒 Se abre con CQR '+UNLOCK+' (ahora '+Math.round(cqrNow())+'). Puedes ver una vista previa.')+'</span></span>'+
    '<span class="m-reward">'+(n ? n+(n===1?' proyecto':' proyectos') : '')+'</span><span class="m-go">'+(ok?'→':'🔒')+'</span>';
  b.onclick = ()=>{ sfx('click'); openWorkshop(); };
  box.appendChild(b);
}
window.renderWorkshopCard = renderWorkshopCard;
(function(){
  const prev = window.renderMiniCards;
  window.renderMiniCards = function(){ if(prev) prev.apply(this, arguments); renderWorkshopCard(); };
})();
const mb = document.getElementById('btnWorkshop');
if(mb) mb.onclick = ()=>{ sfx('click'); openWorkshop(); };
renderWorkshopCard();
})();
