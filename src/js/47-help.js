/* ============================================================
   AYUDA PARA PRINCIPIANTES (V9 UX)
   - HELP: "Cómo se juega" de cada tipo de actividad, minijuego y Arena.
   - Tarjeta de ayuda en línea (no flotante) la primera vez que aparece cada tipo,
     y botón fijo ❓ Cómo se juega en la cabecera de cada reto.
   - state.help = {seen:{tipo:true}, auto:true}: lo ya visto no vuelve a salir solo.
   - Explicación previa (beat.intro), línea «Qué tengo que hacer», «Ejemplo de
     resultado» y «Paso a paso» para code / webcode / world.
   - Bit dice una línea amable tras un error.
   - Se desactiva el auto-mostrar con localStorage['codequest_ux_off']='1' (lo usan las
     pruebas automáticas); el botón ❓ sigue disponible.
   ============================================================ */
const HELP = {
  example:{icon:'📖', title:'Ejemplo guiado',
    text:['Aquí solo miras y aprendes. Toca cada línea de código para leer qué hace.','Cuando leas todas las notas, contesta la pregunta de abajo.'],
    visual:['👆 Toca una línea','💬 Lee la nota','✅ Responde']},
  predict:{icon:'🔮', title:'Predecir',
    text:['Lee el código con calma y adivina qué va a mostrar.','Elige una opción. Si fallas no pasa nada: te explico por qué.'],
    visual:['👀 Lee','🤔 Piensa','👆 Elige']},
  trace:{icon:'🔎', title:'Seguir el código',
    text:['Recorre el código línea por línea, como un detective.','En la tabla, escribe cuánto vale cada variable después de esa línea y pulsa Enter.'],
    visual:['➡️ Una línea','📦 Mira la caja','✍️ Escribe el valor']},
  parsons:{icon:'🧩', title:'Ordenar líneas',
    text:['El código viene desordenado. Toca una línea para pasarla a «Tu solución».','Ponlas en el orden correcto y pulsa Comprobar. Con ◀ ▶ mueves la sangría (el espacio a la izquierda).'],
    visual:['👆 Toca líneas','↕️ Ordénalas','✅ Comprobar']},
  bug:{icon:'🐞', title:'Cazar el bug',
    text:['Hay un error escondido en el código.','Primero toca la línea que falla. Después elige cómo arreglarla.'],
    visual:['🔍 Busca','👆 Toca la línea','🔧 Elige el arreglo']},
  fill:{icon:'✏️', title:'Completar huecos',
    text:['Al código le faltan palabras o símbolos (los cuadros vacíos).','Escribe lo que falta en cada hueco y pulsa Comprobar. Si dudas, usa 💡 Pista.'],
    visual:['⬜ Un hueco','⌨️ Escribe','✅ Comprobar']},
  code:{icon:'⌨️', title:'Escribir código',
    text:['Escribes tu propio código en el cuadro. No hace falta que sea perfecto a la primera.','Pulsa Probar: el ordenador comprueba si funciona. Si te atascas, pide una pista: no te castiga.'],
    visual:['⌨️ Escribe','▶️ Probar','✅ Lee el resultado'],
    recipe:['Lee «Qué tengo que hacer».','Toca el cuadro negro y escribe tu código. La barra de símbolos te ayuda con ( ) { } ; y comillas.','Pulsa Probar.','Lee el resultado: ✓ verde está bien; ✗ rojo te dice qué falta.','¿Atascado? Pulsa Pista. Puedes pedir hasta tres.']},
  webcode:{icon:'🌐', title:'Crear una página web',
    text:['Escribes HTML (la estructura) y CSS (los colores y el estilo).','Abajo ves la vista previa: cambia sola mientras escribes. Pulsa Probar cuando creas que cumple.'],
    visual:['🧱 HTML','🎨 CSS','👀 Vista previa'],
    recipe:['Lee los requisitos de arriba.','En la pestaña HTML escribe las etiquetas.','En la pestaña CSS escribe colores y tamaños.','Mira la vista previa: así se ve tu página.','Pulsa Probar para ver qué requisitos cumples.']},
  world:{icon:'🤖', title:'Mundo vivo',
    text:['Programas a Bit, el robot, con código. Debe llegar a la meta 🏁.','Escribe las órdenes (una por línea) y pulsa Ejecutar. Mira cómo se mueve y ajusta.'],
    visual:['🤖 Bit','⌨️ Órdenes','🏁 Meta'],
    recipe:['Mira el tablero: Bit 🤖 tiene que llegar a la meta 🏁.','Escribe una orden por línea, por ejemplo avanzar();','Pulsa Ejecutar y mira cómo se mueve Bit.','Si no llega, cambia el código y vuelve a ejecutar.']},
  project:{icon:'🧪', title:'Proyecto',
    text:['Un proyecto se construye por partes pequeñas.','Terminas una parte, pasas a la siguiente y al final te llevas tu creación.'],
    visual:['1️⃣ Parte','2️⃣ Parte','🏆 Tu proyecto']},
  boss:{icon:'👹', title:'Jefe de isla',
    text:['El jefe tiene barra de vida y te lanza varias pruebas.','Acertar le quita vida; fallar te quita un corazón. Si pierdes, puedes intentarlo otra vez.'],
    visual:['⚔️ Acierta','💥 Quita vida','❤️ Cuida tus corazones']},
  q:{icon:'❓', title:'Pregunta rápida',
    text:['Lee la pregunta y toca la respuesta que creas correcta.','Después te explico la respuesta. Si no sabes, usa 💡 Pista.'],
    visual:['📖 Lee','👆 Elige','💡 Aprende']},
  block:{icon:'🧱', title:'Ordenar bloques',
    text:['Ordena los bloques como piezas de Lego para formar el programa. No hay que teclear.','Toca un bloque y luego una ranura. Pulsa Comprobar orden al terminar.'],
    visual:['🧱 Bloque','📥 Ranura','✅ Comprobar']},
  bugblitz:{icon:'🐛', title:'Bug Blitz',
    text:['Una carrera contra el reloj: encuentra el bug de cada código.','Cada acierto suma segundos. Tres seguidas dan puntos dobles.'],
    visual:['⏱️ 60 s','🐛 Caza bugs','🔥 Combo']},
  syntaxsprint:{icon:'⚡', title:'Syntax Sprint',
    text:['Son 10 huecos seguidos: escribe lo que falta en cada uno.','La barra de tiempo se acorta con tu racha, así que ve con ritmo.'],
    visual:['⬜ Hueco','⌨️ Escribe','⚡ Siguiente']},
  towers:{icon:'🗼', title:'Towers',
    text:['Cada oleada de enemigos es un hueco de código.','Si aciertas, la torre dispara. Si se cuelan 3 enemigos, termina la partida.'],
    visual:['👾 Oleada','⌨️ Acierta','🗼 Dispara']},
  comandorush:{icon:'⌨️', title:'Comando Rush',
    text:['Los bichos llevan un comando. Escríbelo exactamente igual y pulsa Enter para destruirlos.','Cada acierto seguido sube tu combo. Si un bicho llega a la base pierdes un corazón; equivocarte solo rompe el combo.'],
    visual:['👾 Lee el comando','⌨️ Escríbelo','⏎ Enter']},
  batalla:{icon:'🤖', title:'Batalla de bots',
    text:['Programas a tu robot con JavaScript para que gane el combate. Escribes el código y pulsas Luchar.','Verás la pelea repetida paso a paso. Si pierdes, usa 💡 Pista y vuelve a probar.'],
    visual:['⌨️ Escribe tu código','⚔️ Luchar','⭐ Estrellas']},
  bitrunner:{icon:'🏃', title:'Bit Runner',
    text:['Bit corre solo. Cada obstáculo muestra el comando que lo supera: escríbelo y pulsa Enter antes de que llegue.','Tienes 3 vidas. Cada 100 metros hay un checkpoint que te devuelve una.'],
    visual:['🪨 Obstáculo','⌨️ Escribe el comando','🏃 Sigue corriendo']},
  cafe:{icon:'☕', title:'Café Code',
    text:['Llegan clientes con un pedido. Escribe la orden en código (por ejemplo cafe("grande", 2)) y pulsa Enter para servirlo.','Cada cliente tiene una barra de paciencia. Si se va no pasa nada. Más adelante defines tus propias recetas y usas bucles para tandas.'],
    visual:['🧑 Lee el pedido','⌨️ Escribe el código','☕ Servido']},
  fabrica:{icon:'🏭', title:'Fábrica de bits',
    text:['Ganas bits con producir() y luego escribes pequeños programas que lo hacen por ti: bucles, comprar("robot") y condiciones.','Cada reto tiene una meta. Pulsa Ejecutar para ver tu programa trabajar. Tienes 3 pistas en cada reto.'],
    visual:['⌨️ Escribe el programa','▶ Ejecutar','🏭 Bits automáticos']},
  ritmo:{icon:'🎵', title:'Ritmo de código',
    text:['Los trozos de código caen hacia la línea. Escribe cada uno y pulsa Enter justo cuando lo cruce.','Perfecto y bien suman puntos. Fallar solo rompe la racha. Hay un metrónomo visual y el sonido se puede silenciar.'],
    visual:['🔤 Mira el token','⌨️ Escríbelo','⏎ Enter en el compás']},
  aventura:{icon:'🗝️', title:'Aventura de texto',
    text:['Bit y tú estáis atrapados. Te mueves y actúas escribiendo comandos de código: abrir(puerta), tomar("llave")…','Si te atascas escribe ayuda(): te da una pista suave, y si la repites, otra más clara.'],
    visual:['👀 Mira la escena','⌨️ Escribe un comando','🔓 Avanza']},
  arena:{icon:'⚔️', title:'Arena',
    text:['Compites en rondas rápidas de preguntas contra el bot o contra otra pestaña.','Elige un nivel, elige un juego y responde lo más rápido que puedas. Perder no quita nada.'],
    visual:['🤖 Elige rival','🎮 Elige juego','🏆 Responde']}
};
const HELP_TYPES = Object.keys(HELP);

