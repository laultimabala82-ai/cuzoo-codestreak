/* ============================================================
   MOTIVACION SANA: dificultad adaptativa, Hora extra, cofres, descanso.
   Sin culpa: nada se pierde, nada tiene cuenta atras de perdida.
   ============================================================ */
const RUNG_MIN = 1, RUNG_MAX = 8;
const CHEST_RATE = 0.5;     // probabilidad de que un nodo completado suelte cofre
const CHEST_MAX_DAY = 12;   // maximo de cofres por dia; despues rollChest() devuelve null
const CHEST_PITY_AT = 3;    // tras 3 nodos sin cofre, el siguiente es al menos medium
const CHEST_TABLE = {small:{xp:10,gems:0}, medium:{xp:25,gems:1}, big:{xp:60,gems:3}};
const BREAK_SEC = 50*60;   // segundos ACTIVOS (visible y con actividad), no tiempo de reloj

/* 3 fallos seguidos bajan 1; 4 aciertos a la primera seguidos suben 1. Contadores persistidos. */
function adaptRung(track, ok, firstTry){
  if(!state.rung || typeof state.rung!=='object') state.rung = {};
  if(!state.rungStreak || typeof state.rungStreak!=='object') state.rungStreak = {};
  let cur = +state.rung[track]; if(!(cur>=RUNG_MIN)) cur = 3;
  cur = Math.min(RUNG_MAX, cur);
  const st = state.rungStreak[track] = Object.assign({f:0,s:0}, state.rungStreak[track]);
  if(ok){ st.f = 0; st.s = firstTry ? st.s+1 : 0; }
  else { st.s = 0; st.f++; }
  if(st.f>=3){ cur = Math.max(RUNG_MIN, cur-1); st.f = 0; st.s = 0; }
  else if(st.s>=4){ cur = Math.min(RUNG_MAX, cur+1); st.f = 0; st.s = 0; }
  state.rung[track] = cur;
  save();
  return cur;
}

/* Un bonus de otro dia nunca se aplica (rollover lo reinicia al detectar el cambio de dia). */
function bonusMultiplier(){
  const b = state.bonus;
  return (b && b.open && (!b.date || b.date===todayStr())) ? 1.25 : 1;
}

function openBonusHour(){
  if(state.bonus.open) return;
  state.bonus.open = true; state.bonus.date = todayStr(); state.bonus.hidden = false;
  if(state.counts) state.counts.bonus = (state.counts.bonus||0)+1;
  save(); renderBonusBanner();
  toast('⏳ Hora extra: +25 % XP, si te apetece','info',3000);
}
function renderBonusBanner(){
  let el = $('#bonusBanner');
  const show = state.bonus && state.bonus.open && !state.bonus.hidden && (!state.bonus.date || state.bonus.date===todayStr());
  if(!show){ if(el) el.remove(); return; }
  if(!el){
    el = document.createElement('div'); el.id = 'bonusBanner'; el.className = 'bonus-banner';
    el.setAttribute('role','region'); el.setAttribute('aria-label','Hora extra');
    const host = $('#mapIslands'); if(!host || !host.parentNode) return;
    host.parentNode.insertBefore(el, host);
  }
  el.innerHTML =
    '<div class="bonus-txt"><strong>⏳ Hora extra: +25 % XP</strong>'+
    '<span class="tiny dim">Meta cumplida. Repasar da XP extra y cofres, solo si te apetece.</span></div>'+
    '<div class="bonus-actions"><button class="btn btn-primary btn-sm" id="bonusGo">Repasar</button>'+
    '<button class="btn btn-ghost btn-sm" id="bonusHide">Ahora no</button></div>';
  $('#bonusGo').onclick = ()=>{ const b=$('#btnQuick'); if(b) b.click(); };
  $('#bonusHide').onclick = ()=>{ state.bonus.hidden = true; save(); renderBonusBanner(); };
}

/* rollChest() se llama una vez por nodo completado.
   Devuelve null si no toca cofre (chestPity++) o si ya hubo 12 hoy.
   Si toca: 70 % small / 25 % medium / 5 % big; con chestPity>=3 sube a medium como minimo. */
