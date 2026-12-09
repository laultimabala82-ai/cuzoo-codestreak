/* Arcade 2: Café Code, Fábrica de bits, Ritmo de código y Aventura de texto. Todo se teclea a mano.
   Usa el kit del Arcade (52-arcade.js): overlay de minijuegos, pausa, salir con confirmación, pantalla final amable,
   topes diarios compartidos de XP y de evidencia CQR (state.arcade). Los resultados los decide siempre el hilo principal:
   el Worker solo ejecuta el código del jugador y devuelve valores crudos (nunca se fía de un veredicto suyo). */
(function(){
const K = window.ARC_KIT;
const {mountTyper, arcEvidence, arcadeResults, arcState, setStat, setBar, tickLoop, stopLoop, clampN, reduced, rnd, pick, commonPrefix, diffMsg} = K;
const objOf = (o, k) => { if(!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; return o[k]; };
const intOf = (v, d, lo, hi) => { v = Math.floor(+v); if(!isFinite(v)) v = d; return clampN(v, lo == null ? 0 : lo, hi == null ? 1e9 : hi); };
const randName = p => p + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const starsTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const SYMS = '(){}[];"\'=<>,+';
const arcRec = id => { if(!state.log || typeof state.log !== 'object') state.log = {}; if(!state.log.mini || typeof state.log.mini !== 'object') state.log.mini = {}; return state.log.mini[id] || {}; };
function againInPlace(g, fn){ g.over = false; g.userPause = false; g.quitAsk = false; const b = g.o.querySelector('#mgPause'); if(b){ b.setAttribute('aria-pressed','false'); b.textContent = '⏸'; b.setAttribute('aria-label','Pausa'); } stopLoop(g); fn(g); }
function setSyms(typer){ typer.symbols([SYMS]); }

/* =====================================================================
   1. CAFÉ CODE
   ===================================================================== */
const DAY_MS = 90000;
function cafeState(){
  const a = arcState(), c = objOf(a, 'cafe');
  c.day = intOf(c.day, 1, 1, 999); c.coins = intOf(c.coins, 0, 0, 1e7);
  objOf(c, 'ups'); objOf(c, 'recipes'); objOf(c, 'stars');
  CAFE_UPS.forEach(u => { c.ups[u.id] = intOf(c.ups[u.id], 0, 0, u.costs.length); });
  Object.keys(c.recipes).forEach(k => { if(!CAFE_RECIPES[k]) delete c.recipes[k]; else c.recipes[k] = 1; });
  return c;
}
function cafeSceneHTML(c){
  const u = c.ups, tables = 2 + u.mesas, plants = u.deco, lights = u.deco >= 2;
  const toldo = u.toldo ? '<div class="cf-toldo cf-toldo'+u.toldo+'" aria-hidden="true"></div>' : '';
  const sign = u.cartel ? '<span class="cf-sign">☕ CAFÉ CODE</span>' : '<span class="cf-sign cf-sign0">Café Code</span>';
  return '<div class="cf-scene" id="cfScene" role="img" aria-label="Tu café: '+tables+' mesas'+(plants ? ', plantas' : '')+(u.maquina ? ', cafetera pro' : '')+'">'+toldo+
    '<div class="cf-top">'+sign+(lights ? '<span class="cf-lights" aria-hidden="true">💡💡💡</span>' : '')+'</div>'+
    '<div class="cf-floor"><span class="cf-mach" aria-hidden="true">'+(u.maquina >= 2 ? '✨☕' : u.maquina === 1 ? '☕' : '🫖')+'</span>'+
    '<span class="cf-tables" aria-hidden="true">'+'🪑'.repeat(tables)+'</span><span class="cf-plants" aria-hidden="true">'+'🪴'.repeat(plants)+'</span></div></div>';
}
const WHO = ['🧑‍🦰','👵','🧔','👧','🧑‍🎤','🐻','🦊','🐸','👨‍🍳','🧑‍🚀','🐼','🦉'];
const orderCode = o => o.show || o.ref;
async function cafeEvaluate(order, typed, recipes){
  const code = String(typed).trim();
  if(code.length > 120) return {pass:false, msg:'Es un poco largo para un pedido: ¿puedes hacerlo más corto?'};
  const syn = cafeSyntaxOK(order, code);
  if(syn) return {pass:false, msg:'Hay un error al escribirlo: '+syn+'. Revisa paréntesis y comillas.'};
  if(order.must && !order.must.test(code)) return {pass:false, msg:'Casi: '+(order.tip || 'revisa cómo se pide.')};
  const names = {acts:randName('__a'), brain:randName('__c')};
  const spec = cafeBuild(order, code, Object.keys(recipes), names);
  let r;
  try{ r = await runJS(spec.code, {tests:spec.tests, prelude:spec.prelude, timeoutMs:1500}); }
  catch(e){ return {pass:false, msg:'No se pudo probar tu código. Inténtalo otra vez.'}; }
  if(r.timedOut) return {pass:false, msg:'Tu código tardó demasiado: ¿un bucle que no termina? Revisa la condición.'};
  if(!r.ok) return {pass:false, msg:'Tu código tiene un problema: '+String(r.error || 'error')+'.'};
  const bad = r.results.findIndex(x => !x.pass);
  if(bad < 0 && r.results.length === spec.tests.length) return {pass:true};
  const x = r.results[bad < 0 ? 0 : bad], sc = order.scen && order.scen[bad], tc = order.tests && order.tests[bad];
  const fmt = v => typeof v === 'string' ? '«'+v+'»' : JSON.stringify(v);
  const got = typeof x.got === 'string' && /^Error:/.test(x.got) ? x.got : fmt(x.got);
  const where = sc && sc.pre ? 'Con '+sc.pre.replace(/;/g, ', ').replace(/, $/, '')+' ' : (tc ? 'Con '+tc.call+' ' : 'Probando ');
  return {pass:false, msg:where+'esperaba '+fmt(x.want)+' y salió '+got+'.'};
}
function runCafe(g){
  const c = cafeState();
  const R = g.r = {day:c.day, t:0, orders:[], nextAt:1200, served:0, angry:0, coins:0, sel:null, used:{}, busy:false, nid:0, rf:0, practiced:[], missed:[],
    recipes:Object.assign({}, c.recipes), statMs:0, whyMs:0, tickets:'', msgMs:0};
  g.body.innerHTML = '<div class="arc-stage cf-stage">'+cafeSceneHTML(c)+'<div class="cf-tickets" id="cfTickets" role="list" aria-label="Clientes esperando"></div></div>'+
    '<details class="arc-api cf-api"'+(R.day <= 2 ? ' open' : '')+'><summary>📖 Tu cocina</summary><p class="tiny">'+CAFE_API.map(a=>'<code>'+esc(a[0])+'</code>').join(' ')+'</p>'+
    '<p class="tiny dim">'+CAFE_API.map(a=>'<b>'+esc(a[0].split('(')[0])+'</b>: '+esc(a[1])).join(' · ')+'</p><div id="cfRecipes" class="tiny"></div></details>'+
    '<div class="arc-why" id="arcWhy" role="status" aria-live="polite"></div><div class="arc-msg" id="arcMsg" role="status" aria-live="polite"></div>';
  const tk = g.body.querySelector('#cfTickets'), whyEl = g.body.querySelector('#arcWhy'), msg = g.body.querySelector('#arcMsg'), recEl = g.body.querySelector('#cfRecipes');
  const typer = mountTyper(g, g.body, {label:'Escribe el código del pedido', placeholder:'Escribe el código y pulsa Enter', maxlength:110, onSubmit:submit, onInput:()=>{ msg.textContent = ''; }});
  setSyms(typer);
  const say = (t, ok) => { msg.textContent = t; msg.classList.toggle('cf-good', !!ok); };
  const recipesHTML = () => { const k = Object.keys(R.recipes); recEl.innerHTML = k.length ? '📘 Tus recetas: '+k.map(n=>'<code>'+esc(CAFE_RECIPES[n].sig)+'</code> '+esc(CAFE_RECIPES[n].what)).join(' · ') : ''; };
  recipesHTML();
  const timeLeft = () => Math.max(0, Math.ceil((DAY_MS - R.t)/1000));
  const status = () => setStat(g, 'Día '+R.day+' · ⏱ '+timeLeft()+' s · 💰 '+R.coins+' · ✅ '+R.served);
  const selOrder = () => R.orders.find(o => o.id === R.sel) || R.orders[0] || null;
  function drawTickets(){
    const s = selOrder();
    tk.innerHTML = R.orders.length ? R.orders.map(o => '<div class="cf-tk'+(s === o ? ' cf-sel' : '')+(o.def.rush ? ' cf-rush' : '')+'" role="listitem" data-id="'+o.id+'" tabindex="0">'+
      '<span class="cf-who" aria-hidden="true">'+o.who+'</span><span class="cf-say">'+esc(o.def.say)+(s === o && o.def.tip && o.def.tier >= 2 ? '<span class="cf-tip">💡 '+esc(o.def.tip)+'</span>' : '')+'</span>'+
      '<span class="cf-pat" aria-hidden="true"><i style="width:'+Math.round(o.left/o.total*100)+'%"></i></span></div>').join('') : '<p class="cf-empty dim">Esperando clientes… ☕</p>';
    R.tickets = R.orders.map(o=>o.id+(s===o?'*':'')).join(',');
  }
  tk.addEventListener('click', e => { const t = e.target.closest('.cf-tk'); if(!t) return; R.sel = +t.dataset.id; sfx('click'); drawTickets(); typer.focus(); });
  tk.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ const t = e.target.closest('.cf-tk'); if(t){ e.preventDefault(); R.sel = +t.dataset.id; drawTickets(); typer.focus(); } } });
  function arrive(){
    const def = cafePick(R.day, R.recipes, R.used, Math.random);
    R.used[def.id] = 1;
    const total = Math.round((CAFE_PATIENCE[def.tier] || 30000) * (def.rush ? 0.55 : 1));
    const o = {id:++R.nid, def, who:pick(WHO), left:total, total, wrong:''};
    R.orders.push(o);
    if(R.sel == null) R.sel = o.id;
    sfx('pop'); drawTickets();
  }
  function drop(o){ R.orders = R.orders.filter(x => x !== o); if(R.sel === o.id) R.sel = R.orders[0] ? R.orders[0].id : null; }
  function serve(o, typed){
    drop(o);
    const d = o.def, base = 4 + 3*d.tier + (d.rush ? 2 : 0);
    const usedRecipe = d.kind === 'run' && Object.keys(R.recipes).some(n => typed.indexOf(n+'(') >= 0) && d.mode !== 'fn';
    const gain = base + Math.round(base * 0.5 * Math.max(0, o.left)/o.total) + (usedRecipe ? 3 : 0);
    R.coins += gain; R.served++;
    arcEvidence(g, d.concept, d.tier);
    let note = '';
    if(d.define){ R.recipes[d.define] = 1; cafeState().recipes[d.define] = 1; recipesHTML(); note = ' 📘 ¡Receta guardada! Ya puedes llamar a '+CAFE_RECIPES[d.define].sig+'.'; }
    if(usedRecipe) note += ' ⚡ ¡Receta usada! +3';
    R.practiced.push({code:orderCode(d), typed:o.wrong, why:d.why, tier:d.tier});
    whyEl.innerHTML = '<b>Qué hace</b> <code>'+esc(orderCode(d))+'</code> → '+esc(d.why); R.whyMs = 9000;
    typer.clear(); typer.focus();
    say('✅ ¡Servido! +'+gain+' 💰.'+note, true); sfx('ok');
    drawTickets(); status();
  }
  function wrong(o, typed, why){
    o.wrong = String(typed).trim().slice(0, 60); sfx('bad');
    say(why || '✗ Casi. ¡Prueba otra vez, sin prisa!');
    if(!R.missed.some(m => m.code === orderCode(o.def))) R.missed.push({code:orderCode(o.def), typed:o.wrong, why:o.def.why});
  }
  async function submit(v){
    const typed = String(v).trim();
    if(!typed || R.busy || R.orders.length === 0){ if(!R.orders.length && typed) say('Aún no ha llegado ningún cliente: ¡respira! ☕'); return; }
    const o = selOrder();
    if(o.def.kind === 'call'){
      if(cafeSameCall(typed, o.def)){ serve(o, typed); return; }
      const other = R.orders.find(x => x !== o && x.def.kind === 'call' && cafeSameCall(typed, x.def));
      if(other){ serve(other, typed); return; }
      const near = diffMsg(typed, o.def.show);
      wrong(o, typed, '✗ '+near+' · Pedido: '+o.def.say.replace(/^\S+\s/, ''));
      return;
    }
    R.busy = true; say('⏳ Probando tu código…');
    const res = await cafeEvaluate(o.def, typed, R.recipes);
    if(g.dead || g.r !== R || g.over) return;
    R.busy = false;
    if(!R.orders.includes(o)){ typer.clear(); say('Ese cliente ya se fue. ¡Va el siguiente!'); return; }
    if(res.pass) serve(o, typed); else wrong(o, typed, '✗ '+res.msg);
  }
  function finishDay(){
    if(g.over) return;
    const stars = cafeStars(R.served, R.angry), cs = cafeState();
    const first = R.day === cs.day;
    cs.coins += R.coins;
    let advanced = false;
    if(stars >= 1 && first){ cs.day = R.day + 1; advanced = true; }
    cs.stars[R.day] = Math.max(+cs.stars[R.day] || 0, stars);
    const xp = Math.min(40, R.served*3 + stars*4), gems = stars >= 3 ? 1 : 0;
    const seen = {}, rows = R.missed.slice();
    R.practiced.slice().reverse().forEach(p => { if(rows.length < 6 && !seen[p.code] && !rows.some(m => m.code === p.code)){ seen[p.code] = 1; rows.push({code:p.code, why:p.why, typed:''}); } });
    const nextDay = advanced ? R.day + 1 : R.day;
    const newRecipes = Object.keys(cs.recipes).length;
    arcadeResults(g, {win:stars >= 2, score:R.coins, xp, gems,
      title: stars >= 1 ? '¡Día '+R.day+' completado! +%XP% XP' : 'Día '+R.day+': ¡buen intento! +%XP% XP',
      big: starsTxt(stars)+' '+R.served+(R.served === 1 ? ' cliente' : ' clientes'),
      detail: '+'+R.coins+' 💰 ('+cs.coins+' en total)'+(R.angry ? ' · '+R.angry+' se fueron sin su pedido, ¡no pasa nada!' : '')+(stars === 0 ? ' · Sirve 3 pedidos para conseguir ⭐.' : ''),
      learned:rows, okText:'¡Todos los pedidos salieron a la primera!',
      againLabel: advanced ? 'Día '+nextDay+' →' : 'Repetir el día '+R.day,
      again: ()=>againInPlace(g, runCafe),
      extra:{label:'🛍️ Mejorar mi café', fn:()=>cafeShop(g)},
      rec:{served:v=>(v||0)+R.served, best3:v=>(v||0)+(stars >= 3 ? 1 : 0), days:v=>Math.max(v||0, advanced ? R.day : (v||0)), recipes:()=>newRecipes}});
  }
  tickLoop(g, dt => {
    R.t += dt;
    if(R.whyMs > 0){ R.whyMs -= dt; if(R.whyMs <= 0) whyEl.innerHTML = ''; }
    if(R.t >= R.nextAt){
      if(R.orders.length < 3){ arrive(); R.nextAt = R.t + clampN(9000 - R.day*350, 6500, 9000) + rnd(2500); }
      else R.nextAt = R.t + 1500;
    }
    let changed = false;
    R.orders.slice().forEach(o => {
      o.left -= dt;
      if(o.left <= 0){
        R.angry++; drop(o); changed = true; sfx('bad');
        if(!R.missed.some(m => m.code === orderCode(o.def))) R.missed.push({code:orderCode(o.def), typed:o.wrong, why:o.def.why});
        say('😞 Un cliente se fue. ¡Sin problema, el siguiente!');
      }
    });
    if(changed) drawTickets();
    else if(!reduced() || (++R.rf % 5 === 0)){
      const bars = tk.querySelectorAll('.cf-pat i');
      R.orders.forEach((o, i) => { if(bars[i]) bars[i].style.width = Math.max(0, Math.round(o.left/o.total*100))+'%'; });
    }
    R.statMs -= dt; if(R.statMs <= 0){ R.statMs = 500; status(); }
    setBar(g, R.t/DAY_MS);
    if(R.t >= DAY_MS) finishDay();
  });
  drawTickets(); status(); typer.focus();
}
function cafeShop(g){
  const c = cafeState();
  const draw = () => {
    setStat(g, '💰 '+c.coins); setBar(g, 0);
    g.body.innerHTML = '<div class="cf-shop" id="cfShop"><h3>🛍️ Mejorar mi café</h3><p class="dim">Tus monedas son tuyas: solo cambian cómo se ve tu café. No hay prisa.</p>'+cafeSceneHTML(c)+
      '<div class="cf-ups">'+CAFE_UPS.map(u => {
        const lv = c.ups[u.id], max = u.costs.length, cost = u.costs[lv];
        return '<div class="cf-up"><span class="cf-upic" aria-hidden="true">'+u.emoji+'</span><span class="cf-upbody"><b>'+esc(u.name)+'</b> <span class="dim">nivel '+lv+'/'+max+'</span><br><span class="tiny dim">'+esc(u.desc)+'</span></span>'+
          (lv >= max ? '<span class="pill ok">Completo</span>' : '<button type="button" class="btn btn-sm cf-buy" data-up="'+u.id+'"'+(c.coins < cost ? ' disabled' : '')+'>'+cost+' 💰</button>')+'</div>';
      }).join('')+'</div><div class="row mg-actions"><button type="button" class="btn btn-primary" id="cfPlay">▶ Jugar el día '+c.day+'</button><button type="button" class="btn" id="mgBack2">Volver</button></div></div>';
    g.body.querySelectorAll('.cf-buy').forEach(b => b.onclick = () => {
      const u = CAFE_UPS.find(x => x.id === b.dataset.up), lv = c.ups[u.id], cost = u.costs[lv];
      if(cost == null || c.coins < cost) return;
      c.coins -= cost; c.ups[u.id] = lv + 1; sfx('big'); save(); draw();
      const nb = g.body.querySelector('.cf-buy:not([disabled])') || g.body.querySelector('#cfPlay'); if(nb) nb.focus();
    });
    g.body.querySelector('#cfPlay').onclick = () => againInPlace(g, runCafe);
    g.body.querySelector('#mgBack2').onclick = () => window.closeMiniGame();
  };
  draw();
  const p = g.body.querySelector('#cfPlay'); if(p) p.focus();
}
K.register('cafe', {icon:'☕', name:'Café Code', desc:'Atiende a los clientes: teclea la orden de cada pedido, define recetas y automatiza con bucles.', ready:()=>CAFE_ORDERS.length>=30, run:runCafe,
  bestText:()=>{ const d = cafeState().day; return d > 1 ? '☕ Día '+d : ''; }});

/* ---------- Insignias del Arcade 2 ---------- */
(function(){
  const rec = (s, k) => (s.log && s.log.mini && s.log.mini[k]) || {};
  [
   ['cafe25','☕','Barista aprendiz','Sirve 25 pedidos en Café Code.',s=>(rec(s,'cafe').served||0)>=25],
   ['cafe3','🌟','Café de tres estrellas','Cierra un día de Café Code con ⭐⭐⭐.',s=>(rec(s,'cafe').best3||0)>=1],
   ['caferec','📘','Chef de recetas','Guarda 3 recetas (funciones tuyas) en Café Code.',s=>(rec(s,'cafe').recipes||0)>=3]
  ].forEach(a=>BADGES.push({id:a[0],emoji:a[1],icon:a[1],name:a[2],desc:a[3],check:a[4]}));
})();
})();