function helpState(){
  if(!state.help || typeof state.help!=='object' || Array.isArray(state.help)) state.help = {seen:{}};
  if(!state.help.seen || typeof state.help.seen!=='object' || Array.isArray(state.help.seen)) state.help.seen = {};
  return state.help;
}
/* Migración tolerante: solo booleanos true; claves peligrosas fuera. */
function helpMigrate(){
  const h = helpState(), seen = {};
  Object.keys(h.seen).forEach(k=>{ if(k!=='__proto__' && k!=='constructor' && k!=='prototype' && h.seen[k]===true) seen[k]=true; });
  h.seen = seen;
  if(h.skipAuto!==true) delete h.skipAuto;
}
function uxAutoOn(){
  try{ return safeStorage.get('codequest_ux_off')!=='1'; }catch(e){ return true; }
}
function helpSeen(type){ const h=helpState(); return h.seen[type]===true || h.skipAuto===true; }
function helpMarkSeen(type){ const h=helpState(); if(!h.seen[type]){ h.seen[type]=true; save(); } }
function helpReset(){ state.help = {seen:{}}; save(); }
/* ¿Debe salir sola la tarjeta de este tipo? */
function helpShouldAuto(type){ return !!HELP[type] && uxAutoOn() && !helpSeen(type); }

