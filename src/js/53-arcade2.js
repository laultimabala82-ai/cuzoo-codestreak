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

/* =====================================================================
   2. FÁBRICA DE BITS
   ===================================================================== */
function fabState(){
  const a = arcState(), f = objOf(a, 'fab');
  objOf(f, 'done'); Object.keys(f.done).forEach(k => { f.done[k] = intOf(f.done[k], 1, 1, 3); });
  const fr = objOf(f, 'free');
  fr.bits = Math.max(0, +fr.bits || 0); fr.total = Math.max(0, +fr.total || 0); fr.best = Math.max(0, +fr.best || 0); fr.savedAt = Math.max(0, +fr.savedAt || 0);
  objOf(fr, 'o'); FAB_IDS.forEach(k => { fr.o[k] = intOf(fr.o[k], 0, 0, 999); });
  return f;
}
const fabCodes = {};
const FAB_FREE_CAP_S = 300, FAB_FREE_RATE = 0.5;
const fabNum = n => n >= 1e6 ? (n/1e6).toFixed(1)+' M' : n >= 1e4 ? Math.floor(n/1000)+' k' : String(Math.floor(n));
const FAB_CONSTRUCTS = [
  [/\bfor\s*\(\s*(const|let)\s+\w+\s+of\b/, 'for (const x of lista)', 'for...of recorre una lista elemento por elemento.'],
  [/\bfor\s*\(\s*(const|let)\s+\w+\s+in\b/, 'for (const k in objeto)', 'for...in recorre los nombres de un objeto.'],
  [/\bfor\s*\(/, 'for (let i=0; i<n; i++)', 'for repite una orden un número de veces.'],
  [/\bwhile\s*\(/, 'while (condición)', 'while repite mientras la condición sea verdadera.'],
  [/\bif\s*\(/, 'if (condición)', 'if ejecuta una orden solo si se cumple la condición.'],
  [/\bfunction\b|=>/, 'function nombre() { }', 'Una función guarda órdenes bajo un nombre para reutilizarlas.'],
  [/\[[^\]]*\]/, '["robot", "granja"]', 'Una lista guarda varios valores entre corchetes.'],
  [/\{[^}]*:[^}]*\}/, '{ robot: 5 }', 'Un objeto guarda datos con nombre.']
];
function fabLearned(code, goal){
  const rows = [], seen = {};
  if(goal) rows.push({code:goal.solutionCode.split('\n')[0].slice(0, 60), why:goal.learn});
  FAB_CONSTRUCTS.forEach(c => { if(rows.length < 5 && c[0].test(code) && !seen[c[1]]){ seen[c[1]] = 1; rows.push({code:c[1], why:c[2]}); } });
  return rows;
}
/* El Worker solo devuelve la lista de acciones (texto compacto). Los bits, el tiempo y la meta los calcula el hilo principal. */
async function fabSimulate(start, H, code){
  const out = {ok:false, error:null, runtimeError:null, acts:null};
  code = String(code == null ? '' : code);
  if(code.length > 4000){ out.error = 'Tu programa es demasiado largo.'; return out; }
  try{ new Function(code); }catch(e){ out.error = 'Error de sintaxis: '+String((e && e.message) || e)+'. Revisa paréntesis, llaves y comillas.'; return out; }
  const getter = randName('__f'), brain = randName('__c');
  let r;
  try{ r = await runJS(fabWrap(code, brain), {tests:[{name:'f', call:getter+'()', want:null}], timeoutMs:1500, prelude:fabPrelude(start, getter, brain, H)}); }
  catch(e){ out.error = String((e && e.message) || e); return out; }
  if(r.timedOut){ out.error = 'Tu código tardó demasiado: ¿un bucle que no hace nada? Dentro de un while(true) pon producir() o comprar().'; return out; }
  if(!r.ok){ out.error = 'Error: '+String(r.error || 'desconocido'); return out; }
  const raw = r.results && r.results[0] && r.results[0].got;
  const acts = raw && typeof raw === 'object' ? fabDecode(raw.acts) : null;
  if(!acts){ out.error = 'No se pudo leer lo que hizo tu programa.'; return out; }
  out.runtimeError = typeof raw.err === 'string' && raw.err ? raw.err : null;
  out.acts = acts; out.ok = true;
  return out;
}
window.fabSimulate = fabSimulate;
function runFabrica(g){
  if(g.opts.goal){ const i = FAB_GOALS.findIndex(x => x.id === g.opts.goal); if(i >= 0){ fabScreen(g, i); return; } }
  fabList(g);
}
function fabReset(g){
  if(g.editor){ try{ g.editor.destroy(); }catch(e){} g.editor = null; }
  g.fa = null; g.onPause = null; g.over = false; stopLoop(g);
}
const fabUnlocked = i => i === 0 || !!fabState().done[FAB_GOALS[i-1].id];
function fabList(g){
  fabReset(g);
  const f = fabState(), n = Object.keys(f.done).length, total = FAB_GOALS.length;
  setStat(g, '⭐ '+FAB_GOALS.reduce((s, x) => s + (f.done[x.id] || 0), 0)+'/'+total*3); setBar(g, n/total);
  const freeOK = n >= 3;
  g.body.innerHTML = '<div class="arc-bats" id="fabList"><p class="dim arc-lead">Programa tu fábrica: cada reto tiene una meta. Completar uno abre el siguiente. ⭐⭐⭐ = igualar o mejorar a la solución de ejemplo.</p>'+
    FAB_GOALS.map((x, i) => { const ok = fabUnlocked(i), s = f.done[x.id] || 0;
      return '<button type="button" class="mission mg-card arc-bat'+(ok ? '' : ' mg-locked')+'" data-i="'+i+'" data-goal="'+x.id+'"'+(ok ? '' : ' disabled')+'><span class="m-ic">'+(i+1)+'</span><span class="m-body"><span class="m-title">'+esc(x.title)+'</span><span class="m-desc">'+esc(x.target+' bits · '+x.H+' s'+(x.maxLines ? ' · ≤ '+x.maxLines+' líneas' : ''))+'</span></span><span class="m-reward" aria-label="'+s+' estrellas">'+starsTxt(s)+'</span><span class="m-go">'+(ok ? '→' : '🔒')+'</span></button>'; }).join('')+
    '<button type="button" class="mission mg-card arc-bat'+(freeOK ? '' : ' mg-locked')+'" data-free="1"'+(freeOK ? '' : ' disabled')+'><span class="m-ic">♾️</span><span class="m-body"><span class="m-title">Fábrica libre</span><span class="m-desc">'+(freeOK ? 'Tu fábrica sigue produciendo mientras la app está abierta.' : 'Se abre al completar 3 retos.')+'</span></span><span class="m-go">'+(freeOK ? '→' : '🔒')+'</span></button></div>';
  g.body.querySelector('#fabList').onclick = e => { const b = e.target.closest('.arc-bat'); if(!b || b.disabled) return; sfx('click'); if(b.dataset.free) fabScreen(g, 'free'); else fabScreen(g, +b.dataset.i); };
}
function fabScreen(g, which){
  fabReset(g);
  const free = which === 'free', goal = free ? null : FAB_GOALS[which], F0 = fabState();
  let F, startSpec, H, hintN = 0, busy = false, resetAsk = false, ranScripts = 0, lastCode = '';
  if(free){
    const fr = F0.free; startSpec = {bits:fr.bits, o:fr.o}; H = 120;
    F = fabNew(startSpec); F.total = 0; F.t = 0;
    const now = Date.now(), el = fr.savedAt && now > fr.savedAt ? Math.min(FAB_FREE_CAP_S, (now - fr.savedAt)/1000) : 0;
    g.offline = 0;
    if(el >= 2){ const secs = Math.floor(el * FAB_FREE_RATE), before = F.bits; for(let k = secs; k > 0; k -= 60) F = stepFactory(F, ['w', Math.min(60, k)]).s; g.offline = Math.floor(F.bits - before); fr.total += g.offline; }
    F.t = 0; fr.savedAt = now;
  } else { startSpec = goal.start; H = goal.H; F = fabNew(startSpec); }
  const target = free ? null : goal.target;
  setStat(g, free ? '♾️ Fábrica libre' : 'Reto '+(which+1)+'/'+FAB_GOALS.length); setBar(g, 0);
  g.body.innerHTML = '<div class="fb-screen"><div class="arc-btop"><button type="button" class="btn btn-ghost btn-sm" id="fbBack">← Retos</button><b class="arc-btitle">'+(free ? '♾️ Fábrica libre' : (which+1)+'. '+esc(goal.title))+'</b></div>'+
    '<p class="arc-story">'+esc(free ? 'Escribe programas y mira cómo tu fábrica crece sola. Los robots siguen trabajando mientras la app esté abierta.' : goal.story)+'</p>'+
    (free ? '' : '<p class="fb-goal"><b>🎯 Meta:</b> producir <b>'+goal.target+' bits</b> en <b>'+goal.H+' s</b> de fábrica'+(goal.maxLines ? ' con <b>≤ '+goal.maxLines+' líneas</b>' : '')+'.</p>')+
    '<div class="arc-stage fb-stage"><div class="fb-view" role="group" aria-label="Estado de la fábrica"><div class="fb-bits"><span id="fbBits">0</span> <small>bits</small></div><div class="fb-rate" id="fbRate"></div><div class="fb-mach" id="fbMach"></div>'+
    (free ? '<div class="fb-time tiny dim" id="fbTime"></div>' : '<div class="fb-prog" aria-hidden="true"><i id="fbProg"></i></div><div class="fb-time tiny dim" id="fbTime"></div>')+'</div></div>'+
    '<div class="arc-log" id="fbLog" role="status" aria-live="polite">'+(g.offline ? '🌙 Mientras no estabas, la fábrica produjo '+g.offline+' bits (máx. 5 min al 50 %).' : 'Escribe un comando rápido o un programa y pulsa ▶ Ejecutar.')+'</div>'+
    '<div id="fbQuick"></div><div id="fbEd" class="arc-ed"></div>'+
    '<div class="row mg-actions arc-bactions"><button type="button" class="btn btn-primary" id="fbRun">▶ Ejecutar</button><button type="button" class="btn" id="fbHint">💡 Pista (0/3)</button><button type="button" class="btn" id="fbReset">↺ Reiniciar</button><button type="button" class="btn btn-ghost" id="fbSkip" hidden>⏭ Saltar</button>'+(free ? '<button type="button" class="btn" id="fbDone">✅ Terminar</button>' : '')+'</div>'+
    '<div id="fbErr" class="arc-err" role="alert" hidden></div><div id="fbHints" class="arc-hints" aria-live="polite"></div>'+
    '<details class="arc-api"'+(which === 0 || which === 1 ? ' open' : '')+'><summary>📖 Órdenes de tu fábrica</summary><p class="tiny">'+FAB_API.map(a => '<code>'+esc(a[0])+'</code>').join(' ')+'</p><p class="tiny dim">'+FAB_API.map(a => '<b>'+esc(a[0])+'</b>: '+esc(a[1])).join(' · ')+'</p></details></div>';
  const q = id => g.body.querySelector(id);
  const logEl = q('#fbLog'), errEl = q('#fbErr'), runBtn = q('#fbRun'), skipBtn = q('#fbSkip'), bitsEl = q('#fbBits'), rateEl = q('#fbRate'), machEl = q('#fbMach'), progEl = q('#fbProg'), timeEl = q('#fbTime');
  const typer = mountTyper(g, q('#fbQuick'), {label:'Comando rápido', placeholder:'producir()', maxlength:60, onSubmit:quick, onInput:()=>{}});
  typer.symbols(['()";']);
  const editor = mountEditor(q('#fbEd'), {lang:'js', minLines:6});
  g.editor = editor;
  editor.setValue(fabCodes[free ? 'free' : goal.id] != null ? fabCodes[free ? 'free' : goal.id] : '// Escribe tu programa aquí\n');
  const ta = g.body.querySelector('.ed-ta');
  if(ta) ta.addEventListener('paste', e => { e.preventDefault(); toast('Aquí se teclea a mano: ¡así se aprende!', 'info'); });
  const keep = () => { fabCodes[free ? 'free' : goal.id] = editor.getValue(); };
  q('#fbBack').onclick = () => { keep(); if(free) fabSave(); fabList(g); };
  g.onPause = on => { if(ta) ta.disabled = !!on; runBtn.disabled = !!on || busy; };
  function fabSave(){ if(!free) return; const fr = fabState().free; fr.bits = F.bits; fr.o = Object.assign({}, F.o); fr.savedAt = Date.now(); fr.best = Math.max(fr.best, fr.total); save(); }
  function draw(sn){
    sn = sn || {bits:F.bits, total:F.total, t:F.t, o:F.o};
    bitsEl.textContent = fabNum(sn.bits);
    rateEl.textContent = '+'+fabRate(sn)+' bits/s'+(free ? ' · '+fabNum((fabState().free.total || 0) + Math.floor(sn.total))+' producidos' : '');
    machEl.innerHTML = FAB_IDS.filter(k => sn.o[k] > 0).map(k => '<span class="fb-m" title="'+esc(FAB_ITEMS[k].name)+'"><span aria-hidden="true">'+FAB_ITEMS[k].emoji+'</span>×'+sn.o[k]+'</span>').join('') || '<span class="dim">Aún no hay máquinas</span>';
    if(progEl){ progEl.style.width = clampN(sn.total/target, 0, 1)*100+'%'; timeEl.textContent = '⏱ '+Math.min(H, sn.t).toFixed(0)+' / '+H+' s · producidos '+Math.floor(sn.total)+' / '+target; setBar(g, sn.total/target); }
    else timeEl.textContent = '';
  }
  draw();
  /* comandos rápidos: se interpretan en el hilo principal (sin eval) y usan la misma economía */
  function quick(v){
    if(busy || g.fa) return;
    const t = String(v).trim();
    let a = null, m;
    if(/^producir\(\s*\)\s*;?$/.test(t)) a = ['p'];
    else if((m = /^comprar\(\s*(["'])(robot|granja|mina|fabrica)\1\s*\)\s*;?$/.exec(t))) a = ['b', m[2]];
    if(!a){ errEl.hidden = false; errEl.textContent = 'El comando rápido solo entiende producir() y comprar("robot"). Para programas más largos usa el editor de abajo.'; sfx('bad'); return; }
    errEl.hidden = true;
    if(!free && F.t >= H){ logEl.textContent = 'Se acabó el tiempo de este intento. Pulsa ↺ Reiniciar.'; return; }
    const r = stepFactory(F, a); F = r.s; typer.clear(); sfx(r.ok ? 'click' : 'bad'); typer.focus();
    if(!r.ok) logEl.textContent = 'No te alcanzan los bits para '+a[1]+' (cuesta '+fabCost(a[1], F.o[a[1]])+').'; else logEl.textContent = a[0] === 'p' ? '+1 bit' : 'Compraste: '+FAB_ITEMS[a[1]].name;
    if(free) fabState().free.total += a[0] === 'p' ? 1 : 0;
    draw();
    if(!free && goal.manual && F.total >= target && F.t <= H) win('', {reached:F.t});
  }
  q('#fbHint').onclick = e => {
    if(free){ logEl.textContent = 'Idea: usa un while(true) que compre máquinas con if y produzca cuando no alcance.'; return; }
    if(hintN >= 3) return;
    sfx('click'); hintN++;
    q('#fbHints').innerHTML = goal.hints.slice(0, hintN).map((h, i) => '<p class="arc-hint"><b>Pista '+(i+1)+':</b> '+esc(h)+'</p>').join('');
    e.currentTarget.textContent = '💡 Pista ('+hintN+'/3)';
    if(hintN >= 3) e.currentTarget.disabled = true;
  };
  q('#fbReset').onclick = () => {
    if(busy || g.fa) return;
    if(free){ if(!resetAsk){ resetAsk = true; logEl.textContent = '¿Seguro? Se borrarán tus máquinas. Pulsa ↺ otra vez para confirmar.'; return; } const fr = fabState().free; fr.bits = 0; fr.o = {}; fr.total = 0; fr.savedAt = Date.now(); F = fabNew({}); resetAsk = false; save(); }
    else F = fabNew(startSpec);
    errEl.hidden = true; logEl.textContent = 'Fábrica reiniciada.'; draw(); sfx('click');
  };
  const doneBtn = q('#fbDone');
  if(doneBtn) doneBtn.onclick = () => {
    fabSave(); const fr = fabState().free;
    arcadeResults(g, {win:ranScripts > 0, score:Math.floor(fr.total), best:Math.floor(fr.best), xp:Math.min(12, ranScripts*3), gems:0,
      title:'¡Buena fábrica! +%XP% XP', big:fabNum(fr.total)+' bits producidos', detail:ranScripts+' programas ejecutados en esta visita. Tu fábrica queda guardada.',
      learned:fabLearned(lastCode, null), okText:'Ejecuta un programa para ver aquí lo que practicaste.',
      again:() => fabScreen(g, 'free'), againLabel:'Volver a la fábrica', extra:{label:'Retos', fn:() => fabList(g)},
      rec:{free:v => (v||0)+1}});
  };
  /* animación del resultado */
  function animate(rp, onEnd){
    const hist = rp.hist, fast = reduced();
    const steps = fast ? 6 : 40, per = Math.max(1, Math.ceil(hist.length/steps));
    g.fa = {i:0, per:per, ms:0, every:fast ? 250 : 60, hist:hist, onEnd:onEnd};
    skipBtn.hidden = false; runBtn.disabled = true;
    skipBtn.onclick = () => finishAnim();
  }
  function finishAnim(){
    const fa = g.fa; if(!fa) return;
    g.fa = null; skipBtn.hidden = true; runBtn.disabled = false;
    fa.onEnd();
  }
  function win(code, rp){
    const j = fabJudge(goal, code, Object.assign({reached:rp.reached}, rp));
    finishGoal(code, j, rp);
  }
  function finishGoal(code, j, rp){
    const r = fabState(), prev = r.done[goal.id] || 0, stars = j.stars;
    let xp = 0, gems = 0;
    if(stars > prev){ xp = (prev === 0 ? 25 : 0) + 5*(stars - Math.max(prev, 1)) + (prev === 0 ? 0 : 0); if(stars === 3 && prev < 3) gems = 1; r.done[goal.id] = stars; if(prev === 0) arcEvidence(g, goal.concept, 2 + (which > 7 ? 1 : 0)); }
    const total = Object.keys(r.done).length;
    keep();
    const hasNext = which + 1 < FAB_GOALS.length;
    arcadeResults(g, {win:true, score:stars*100 + Math.max(0, Math.round(H - rp.reached)), best:FAB_GOALS.reduce((s, x) => s + (r.done[x.id] || 0), 0),
      title:stars >= 3 ? '¡Fábrica perfecta! +%XP% XP' : '¡Meta cumplida! +%XP% XP', big:starsTxt(stars)+' '+stars+(stars === 1 ? ' estrella' : ' estrellas'),
      detail:'Llegaste a '+goal.target+' bits a los '+Math.ceil(rp.reached)+' s'+(code ? ' con '+j.lines+(j.lines === 1 ? ' línea' : ' líneas') : '')+(stars < 3 ? '. Con '+(goal.parLines != null && j.lines > goal.parLines ? 'menos líneas' : 'menos tiempo')+' conseguirás ⭐⭐⭐' : '')+(prev >= stars && prev ? ' · ya tenías '+prev+' ⭐: sin XP extra' : '')+'.',
      xp, gems, learned:fabLearned(code, goal), okText:'',
      againLabel:'Mejorar mis estrellas', again:() => fabScreen(g, which),
      extra:hasNext ? {label:'Siguiente reto →', fn:() => fabScreen(g, which+1)} : {label:'Todos los retos', fn:() => fabList(g)},
      rec:{done:() => total}});
  }
  runBtn.onclick = async () => {
    if(busy || g.fa || g.over) return;
    sfx('click'); errEl.hidden = true; errEl.textContent = '';
    const code = editor.getValue(); keep(); lastCode = code;
    busy = true; runBtn.disabled = true; logEl.textContent = 'Ejecutando tu programa…';
    const start = free ? {bits:F.bits, o:F.o} : startSpec;
    const sim = await fabSimulate(start, H, code);
    busy = false;
    if(g.dead || g.over || g.fa) return;
    runBtn.disabled = false;
    if(!sim.ok){ errEl.hidden = false; errEl.textContent = sim.error; logEl.textContent = 'Corrige el código y vuelve a pulsar Ejecutar.'; sfx('bad'); return; }
    if(sim.runtimeError){ errEl.hidden = false; errEl.textContent = 'Tu código dio un error: '+sim.runtimeError; }
    const rp = fabReplay(start, sim.acts, H, target);
    ranScripts++;
    animate(rp, () => {
      if(free){
        const fr = fabState().free;
        fr.total += rp.final.total; F = fabNew({bits:rp.final.bits, o:rp.final.o}); F.total = 0; F.t = 0; fabSave(); draw();
        logEl.textContent = '✅ Programa terminado: '+sim.acts.length+' acciones. La fábrica sigue trabajando.'; sfx('ok');
        return;
      }
      F = rp.final; draw();
      const j = fabJudge(goal, code, rp);
      if(j.win){ sfx('win'); finishGoal(code, j, rp); return; }
      sfx('bad');
      logEl.textContent = 'Casi: llegaste a '+Math.floor(rp.final.total)+' de '+goal.target+' bits.'+(rp.fails ? ' ('+rp.fails+' compras no alcanzaban los bits.)' : '');
      errEl.hidden = false; errEl.textContent = j.why.join(' ')+' Usa 💡 Pista si quieres.';
    });
  };
  let idle = 0, saveMs = 0;
  tickLoop(g, dt => {
    const fa = g.fa;
    if(fa){
      fa.ms += dt;
      if(fa.ms >= fa.every){
        fa.ms = 0; fa.i = Math.min(fa.hist.length - 1, fa.i + fa.per);
        draw(fa.hist[fa.i]);
        if(fa.i >= fa.hist.length - 1) finishAnim();
      }
      return;
    }
    if(free && !busy){
      idle += dt; saveMs += dt;
      if(idle >= 1000){ idle -= 1000; F = stepFactory(F, ['w', 1]).s; fabState().free.total += fabRate(F); F.t = 0; draw(); }
      if(saveMs >= 10000){ saveMs = 0; fabSave(); }
    }
  });
  if(ta) ta.focus();
}
K.register('fabrica', {icon:'🏭', name:'Fábrica de bits', desc:'Escribe programas que automatizan una fábrica: bucles, condiciones, funciones y listas. Con modo libre.', ready:()=>FAB_GOALS.length>=10, run:runFabrica,
  bestText:()=>{ const n = Object.keys(fabState().done).length; return n ? '🏭 '+n+'/'+FAB_GOALS.length : ''; }});

/* =====================================================================
   3. RITMO DE CÓDIGO
   ===================================================================== */
function ritState(){
  const a = arcState(), r = objOf(a, 'rit');
  objOf(r, 'stars'); Object.keys(r.stars).forEach(k => { r.stars[k] = intOf(r.stars[k], 0, 0, 3); });
  return r;
}
const RIT_FALL = 3200, RIT_HIT_Y = 0.8;
function runRitmo(g){
  if(g.opts.song){ const sg = RITMO_SONGS.find(x => x.id === g.opts.song); if(sg){ ritPlay(g, sg); return; } }
  ritList(g);
}
function ritList(g){
  stopLoop(g); g.over = false; g.onPause = null;
  const r = ritState(), done = RITMO_SONGS.filter(x => r.stars[x.id] > 0).length;
  setStat(g, '🎵 '+done+'/'+RITMO_SONGS.length+' canciones'); setBar(g, done/RITMO_SONGS.length);
  g.body.innerHTML = '<div class="arc-bats" id="ritList"><p class="dim arc-lead">Elige una canción de código. Teclea cada pieza y pulsa Enter justo cuando cruce la línea. Fallar solo rompe la racha.</p>'+
    RITMO_SONGS.map((sg, i) => { const st = r.stars[sg.id] || 0, n = ritmoTokens(sg).length;
      return '<button type="button" class="mission mg-card arc-bat" data-song="'+sg.id+'"><span class="m-ic">'+(i+1)+'</span><span class="m-body"><span class="m-title">'+esc(sg.title)+'</span><span class="m-desc">'+esc(sg.lang.toUpperCase()+' · '+sg.bpm+' bpm · '+n+' piezas')+'</span></span><span class="m-reward" aria-label="'+st+' estrellas">'+starsTxt(st)+'</span><span class="m-go">→</span></button>'; }).join('')+'</div>';
  g.body.querySelector('#ritList').onclick = e => { const b = e.target.closest('.arc-bat'); if(!b) return; sfx('click'); ritPlay(g, RITMO_SONGS.find(x => x.id === b.dataset.song)); };
}
function ritPlay(g, song){
  stopLoop(g); g.over = false;
  const toks = ritmoSchedule(song), beatMs = 60000/song.bpm, lastT = toks[toks.length-1].time;
  const R = g.r = {song:song, now:0, toks:toks, i:0, streak:0, best:0, score:0, perfect:0, good:0, miss:0, wrongN:0, beat:-1, shown:[], rf:0, missed:[], lineDone:[], whyMs:0, flashMs:0, hits:{}};
  g.body.innerHTML = '<div class="arc-stage rt-stage"><div class="arc-btop"><button type="button" class="btn btn-ghost btn-sm" id="rtBack">← Canciones</button><b class="arc-btitle">'+esc(song.title)+'</b><span class="pill">'+esc(song.lang.toUpperCase())+'</span></div>'+
    '<div class="rt-beat" id="rtBeat" role="img" aria-label="Metrónomo: cuatro tiempos"><i></i><i></i><i></i><i></i></div>'+
    '<div class="rt-track" id="rtTrack" role="img" aria-label="Pista: las piezas de código caen hacia la línea"><div class="rt-line" id="rtLine"></div><div class="rt-judge" id="rtJudge" role="status" aria-live="polite"></div></div></div>'+
    '<pre class="rt-code" id="rtCode" aria-label="Tu código hasta ahora"></pre>'+
    '<div class="arc-why" id="arcWhy" role="status" aria-live="polite"></div><div class="arc-msg" id="arcMsg" role="status" aria-live="polite"></div>';
  const q = id => g.body.querySelector(id);
  const track = q('#rtTrack'), judgeEl = q('#rtJudge'), codeEl = q('#rtCode'), whyEl = q('#arcWhy'), msg = q('#arcMsg'), beatEl = q('#rtBeat');
  q('#rtBack').onclick = () => { stopLoop(g); ritList(g); };
  const typer = mountTyper(g, g.body, {label:'Escribe la pieza de código', placeholder:'Escribe la pieza y pulsa Enter', maxlength:50, onSubmit:submit, onInput:onInput});
  setSyms(typer);
  let trackH = track.clientHeight || 200;
  toks.forEach(t => { const el = document.createElement('span'); el.className = 'rt-tok rt-lane'+(t.idx % 3)+' rt-hide'; el.textContent = t.text; track.appendChild(el); t.el = el; });
  const status = () => setStat(g, R.score+' pts · ×'+ritmoMult(R.streak)+(R.streak >= 2 ? ' · racha '+R.streak : ''));
  const target = () => R.toks[R.i] || null;
  const showJudge = (txt, cls) => { judgeEl.textContent = txt; judgeEl.className = 'rt-judge '+cls; R.flashMs = 700; };
  function place(t){
    const p = 1 - (t.time - R.now)/RIT_FALL;
    t.el.style.top = (Math.max(-0.1, p) * RIT_HIT_Y * trackH - 14)+'px';
  }
  function redraw(){
    codeEl.textContent = R.lineDone.slice(-5).join('\n');
  }
  function lineProgress(){
    const lines = {};
    R.toks.forEach(t => { (lines[t.line] = lines[t.line] || []).push(t); });
    const out = [];
    Object.keys(lines).forEach(k => {
      const arr = lines[k];
      if(arr.every(t => t.res)) out.push(arr.map(t => t.res === 'miss' ? '░'.repeat(Math.min(6, t.text.length)) : t.text).join(' '));
    });
    R.lineDone = out;
  }
  function resolve(t, kind){
    t.res = kind; R.i++;
    t.el.classList.add(kind === 'miss' ? 'rt-miss' : 'rt-hit'); t.dead = reduced() ? 80 : 300;
    if(t.lineEnd){
      lineProgress(); redraw();
      if(kind !== 'miss'){ whyEl.innerHTML = '<b>Qué hace</b> <code>'+esc(t.code)+'</code> → '+esc(t.why); R.whyMs = 6500; }
    }
    status();
  }
  function onInput(v){
    msg.textContent = '';
    const t = target(); if(!t) return;
    const typed = String(v).trim(), k = typed && t.text.indexOf(typed) === 0 ? typed.length : 0;
    t.el.innerHTML = k ? '<b class="arc-ok">'+esc(t.text.slice(0, k))+'</b>'+esc(t.text.slice(k)) : esc(t.text);
  }
  function miss(t){
    R.miss++; R.streak = 0; sfx('bad');
    R.missed.push({code:t.code, why:t.why, typed:''});
    showJudge('Fallo', 'rt-j-miss'); resolve(t, 'miss');
    const nt = target(); if(nt){ const v = typer.value().trim(); if(v && nt.text.indexOf(v) !== 0) typer.clear(); else onInput(v); }
    else typer.clear();
  }
  function submit(v){
    const t = target(); if(!t) return;
    const typed = String(v).trim();
    if(!typed) return;
    if(typed !== t.text){
      R.streak = 0; R.wrongN++; sfx('bad'); status();
      const k = commonPrefix(typed, t.text);
      msg.textContent = '✗ Casi: en el carácter '+(k+1)+' iba «'+(t.text.charAt(k) || '↵')+'». Pieza: '+t.text;
      return;
    }
    const kind = ritmoJudge(R.now - t.time);
    if(kind === 'early'){ msg.textContent = '⏳ Muy bien escrito, pero aún no es el compás: espera a que cruce la línea y pulsa Enter.'; return; }
    if(kind === 'late'){ return; }
    const pts = ritmoPoints(kind, R.streak);
    R.streak++; R.best = Math.max(R.best, R.streak); R.score += pts;
    if(kind === 'perfect') R.perfect++; else R.good++;
    arcEvidenceOnce();
    sfx(kind === 'perfect' ? 'ok' : 'pop');
    typer.clear(); typer.focus();
    showJudge(kind === 'perfect' ? '✨ ¡Perfecto! +'+pts : '👍 Bien +'+pts, kind === 'perfect' ? 'rt-j-perfect' : 'rt-j-good');
    resolve(t, kind);
  }
  let ev = false;
  function arcEvidenceOnce(){ if(!ev && R.perfect + R.good >= 8){ ev = true; arcEvidence(g, song.concept, 1); } }
  function finish(){
    if(g.over) return;
    const total = toks.length, gr = ritmoGrade(R.perfect, R.good, total), hits = R.perfect + R.good;
    const rs = ritState(), prev = rs.stars[song.id] || 0, first = !(song.id in rs.stars);
    if(gr.stars > prev || first) rs.stars[song.id] = Math.max(prev, gr.stars);
    const improved = gr.stars > prev || first;
    const xp = Math.min(40, (improved ? Math.floor(hits/2) + gr.stars*4 : Math.floor(hits/4)));
    const seen = {}, rows = R.missed.filter(m => !seen[m.code] && (seen[m.code] = 1));
    song.lines.forEach(ln => { if(rows.length < 5 && !seen[ln[0]]){ seen[ln[0]] = 1; rows.push({code:ln[0].trim(), why:ln[1], typed:''}); } });
    const nDone = RITMO_SONGS.filter(x => (ritState().stars[x.id] || 0) > 0).length;
    const idx = RITMO_SONGS.indexOf(song), next = RITMO_SONGS[idx+1];
    arcadeResults(g, {win:gr.stars >= 2, score:R.score, xp, gems:gr.grade === 'S' ? 1 : 0,
      title: gr.stars >= 2 ? '¡Qué ritmo! +%XP% XP' : '¡Buena canción! +%XP% XP',
      big: 'Nota '+gr.grade+' · '+Math.round(gr.acc*100)+' %',
      detail: R.perfect+' perfectas · '+R.good+' buenas · '+R.miss+(R.miss === 1 ? ' fallo' : ' fallos')+' · mejor racha ×'+R.best+(improved ? '' : ' · sin mejorar tu nota, XP reducido')+'.',
      learned:rows, okText:'', againLabel:'Otra vez', again:() => ritPlay(g, song),
      extra:next ? {label:'Siguiente canción →', fn:() => ritPlay(g, next)} : {label:'Todas las canciones', fn:() => ritList(g)},
      rec:{maxStreak:v => Math.max(v||0, R.best), songs:() => nDone, S:v => (v||0)+(gr.grade === 'S' ? 1 : 0)}});
  }
  g.onPause = () => {};
  tickLoop(g, dt => {
    R.now += dt;
    const b = Math.floor(R.now / beatMs);
    if(b !== R.beat){ R.beat = b; const k = ((b % 4) + 4) % 4; beatEl.querySelectorAll('i').forEach((el, n) => el.classList.toggle('on', n === k)); if(state.settings.sound && b >= 0) beep([k === 0 ? 880 : 620], .03); }
    if(R.flashMs > 0){ R.flashMs -= dt; if(R.flashMs <= 0){ judgeEl.textContent = ''; judgeEl.className = 'rt-judge'; } }
    if(R.whyMs > 0){ R.whyMs -= dt; if(R.whyMs <= 0) whyEl.innerHTML = ''; }
    // fallos: la pieza ya pasó la ventana
    let t;
    while((t = target()) && R.now - t.time > RITMO_GOOD_MS) miss(t);
    if(!(++R.rf % (reduced() ? 4 : 1))){
      trackH = track.clientHeight || trackH;
      toks.forEach(tk => {
        if(tk.dead != null){ tk.dead -= dt*(reduced() ? 4 : 1); if(tk.dead <= 0 && tk.el.parentNode){ tk.el.classList.add('rt-hide'); } return; }
        const vis = tk.time - R.now < RIT_FALL && R.now - tk.time < RITMO_GOOD_MS + 100;
        if(vis){ tk.el.classList.remove('rt-hide'); place(tk); } else if(!tk.el.classList.contains('rt-hide') && tk.res == null) tk.el.classList.add('rt-hide');
      });
      const cur = target();
      toks.forEach(tk => tk.el.classList.toggle('rt-cur', tk === cur));
    }
    setBar(g, R.now / (lastT + RITMO_GOOD_MS + beatMs));
    if(R.now > lastT + RITMO_GOOD_MS + beatMs) finish();
  });
  status(); redraw(); typer.focus();
}
K.register('ritmo', {icon:'🎵', name:'Ritmo de código', desc:'Las piezas de código caen al compás: escríbelas y pulsa Enter justo en la línea. 11 canciones.', ready:()=>RITMO_SONGS.length>=8, run:runRitmo,
  bestText:()=>{ const n = RITMO_SONGS.filter(x => (ritState().stars[x.id] || 0) > 0).length; return n ? '🎵 '+n+'/'+RITMO_SONGS.length : ''; }});

/* =====================================================================
   4. AVENTURA DE TEXTO
   ===================================================================== */
function advState(){
  const a = arcState(), v = objOf(a, 'adv');
  objOf(v, 'done'); Object.keys(v.done).forEach(k => { v.done[k] = intOf(v.done[k], 1, 1, 9999); });
  return v;
}
const advUnlocked = i => i === 0 || !!advState().done[ADV_EPISODES[i-1].id];
function runAventura(g){
  if(g.opts.episode){ const i = ADV_EPISODES.findIndex(e => e.id === g.opts.episode); if(i >= 0){ advPlay(g, i); return; } }
  advList(g);
}
function advList(g){
  stopLoop(g); g.over = false; g.onPause = null;
  if(g.editor){ try{ g.editor.destroy(); }catch(e){} g.editor = null; }
  const d = advState().done, n = Object.keys(d).length;
  setStat(g, '🗝️ '+n+'/'+ADV_EPISODES.length+' episodios'); setBar(g, n/ADV_EPISODES.length);
  g.body.innerHTML = '<div class="arc-bats" id="advList"><p class="dim arc-lead">Una historia con Bit en '+ADV_EPISODES.length+' episodios. Te mueves y actúas escribiendo órdenes de código. Cada episodio dura 1–3 minutos.</p>'+
    ADV_EPISODES.map((ep, i) => { const ok = advUnlocked(i), done = !!d[ep.id];
      return '<button type="button" class="mission mg-card arc-bat'+(ok ? '' : ' mg-locked')+'" data-i="'+i+'" data-ep="'+ep.id+'"'+(ok ? '' : ' disabled')+'><span class="m-ic">'+(i+1)+'</span><span class="m-body"><span class="m-title">'+esc(ep.title)+'</span><span class="m-desc">'+esc(ep.goal)+'</span></span><span class="m-reward">'+(done ? '✅' : '')+'</span><span class="m-go">'+(ok ? '→' : '🔒')+'</span></button>'; }).join('')+'</div>';
  g.body.querySelector('#advList').onclick = e => { const b = e.target.closest('.arc-bat'); if(!b || b.disabled) return; sfx('click'); advPlay(g, +b.dataset.i); };
}
function advPlay(g, idx){
  stopLoop(g); g.over = false; g.onPause = null;
  const ep = ADV_EPISODES[idx];
  let st = advNew(ep), cmds = 0, hist = [], hi = 0;
  const R = g.r = {ep:ep, get st(){ return st; }, cmds:0, good:[]};
  setStat(g, 'Episodio '+(idx+1)+'/'+ADV_EPISODES.length); setBar(g, 0);
  g.body.innerHTML = '<div class="arc-stage av-stage"><div class="arc-btop"><button type="button" class="btn btn-ghost btn-sm" id="avBack">← Episodios</button><b class="arc-btitle">'+(idx+1)+'. '+esc(ep.title)+'</b></div>'+
    '<div class="av-bitbox"><span class="av-bitsvg" aria-hidden="true">'+mascotSVG('happy', 44, true)+'</span><p class="av-say"><b>Bit:</b> '+esc(ep.intro)+'</p></div>'+
    '<pre class="av-art" id="avArt" role="img" aria-label="Escena"></pre>'+
    '<p class="av-goal"><b>🎯 Objetivo:</b> '+esc(ep.goal)+'</p>'+
    '<div class="av-log" id="avLog" role="log" aria-live="polite" aria-label="Lo que ocurre"></div></div>'+
    '<div class="arc-msg" id="arcMsg" role="status" aria-live="polite"></div>';
  const q = id => g.body.querySelector(id);
  const logEl = q('#avLog'), artEl = q('#avArt');
  const typer = mountTyper(g, g.body, {label:'Escribe un comando', placeholder:'Escribe un comando, por ejemplo ver()', maxlength:ADV_MAX_SRC, onSubmit:submit, onInput:()=>{}});
  typer.symbols(['(){}[];"\'=<>,!']);
  const inp = typer.inp;
  const bar = document.createElement('div'); bar.className = 'row mg-actions av-actions';
  bar.innerHTML = '<button type="button" class="btn" id="avHelp">💡 ayuda()</button><button type="button" class="btn btn-ghost" id="avCmds">📖 Órdenes</button>';
  g.body.appendChild(bar);
  const details = document.createElement('p'); details.className = 'tiny dim av-cmds'; details.hidden = true;
  details.innerHTML = ADV_VERB_HELP.map(c => '<code>'+esc(c)+'</code>').join(' ')+' · También: <code>if(tieneLlave) ...</code> <code>for(const c of lista) ...</code> <code>let x = "algo"</code>';
  g.body.appendChild(details);
  q('#avBack').onclick = () => advList(g);
  q('#avHelp').onclick = () => { submit('ayuda()'); typer.focus(); };
  q('#avCmds').onclick = () => { details.hidden = !details.hidden; sfx('click'); };
  inp.addEventListener('keydown', e => {
    if(e.key === 'ArrowUp' && hist.length){ e.preventDefault(); hi = Math.max(0, hi - 1); inp.value = hist[hi]; }
    else if(e.key === 'ArrowDown' && hist.length){ e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
  });
  g.onPause = () => {};
  const drawArt = () => { artEl.textContent = ep.rooms[st.room].art; };
  const add = (k, t) => { const p = document.createElement('p'); p.className = 'av-l av-'+k; if(k === 'cmd') p.innerHTML = '<code>'+esc(t)+'</code>'; else p.textContent = t; logEl.appendChild(p); while(logEl.children.length > 14) logEl.removeChild(logEl.firstChild); logEl.scrollTop = logEl.scrollHeight; };
  add('ok', ep.rooms[st.room].name+'. '+advDescribe(ep, st));
  drawArt();
  function submit(v){
    const src = String(v).trim();
    if(!src || g.over) return;
    hist.push(src); hi = hist.length; if(hist.length > 30) hist.shift();
    typer.clear();
    cmds++; R.cmds = cmds;
    add('cmd', '> '+src);
    const r = advExec(ep, st, src);
    st = r.st;
    r.out.forEach(o => add(o.k, o.t));
    if(r.err) sfx('bad'); else { sfx('click'); R.good.push(src); }
    drawArt();
    if(advWon(ep, st)) win();
    else if(ep.win && ep.win.inv && !r.err){ const have = ep.win.inv.filter(i => st.inv.indexOf(i) >= 0).length; setBar(g, have/ep.win.inv.length); }
    typer.focus();
  }
  function win(){
    if(g.over) return;
    const rs = advState(), first = !rs.done[ep.id];
    rs.done[ep.id] = Math.min(9999, (rs.done[ep.id] || 0) + 1);
    const xp = first ? ep.reward.xp : 3, gems = first ? ep.reward.gems : 0;
    if(first) arcEvidence(g, ep.concept, 2);
    const n = Object.keys(rs.done).length, next = ADV_EPISODES[idx+1];
    const used = []; R.good.forEach(c => { if(used.length < 3 && used.indexOf(c) < 0 && c.length <= 60) used.push(c); });
    arcadeResults(g, {win:true, score:Math.max(10, 200 - cmds*5), best:n, xp, gems,
      title:'¡Episodio superado! +%XP% XP', big:'🗝️ '+ep.title,
      detail:'Lo resolviste en '+cmds+(cmds === 1 ? ' comando' : ' comandos')+(first ? '' : ' · ya lo habías superado: XP reducido')+'. Lo que aprendiste: '+ep.learned.why,
      learned:[{code:ep.learned.code, why:ep.learned.why}], okText:'', againLabel:'Jugarlo otra vez', again:() => advPlay(g, idx),
      extra:next ? {label:'Siguiente episodio →', fn:() => advPlay(g, idx+1)} : {label:'Todos los episodios', fn:() => advList(g)},
      rec:{done:() => n}});
  }
  typer.focus();
}
K.register('aventura', {icon:'🗝️', name:'Aventura de texto', desc:'Escapa con Bit escribiendo órdenes de código: abrir(puerta), if, for y variables. 5 episodios.', ready:()=>ADV_EPISODES.length>=4, run:runAventura,
  bestText:()=>{ const n = Object.keys(advState().done).length; return n ? '🗝️ '+n+'/'+ADV_EPISODES.length : ''; }});

/* ---------- Insignias del Arcade 2 ---------- */
(function(){
  const rec = (s, k) => (s.log && s.log.mini && s.log.mini[k]) || {};
  [
   ['cafe25','☕','Barista aprendiz','Sirve 25 pedidos en Café Code.',s=>(rec(s,'cafe').served||0)>=25],
   ['cafe3','🌟','Café de tres estrellas','Cierra un día de Café Code con ⭐⭐⭐.',s=>(rec(s,'cafe').best3||0)>=1],
   ['caferec','📘','Chef de recetas','Guarda 3 recetas (funciones tuyas) en Café Code.',s=>(rec(s,'cafe').recipes||0)>=3],
   ['fab4','🏭','Fábrica en marcha','Completa 4 retos de la Fábrica de bits.',s=>(rec(s,'fabrica').done||0)>=4],
   ['fab12','🤖','Ingeniero de bits','Completa los 12 retos de la Fábrica de bits.',s=>(rec(s,'fabrica').done||0)>=12],
   ['rit5','🎵','Banda de código','Consigue estrellas en 5 canciones de Ritmo de código.',s=>(rec(s,'ritmo').songs||0)>=5],
   ['rit20','🥁','Racha ×20','Encadena 20 piezas seguidas en Ritmo de código.',s=>(rec(s,'ritmo').maxStreak||0)>=20],
   ['ritS','🎼','Nota S','Consigue una nota S en una canción.',s=>(rec(s,'ritmo').S||0)>=1],
   ['adv1','🗝️','Aventurero','Supera el primer episodio de la Aventura de texto.',s=>(rec(s,'aventura').done||0)>=1],
   ['adv5','🏔️','Maestro del escape','Supera todos los episodios de la Aventura de texto.',s=>(rec(s,'aventura').done||0)>=5],
   ['arcade7','🕹️','Arcade total','Juega una partida de cada uno de los 7 juegos del Arcade.',s=>['comandorush','batalla','bitrunner','cafe','fabrica','ritmo','aventura'].every(k=>(rec(s,k).plays||0)>=1)]
  ].forEach(a=>BADGES.push({id:a[0],emoji:a[1],icon:a[1],name:a[2],desc:a[3],check:a[4]}));
})();
})();
