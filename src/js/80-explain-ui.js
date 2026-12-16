/* ============================================================
   PANEL "POR QUÉ" y REVISAR MIS ERRORES
   - cqWhyHTML({item, ok, first, picked, answer}) -> HTML del panel (✅/❌ + Respuesta + explicación + nota de la opción elegida).
     Acierto a la primera: versión compacta (1-2 líneas + "ver más"). Fallo o ayuda: panel completo.
   - cqWhyBox(...) lo envuelve en un recuadro de feedback; cqWhyMount(host, o, onContinue) lo pone con el botón "Entendido".
   - cqRecordMistake(item, picked): guarda los últimos 30 fallos (state.mistakes) para repasarlos desde el Perfil.
   - Modo "legacy" (localStorage codequest_why_legacy = '1', solo para las pruebas antiguas): los retos que
     avanzaban solos al acertar (example, trace, parsons, fill) siguen avanzando sin pausa.
   ============================================================ */
const CQ_BOLD = /\*\*(\S(?:[^*\n]*?\S)?)\*\*/g;
const cqFmt = s => esc(s).replace(CQ_BOLD, '<b>$1</b>');
const cqPlain = s => String(s).replace(CQ_BOLD, '$1');
function cqWhyLegacy(){ try{ return safeStorage.get('codequest_why_legacy')==='1'; }catch(e){ return false; } }
const CQ_COMPACT_MAX = 130;
function cqSplitText(txt){
  txt = String(txt||'').trim();
  if(txt.length <= CQ_COMPACT_MAX) return {short:txt, rest:''};
  const cut = txt.slice(0, CQ_COMPACT_MAX + 30);
  let m = null, re = /[.!?](?=\s)/g, x;
  while((x = re.exec(cut)) !== null){ if(x.index < CQ_COMPACT_MAX + 25) m = x; }
  if(m && m.index > 25) return {short:txt.slice(0, m.index+1), rest:txt.slice(m.index+1).trim()};
  const sp = txt.lastIndexOf(' ', CQ_COMPACT_MAX);
  return {short:txt.slice(0, sp>20?sp:CQ_COMPACT_MAX)+'…', rest:txt.slice(sp>20?sp:CQ_COMPACT_MAX).trim()};
}
/* Texto de "la respuesta" de un item (si tiene una respuesta concreta que mostrar). */
function cqAnswerLine(item){
  if(!item) return '';
  try{
    if(item.type==='q' && item.q) return String(item.q.opts[item.q.ans]||'');
    if(item.type==='example' && item.check) return String(item.check.opts[item.check.correct]||'');
    if(item.type==='predict') return String(item.opts[item.correct]||'');
    if(item.type==='bug') return String(item.fixes[item.correctFix]||'');
    if(item.type==='fill') return (item.blanks||[]).map(b=>b&&b.accept&&b.accept[0]!=null?String(b.accept[0]):'').filter(Boolean).join(' · ');
    if(item.type==='block' && item.puzzle) return '';
    if(item.opts && item.ans!=null) return String(item.opts[item.ans]||'');
  }catch(e){}
  return '';
}
function cqWhyNoteFor(item, picked){
  if(picked==null || picked==='') return '';
  const wn = whyNotFor(item);
  const n = wn && wn[picked];
  if(n) return '«'+picked+'»: '+n;
  const a = cqAnswerLine(item);
  return a ? 'Elegiste «'+picked+'»; la respuesta que encaja es «'+a+'».' : '';
}
const cqCanSpeak = () => !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance==='function';
function cqWhyHTML(o){
  const item = o.item, txt = explanationFor(item) || 'Repasa la idea con calma y vuelve a intentarlo.';
  const ok = !!o.ok, compact = o.compact!=null ? !!o.compact : (ok && o.first!==false);
  const ans = o.answer!=null ? o.answer : cqAnswerLine(item);
  const sp = compact ? cqSplitText(txt) : {short:txt, rest:''};
  const note = (!ok && o.picked!=null) ? cqWhyNoteFor(item, o.picked) : '';
  const speak = cqCanSpeak();
  return '<div class="why-panel '+(ok?'ok':'bad')+(compact?' compact':'')+'" role="status" aria-live="polite">'+
    '<div class="why-head"><span aria-hidden="true">'+(ok?'✅':'❌')+'</span> <b>'+(ok?'¡Bien!':(item&&(item.opts||item.check||item.q)?'No era esa':'Esta vez no salió'))+'</b> <span class="why-tag">Por qué</span></div>'+
    (ans ? '<div class="why-ans">Respuesta: <b>'+esc(ans)+'</b></div>' : '')+
    '<div class="why why-txt"><span class="why-short">'+cqFmt(sp.short)+'</span>'+
      (sp.rest ? '<span class="why-rest" hidden> '+cqFmt(sp.rest)+'</span>' : '')+'</div>'+
    (note ? '<div class="why-not">'+esc(note)+'</div>' : '')+
    '<div class="why-tools">'+
      (sp.rest ? '<button type="button" class="btn btn-ghost btn-sm why-more" aria-expanded="false">Ver más</button>' : '')+
      (speak && !compact ? '<button type="button" class="btn btn-ghost btn-sm why-read">🔊 Léelo en voz alta</button>' : '')+
    '</div></div>';
}
const cqWhyBox = o => '<div class="fb show '+(o.ok?'ok':'bad')+' why-fb">'+cqWhyHTML(o)+'</div>';
/* Avance automático tras acertar a la primera (V10 r4: quita un toque por reto). Se cancela con cualquier toque, tecla o
   foco dentro de la hoja (quien lee con calma no se queda sin tiempo) y se apaga en Ajustes. Las pruebas antiguas (modo legacy) no lo usan. */