function coachCardHTML(type, id){
  const h = HELP[type]; if(!h) return '';
  return '<section class="coach" id="'+id+'" role="region" aria-label="Cómo se juega: '+esc(h.title)+'">'+
    '<div class="coach-top"><span class="coach-bit">'+mascotSVG('happy',40,true)+'</span>'+
    '<h4><span aria-hidden="true">'+h.icon+'</span> Cómo se juega: '+esc(h.title)+'</h4></div>'+
    h.text.map(t=>'<p>'+esc(t)+'</p>').join('')+
    '<div class="coach-visual" aria-hidden="true">'+h.visual.map(v=>'<span>'+esc(v)+'</span>').join('<i>→</i>')+'</div>'+
    '<button type="button" class="btn btn-primary btn-sm coach-ok" data-coach-ok="'+esc(type)+'">Entendido</button>'+
  '</section>';
}

/* ---------- Texto «Qué tengo que hacer», ejemplo de resultado y paso a paso ---------- */
const TODO_VERB = /^(escribe|crea|completa|haz|programa|cambia|añade|anade|usa|arregla|pon|dibuja|mueve|llega|recoge|lleva|ordena|devuelve|calcula|diseña|construye|maqueta|ajusta|define|implementa|convierte|corrige|aplica|muestra|guarda|suma|repite|lleva|dale|da|busca|encuentra|prepara|inserta|agrega|genera|transforma|decide|cuenta|rellena|reemplaza|envuelve|extrae|filtra|lista|comprueba|salta|esquiva|gira|avanza|sigue|elige|toma|empieza)\b/i;
function beatTodo(beat){
  if(beat.todo) return String(beat.todo);
  const first = String(beat.prompt||'').split('\n')[0].trim();
  if(!first) return '';
  const sent = first.replace(/\s+/g,' ');
  return TODO_VERB.test(sent) ? sent : 'Haz que tu código cumpla esto: '+sent.charAt(0).toLowerCase()+sent.slice(1);
}
function _isIdent(s){ return /^[A-Za-z_$][\w$]*$/.test(String(s).trim()); }
function beatExampleResult(beat){
  try{
    if(beat.type==='code'){
      const t = (beat.tests||[]).filter(x=>!x.hidden)[0];
      if(!t) return '';
      const want = JSON.stringify(t.want);
      return _isIdent(t.call)
        ? 'Cuando el ordenador mire <code>'+esc(t.call)+'</code>, debe valer <code>'+esc(want)+'</code>.'
        : 'Si el ordenador prueba <code>'+esc(t.call)+'</code>, debe dar <code>'+esc(want)+'</code>.';
    }
    if(beat.type==='webcode'){
      const c = (beat.checks||[])[0];
      return c ? 'Tu página estará bien cuando cumpla esto: <b>'+esc(c.desc)+'</b>'+((beat.checks||[]).length>1?' (y '+((beat.checks||[]).length-1)+' cosa'+((beat.checks||[]).length>2?'s':'')+' más).':'.') : '';
    }
    if(beat.type==='world'){
      const d = beat.def||{}, g = (d.gems||[]).length;
      return 'Bit debe llegar a la meta 🏁'+(g?' y recoger '+g+(g===1?' gema 💎':' gemas 💎'):'')+'.';
    }
  }catch(e){}
  return '';
}