function rollChest(){
  if(state.bonus.date && state.bonus.date!==todayStr()) rollover();
  if(!state.bonus.date) state.bonus.date = todayStr();
  if((state.bonus.chests||0) >= CHEST_MAX_DAY) return null;
  if(Math.random() >= CHEST_RATE){ state.chestPity = (state.chestPity||0)+1; save(); return null; }
  const r = Math.random();
  let kind = r<0.70 ? 'small' : r<0.95 ? 'medium' : 'big';
  if((state.chestPity||0)>=CHEST_PITY_AT && kind==='small') kind = 'medium';
  state.chestPity = 0;
  state.bonus.chests = (state.bonus.chests||0)+1;
  save();
  const t = CHEST_TABLE[kind];
  return {kind, xp:t.xp, gems:t.gems};
}
function awardChest(ch){
  if(!ch) return;
  const name = ch.kind==='big' ? 'grande' : ch.kind==='medium' ? 'mediano' : 'pequeño';
  if(state.counts) state.counts.chests = (state.counts.chests||0)+1;
  addXP(ch.xp); if(ch.gems) addGems(ch.gems);
  sfx('chest'); toast('🎁 Cofre '+name+': +'+ch.xp+' XP'+(ch.gems?' · +'+ch.gems+' 💎':''),'info',2500);
  sfx('ok');
}

/* Descanso: hoja propia (no toca el runner ni #overlay). */
let _breakEl = null, _breakFocus = null;
function closeBreak(){
  if(!_breakEl) return;
  _breakEl.remove(); _breakEl = null;
  if(_breakFocus && _breakFocus.focus){ try{ _breakFocus.focus(); }catch(e){} }
  _breakFocus = null;
}
function breakReminder(){
  const now = Date.now();
  if(_breakEl || document.hidden) return;
  if(!state.sessionStart) state.sessionStart = now;
  if(sessionActiveSec < BREAK_SEC) return;
  if(lastBreakActiveSec!=null && sessionActiveSec-lastBreakActiveSec < BREAK_SEC) return;
  if(window.hfGate){ const r = hfGate('break'); if(r==='wait') return; if(r==='soft'){ lastBreakActiveSec = sessionActiveSec; state.lastBreakAt = now; save(); return; } }   // Hiperfoco: nunca a mitad de reto ni modal
  lastBreakActiveSec = sessionActiveSec; state.lastBreakAt = now; save();
  _breakFocus = document.activeElement;
  const d = document.createElement('div');
  d.id = 'breakSheet'; d.className = 'overlay on break-sheet';
  d.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="breakTitle" style="max-width:420px">'+
    '<h3 id="breakTitle">🌿 Descansa 5 min</h3>'+
    '<p class="tiny dim" style="line-height:1.6">Llevas un buen rato. Estira las piernas, bebe agua, mira a lo lejos. Tu progreso ya está guardado.</p>'+
    '<div class="row-actions"><button class="btn btn-primary" id="breakGo">Seguir</button></div></div>';
  document.body.appendChild(d); _breakEl = d;
  $('#breakGo').onclick = closeBreak;
  d.addEventListener('click', e=>{ if(e.target===d) closeBreak(); });
  setTimeout(()=>{ const b=$('#breakGo'); if(b) try{ b.focus(); }catch(e){} },30);
}
/* Escape cierra el descanso sin cerrar el runner de debajo. */
window.addEventListener('keydown', e=>{
  if(e.key==='Escape' && _breakEl){ e.stopImmediatePropagation(); e.preventDefault(); closeBreak(); }
}, true);

let _engTimer = null, _engLast = 0;
function engagementTick(){
  const now = Date.now();
  /* Si el temporizador estuvo parado mucho (pagina suspendida), la sesion empieza de nuevo. */
  if(_engLast && now-_engLast > 10*60000) resetSession();
  _engLast = now;
  if(state.todayDate !== todayStr()){ rollover(); renderAll(); }
  breakReminder();
  if(typeof blocksTick==='function') blocksTick();
}
function startEngagement(){
  if(_engTimer) clearInterval(_engTimer);
  resetSession(); _engLast = Date.now();
  _engTimer = setInterval(engagementTick, 30000);
}