function cqAutoNext(btn, o){
  try{
    if(!btn || !o || !o.ok || o.first===false || cqWhyLegacy() || state.settings.autoNext===false) return;
    const txt = String(explanationFor(o.item)||'');
    const ms = clamp(1800 + 35*Math.min(txt.length, CQ_COMPACT_MAX), 2400, 4600);
    btn.classList.add('auto-next'); btn.style.setProperty('--auto-ms', ms+'ms');
    const sheet = document.getElementById('sheet') || document.body;
    let t = 0;
    const stop = ()=>{ clearTimeout(t); btn.classList.remove('auto-next'); ['pointerdown','keydown'].forEach(ev=>sheet.removeEventListener(ev, stop, true)); };
    ['pointerdown','keydown'].forEach(ev=>sheet.addEventListener(ev, stop, true));
    t = setTimeout(()=>{ stop(); if(btn.isConnected && !btn.disabled && !document.hidden) btn.click(); }, ms);
  }catch(e){}
}
/* Inserta el panel en host y, si se pide, un botón "Entendido" con foco. Devuelve el botón. */
function cqWhyMount(host, o, onContinue, opts){
  opts = opts || {};
  host.innerHTML = cqWhyBox(o) + (onContinue ? '<div class="row act-actions" style="margin-top:14px"><button class="btn btn-primary btn-block" id="'+(opts.id||'actContinue')+'" type="button">'+(opts.label||'Entendido →')+'</button></div>' : '');
  const b = onContinue ? host.querySelector('#'+(opts.id||'actContinue')) : null;
  if(b){ b.onclick = ()=>{ b.disabled = true; onContinue(); }; try{ b.focus(); }catch(e){} cqAutoNext(b, o); }
  return b;
}
document.addEventListener('click', e=>{
  const m = e.target.closest && e.target.closest('.why-more');
  if(m){
    const p = m.closest('.why-panel'), r = p && p.querySelector('.why-rest');
    if(r){ const open = r.hidden; r.hidden = !open; m.textContent = open ? 'Ver menos' : 'Ver más'; m.setAttribute('aria-expanded', open?'true':'false'); }
    return;
  }
  const rd = e.target.closest && e.target.closest('.why-read');
  if(rd && cqCanSpeak()){
    const p = rd.closest('.why-panel');
    const t = p ? Array.from(p.querySelectorAll('.why-short,.why-rest,.why-not')).map(x=>x.textContent).join(' ') : '';
    try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; speechSynthesis.speak(u); }catch(err){}
  }
});