/* ---------- Franja de ayuda de cada reto ---------- */
const UX_SLOT_ID = 'uxSlot';
let uxCur = null;   // {type, beat, coachOpen}
function _slotHTML(){
  const c = uxCur; if(!c) return '';
  const b = c.beat, type = c.type;
  let h = '';
  if(c.coachOpen) h += coachCardHTML(type, 'coachCard');
  const intro = b.intro || (b.q && b.q.intro);
  if(intro) h += '<div class="beat-intro" role="note"><span class="bi-bit">'+mascotSVG('think',34,true)+'</span><p><b>Antes de empezar:</b> '+esc(intro)+'</p></div>';
  if(type==='code' || type==='webcode' || type==='world'){
    const todo = beatTodo(b);
    if(todo) h += '<div class="todo-line"><b>🎯 Qué tengo que hacer:</b> '+esc(todo)+'</div>';
    const ex = beatExampleResult(b);
    if(ex) h += '<div class="example-result"><b>👀 Ejemplo de resultado:</b> '+ex+'</div>';
    const rec = (HELP[type]||{}).recipe;
    if(rec) h += '<details class="steps-help"'+(c.firstTime&&!c.coachOpen?' open':'')+'><summary>📝 Paso a paso</summary><ol>'+rec.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></details>';
    /* Retos con editor: la ayuda se pliega a una línea para que el editor y «Probar» se vean sin desplazarse.
       Abierta solo la primera vez y en pantallas altas; si no, el jugador la despliega tocando la línea. */
    if(c.open===undefined) c.open = !!c.firstTime && window.innerHeight >= 760;
    const sum = c.coachOpen ? '💡 Cómo se juega y qué hacer' : '🎯 '+(todo || 'Ayuda del reto');
    h = '<details class="ux-fold"'+(c.open?' open':'')+'><summary><span class="uf-t">'+esc(sum)+'</span><span class="uf-c" aria-hidden="true">▾</span></summary><div class="uf-b">'+h+'</div></details>';
  }
  return h;
}
function uxRenderSlot(){
  const slot = document.getElementById(UX_SLOT_ID); if(!slot) return;
  slot.innerHTML = _slotHTML();
  slot.hidden = !slot.innerHTML;
  const btn = document.getElementById('rHelp');
  if(btn) btn.setAttribute('aria-expanded', String(!!(uxCur && uxCur.coachOpen)));
  glossifyIn(slot);
}
/* Se llama desde nextBeat() justo después de dibujar el reto. */
function uxBeatShown(beat){
  const shell = document.querySelector('#sheet .play-shell');
  if(!shell || !beat) return;
  const type = beat.type;
  const head = shell.querySelector('.play-head');
  const body = shell.querySelector('#rBody');
  if(!head || !body) return;
  uxCur = {type, beat, firstTime: helpShouldAuto(type), coachOpen: helpShouldAuto(type)};
  if(HELP[type] && !head.querySelector('#rHelp')){
    const b = document.createElement('button');
    b.type='button'; b.id='rHelp'; b.className='btn btn-ghost btn-sm ux-help-btn';
    b.setAttribute('aria-expanded','false'); b.setAttribute('aria-controls','coachCard');
    b.innerHTML = '<span aria-hidden="true">❓</span> <span class="ux-help-txt">Cómo se juega</span>';
    head.appendChild(b);
  }
  let slot = document.getElementById(UX_SLOT_ID);
  if(!slot){ slot = document.createElement('div'); slot.id = UX_SLOT_ID; slot.className = 'ux-slot'; }
  body.parentNode.insertBefore(slot, body);
  uxRenderSlot();
}
document.addEventListener('toggle', e=>{ if(uxCur && e.target.classList && e.target.classList.contains('ux-fold')) uxCur.open = e.target.open; }, true);
document.addEventListener('click', e=>{
  const ok = e.target.closest && e.target.closest('[data-coach-ok]');
  if(ok){
    const type = ok.dataset.coachOk;
    helpMarkSeen(type); sfx('click');
    if(uxCur && uxCur.type===type){ uxCur.coachOpen = false; uxCur.open = false; uxRenderSlot(); }
    const mini = ok.closest('[data-mini-help]'); if(mini) mini.dispatchEvent(new CustomEvent('coachclose',{bubbles:true}));
    const ar = ok.closest('#arenaHelp'); if(ar){ ar.innerHTML=''; }
    return;
  }
  const hb = e.target.closest && e.target.closest('#rHelp');
  if(hb && uxCur){
    sfx('click');
    uxCur.coachOpen = !uxCur.coachOpen; if(uxCur.coachOpen) uxCur.open = true;
    uxRenderSlot();
    if(uxCur.coachOpen){ const c=document.getElementById('coachCard'); if(c){ c.setAttribute('tabindex','-1'); try{ c.focus({preventScroll:false}); }catch(_){} } }
  }
});

