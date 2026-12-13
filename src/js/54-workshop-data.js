/* ============================================================
   TALLER DE JUEGOS - datos: API explicada, plantillas casi vacías y retos amistosos.
   Las comprobaciones de los retos leen el informe que manda el iframe (rep) y el código (src):
   NUNCA se fían como prueba (el código del jugador puede falsificarlo), por eso valen poco y tienen tope.
   ============================================================ */
const WS_API = [
  ['game.sprite(forma, x, y)', 'Crea algo en pantalla y lo devuelve. forma = un emoji ("🚗"), "rect" o "circle". x e y son el centro. Pantalla: 360 × 420.'],
  ['sprite.x  sprite.y', 'Dónde está. Cámbialos para mover. También: vx y vy (velocidad en píxeles por segundo), w y h (tamaño), color, angle, hidden.'],
  ['sprite.falls = true', 'Hace que la gravedad lo afecte. Con sprite.bounce (0 a 1) rebota y con sprite.friction frena solo.'],
  ['sprite.onGround', 'true si está apoyado en el suelo o en una plataforma (ideal para saltar solo una vez).'],
  ['sprite.remove()', 'Lo borra del juego.'],
  ['game.onKey("up", fn, mantener)', 'Llama a fn al pulsar la tecla. Con mantener = true se repite mientras la tengas pulsada. Teclas: "up" "down" "left" "right" "space" "a"…'],
  ['game.isDown("left")', 'true si esa tecla está pulsada ahora. Útil dentro de game.onTick.'],
  ['game.addButton("Turbo", fn, mantener)', 'Crea TU botón en pantalla (también sirve en el móvil). Tú decides qué hace.'],
  ['game.onTick(fn)', 'fn se ejecuta en cada fotograma (60 veces por segundo). Recibe dt, el tiempo desde el anterior.'],
  ['game.every(segundos, fn)', 'Repite fn cada cierto tiempo. Sirve para que aparezcan obstáculos.'],
  ['game.gravity = 900', 'Fuerza hacia abajo (negativa = hacia arriba). game.floor = 380 pone un suelo en esa altura.'],
  ['game.collide(a, b, fn)', 'Si a y b se tocan, llama a fn(a, b). a y b pueden ser un sprite o una lista de sprites. a.standOn(b) lo apoya sobre b.'],
  ['game.score', 'Tus puntos (se muestran arriba). Súmalos con game.score += 1.'],
  ['game.say("¡Hola!", 2)', 'Muestra un mensaje en pantalla unos segundos. game.over("Fin") termina el juego.'],
  ['game.sound(440, 120)', 'Pita: frecuencia (más alto = más agudo) y duración en milisegundos.'],
  ['game.camera.follow(sprite)', 'La cámara sigue a un sprite. También puedes mover game.camera.x y game.camera.y.'],
  ['game.background = "#123"', 'Color del fondo. game.width y game.height son el tamaño de la pantalla.'],
  ['random(a, b)', 'Número entero al azar entre a y b (random(5) va de 0 a 5).']
];
const WS_STEPS_COMMON = 'Haz un paso, pulsa ▶ Probar y mira qué cambia. Equivocarte aquí no cuesta nada.';

