/* Mundo vivo: robot programable. dir: 0=arriba(N), 1=derecha(E), 2=abajo(S), 3=izquierda(O); y crece hacia abajo.
   stepWorld es la única implementación de las reglas: se serializa dentro del Worker (para que
   hay_pared()/en_meta() respondan en vivo) y el hilo principal REPRODUCE las acciones con ella
   sin fiarse de ninguna posición enviada por el worker. */
(function(){
const WORLD_ACTIONS = ['avanzar','girar_izq','girar_der','recoger'];
const WORLD_API = WORLD_ACTIONS.concat(['hay_pared','en_meta']);
const WORLD_DX = [0,1,0,-1], WORLD_DY = [-1,0,1,0];

/* Autocontenida (sin referencias externas): se usa con toString() en el worker. */
function stepWorld(def, st, action){
  const DX = [0,1,0,-1], DY = [-1,0,1,0];
  const o = {x:st.x, y:st.y, dir:st.dir, collected:st.collected, gl:st.gl};
  let collided = false;
  if(action === 'girar_izq') o.dir = (st.dir + 3) % 4;
  else if(action === 'girar_der') o.dir = (st.dir + 1) % 4;
  else if(action === 'avanzar'){
    const nx = st.x + DX[st.dir], ny = st.y + DY[st.dir];
    let blocked = nx < 0 || ny < 0 || nx >= def.w || ny >= def.h;
    for(let i = 0; !blocked && i < def.walls.length; i++) if(def.walls[i].x === nx && def.walls[i].y === ny) blocked = true;
    if(blocked) collided = true; else { o.x = nx; o.y = ny; }
  } else if(action === 'recoger'){
    const k = st.x + ',' + st.y, i = st.gl.indexOf(k);
    if(i >= 0){ o.gl = st.gl.slice(0, i).concat(st.gl.slice(i + 1)); o.collected = st.collected + 1; }
  }
  return {st:o, collided};
}
function worldStart(def){
  return {x:def.start.x, y:def.start.y, dir:def.start.dir, collected:0, gl:def.gems.map(g => g.x + ',' + g.y)};
}
function worldFront(def, st){
  const nx = st.x + WORLD_DX[st.dir], ny = st.y + WORLD_DY[st.dir];
  return nx < 0 || ny < 0 || nx >= def.w || ny >= def.h || def.walls.some(w => w.x === nx && w.y === ny);
}
function cleanDef(d){
  const n = (v, lo, hi, dflt) => { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt; };
  const pt = p => ({x:n(p && p.x, 0, 99, 0), y:n(p && p.y, 0, 99, 0)});
  const s = d.start || {};
  return {
    w:n(d.w, 1, 30, 5), h:n(d.h, 1, 30, 5),
    start:{x:n(s.x, 0, 99, 0), y:n(s.y, 0, 99, 0), dir:n(s.dir, 0, 3, 1)},
    goal:pt(d.goal), walls:(d.walls || []).map(pt), gems:(d.gems || []).map(pt),
    api:(d.api || []).filter(a => WORLD_API.indexOf(a) >= 0), maxSteps:n(d.maxSteps, 1, 500, 100)
  };
}

/* Prelude de confianza para el worker. Las acciones se guardan en una clausura; el único canal de
   salida es una función global de nombre aleatorio, no escribible ni configurable. */
function worldPrelude(def, getter){
  return '(function(){' +
    'var stepWorld=' + stepWorld.toString() + ';' +
    'var def=' + JSON.stringify(def) + ';' +
    'var st={x:def.start.x,y:def.start.y,dir:def.start.dir,collected:0,gl:def.gems.map(function(g){return g.x+","+g.y})};' +
    'var acts=[],n=0,max=def.maxSteps,defProp=Object.defineProperty;' +
    'function act(a){if(n>max)throw new Error("demasiados pasos");acts[n++]=a;if(n>max)throw new Error("demasiados pasos");st=stepWorld(def,st,a).st;}' +
    'function front(){var nx=st.x+[0,1,0,-1][st.dir],ny=st.y+[-1,0,1,0][st.dir];' +
      'if(nx<0||ny<0||nx>=def.w||ny>=def.h)return true;for(var i=0;i<def.walls.length;i++)if(def.walls[i].x===nx&&def.walls[i].y===ny)return true;return false;}' +
    'var fns={avanzar:function(){act("avanzar")},girar_izq:function(){act("girar_izq")},girar_der:function(){act("girar_der")},recoger:function(){act("recoger")},' +
      'hay_pared:function(){return front()},en_meta:function(){return st.x===def.goal.x&&st.y===def.goal.y}};' +
    'def.api.forEach(function(k){defProp(self,k,{value:fns[k],writable:false,configurable:false,enumerable:false})});' +
    'defProp(self,' + JSON.stringify(getter) + ',{value:function(){var r=[];for(var i=0;i<acts.length;i++)r[i]=acts[i];return r},writable:false,configurable:false,enumerable:false});' +
  '})();';
}

/* ¿Dónde sigue el límite? act() lanza al pasar maxSteps (acción nº maxSteps+1 queda registrada para que
   el hilo principal detecte el exceso aunque el jugador capture la excepción); más allá no se registra. */
async function simulateWorld(defIn, code){
  const def = cleanDef(defIn || {});
  const getter = '__w' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const out = {ok:false, steps:[], reachedGoal:false, error:null, collisions:0};
  const r = await runJS(String(code || ''), {
    tests:[{name:'w', call:getter + '()', want:null}], timeoutMs:1500, prelude:worldPrelude(def, getter)
  });
  if(r.timedOut){ out.error = 'Tiempo agotado (timeout): tu código tardó demasiado'; return out; }
  if(!r.ok){ out.error = /demasiados pasos/.test(String(r.error)) ? 'demasiados pasos' : String(r.error || 'error'); return out; }
  const res = r.results[0];
  const raw = res && res.got;
  if(!Array.isArray(raw)){ out.error = 'sin resultado'; return out; }
  let st = worldStart(def);
  const lim = Math.min(raw.length, def.maxSteps);
  for(let i = 0; i < lim; i++){
    const a = raw[i];
    if(WORLD_ACTIONS.indexOf(a) < 0) { out.error = 'acción inválida'; return out; }
    const s = stepWorld(def, st, a);
    st = s.st;
    if(s.collided) out.collisions++;
    out.steps.push({x:st.x, y:st.y, dir:st.dir, collected:st.collected});
  }
  out.reachedGoal = st.x === def.goal.x && st.y === def.goal.y;
  if(raw.length > def.maxSteps){ out.error = 'demasiados pasos'; out.reachedGoal = false; return out; }
  out.ok = true;
  return out;
}
window.simulateWorld = simulateWorld;

/* ---- Beat ---- */
function worldGridHTML(def){
  let h = '<div class="wd-grid" id="worldGrid" role="img" aria-label="Mapa del robot" style="--wr:' + (def.w / def.h).toFixed(2) + ';grid-template-columns:repeat(' + def.w + ',minmax(0,1fr))">';
  for(let y = 0; y < def.h; y++) for(let x = 0; x < def.w; x++){
    const wall = def.walls.some(w => w.x === x && w.y === y), goal = def.goal.x === x && def.goal.y === y;
    h += '<div class="wd-cell' + (wall ? ' wall' : '') + (goal ? ' goal' : '') + '" data-x="' + x + '" data-y="' + y + '"></div>';
  }
  return h + '</div>';
}
function worldPaint(body, def, s, gl){
  body.querySelectorAll('.wd-cell').forEach(c => {
    const x = +c.dataset.x, y = +c.dataset.y;
    let h = '';
    if(c.classList.contains('goal')) h += '<span class="wd-goal" aria-hidden="true">🏁</span>';
    if(gl.indexOf(x + ',' + y) >= 0) h += '<span class="wd-gem" aria-hidden="true">💎</span>';
    if(s.x === x && s.y === y) h += '<span class="wd-bot" aria-hidden="true">' + mascotSVG('happy', 30, true) + '<i class="wd-dir" style="transform:rotate(' + s.dir * 90 + 'deg)">▲</i></span>';
    c.innerHTML = h;
  });
}
const reduced = () => { try { if(state.settings && state.settings.motion) return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };

registerBeat('world', (beat, {body, done}) => {
  const def = cleanDef(beat.def || {});
  const hs = beat.hints || [];
  const MAX_FAILS = 3;
  body.innerHTML = '<h3 class="q-stem">' + esc(beat.prompt || '') + '</h3>' +
    '<p class="dim wd-api">Funciones: <code>' + def.api.map(a => esc(a) + '()').join('</code> <code>') + '</code></p>' +
    worldGridHTML(def) +
    '<div class="wd-status" id="worldStatus" role="status" aria-live="polite"></div>' +
    '<div id="worldEd"></div>' +
    '<div class="row act-actions code-actions"><button type="button" class="btn btn-primary" id="worldRun">Ejecutar</button>' +
    '<button type="button" class="btn" id="worldHint">Pista</button></div>' +
    '<div class="code-hints" id="worldHints" role="status" aria-live="polite"></div>' +
    '<div id="worldEnd"></div>';
  const $q = s => body.querySelector(s);
  const ed = mountEditor($q('#worldEd'), {lang:'js', value:beat.starter || '', minLines:6,
    symbols:['Tab','(',')','{','}',';','!','=','<','>','&&','||']});
  const runBtn = $q('#worldRun'), hintBtn = $q('#worldHint'), status = $q('#worldStatus');
  let hints = 0, attempts = 0, fails = 0, busy = false, finished = false, timer = null, token = 0;
  const initial = worldStart(def);
  worldPaint(body, def, initial, initial.gl);
  if(!hs.length) hintBtn.disabled = true;
  const setStatus = (cls, txt) => { status.className = 'wd-status ' + cls; status.textContent = txt; };
  hintBtn.onclick = () => {
    if(finished || hints >= hs.length) return;
    const i = hints++;
    $q('#worldHints').insertAdjacentHTML('beforeend', '<p class="code-hint"><b>Pista ' + (i + 1) + ':</b> ' + esc(hs[i]) + '</p>');
    if(hints >= hs.length) hintBtn.disabled = true; else hintBtn.textContent = 'Pista (' + hints + '/' + hs.length + ')';
  };
  function finish(ok, extraStar){
    finished = true; runBtn.disabled = true; hintBtn.disabled = true;
    cqWhyMount($q('#worldEnd'), {item:beat, ok, first:ok && attempts === 1 && hints === 0, answer:''}, () => done({ok, firstTry:ok && attempts === 1 && hints === 0, hintsUsed:hints > 0, hints, extraStar:!!extraStar}));
  }
  function verdict(r){
    if(!r.ok) return {win:false, msg:'✗ ' + r.error};
    const last = r.steps.length ? r.steps[r.steps.length - 1] : {collected:0};
    if(!r.reachedGoal) return {win:false, msg:'Aún falta llegar a la meta 🏁'};
    if(last.collected < def.gems.length) return {win:false, msg:'Llegaste, pero faltan gemas por recoger (' + last.collected + '/' + def.gems.length + ')'};
    return {win:true, msg:'¡Meta!'};
  }
  function offerSolution(){
    if(finished || fails < MAX_FAILS || !beat.solution || $q('#worldSol')) return;
    $q('#worldEnd').innerHTML = '<div class="row act-actions"><button type="button" class="btn" id="worldSol">Ver solución</button></div>';
    $q('#worldSol').onclick = () => {
      $q('#worldEnd').innerHTML = '';
      $q('#worldHints').insertAdjacentHTML('beforeend', '<p class="code-hint"><b>Solución</b></p><pre class="code-sol">' + esc(beat.solution) + '</pre>');
      finish(false, false);
    };
  }
  function settle(r, code){
    const v = verdict(r);
    setStatus(v.win ? 'ok' : 'bad', v.msg);
    busy = false;
    if(v.win){
      const lines = code.split('\n').filter(l => l.trim()).length;
      const extra = beat.par != null && lines <= beat.par;
      if(extra) $q('#worldHints').insertAdjacentHTML('beforeend', '<p class="code-hint">⭐ ¡Estrella extra por código corto!</p>');
      finish(true, extra);
    } else { if(++fails === 1) cqRecordMistake(beat); runBtn.disabled = false; offerSolution(); }
  }
  runBtn.onclick = async () => {
    if(busy || finished) return;
    const code = ed.getValue();
    if(!code.trim()){ setStatus('bad', 'Escribe algo primero'); return; }
    busy = true; attempts++; runBtn.disabled = true;
    clearInterval(timer);
    const my = ++token;
    setStatus('', 'Ejecutando…');
    worldPaint(body, def, initial, initial.gl);
    const r = await simulateWorld(def, code);
    if(my !== token || finished) return;
    if(!r.ok || !r.steps.length || reduced()){
      if(r.steps.length){ const s = r.steps[r.steps.length - 1]; worldPaint(body, def, s, gemsLeft(r.steps, r.steps.length)); }
      return settle(r, code);
    }
    let i = 0;
    timer = setInterval(() => {
      const s = r.steps[i];
      worldPaint(body, def, s, gemsLeft(r.steps, i + 1));
      if(++i >= r.steps.length){ clearInterval(timer); settle(r, code); }
    }, Math.max(40, Math.min(250, Math.floor(5000 / r.steps.length))));   // la animación dura como mucho ~5 s, también en recorridos largos
  };
  /* gemas restantes tras n pasos: reproducimos de nuevo con las reglas puras (no se confía en nada más) */
  function gemsLeft(steps, n){
    const left = def.gems.map(g => g.x + ',' + g.y);
    // la recolección es la única acción que sube collected; la gema retirada está en la celda del robot
    for(let i = 0; i < n; i++){
      if(steps[i].collected > (i ? steps[i - 1].collected : 0)){
        const k = steps[i].x + ',' + steps[i].y, j = left.indexOf(k);
        if(j >= 0) left.splice(j, 1);
      }
    }
    return left;
  }
});
})();