/* ---------- Minijuegos: la ayuda sale antes de empezar (el reloj no corre) ---------- */
function uxMiniHelp(overlay, id, startFn){
  const sheet = overlay.querySelector('.mg-sheet'), head = overlay.querySelector('.mg-head');
  const g = window.miniGame;
  if(!HELP[id]){ startFn(); return; }
  const btn = document.createElement('button');
  btn.type='button'; btn.className='btn btn-ghost btn-sm ux-help-btn'; btn.id='mgHelp';
  btn.setAttribute('aria-expanded','false');
  btn.innerHTML = '<span aria-hidden="true">❓</span> <span class="ux-help-txt">Cómo se juega</span>';
  head.insertBefore(btn, head.querySelector('#mgQuit'));
  const host = document.createElement('div'); host.dataset.miniHelp = id; host.className='ux-slot';
  sheet.insertBefore(host, overlay.querySelector('.mg-bar'));
  let started = false;
  const open = ()=>{ host.innerHTML = coachCardHTML(id,'coachCard'); host.hidden=false; btn.setAttribute('aria-expanded','true'); if(g) g.paused = true; };
  const close = ()=>{ host.innerHTML=''; host.hidden=true; btn.setAttribute('aria-expanded','false'); if(g) g.paused = false; if(!started){ started=true; startFn(); } };
  host.addEventListener('coachclose', close);
  btn.onclick = ()=>{ if(host.innerHTML){ close(); } else open(); };
  if(helpShouldAuto(id)) open(); else { host.hidden = true; started = true; startFn(); }
}
/* Arena: tarjeta de ayuda sobre la lista de rivales. */
function uxArenaHelp(){
  const root = document.getElementById('arenaHelp'); if(!root) return;
  if(helpShouldAuto('arena') && !root.dataset.shown){ root.dataset.shown='1'; root.innerHTML = coachCardHTML('arena','coachCard'); }
}
document.addEventListener('click', e=>{
  const b = e.target.closest && e.target.closest('#arenaHelpBtn');
  if(!b) return;
  const root = document.getElementById('arenaHelp'); if(!root) return;
  sfx('click');
  root.innerHTML = root.innerHTML ? '' : coachCardHTML('arena','coachCard');
  b.setAttribute('aria-expanded', String(!!root.innerHTML));
});