const WS_TEMPLATES = [
  {id:'carrera', icon:'🏎️', name:'Carrera de autos', desc:'Vista desde arriba. Tú programas el auto, los controles y el turbo.',
   code:'// 🏎️ CARRERA DE AUTOS - vista desde arriba\n// El circuito está vacío: tú creas todo, paso a paso.\n\ngame.background = "#2b2f3a";\n\n// PASO 1: crea tu auto\n\n\n// PASO 2: haz que acelere con ↑\n\n\n// PASO 3: gira con ← y →\n\n\n// PASO 4: añade un botón de turbo\n\n\n// PASO 5: una función loca (gravedad invertida, auto gigante...)\n\n\ngame.onTick(() => {\n  // aquí va lo que pasa en cada fotograma\n});\n',
   steps:[
     {t:'Paso 1: crea tu personaje', d:'Un sprite es cualquier cosa que se ve. Elige el emoji que quieras.', code:'const auto = game.sprite("🚗", 180, 340);\nauto.friction = 0.8;   // frena un poco solo'},
     {t:'Paso 2: acelera con ↑', d:'onKey llama a tu función al pulsar. El true final la repite mientras mantienes la tecla.', code:'game.onKey("up", () => { auto.vy -= 25; }, true);'},
     {t:'Paso 3: gira con ← y →', d:'Cambia la velocidad horizontal vx.', code:'game.onKey("left", () => { auto.vx -= 25; }, true);\ngame.onKey("right", () => { auto.vx += 25; }, true);'},
     {t:'Paso 4: un botón de turbo', d:'addButton crea el botón que TÚ quieras. Dentro de la función haces lo que se te ocurra.', code:'game.addButton("🔥 Turbo", () => {\n  auto.vy -= 300;\n  game.sound(220, 200);\n});'},
     {t:'Paso 5: función loca', d:'La gravedad puede ser negativa. ¿Qué pasa si la cambias con un botón?', code:'auto.falls = true;\ngame.addButton("🙃 Gravedad loca", () => { game.gravity = -game.gravity || -400; });'}
   ],
   challenges:[
     {id:'car1', text:'Crea tu auto (un sprite en pantalla)', ok:r=>r.n>=1},
     {id:'car2', text:'Haz que el auto acelere con ↑', ok:r=>(r.keys||[]).includes('up') && (r.fired.up||0)>0},
     {id:'car3', text:'Añade un botón de turbo y púlsalo', ok:r=>(r.buttons||[]).length>=1 && (r.btnFired||0)>0},
     {id:'car4', text:'Función loca: gravedad invertida', ok:r=>r.gravity<0}
   ]},
  {id:'plataformas', icon:'🧗', name:'Plataformas', desc:'Salta entre plataformas. Gravedad, salto y monedas los defines tú.',
   code:'// 🧗 PLATAFORMAS - vista de lado\n// Nada tiene gravedad ni sabe saltar todavía: ¡lo programas tú!\n\ngame.background = "#1c2a4a";\n\n// PASO 1: crea tu personaje\n\n\n// PASO 2: activa la gravedad y un suelo\n\n\n// PASO 3: salta con espacio (solo si está apoyado)\n\n\n// PASO 4: crea una plataforma y haz que se pueda pisar\n\n\n// PASO 5: una moneda que suma puntos al tocarla\n\n\ngame.onTick(() => {\n  // mover izquierda y derecha, etc.\n});\n',
   steps:[
     {t:'Paso 1: crea tu personaje', d:'Un emoji con tamaño propio.', code:'const yo = game.sprite("🧍", 60, 300);\nyo.falls = true;'},
     {t:'Paso 2: gravedad y suelo', d:'game.gravity tira hacia abajo y game.floor es la altura del suelo.', code:'game.gravity = 900;\ngame.floor = 400;'},
     {t:'Paso 3: salta', d:'onGround evita saltar en el aire. Prueba a quitarlo para tener salto infinito.', code:'game.onKey("space", () => { if (yo.onGround) yo.vy = -420; });\ngame.onTick(() => {\n  yo.vx = 0;\n  if (game.isDown("left")) yo.vx = -140;\n  if (game.isDown("right")) yo.vx = 140;\n});'},
     {t:'Paso 4: una plataforma', d:'standOn apoya al personaje encima si cae sobre ella.', code:'const plat = game.sprite("rect", 220, 320, {w:120, h:16, color:"#7ac70c"});\ngame.collide(yo, plat, () => yo.standOn(plat));'},
     {t:'Paso 5: una moneda', d:'collide llama a tu función cuando se tocan.', code:'const moneda = game.sprite("🪙", 220, 285);\ngame.collide(yo, moneda, () => { game.score += 1; game.sound(880, 80); moneda.remove(); });'}
   ],
   challenges:[
     {id:'pla1', text:'Crea a tu personaje', ok:r=>r.n>=1},
     {id:'pla2', text:'Activa la gravedad (game.gravity) y haz que algo caiga', ok:r=>r.gravity>0 && (r.falls||0)>=1},
     {id:'pla3', text:'Haz que salte con la barra espaciadora', ok:r=>(r.keys||[]).includes('space') && (r.fired.space||0)>0},
     {id:'pla4', text:'Toca algo con game.collide (plataforma o moneda)', ok:r=>(r.hits||0)>0},
     {id:'pla5', text:'Consigue 3 puntos', ok:r=>r.score>=3}
   ]},
  {id:'esquiva', icon:'🚀', name:'Esquiva y dispara', desc:'Una nave, enemigos que caen y tus propios disparos.',
   code:'// 🚀 ESQUIVA Y DISPARA\n// Arriba caen rocas. Tú decides cómo se mueve la nave y cómo dispara.\n\ngame.background = "#0b1020";\n\n// PASO 1: crea tu nave abajo en el centro\n\n\n// PASO 2: muévela con ← y →\n\n\n// PASO 3: haz que aparezcan rocas cada segundo (game.every)\n\n\n// PASO 4: un botón de disparo\n\n\n// PASO 5: si una roca toca la nave, termina el juego\n\n\ngame.onTick(() => {\n  // revisa aquí qué rocas salieron de la pantalla\n});\n',
   steps:[
     {t:'Paso 1: crea tu nave', d:'Abajo y al centro: la pantalla mide 360 × 420.', code:'const nave = game.sprite("🚀", 180, 380);'},
     {t:'Paso 2: muévela', d:'isDown revisa la tecla en cada fotograma.', code:'game.onTick(() => {\n  nave.vx = 0;\n  if (game.isDown("left")) nave.vx = -200;\n  if (game.isDown("right")) nave.vx = 200;\n});'},
     {t:'Paso 3: rocas que caen', d:'every repite su función. random da una posición distinta cada vez.', code:'const rocas = [];\ngame.every(1, () => {\n  const r = game.sprite("🪨", random(20, 340), -20);\n  r.vy = random(80, 200);\n  rocas.push(r);\n});'},
     {t:'Paso 4: botón de disparo', d:'Cada disparo es un sprite que sube.', code:'const balas = [];\ngame.addButton("💥 Disparar", () => {\n  const b = game.sprite("rect", nave.x, nave.y - 24, {w:6, h:16, color:"#ffd04d"});\n  b.vy = -400;\n  balas.push(b);\n  game.sound(660, 60);\n});'},
     {t:'Paso 5: choques', d:'Bala contra roca suma puntos. Roca contra nave termina el juego.', code:'game.collide(balas, rocas, (b, r) => { b.remove(); r.remove(); game.score += 1; });\ngame.collide(nave, rocas, () => game.over("¡Te alcanzó una roca! Puntos: " + game.score));'}
   ],
   challenges:[
     {id:'esq1', text:'Crea tu nave', ok:r=>r.n>=1},
     {id:'esq2', text:'Muévela con el teclado o con tus botones', ok:r=>(r.ticks||0)>30 && (((r.fired.left||0)+(r.fired.right||0)+(r.btnFired||0)>0) || (r.down||0)>0)},
     {id:'esq3', text:'Haz que aparezcan enemigos solos (game.every)', ok:r=>(r.timers||0)>=1 && r.n>=2},
     {id:'esq4', text:'Añade un botón de disparo y púlsalo', ok:r=>(r.buttons||[]).length>=1 && (r.btnFired||0)>0},
     {id:'esq5', text:'Consigue 5 puntos', ok:r=>r.score>=5}
   ]},
  {id:'blanco', icon:'⬜', name:'Lienzo en blanco', desc:'Nada de nada. Inventa el juego que quieras.',
   code:'// ⬜ LIENZO EN BLANCO\n// Aquí no hay nada. Mira la guía 📖 y crea lo que imagines.\n// Idea: un sprite, una tecla que lo mueva y un botón que haga algo loco.\n\n',
   steps:[
     {t:'Paso 1: crea tu personaje', d:'Un emoji sirve de personaje.', code:'const yo = game.sprite("🐸", 180, 210);'},
     {t:'Paso 2: muévelo con una tecla', d:'Tú eliges la tecla y cuánto se mueve.', code:'game.onKey("right", () => { yo.x += 20; });'},
     {t:'Paso 3: un botón inventado por ti', d:'Puede hacer cualquier cosa: teletransportar, crecer, cambiar el fondo…', code:'game.addButton("✨ Magia", () => { yo.w *= 1.3; yo.h *= 1.3; game.background = "#" + random(100, 999); });'}
   ],
   challenges:[
     {id:'bla1', text:'Crea un sprite', ok:r=>r.n>=1},
     {id:'bla2', text:'Muévelo con una tecla que elijas', ok:r=>Object.values(r.fired||{}).some(v=>v>0)},
     {id:'bla3', text:'Inventa un botón y púlsalo', ok:r=>(r.buttons||[]).length>=1 && (r.btnFired||0)>0}
   ]}
];

