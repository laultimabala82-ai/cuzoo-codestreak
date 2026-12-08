/* Jefes de isla: mezcla actividades por ronda dentro de un beat 'boss'.
   Cada ronda ejecuta ACTIVITIES[ref] con un ctx hijo; el boss intercepta su done().
   Solo actividades registradas (BEAT_TYPES); 'q'/'block' levantan su propio shell
   de runner y no se pueden anidar, asi que se omiten (con aviso). */
(function(){
const MAX_HEARTS = 3;
const reduced = () => { try { if(state.settings && state.settings.motion) return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
const NOT_NESTABLE = {q:1, block:1, boss:1};

registerBeat('boss', (beat, ctx) => {
  const root = ctx.body;
  const maxHp = Math.max(1, +beat.hp || 1);
  let hp = maxHp, hearts = MAX_HEARTS, ri = 0, over = false, finished = false;
  const rounds = Array.isArray(beat.rounds) ? beat.rounds : [];

  root.innerHTML =
    '<div class="boss">' +
      '<div class="boss-head">' +
        '<div class="boss-name">👹 '+esc(beat.name||'Jefe')+'</div>' +
        '<div class="boss-hpbar" id="bossHp" role="progressbar" aria-label="Vida del jefe" aria-valuemin="0"></div>' +
        '<div class="boss-hearts" id="bossHearts" aria-live="polite"></div>' +
      '</div>' +
      '<div class="boss-round dim" id="bossRound"></div>' +
      '<div class="boss-fx" id="bossFx" aria-live="polite"></div>' +
      '<div class="boss-arena" id="bossArena"></div>' +
    '</div>';
  const hpBar = root.querySelector('#bossHp');
  const heartsEl = root.querySelector('#bossHearts');
  const roundEl = root.querySelector('#bossRound');
  const fxEl = root.querySelector('#bossFx');
  const arena = root.querySelector('#bossArena');
  hpBar.innerHTML = '<i></i>';
  const fill = hpBar.firstChild;

  function paint(){
    const pct = Math.round(hp / maxHp * 10000) / 100;
    fill.style.width = pct + '%';
    hpBar.setAttribute('aria-valuemax', String(maxHp));
    hpBar.setAttribute('aria-valuenow', String(hp));
    hpBar.setAttribute('aria-valuetext', hp + ' de ' + maxHp);
    hpBar.dataset.hp = String(hp);
    heartsEl.dataset.hearts = String(hearts);
    heartsEl.setAttribute('aria-label', 'Corazones: ' + hearts + ' de ' + MAX_HEARTS);
    let h = '';
    for(let i=0;i<MAX_HEARTS;i++) h += '<span class="boss-heart'+(i<hearts?'':' lost')+'">'+(i<hearts?'❤️':'🖤')+'</span>';
    heartsEl.innerHTML = h;
  }
  function flash(cls, msg){
    fxEl.textContent = msg;
    if(reduced()) return;
    hpBar.classList.remove('boss-hit'); heartsEl.classList.remove('boss-hurt');
    void hpBar.offsetWidth;
    (cls==='hit' ? hpBar : heartsEl).classList.add(cls==='hit' ? 'boss-hit' : 'boss-hurt');
  }
  function validRound(r){
    if(!r || !r.ref) return false;
    const a = ACTIVITIES[r.ref];
    if(!a){ console.warn('boss: actividad no encontrada: '+r.ref); return false; }
    if(NOT_NESTABLE[a.type] || !BEAT_TYPES[a.type]){ console.warn('boss: actividad no anidable: '+r.ref+' ('+a.type+')'); return false; }
    return true;
  }
  function nextRound(){
    if(over) return;
    if(hp <= 0 || hearts <= 0) return end();
    while(ri < rounds.length && !validRound(rounds[ri])) ri++;
    if(ri >= rounds.length) return end();
    const round = rounds[ri], act = ACTIVITIES[round.ref];
    const dmg = Math.max(0, +round.dmg || 0);
    const n = ri + 1;
    roundEl.textContent = 'Ronda ' + n + ' de ' + rounds.length;
    arena.innerHTML = '';
    const body = document.createElement('div');
    body.className = 'boss-act';
    arena.appendChild(body);
    let answered = false;
    const child = {body, done:(r)=>{
      if(answered || over) return; answered = true;
      const ok = !!(r && r.ok);
      cqrFromBeat(act, ok, false);
      if(ok){ hp = Math.max(0, hp - dmg); flash('hit', '¡Golpe! -' + dmg + ' de vida al jefe'); }
      else { hearts = Math.max(0, hearts - 1); flash('hurt', 'Fallaste: pierdes un corazón'); }
      ri++; paint(); nextRound();
    }};
    try { BEAT_TYPES[act.type](Object.assign({}, act), child); }
    catch(e){ console.warn('boss: error en '+round.ref, e); if(!answered){ answered = true; ri++; nextRound(); } }
  }
  function end(){
    over = true;
    const won = hp <= 0;
    roundEl.textContent = '';
    arena.innerHTML =
      '<div class="boss-end '+(won?'win':'lose')+'" id="bossEnd" tabindex="-1">' +
        '<div class="boss-big">'+(won?'🏆 ¡Jefe derrotado!':'💪 El jefe resiste… por ahora')+'</div>' +
        '<p>'+esc(beat.story||'')+'</p>' +
        (won ? '' : '<p class="dim">No pasa nada: tu XP y tu progreso siguen intactos. Puedes volver a intentarlo cuando quieras.</p>') +
        '<button class="btn btn-primary btn-block" id="bossContinue">Continuar</button>' +
      '</div>';
    const box = arena.querySelector('#bossEnd'); if(box) box.focus();
    arena.querySelector('#bossContinue').onclick = () => {
      if(finished) return; finished = true;
      ctx.done({ok: hp <= 0, firstTry: hearts === MAX_HEARTS});
    };
  }
  paint();
  nextRound();
});
})();