/* ---------- Bit tras un error + chips del diccionario dentro de los retos ---------- */
const BIT_TRY = [
  'Un error no es un fracaso: es una pista. Lee el mensaje y prueba otra vez.',
  'Casi. Mira qué te dice arriba, cambia una cosa pequeña y vuelve a probar.',
  'Todo el mundo se equivoca al empezar. Respira y sigue: lo estás haciendo bien.',
  '¿Atascado? Pulsa 💡 Pista. Pedir ayuda es parte de aprender.'
];
const BIT_PICK = [
  'No pasa nada: ahora sabes algo nuevo. Lee la explicación y sigue.',
  'Equivocarse también enseña. Mira por qué y sigues.',
  'Casi. Lo importante es entender el porqué, y está justo arriba.',
  'Todos fallamos aquí al principio. Respira: el siguiente sale mejor.'
];
let _bitN = 0, _lastErrKey = '';
function uxBitLine(){
  const ov = document.getElementById('overlay');
  const sheet = document.getElementById('sheet');
  if(!ov || !sheet || !ov.classList.contains('runner')) { _lastErrKey=''; return; }
  const el = sheet.querySelector('.fb.show.bad, #worldStatus.bad, .wd-status.bad');
  if(!el){ _lastErrKey=''; const old=document.getElementById('bitLine'); if(old) old.remove(); return; }
  const key = (el.id||el.className)+'|'+(el.textContent||'').slice(0,60);
  if(key===_lastErrKey) return;
  _lastErrKey = key;
  const old = document.getElementById('bitLine'); if(old) old.remove();
  const type = uxCur ? uxCur.type : 'q';
  const pool = (type==='q'||type==='predict'||type==='block'||type==='boss'||type==='example'||type==='trace') ? BIT_PICK : BIT_TRY;
  const d = document.createElement('div');
  d.id = 'bitLine'; d.className = 'bit-line'; d.setAttribute('role','status');
  d.innerHTML = '<span class="bl-bit">'+mascotSVG('oops',30,true)+'</span><span>'+esc(pool[_bitN++ % pool.length])+'</span>';
  el.parentNode.insertBefore(d, el.nextSibling);
}
(function(){
  const sheet = document.getElementById('sheet');
  if(!sheet || typeof MutationObserver==='undefined') return;
  let busy = false;
  new MutationObserver(()=>{
    if(busy) return; busy = true;
    Promise.resolve().then(()=>{
      busy = false;
      try{
        if(GLOSS_MARK.test(sheet.textContent)) glossifyIn(sheet);
        uxBitLine();
      }catch(e){ console.warn('ux', e); }
    });
  }).observe(sheet, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
})();