/* Guardia de bucles: inserta __lg() al abrir el cuerpo { } de while/for/do. Salta cadenas, plantillas y comentarios.
   shortcut: bucles sin llaves (while(x) y++;) y regex con comillas no se vigilan; los cubre el vigilante del padre solo si el iframe es otro proceso. */
function wsGuard(src){
  let out = '', i = 0, m;
  const n = src.length;
  const skipStr = (j, q) => { for(j++; j < n && src[j] !== q; j++) if(src[j] === '\\') j++; return j + 1; };
  const ws = (j) => { while(j < n && /\s/.test(src[j])) j++; return j; };
  while(i < n){
    const c = src[i];
    if(c === '"' || c === "'" || c === '`'){ const j = skipStr(i, c); out += src.slice(i, j); i = j; continue; }
    if(c === '/' && (src[i+1] === '/' || src[i+1] === '*')){
      let j = src[i+1] === '/' ? src.indexOf('\n', i) : src.indexOf('*/', i + 2) + 2;
      if(j < 2 || (src[i+1] === '/' && j < 0)) j = n; out += src.slice(i, j); i = j; continue;
    }
    if(/[A-Za-z_$]/.test(c)){
      let e = i; while(e < n && /[\w$]/.test(src[e])) e++;
      const w = src.slice(i, e);
      if((w === 'while' || w === 'for' || w === 'do') && !/[\w$.]/.test(src[i-1] || '')){
        let j = e;
        if(w !== 'do'){
          j = ws(j);
          if(src[j] === '('){ let d = 0; for(; j < n; j++){ const ch = src[j]; if(ch === '"' || ch === "'" || ch === '`') j = skipStr(j, ch) - 1; else if(ch === '(') d++; else if(ch === ')' && --d === 0){ j++; break; } } }
        }
        const k = ws(j);
        if(src[k] === '{'){ out += src.slice(i, k + 1) + '__lg();'; i = k + 1; } else { out += src.slice(i, j); i = j; }
        continue;
      }
      out += w; i = e; continue;
    }
    out += c; i++;
  }
  return out;
}