/* ---------- Fallos recientes ---------- */
function cqItemId(item){ return item && (item.id || (item.q && item.q.id) || (item.puzzle && item.puzzle.id)) || ''; }
function cqRecordMistake(item, picked){
  try{
    const id = cqItemId(item); if(!id) return;
    if(!Array.isArray(state.mistakes)) state.mistakes = [];
    state.mistakes = state.mistakes.filter(m=>m.id!==id);
    state.mistakes.push({id:id, t:Date.now(), k:String(item.type||'q').slice(0,12), p:picked==null?'':String(picked).slice(0,120)});
    if(state.mistakes.length>30) state.mistakes = state.mistakes.slice(-30);
    save();
  }catch(e){ console.warn('mistakes', e); }
}
function cqClearMistake(id){
  try{ if(Array.isArray(state.mistakes) && state.mistakes.some(m=>m.id===id)){ state.mistakes = state.mistakes.filter(m=>m.id!==id); save(); } }catch(e){}
}
/* id -> item reproducible. bq:N / mq:N son los retos sueltos de la Arena (BUG_QS / MATCH_QS). */
function cqMistakeItem(id){
  if(ACTIVITIES[id]) return ACTIVITIES[id];
  if(QBY_ID[id]) return {type:'q', id:id, q:QBY_ID[id]};
  const b = /^bq:(\d+)$/.exec(id), m = /^mq:(\d+)$/.exec(id);
  if(b && BUG_QS[+b[1]]){ const q = BUG_QS[+b[1]]; return {type:'q', id:id, q:{id:id, track:'core', lang:'JS', code:q.code, opts:q.opts, ans:q.ans, exp:q.exp}}; }
  if(m && MATCH_QS[+m[1]]){ const q = MATCH_QS[+m[1]]; return {type:'q', id:id, q:{id:id, track:'core', lang:'General', isText:true, code:q.q, opts:q.opts, ans:q.ans, exp:q.exp}}; }
  return null;
}
function cqItemTitle(item){
  const cut = (s,n) => { s = String(s||'').replace(/\s+/g,' ').trim(); return s.length>n ? s.slice(0,n-1)+'…' : s; };
  if(item.type==='q') return cut(item.q.code, 90);
  if(item.type==='block') return cut(item.puzzle.title, 90);
  if(item.type==='example') return cut(item.title+': '+item.check.q, 90);
  if(item.type==='predict') return cut('¿Qué muestra? '+item.code, 90);
  if(item.type==='trace') return cut('Seguir el código: '+item.lines[0], 90);
  if(item.type==='parsons' || item.type==='bug' || item.type==='fill') return cut(item.goal, 90);
  return cut(item.prompt||item.title||item.id, 90);
}
/* Contenido para beats: acepta un item guardado (activity o {type:'q'}) y devuelve un beat listo para runSession. */
function cqMistakeBeat(id){
  const it = cqMistakeItem(id); if(!it) return null;
  if(it.type==='q') return {type:'q', q:shuffleOpts(it.q), track:it.q.track, id:id};
  return Object.assign({}, it);
}
function cqMistakeList(){
  return (Array.isArray(state.mistakes)?state.mistakes:[]).slice().reverse().map(m=>({m:m, item:cqMistakeItem(m.id)})).filter(x=>x.item);
}
function cqCloseMistakes(){
  const o = document.getElementById('mistakesOverlay'); if(!o) return;
  const f = window.__mistakesFocus; o.remove();
  try{ if(f && f.focus) f.focus(); }catch(e){}
}
function cqOpenMistakes(){
  cqCloseMistakes();
  window.__mistakesFocus = document.activeElement;
  const list = cqMistakeList();
  const d = document.createElement('div');
  d.id = 'mistakesOverlay'; d.className = 'overlay on gloss-overlay'; d.style.zIndex = '220'; d.dataset.ay = 'mistakes';
  d.innerHTML = '<div class="sheet gloss-sheet" role="dialog" aria-modal="true" aria-labelledby="miTitle">'+
    '<div class="gl-head"><h3 id="miTitle">📝 Revisar mis errores</h3>'+
    '<button type="button" class="btn btn-ghost btn-sm" id="miClose" aria-label="Cerrar">✕</button></div>'+
    (list.length
      ? '<p class="tiny dim">Los últimos retos que no salieron a la primera, con su explicación. Equivocarse es parte de aprender.</p>'+
        '<button type="button" class="btn btn-primary btn-block" id="miPractice">🔁 Practicar de nuevo ('+list.length+')</button>'+
        '<div class="mi-list">'+list.map(x=>
          '<article class="mi-item"><h4 class="mi-q">'+esc(cqItemTitle(x.item))+'</h4>'+
          (cqAnswerLine(x.item)?'<div class="why-ans">Respuesta: <b>'+esc(cqAnswerLine(x.item))+'</b></div>':'')+
          '<div class="why why-txt">'+cqFmt(explanationFor(x.item))+'</div>'+
          (x.m.p?'<div class="why-not">'+esc(cqWhyNoteFor(x.item, x.m.p))+'</div>':'')+
          '</article>').join('')+'</div>'
      : '<p class="dim">Todavía no tienes errores guardados. ¡Cuando algo no salga a la primera, aparecerá aquí con su explicación!</p>')+
    '</div>';
  document.body.appendChild(d);
  d.querySelector('#miClose').onclick = cqCloseMistakes;
  d.addEventListener('click', e=>{ if(e.target===d) cqCloseMistakes(); });
  const pr = d.querySelector('#miPractice');
  if(pr) pr.onclick = ()=>{
    const beats = list.map(x=>cqMistakeBeat(x.m.id)).filter(Boolean);
    cqCloseMistakes();
    if(!beats.length) return;
    runSession(beats, {title:'Repaso de errores', onEnd:()=>{ runner.mistakeRun = false; if(typeof go==='function') go('profile'); }});
    runner.mistakeRun = true;
  };
  d.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); cqCloseMistakes(); return; }
    if(e.key==='Tab'){
      const f = Array.from(d.querySelectorAll('button')).filter(x=>x.offsetParent!==null && !x.disabled);
      if(!f.length) return;
      const first=f[0], last=f[f.length-1];
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });
  setTimeout(()=>{ try{ (d.querySelector('#miPractice')||d.querySelector('#miClose')).focus(); }catch(e){} }, 30);
}
/* Escape cierra la hoja de errores aunque el foco aún no esté dentro (no pierde el resultado: ya está guardado). */
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && document.getElementById('mistakesOverlay')){ e.preventDefault(); e.stopPropagation(); cqCloseMistakes(); }
}, true);
function cqMistakesCard(){
  const b = document.getElementById('btnMistakes'); if(!b) return;
  const n = cqMistakeList().length;
  b.textContent = '📝 Revisar mis errores' + (n ? ' ('+n+')' : '');
}
document.addEventListener('click', e=>{
  if(e.target.closest && e.target.closest('[data-open-mistakes]')){ sfx('click'); cqOpenMistakes(); }
});
/* Un acierto durante un repaso de errores quita ese fallo de la lista. */
function cqNoteResult(id, ok){
  if(ok && id && typeof runner!=='undefined' && runner.mistakeRun) cqClearMistake(id);
}