/* Motor que corre DENTRO del iframe (se serializa con toString). Nunca toca la página: sin allow-same-origin. */
function wsRuntime(CFG, OFF){
  const W = 360, H = 420;
  const cv = document.getElementById('c'), cx = cv.getContext('2d'), bar = document.getElementById('bar'), errBox = document.getElementById('err');
  const NORM = {arrowup:'up', arrowdown:'down', arrowleft:'left', arrowright:'right', ' ':'space', spacebar:'space', 'arriba':'up', 'abajo':'down', 'izquierda':'left', 'derecha':'right', 'espacio':'space'};
  const nk = k => { k = String(k).toLowerCase(); return NORM[k] || k; };
  const down = {}, keyFns = [], ticks = [], cols = [], timers = [], sprites = [];
  const R = {n:0, buttons:[], keys:[], fired:{}, btnFired:0, ticks:0, score:0, gravity:0, falls:0, hits:0, timers:0, sounds:0, down:0};
  let lg = 0;
  window.__lg = () => { if (++lg > 3e6) { lg = 0; const e = new Error('bucle'); e.name = 'Bucle'; throw e; } };
  let dead = false, last = 0, over = null, say = null, ac = null, t0 = 0;
  const post = (o) => { try { if (parent !== window) parent.postMessage(Object.assign({cq:CFG.nonce}, o), '*'); } catch (e) {} };
  const fail = (e) => {
    if (dead) return; dead = true;
    const m = /:(\d+):\d+/.exec(String(e && e.stack || ''));
    const line = m ? Math.max(1, +m[1] - OFF) : 0;
    const name = String(e && e.name || 'Error'), msg = String(e && e.message || e);
    errBox.textContent = '⚠ ' + (line ? 'Línea ' + line + ': ' : '') + name + ': ' + msg;
    post({t:'err', name, msg, line});
  };
  const need = (ok, msg) => { if (!ok) { const e = new Error(msg); e.name = 'Taller'; throw e; } };
  const safe = (fn, a, b) => { if (dead) return; lg = 0; try { fn(a, b); } catch (e) { fail(e); } };
  window.onerror = (msg, src, line, col, err) => {
    if (dead) return true; dead = true;
    const nm = err && err.name || (/^(?:Uncaught )?(\w*Error)/.exec(msg) || [])[1] || 'Error';
    const text = String(err && err.message || msg).replace(/^Uncaught \w*Error: /, '');
    const ln = Math.max(1, (+line || 0) - OFF);
    errBox.textContent = '⚠ Línea ' + ln + ': ' + nm + ': ' + text;
    post({t:'err', name:nm, msg:text, line:ln});
    return true;
  };
  class Sprite {
    constructor(shape, x, y, o) {
      this.shape = String(shape == null ? 'rect' : shape);
      const emo = this.shape !== 'rect' && this.shape !== 'circle';
      this.x = +x || 0; this.y = +y || 0; this.vx = 0; this.vy = 0; this.w = emo ? 36 : 40; this.h = emo ? 36 : 40;
      this.color = '#38e0ff'; this.falls = false; this.bounce = 0; this.friction = 0; this.angle = 0; this.hidden = false; this.onGround = false; this.removed = false;
      if (typeof o === 'number') { this.w = this.h = o; } else if (o && typeof o === 'object') { for (const k of ['w','h','color','falls','bounce','friction','angle','vx','vy','hidden']) if (k in o) this[k] = o[k]; }
    }
    remove() { this.removed = true; }
    touches(o) { return !!o && !o.removed && Math.abs(this.x - o.x) < (this.w + o.w) / 2 && Math.abs(this.y - o.y) < (this.h + o.h) / 2; }
    standOn(o) { if (this.vy >= 0 && this.y <= o.y) { this.y = o.y - o.h / 2 - this.h / 2; this.vy = 0; this.onGround = true; } }
  }
  const game = {
    width: W, height: H, gravity: 0, floor: null, score: 0, background: '#0b1020', sprites,
    camera: {x: 0, y: 0, target: null, follow(s) { this.target = s || null; }},
    sprite(shape, x, y, o) { const s = new Sprite(shape, x, y, o); sprites.push(s); return s; },
    onKey(key, fn, hold) { need(key != null && typeof fn === 'function', 'game.onKey necesita una tecla y una función: game.onKey("up", () => { ... })'); keyFns.push({k:nk(key), fn, hold:!!hold}); if (!R.keys.includes(nk(key))) R.keys.push(nk(key)); },
    isDown(key) { return !!down[nk(key)]; },
    addButton(label, fn, hold) {
      need(typeof fn === 'function', 'game.addButton necesita un texto y una función: game.addButton("Turbo", () => { ... })');
      const b = document.createElement('button'); b.type = 'button'; b.textContent = String(label); b.setAttribute('aria-label', String(label));
      let held = 0;
      const fire = () => { R.btnFired++; safe(fn); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); fire(); if (hold) held = 1; });
      const up = () => { held = 0; };
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, up));
      b.addEventListener('click', (e) => { if (e.detail === 0) fire(); });   // teclado: Enter o espacio
      b.tick = () => { if (held) fire(); };
      bar.appendChild(b); R.buttons.push(String(label)); btns.push(b);
    },
    onTick(fn) { need(typeof fn === 'function', 'game.onTick necesita una función'); ticks.push(fn); },
    every(sec, fn) { need(+sec > 0 && typeof fn === 'function', 'game.every(segundos, función)'); timers.push({t:+sec, left:+sec, fn}); R.timers = timers.length; },
    collide(a, b, fn) { need(a && b && typeof fn === 'function', 'game.collide(a, b, función)'); cols.push({a, b, fn}); },
    say(text, secs) { say = {text: String(text), left: +secs || 2}; },
    over(text) { over = String(text == null ? 'Fin del juego' : text); },
    stop() { dead = true; },
    sound(f, ms) {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = Math.min(4000, Math.max(40, +f || 440)); g.gain.value = 0.05; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + Math.min(1, Math.max(0.02, (+ms || 120) / 1000))); } catch (e) {}
      R.sounds++;
    },
    random: (a, b) => { if (b === undefined) { b = a; a = 0; } a = Math.ceil(+a || 0); b = Math.floor(+b || 0); return a + Math.floor(Math.random() * (b - a + 1)); }
  };
  const btns = [];
  window.game = game; window.random = game.random;
  const list = x => Array.isArray(x) ? x : [x];
  const step = (dt) => {
    R.ticks++;
    for (const k in down) if (down[k]) for (const h of keyFns) if (h.hold && h.k === k) { R.fired[k] = (R.fired[k] || 0) + 1; safe(h.fn); }
    btns.forEach(b => b.tick());
    ticks.forEach(fn => safe(fn, dt));
    for (const t of timers) { t.left -= dt; if (t.left <= 0) { t.left += t.t; safe(t.fn); } }
    const g = +game.gravity || 0;
    for (const s of sprites) {
      if (s.removed) continue;
      s.onGround = false;
      if (s.falls) s.vy += g * dt;
      if (s.friction > 0) { const f = Math.max(0, 1 - s.friction * dt); s.vx *= f; s.vy *= s.falls ? 1 : f; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.falls && game.floor != null && s.y + s.h / 2 > game.floor) { s.y = game.floor - s.h / 2; s.vy = Math.abs(s.vy) > 60 && s.bounce > 0 ? -s.vy * s.bounce : 0; s.onGround = true; }
    }
    for (const c of cols) for (const a of list(c.a)) for (const b of list(c.b)) {
      if (a && b && a !== b && !a.removed && !b.removed && a.touches(b)) { R.hits++; safe(c.fn, a, b); }
    }
    for (let i = sprites.length - 1; i >= 0; i--) if (sprites[i].removed || Math.abs(sprites[i].x) > 5000 || Math.abs(sprites[i].y) > 5000) sprites.splice(i, 1);
    if (sprites.length > 400) sprites.splice(0, sprites.length - 400);   // tope: un bucle que crea sprites sin parar no cuelga la página
    const c = game.camera;
    if (c.target && !c.target.removed) { c.x = c.target.x - W / 2; c.y = c.target.y - H / 2; }
    if (say) { say.left -= dt; if (say.left <= 0) say = null; }
    if (over !== null) dead = true;
  };
  const draw = () => {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.fillStyle = String(game.background); cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(-Math.round(+game.camera.x || 0), -Math.round(+game.camera.y || 0));
    if (game.floor != null) { cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(-5000, game.floor, 10000, 5000); }
    for (const s of sprites) {
      if (s.hidden) continue;
      cx.save(); cx.translate(s.x, s.y); if (s.angle) cx.rotate(s.angle * Math.PI / 180);
      if (s.shape === 'rect') { cx.fillStyle = String(s.color); cx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); }
      else if (s.shape === 'circle') { cx.fillStyle = String(s.color); cx.beginPath(); cx.ellipse(0, 0, s.w / 2, s.h / 2, 0, 0, 7); cx.fill(); }
      else { cx.font = Math.round(s.h) + 'px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(s.shape, 0, 2); }
      cx.restore();
    }
    cx.restore();
    cx.font = 'bold 18px sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'top'; cx.fillStyle = '#fff'; cx.fillText('⭐ ' + game.score, 10, 8);
    if (say || over !== null) {
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(0, H / 2 - 30, W, 60);
      cx.fillStyle = '#fff'; cx.fillText(String(over !== null ? over : say.text).slice(0, 40), W / 2, H / 2 - 10);
    }
  };
  const loop = (now) => {
    lg = 0; if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dead) { step(dt); }
    draw();
    if (!dead || over !== null) requestAnimationFrame(loop);
  };
  const keyEv = (e, v) => {
    if (e.target && e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    const k = nk(e.key);
    if (['up', 'down', 'left', 'right', 'space'].includes(k)) e.preventDefault();
    if (v && !down[k]) { R.down++; for (const h of keyFns) if (!h.hold && h.k === k) { R.fired[k] = (R.fired[k] || 0) + 1; safe(h.fn); } }
    down[k] = v;
  };
  addEventListener('keydown', e => keyEv(e, true));
  addEventListener('keyup', e => keyEv(e, false));
  addEventListener('blur', () => { for (const k in down) down[k] = false; });
  cv.addEventListener('pointerdown', () => cv.focus());
  setInterval(() => {
    post({t:'hb'});
    R.n = sprites.length; R.score = +game.score || 0; R.gravity = +game.gravity || 0; R.falls = sprites.filter(s => s.falls).length;
    post({t:'rep', rep:R, dead});
  }, 250);
  addEventListener('load', () => { requestAnimationFrame(loop); post({t:'ready'}); });
}
