/* Arcade 2 (datos + lógica pura): Café Code, Fábrica de bits, Ritmo de código y Aventura de texto.
   Todo lo que decide un resultado es puro y sin DOM: así lo prueba el validador en Node y así lo reproduce el hilo principal
   sin fiarse nunca de un veredicto del Worker. */

/* =====================================================================
   1. CAFÉ CODE
   ===================================================================== */
const CAFE_API = [
 ['cafe(tamaño, azúcares)', 'Prepara un café. Tamaños: "chico", "mediano", "grande".'],
 ['batir(x)', 'Bate algo: huevos, masa, crema.'],
 ['tostar(x)', 'Tuesta pan o granos.'],
 ['servir(x)', 'Pone algo en la mesa: "zumo", "tarta", "caliente".'],
 ['hornear()', 'Hornea una bandeja.'],
 ['cobrar(euros)', 'Cobra al cliente.']
];
/* Recetas: funciones que el jugador define una vez y luego puede llamar. La versión de referencia es la que usan los pedidos. */
const CAFE_RECIPES = {
  doble:  {code:'function doble(n){return n*2}', sig:'doble(n)', what:'devuelve el doble de n'},
  combo:  {code:'function combo(a,b){return a+b}', sig:'combo(a, b)', what:'suma a y b'},
  total:  {code:'function total(precio,n){return precio*n}', sig:'total(precio, n)', what:'precio por cantidad'},
  esPar:  {code:'function esPar(n){return n%2===0}', sig:'esPar(n)', what:'dice si n es par'},
  propina:{code:'function propina(c){return c/10}', sig:'propina(c)', what:'el 10 % de la cuenta'},
  saludo: {code:'function saludo(nombre){return "Hola "+nombre}', sig:'saludo(nombre)', what:'devuelve "Hola " y el nombre'}
};
/* Normalización de las llamadas tecleadas: sin espacios, comillas simples = dobles, sin ; final. */
function cafeNorm(s){ return String(s == null ? '' : s).replace(/\s+/g, '').replace(/'/g, '"').replace(/;+$/, ''); }
function cafeSameCall(typed, order){ const t = cafeNorm(typed); return order.ok.indexOf(t) >= 0; }

/* Pedidos. tier 1: llamar funciones (coincidencia con lista); 2: expresiones y if; 3: definir recetas; 4: bucles.
   kind 'run': se ejecuta en el sandbox con varios escenarios y el hilo principal compara los resultados. */
const C1 = (say, show, why, extra) => Object.assign({tier:1, kind:'call', concept:'core.funciones', say, show, ok:[show].concat((extra || [])).map(cafeNorm), why}, {});
const CX = (say, ref, scen, why, o) => Object.assign({tier:2, kind:'run', mode:'expr', concept:'core.operadores', say, ref, scen, why, must:/[-+*\/%]/, tip:'Escribe la cuenta con operadores.'}, o || {});
const CA = (tier, concept, say, ref, scen, why, o) => Object.assign({tier, kind:'run', mode:'acts', concept, say, ref, scen, why}, o || {});
const CF = (name, say, tests, ref, why) => ({tier:3, kind:'run', mode:'fn', concept:'core.funciones', say, name, tests, ref, why, define:name, tip:'Define la función con function o con =>.'});
const CAFE_ORDERS = [
 /* Nivel 1: llamar a funciones que ya existen */
 C1('☕ Un café grande con 2 azúcares', 'cafe("grande", 2)', 'cafe recibe el tamaño (texto entre comillas) y cuántos azúcares (un número).'),
 C1('☕ Un café chico sin azúcar', 'cafe("chico", 0)', 'Un 0 como azúcares significa "sin azúcar". Los textos van entre comillas, los números no.'),
 C1('☕ Café mediano con 1 azúcar', 'cafe("mediano", 1)', 'Los argumentos van entre paréntesis y separados por comas.'),
 C1('☕ Café grande con 3 azúcares', 'cafe("grande", 3)', 'El primer argumento es el tamaño y el segundo, los azúcares.'),
 C1('☕ Un café chico con 2 azúcares', 'cafe("chico", 2)', 'Llamar a una función es escribir su nombre y sus argumentos entre paréntesis.'),
 C1('🍳 Huevos revueltos: bate los huevos', 'batir(huevos)', 'huevos es el nombre de algo que ya existe, por eso va sin comillas.', ['batir("huevos")']),
 C1('🥞 Bate la masa de las tortitas', 'batir(masa)', 'batir(masa) le pasa la masa a la función batir.', ['batir("masa")']),
 C1('🍰 Bate la crema', 'batir(crema)', 'Los nombres sin comillas se buscan como variables; con comillas son texto.', ['batir("crema")']),
 C1('🍞 Una tostada de pan', 'tostar(pan)', 'tostar necesita saber qué tostar: le pasas pan entre paréntesis.', ['tostar("pan")']),
 C1('🥐 Hornea un croissant', 'hornear()', 'Si una función no necesita datos, los paréntesis van vacíos pero siguen ahí.'),
 C1('🧁 Hornea la bandeja de magdalenas', 'hornear()', 'Los paréntesis son lo que ejecuta la función: sin ellos solo la nombras.'),
 C1('🥤 Sirve un zumo', 'servir("zumo")', 'Un texto entre comillas se pasa tal cual a la función.', ["servir(zumo)"]),
 C1('🍰 Sirve la tarta', 'servir("tarta")', 'servir("tarta") pone la tarta en la mesa.'),
 C1('💶 El cliente paga 4 euros', 'cobrar(4)', 'Un número se escribe sin comillas.'),
 C1('💶 Cobra 7 euros', 'cobrar(7)', 'cobrar(7): el argumento es el número de euros.'),
 C1('💶 Son 12 euros, cóbralos', 'cobrar(12)', 'Los números se escriben tal cual dentro de los paréntesis.'),
 C1('☕ Café mediano sin azúcar', 'cafe("mediano", 0)', 'El orden de los argumentos importa: primero el tamaño y luego los azúcares.'),
 C1('🍞 Tuesta los granos de café', 'tostar("granos")', 'Entre comillas es texto: "granos".', ['tostar(granos)']),
 /* Nivel 2: expresiones y condiciones */
 CX('💶 3 cafés a 2 euros cada uno. Escribe la cuenta', '3 * 2', [{pre:'', want:6}], 'El * multiplica: 3 cafés por 2 euros son 6.'),
 CX('💶 4 tartas a 3 euros. Escribe la cuenta', '4 * 3', [{pre:'', want:12}], 'Una expresión se calcula y da un valor: 4 * 3 vale 12.'),
 CX('💶 Un café de 2 y una tarta de 5. Suma la cuenta', '2 + 5', [{pre:'', want:7}], 'El + suma números: 2 + 5 vale 7.'),
 CX('💶 Pagan con 10 y cuesta 7. Calcula el cambio', '10 - 7', [{pre:'', want:3}], 'El - resta: 10 - 7 vale 3.'),
 CX('🧮 Tienes precio y cantidad. Calcula el total', 'precio * cantidad', [{pre:'precio=3;cantidad=4;', want:12}, {pre:'precio=5;cantidad=2;', want:10}], 'precio y cantidad son variables: la expresión usa lo que valgan en ese momento.'),
 CX('🧮 Hay tazas y mesas. ¿Cuántas tazas en total?', 'tazas * mesas', [{pre:'tazas=4;mesas=3;', want:12}, {pre:'tazas=2;mesas=5;', want:10}], 'Multiplicar variables funciona igual que multiplicar números.'),
 CX('💶 El cliente da pago y la cuenta vale cuenta. Calcula el cambio', 'pago - cuenta', [{pre:'pago=20;cuenta=14;', want:6}, {pre:'pago=10;cuenta=9;', want:1}], 'Con variables, la misma expresión sirve para cualquier cliente.'),
 CX('🍪 Reparte galletas entre 3 mesas. ¿Cuántas sobran?', 'galletas % 3', [{pre:'galletas=10;', want:1}, {pre:'galletas=12;', want:0}], 'El % da el resto de una división.'),
 CX('💸 Propina del 10 % sobre cuenta', 'cuenta * 0.1', [{pre:'cuenta=50;', want:5}, {pre:'cuenta=20;', want:2}], 'Un 10 % es multiplicar por 0.1 (o dividir entre 10).'),
 CX('👋 Saluda: "Hola " seguido del nombre', '"Hola " + nombre', [{pre:'nombre="Ana";', want:'Hola Ana'}, {pre:'nombre="Leo";', want:'Hola Leo'}], 'El + también une textos.', {must:/\+/, tip:'Une el texto con el nombre usando +.'}),
 CA(2, 'core.condicionales', '🥶 Si frio es verdadero, sirve "caliente"', 'if(frio) servir("caliente")', [{pre:'frio=true;', want:['servir:caliente']}, {pre:'frio=false;', want:[]}], 'Un if solo ejecuta su acción cuando la condición es verdadera.', {must:/\bif\b/, tip:'Empieza con if (condición) y luego la acción.'}),
 CA(2, 'core.condicionales', '🥛 Si hayLeche, prepara cafe("grande", 1)', 'if(hayLeche) cafe("grande", 1)', [{pre:'hayLeche=true;', want:['cafe:grande:1']}, {pre:'hayLeche=false;', want:[]}], 'La condición va entre paréntesis justo después de if.', {must:/\bif\b/, tip:'if (condición) acción.'}),
 CA(2, 'core.condicionales', '💶 Si cuenta > 10, cobra la cuenta', 'if(cuenta > 10) cobrar(cuenta)', [{pre:'cuenta=15;', want:['cobrar:15']}, {pre:'cuenta=8;', want:[]}], 'Comparar con > da true o false, y el if decide con eso.', {must:/\bif\b/, tip:'if (cuenta > 10) y cobra.'}),
 CA(2, 'core.condicionales', '🍞 Si hayPan, tuesta el pan', 'if(hayPan) tostar(pan)', [{pre:'hayPan=true;', want:['tostar:pan']}, {pre:'hayPan=false;', want:[]}], 'Sin llaves, el if gobierna solo la siguiente orden.', {must:/\bif\b/, tip:'if (condición) acción.'}),
 CA(2, 'core.condicionales', '🥶 Si frio sirve "caliente"; si no, sirve "fresco"', 'if(frio) servir("caliente"); else servir("fresco")', [{pre:'frio=true;', want:['servir:caliente']}, {pre:'frio=false;', want:['servir:fresco']}], 'else es el camino alternativo cuando la condición es falsa.', {must:/\belse\b/, tip:'Usa if (...) ...; else ...'}),
 /* Nivel 3: definir recetas */
 CF('doble', '📘 Receta nueva: crea doble(n), que devuelva el doble de n', [{call:'doble(3)', want:6}, {call:'doble(10)', want:20}, {call:'doble(0)', want:0}], 'function doble(n){ return n*2 }', 'Una función guarda una receta: recibe n y return devuelve el resultado.'),
 CF('combo', '📘 Receta nueva: crea combo(a, b), que devuelva a + b', [{call:'combo(2,3)', want:5}, {call:'combo(10,5)', want:15}], 'function combo(a,b){ return a+b }', 'Una función puede recibir varios datos separados por comas.'),
 CF('total', '📘 Receta nueva: crea total(precio, n), precio por n', [{call:'total(3,4)', want:12}, {call:'total(5,2)', want:10}], 'function total(precio,n){ return precio*n }', 'Los nombres entre paréntesis son los datos que recibe la función.'),
 CF('esPar', '📘 Receta nueva: crea esPar(n), true si n es par', [{call:'esPar(4)', want:true}, {call:'esPar(7)', want:false}, {call:'esPar(0)', want:true}], 'function esPar(n){ return n%2===0 }', 'Una función puede devolver true o false.'),
 CF('propina', '📘 Receta nueva: crea propina(c), el 10 % de c', [{call:'propina(50)', want:5}, {call:'propina(20)', want:2}], 'function propina(c){ return c/10 }', 'return envía el resultado a quien llamó a la función.'),
 CF('saludo', '📘 Receta nueva: crea saludo(nombre) → "Hola " + nombre', [{call:'saludo("Ana")', want:'Hola Ana'}, {call:'saludo("Leo")', want:'Hola Leo'}], 'function saludo(nombre){ return "Hola "+nombre }', 'Una función de texto: une "Hola " con el dato que recibe.'),
 /* Nivel 3: usar recetas (solo si ya las tienes). Clientes con prisa. */
 CX('⚡ Con prisa: el doble de 7 cafés. ¡Usa tu receta doble()!', 'doble(7)', [{pre:'', want:14}], 'Llamar a tu receta es mucho más corto que repetir la cuenta.', {tier:3, recipe:'doble', rush:true, must:null, tip:'Llama a doble(...).'}),
 CX('⚡ Con prisa: el doble de n. ¡Usa doble()!', 'doble(n)', [{pre:'n=6;', want:12}, {pre:'n=11;', want:22}], 'Las funciones se reutilizan con datos distintos.', {tier:3, recipe:'doble', rush:true, must:/doble\(/, tip:'Llama a doble(n).'}),
 CX('⚡ Con prisa: combo de 12 y 30', 'combo(12, 30)', [{pre:'', want:42}], 'Una función guardada se llama con otros argumentos las veces que haga falta.', {tier:3, recipe:'combo', rush:true, must:/combo\(/, tip:'Llama a combo(a, b).'}),
 CX('⚡ Con prisa: total de 6 a 4 euros', 'total(6, 4)', [{pre:'', want:24}], 'total(6, 4) es la receta total con precio 6 y cantidad 4.', {tier:3, recipe:'total', rush:true, must:/total\(/, tip:'Llama a total(precio, n).'}),
 CX('⚡ Con prisa: la propina de 80 euros', 'propina(80)', [{pre:'', want:8}], 'Tu función propina te evita recordar la cuenta.', {tier:3, recipe:'propina', rush:true, must:/propina\(/, tip:'Llama a propina(c).'}),
 CX('⚡ Con prisa: saluda a Marta', 'saludo("Marta")', [{pre:'', want:'Hola Marta'}], 'Pasas "Marta" como dato y la receta hace el resto.', {tier:3, recipe:'saludo', rush:true, must:/saludo\(/, tip:'Llama a saludo("Marta").'}),
 /* Nivel 4: bucles para tandas */
 CA(4, 'core.bucles', '🧁 Hornea 3 bandejas con un bucle', 'for(let i=0;i<3;i++) hornear()', [{pre:'', want:['hornear', 'hornear', 'hornear']}], 'for repite: empieza en 0, sigue mientras i<3 y sube i en cada vuelta.', {must:/\b(for|while)\b/, tip:'for (let i=0; i<3; i++) hornear()'}),
 CA(4, 'core.bucles', '🥚 Bate la masa 4 veces con un bucle', 'for(let i=0;i<4;i++) batir(masa)', [{pre:'', want:['batir:masa', 'batir:masa', 'batir:masa', 'batir:masa']}], 'El cuerpo del bucle se ejecuta una vez por vuelta: 4 vueltas, 4 batidos.', {must:/\b(for|while)\b/, tip:'for (let i=0; i<4; i++) ...'}),
 CA(4, 'core.bucles', '🥤 Sirve zumo a n mesas con un bucle', 'for(let i=0;i<n;i++) servir("zumo")', [{pre:'n=2;', want:['servir:zumo', 'servir:zumo']}, {pre:'n=4;', want:['servir:zumo', 'servir:zumo', 'servir:zumo', 'servir:zumo']}], 'Si el límite es una variable, el bucle se adapta a cada día.', {must:/\b(for|while)\b/, tip:'for (let i=0; i<n; i++) ...'}),
 CA(4, 'core.bucles', '🥐 Hornea n bandejas con un bucle', 'for(let i=0;i<n;i++) hornear()', [{pre:'n=2;', want:['hornear', 'hornear']}, {pre:'n=5;', want:['hornear', 'hornear', 'hornear', 'hornear', 'hornear']}], 'i<n repite exactamente n veces cuando i empieza en 0.', {must:/\b(for|while)\b/, tip:'for (let i=0; i<n; i++) ...'}),
 CA(4, 'core.bucles', '☕ Prepara 3 cafés grandes con 1 azúcar', 'for(let i=0;i<3;i++) cafe("grande", 1)', [{pre:'', want:['cafe:grande:1', 'cafe:grande:1', 'cafe:grande:1']}], 'Un bucle te ahorra escribir la misma orden varias veces.', {must:/\b(for|while)\b/, tip:'for (let i=0; i<3; i++) ...'}),
 CA(4, 'core.bucles', '👥 Mientras cola > 0, sirve zumo y baja cola', 'while(cola > 0){ servir("zumo"); cola-- }', [{pre:'cola=3;', want:['servir:zumo', 'servir:zumo', 'servir:zumo']}, {pre:'cola=1;', want:['servir:zumo']}], 'while repite mientras la condición sea verdadera; cola-- la va acercando al final.', {must:/\bwhile\b/, tip:'while (cola > 0) { ... cola-- }'}),
 CA(4, 'core.arrays', '🍽️ Sirve cada plato de la lista platos', 'for(const p of platos) servir(p)', [{pre:'platos=["sopa","pan"];', want:['servir:sopa', 'servir:pan']}, {pre:'platos=["té"];', want:['servir:té']}], 'for...of recorre una lista elemento por elemento.', {must:/\bfor\b/, tip:'for (const p of platos) ...'}),
 CA(4, 'core.bucles', '🧁 Hornea 2 bandejas y sirve tarta, 3 veces', 'for(let i=0;i<3;i++){ hornear(); hornear(); servir("tarta") }', [{pre:'', want:['hornear', 'hornear', 'servir:tarta', 'hornear', 'hornear', 'servir:tarta', 'hornear', 'hornear', 'servir:tarta']}], 'Con llaves, el bucle repite varias órdenes juntas.', {must:/\bfor\b/, tip:'for (...) { orden; orden; orden }'})
];
CAFE_ORDERS.forEach((o, i) => { o.id = 'q' + i; });
const CAFE_UPS = [
 {id:'mesas',  name:'Más mesas', emoji:'🪑', costs:[25, 60, 110], desc:'Más mesas llenas de clientes en tu café.'},
 {id:'deco',   name:'Plantas y luces', emoji:'🪴', costs:[20, 50, 90], desc:'Un café más bonito y acogedor.'},
 {id:'maquina',name:'Cafetera pro', emoji:'☕', costs:[40, 100], desc:'Una cafetera reluciente en la barra.'},
 {id:'toldo',  name:'Toldo a rayas', emoji:'⛱️', costs:[30, 80], desc:'Un toldo vistoso en la entrada.'},
 {id:'cartel', name:'Cartel luminoso', emoji:'🪧', costs:[45], desc:'Tu café ya tiene nombre en luces.'}
];
const CAFE_PATIENCE = {1:24000, 2:30000, 3:36000, 4:34000};
function cafeMaxTier(day){ return Math.max(1, Math.min(4, Math.floor(day) || 1)); }
/* Elige el siguiente pedido (puro salvo por rng). recipes = {nombre:1}; used = {id:1}. */
function cafePick(day, recipes, used, rng){
  const max = cafeMaxTier(day);
  const tier = (max > 1 && rng() < 0.5) ? max : 1 + Math.floor(rng() * max);
  const ok = o => {
    if(o.tier !== tier) return false;
    if(o.recipe && !recipes[o.recipe]) return false;
    if(o.define && recipes[o.define]) return false;
    return true;
  };
  let c = CAFE_ORDERS.filter(o => ok(o) && !used[o.id]);
  if(!c.length) c = CAFE_ORDERS.filter(ok);
  if(!c.length) c = CAFE_ORDERS.filter(o => o.tier === 1);
  return c[Math.floor(rng() * c.length)];
}
function cafeStars(served, angry){ return served >= 8 && angry <= 1 ? 3 : (served >= 6 && angry <= 2 ? 2 : (served >= 3 ? 1 : 0)); }
/* Construye lo que se ejecuta en el sandbox. names={acts, brain} con nombres aleatorios. */
function cafePrelude(acts, recipes){
  const A = acts;
  let p = 'var ' + A + '=[];var huevos="huevos",masa="masa",pan="pan",crema="crema",zumo="zumo";' +
    'function cafe(t,a){' + A + '.push("cafe:"+t+":"+a)}function batir(x){' + A + '.push("batir:"+x)}function tostar(x){' + A + '.push("tostar:"+x)}' +
    'function servir(x){' + A + '.push("servir:"+x)}function hornear(){' + A + '.push("hornear")}function cobrar(x){' + A + '.push("cobrar:"+x)}';
  (recipes || []).forEach(r => { if(CAFE_RECIPES[r]) p += CAFE_RECIPES[r].code + ';'; });
  return p;
}
function cafeSyntaxOK(order, code){
  try{
    if(order.mode === 'expr'){ if(/[;{}`]/.test(code)) return 'En esta cuenta no hace falta ; ni llaves: escribe solo la expresión.'; new Function('return (' + code + '\n)'); }
    else new Function(code);
    return '';
  }catch(e){ return String((e && e.message) || e); }
}
function cafeBuild(order, code, recipes, names){
  names = names || {acts:'__a' + Math.random().toString(36).slice(2), brain:'__c' + Math.random().toString(36).slice(2)};
  code = String(code);
  if(order.mode === 'fn') return {prelude:'', code:code, tests:order.tests.map((t, i) => ({name:'t' + i, call:t.call, want:t.want}))};
  const A = names.acts, B = names.brain;
  const prelude = cafePrelude(A, recipes);
  if(order.mode === 'expr')
    return {prelude, code:'var ' + B + '=function(){return (\n' + code + '\n)};', tests:order.scen.map((s, i) => ({name:'e' + i, call:'(function(){' + s.pre + ' return ' + B + '()})()', want:s.want}))};
  return {prelude, code:'var ' + B + '=function(){\n' + code + '\n};', tests:order.scen.map((s, i) => ({name:'a' + i, call:'(function(){' + A + '.length=0;' + s.pre + ' ' + B + '();return ' + A + '.slice()})()', want:s.want}))};
}

/* =====================================================================
   2. FÁBRICA DE BITS (economía determinista)
   ===================================================================== */
/* stepFactory/fabCost/fabRate son autocontenidas: se serializan dentro del Worker y las reproduce el hilo principal.
   Acciones: ['p'] producir (0.5 s), ['b', id] comprar (0.05 s), ['w', s] esperar s segundos (1-60). */
const FAB_ITEMS = {
  robot:  {name:'Robot',         emoji:'🤖', rate:1,   cost:15,   grow:1.15},
  granja: {name:'Granja de bits',emoji:'🌾', rate:6,   cost:100,  grow:1.15},
  mina:   {name:'Mina de datos', emoji:'⛏️', rate:30,  cost:600,  grow:1.15},
  fabrica:{name:'Mega fábrica',  emoji:'🏭', rate:160, cost:3500, grow:1.15}
};
const FAB_IDS = ['robot', 'granja', 'mina', 'fabrica'];
const FAB_MAXACTS = 1500;
function fabCost(id, n){ var it = FAB_ITEMS[id]; return Math.ceil(it.cost * Math.pow(it.grow, n)); }
function fabRate(s){ var r = 0; for(var k in FAB_ITEMS) r += FAB_ITEMS[k].rate * (s.o[k] || 0); return r; }
function fabNew(start){
  var s = {bits:0, total:0, t:0, o:{}}; start = start || {};
  for(var k in FAB_ITEMS) s.o[k] = Math.max(0, Math.min(999, Math.floor(+(start.o && start.o[k]) || 0)));
  s.bits = Math.max(0, +start.bits || 0);
  return s;
}
function stepFactory(s, a){
  var n = {bits:s.bits, total:s.total, t:s.t, o:{}}, k;
  for(k in FAB_ITEMS) n.o[k] = s.o[k] || 0;
  var r = fabRate(n), dt = 0, gain = 0, ok = true;
  if(!a || !a.length) return {s:n, ok:false};
  if(a[0] === 'p'){ dt = 0.5; gain = 1; }
  else if(a[0] === 'b'){
    dt = 0.05;
    var id = a[1];
    if(typeof id === 'string' && Object.prototype.hasOwnProperty.call(FAB_ITEMS, id)){
      var c = fabCost(id, n.o[id]);
      if(n.bits >= c){ n.bits -= c; n.o[id]++; } else ok = false;
    } else ok = false;
  }
  else if(a[0] === 'w'){ dt = Math.max(0, Math.min(60, +a[1] || 0)); }
  else return {s:n, ok:false};
  var prod = gain + r * dt;
  n.bits += prod; n.total += prod; n.t += dt;
  return {s:n, ok:ok};
}
/* Código de acciones compacto: p, b0..b3, w12; repeticiones como p:10. */
function fabEncode(acts){
  var out = [], i = 0, tok = function(a){ return a[0] === 'p' ? 'p' : a[0] === 'b' ? 'b' + FAB_IDS.indexOf(a[1]) : 'w' + a[1]; };
  while(i < acts.length){
    var t = tok(acts[i]), j = i + 1;
    while(j < acts.length && tok(acts[j]) === t) j++;
    out.push(j - i > 1 ? t + ':' + (j - i) : t); i = j;
  }
  return out.join(',');
}
function fabDecode(str){
  if(typeof str !== 'string' || str.length > 12000) return null;
  if(str === '') return [];
  var acts = [], parts = str.split(',');
  for(var i = 0; i < parts.length; i++){
    var m = /^(p|b[0-3]|w([1-9]|[1-5][0-9]|60))(?::([0-9]{1,4}))?$/.exec(parts[i]);
    if(!m) return null;
    var cnt = m[3] ? parseInt(m[3], 10) : 1, a = m[1][0] === 'p' ? ['p'] : m[1][0] === 'b' ? ['b', FAB_IDS[+m[1][1]]] : ['w', parseInt(m[1].slice(1), 10)];
    if(cnt < 1 || acts.length + cnt > FAB_MAXACTS) return null;
    for(var c = 0; c < cnt; c++) acts.push(a);
  }
  return acts;
}
/* Reproduce la lista de acciones desde el estado inicial. Devuelve el historial (para animar) y cuándo se llegó a la meta. */
function fabReplay(start, acts, H, target){
  var s = fabNew(start), hist = [], reached = null, fails = 0, used = 0, a, r, i;
  var snap = function(){ var o = {}; for(var k in FAB_ITEMS) o[k] = s.o[k]; hist.push({t:s.t, bits:s.bits, total:s.total, o:o}); };
  snap();
  for(i = 0; i < acts.length && i < FAB_MAXACTS; i++){
    if(s.t >= H) break;
    a = acts[i];
    if(a[0] === 'w') a = ['w', Math.min(a[1], H - s.t)];
    var before = s;
    r = stepFactory(s, a); s = r.s; used++;
    if(!r.ok) fails++;
    snap();
    if(reached == null && target != null && s.total >= target) reached = s.total > before.total ? before.t + (target - before.total) / (s.total - before.total) * (s.t - before.t) : s.t;
  }
  var tail = 0;
  while(s.t < H - 1e-9){
    var rate = fabRate(s), step = Math.min(1, H - s.t);
    if(reached == null && target != null && rate > 0 && s.total + rate * step >= target) reached = s.t + (target - s.total) / rate;
    s = stepFactory(s, ['w', step]).s; tail++;
    if(tail % 5 === 0 || s.t >= H - 1e-9) snap();
  }
  return {final:s, hist:hist, reached:reached, fails:fails, used:used};
}
function fabLines(code){ return String(code).split('\n').filter(function(l){ return l.trim() !== '' && !/^\s*\/\//.test(l); }).length; }
function fabPrelude(start, getter, brain, H){
  return '(function(){' +
    'var FAB_ITEMS=' + JSON.stringify(FAB_ITEMS) + ';var fabCost=' + fabCost.toString() + ';var fabRate=' + fabRate.toString() + ';' +
    'var fabNew=' + fabNew.toString() + ';var stepFactory=' + stepFactory.toString() + ';var fabEncode=' + fabEncode.toString() + ';' +
    'var FAB_IDS=' + JSON.stringify(FAB_IDS) + ';var H=' + (+H || 60) + ',MAXA=' + FAB_MAXACTS + ',FIN={};' +
    'var s=fabNew(' + JSON.stringify(start || {}) + '),acts=[],err=null;' +
    'function act(a){if(s.t>=H||acts.length>=MAXA)throw FIN;var r=stepFactory(s,a);s=r.s;acts[acts.length]=a;return r.ok;}' +
    'function chk(id){if(typeof id!=="string"||!Object.prototype.hasOwnProperty.call(FAB_ITEMS,id))throw new Error("No existe la máquina "+JSON.stringify(String(id))+". Usa robot, granja, mina o fabrica.");return id;}' +
    'var fns={producir:function(){act(["p"])},comprar:function(id){return act(["b",chk(id)])},esperar:function(n){n=Math.round(+n);if(!(n>=1))n=1;if(n>60)n=60;act(["w",n])},' +
      'costo:function(id){return fabCost(chk(id),s.o[id])},tengo:function(id){return s.o[chk(id)]},' +
      'estado:function(){var o={bits:Math.floor(s.bits),total:Math.floor(s.total),tiempo:Math.floor(s.t)};for(var k in FAB_ITEMS)o[k]=s.o[k];return o;}};' +
    'var dp=Object.defineProperty;' +
    'Object.keys(fns).forEach(function(k){dp(self,k,{value:fns[k],writable:false,configurable:false,enumerable:false})});' +
    'var gets={bits:function(){return Math.floor(s.bits)},total:function(){return Math.floor(s.total)},tiempo:function(){return Math.floor(s.t)},robots:function(){return s.o.robot},granjas:function(){return s.o.granja},minas:function(){return s.o.mina},fabricas:function(){return s.o.fabrica}};' +
    'Object.keys(gets).forEach(function(k){dp(self,k,{get:gets[k],configurable:false,enumerable:false})});' +
    'dp(self,"MAQUINAS",{value:["robot","granja","mina","fabrica"],writable:false,configurable:false,enumerable:false});' +
    'function run(){acts.length=0;s=fabNew(' + JSON.stringify(start || {}) + ');err=null;' +
      'try{self[' + JSON.stringify(brain) + ']()}catch(e){if(e!==FIN)err=String((e&&e.message)||e).slice(0,200)}' +
      'return {acts:fabEncode(acts),err:err};}' +
    'dp(self,' + JSON.stringify(getter) + ',{value:run,writable:false,configurable:false,enumerable:false});' +
  '})();';
}
function fabWrap(code, brain){ return 'var ' + brain + '=function(){\n' + String(code) + '\n};'; }
function fabStars(goal, rp, lines){
  var s = 1;
  if(goal.parLines == null || lines <= goal.parLines) s = 2;
  if(s === 2 && rp.reached <= goal.parT) s = 3;
  return s;
}
/* Evalúa un intento: la meta se cumple si se alcanza a tiempo, con pocas líneas y usando lo que pide el reto. */
function fabJudge(goal, code, rp){
  var lines = fabLines(code), why = [];
  if(rp.reached == null) why.push('Aún no llegas a ' + goal.target + ' bits en ' + goal.H + ' s de fábrica.');
  if(goal.maxLines != null && lines > goal.maxLines) why.push('Usa como mucho ' + goal.maxLines + (goal.maxLines === 1 ? ' línea' : ' líneas') + ' (tienes ' + lines + ').');
  (goal.needs || []).forEach(function(n){ if(!new RegExp(n.re).test(code)) why.push(n.msg); });
  return {win:why.length === 0, lines:lines, why:why, stars:why.length === 0 ? fabStars(goal, rp, lines) : 0};
}
const FAB_API = [
 ['producir()', 'Produce 1 bit (tarda 0,5 s).'],
 ['comprar("robot")', 'Compra una máquina si te alcanzan los bits. Da true o false.'],
 ['costo("robot")', 'Cuánto cuesta la siguiente máquina de ese tipo.'],
 ['tengo("robot")', 'Cuántas máquinas de ese tipo tienes.'],
 ['esperar(s)', 'Deja pasar s segundos mientras las máquinas trabajan.'],
 ['bits', 'Cuántos bits tienes ahora (se actualiza solo).'],
 ['estado()', 'Un objeto con bits, robot, granja, mina, fabrica y tiempo.'],
 ['MAQUINAS', 'Lista con los nombres: robot, granja, mina, fabrica.']
];
const FG = (o) => Object.assign({start:{}, maxLines:null, needs:[], parLines:null, parT:0}, o);
const NEED_LOOP = {re:'\\b(for|while)\\b', msg:'Este reto pide un bucle (for o while).'};
const FAB_GOALS = [
 FG({id:'f01', title:'Tu primer clic', concept:'core.entrada-salida', H:30, target:5, manual:true, parT:3,
  story:'Bit enciende la fábrica. Escribe producir() para fabricar tus primeros bits.',
  hints:['La orden es producir();. Cada una fabrica 1 bit.', 'Escribe producir(); cinco veces (una por línea o seguidas).', 'Solución: producir(); producir(); producir(); producir(); producir();'],
  solutionCode:'producir(); producir(); producir(); producir(); producir();', learn:'Llamar a una función es escribir su nombre con paréntesis: producir().'}),
 FG({id:'f02', title:'Un bucle trabaja por ti', concept:'core.bucles', H:60, target:30, maxLines:2, needs:[NEED_LOOP], parLines:1, parT:15,
  story:'Escribir 30 veces producir() cansa. Un bucle for lo repite solo.',
  hints:['for (let i=0; i<30; i++) repite lo que va después 30 veces.', 'Pon producir(); como cuerpo del bucle.', 'Solución: for(let i=0;i<30;i++) producir();'],
  solutionCode:'for(let i=0;i<30;i++) producir();', learn:'Un bucle for repite una orden las veces que le digas.'}),
 FG({id:'f03', title:'Mientras haga falta', concept:'core.bucles', H:60, target:50, maxLines:3, needs:[{re:'\\bwhile\\b', msg:'Este reto pide un while.'}], parLines:1, parT:25,
  story:'Con while repites hasta que algo se cumpla. La variable bits siempre dice cuántos tienes.',
  hints:['while (condición) repite mientras la condición sea verdadera.', 'La condición puede ser bits < 50.', 'Solución: while(bits<50) producir();'],
  solutionCode:'while(bits<50) producir();', learn:'while repite mientras su condición sea verdadera; bits cambia cada vez que produces.'}),
 FG({id:'f04', title:'Tu primer robot', concept:'core.funciones', H:60, target:50, maxLines:4, parLines:3, parT:43,
  story:'Un robot produce 1 bit por segundo sin que hagas nada. Cuesta 15 bits: ahórralos y cómpralo.',
  hints:['Produce hasta tener 15 bits y entonces comprar("robot");', 'while(bits<15) producir(); y luego comprar("robot");', 'Después usa esperar(60); para que el robot trabaje. Solución: while(bits<15) producir(); comprar("robot"); esperar(60);'],
  solutionCode:'while(bits<15) producir();\ncomprar("robot");\nesperar(60);', learn:'Las funciones comprar() y esperar() también reciben datos entre paréntesis.'}),
 FG({id:'f05', title:'Compra con if', concept:'core.condicionales', H:90, target:300, maxLines:5, needs:[{re:'\\bif\\b', msg:'Este reto pide un if.'}], parLines:5, parT:67,
  story:'Mejor compra robots cada vez que puedas. Un if decide cuándo.',
  hints:['if (bits >= costo("robot")) comprar("robot"); compra solo si alcanza.', 'Ponlo dentro de un bucle junto a producir().', 'Solución: for(let i=0;i<60;i++){ producir(); if(bits>=costo("robot")) comprar("robot"); } esperar(60);'],
  solutionCode:'for(let i=0;i<60;i++){\n  producir();\n  if(bits>=costo("robot")) comprar("robot");\n}\nesperar(60);', learn:'if ejecuta una orden solo cuando su condición es verdadera.'}),
 FG({id:'f06', title:'Tu propia función', concept:'core.funciones', H:90, target:300, maxLines:7, needs:[{re:'\\bfunction\\b|=>', msg:'Este reto pide definir una función.'}], parLines:6, parT:67,
  story:'Agrupa lo que repites en una función con nombre y llámala cuando quieras.',
  hints:['function ronda(){ ... } guarda varias órdenes bajo un nombre.', 'Dentro: producir() y la compra con if.', 'Luego for(let i=0;i<40;i++) ronda(); esperar(60);'],
  solutionCode:'function ronda(){\n  producir();\n  if(bits>=costo("robot")) comprar("robot");\n}\nfor(let i=0;i<60;i++) ronda();\nesperar(60);', learn:'Una función guarda órdenes bajo un nombre para reutilizarlas.'}),
 FG({id:'f07', title:'Para siempre', concept:'core.bucles', H:90, target:500, maxLines:4, needs:[{re:'\\bwhile\\b', msg:'Este reto pide while.'}], parLines:4, parT:66,
  story:'while(true) no termina nunca: tu programa trabaja hasta que se acaba el tiempo de la fábrica.',
  hints:['while(true){ ... } repite sin parar (la fábrica lo corta sola).', 'Dentro: si hay bits para un robot, cómpralo; si no, produce.', 'Solución: while(true){ if(bits>=costo("robot")) comprar("robot"); else producir(); }'],
  solutionCode:'while(true){\n  if(bits>=costo("robot")) comprar("robot");\n  else producir();\n}', learn:'while(true) repite sin fin; aquí la fábrica detiene el programa al acabar el tiempo.'}),
 FG({id:'f08', title:'Granjas de bits', concept:'core.condicionales', H:90, target:1500, start:{bits:300}, maxLines:6, needs:[NEED_LOOP], parLines:5, parT:50,
  story:'Las granjas producen 6 bits por segundo. Cuestan más, pero merecen la pena.',
  hints:['Compra granjas si alcanzan; si no, robots; si no, produce.', 'else if encadena otra condición.', 'Solución: while(true){ if(bits>=costo("granja")) comprar("granja"); else if(bits>=costo("robot")) comprar("robot"); else producir(); }'],
  solutionCode:'while(true){\n  if(bits>=costo("granja")) comprar("granja");\n  else if(bits>=costo("robot")) comprar("robot");\n  else producir();\n}', learn:'else if encadena varias condiciones: se usa la primera que se cumple.'}),
 FG({id:'f09', title:'Una lista de máquinas', concept:'core.arrays', H:90, target:3000, start:{bits:500}, maxLines:6, needs:[{re:'\\[', msg:'Este reto pide una lista [ ... ].'}, NEED_LOOP], parLines:5, parT:67,
  story:'Guarda los nombres de las máquinas en una lista y recórrela con for...of.',
  hints:['const orden = ["granja","robot"]; es una lista.', 'for (const m of orden) recorre cada nombre.', 'Dentro: if(bits>=costo(m)) comprar(m); y fuera produce().'],
  solutionCode:'const orden=["granja","robot"];\nwhile(true){\n  for(const m of orden){ if(bits>=costo(m)) comprar(m); }\n  producir();\n}', learn:'Una lista guarda varios valores y for...of los recorre uno a uno.'}),
 FG({id:'f10', title:'Mil bits en cinco líneas', concept:'core.bucles', H:120, target:800, maxLines:5, needs:[NEED_LOOP], parLines:5, parT:84,
  story:'Reto: llega a 1000 bits con 5 líneas como mucho. Piensa qué máquina compensa más.',
  hints:['Cuantas más máquinas, más bits por segundo.', 'Un while(true) con if / else if cabe en pocas líneas.', 'Compra granja si alcanza, si no robot, si no produce.'],
  solutionCode:'while(true){\n  if(bits>=costo("granja")) comprar("granja");\n  else if(bits>=costo("robot")) comprar("robot");\n  else producir();\n}', learn:'Un programa corto y bien pensado puede automatizar toda la fábrica.'}),
 FG({id:'f11', title:'Minas de datos', concept:'core.arrays', H:100, target:8000, start:{bits:1500}, maxLines:7, needs:[{re:'\\[', msg:'Este reto pide una lista [ ... ].'}, NEED_LOOP], parLines:7, parT:63,
  story:'Las minas dan 30 bits por segundo. Pon primero la máquina más potente en tu lista.',
  hints:['El orden de la lista es el orden de prioridad.', 'Empieza por "mina", luego "granja" y "robot".', 'Recorre la lista con for...of y compra lo que puedas.'],
  solutionCode:'const orden=["mina","granja","robot"];\nwhile(true){\n  for(const m of orden){\n    if(bits>=costo(m)) comprar(m);\n  }\n  producir();\n}', learn:'El orden en una lista importa: aquí decide qué se compra primero.'}),
 FG({id:'f12', title:'Metas con un objeto', concept:'core.objetos', H:120, target:12000, start:{bits:800}, maxLines:8, needs:[{re:'\\{[^}]*:', msg:'Este reto pide un objeto { nombre: número }.'}, NEED_LOOP], parLines:7, parT:84,
  story:'Un objeto guarda pares nombre: valor. Úsalo para decir cuántas máquinas quieres de cada tipo.',
  hints:['const meta = { robot: 5, granja: 4, mina: 3 }; es un objeto.', 'for (const m in meta) recorre los nombres; meta[m] da el número.', 'Compra m si tengo(m) < meta[m] y alcanzan los bits.'],
  solutionCode:'const meta={mina:6,granja:4,robot:4};\nwhile(true){\n  for(const m in meta){\n    if(tengo(m)<meta[m]&&bits>=costo(m)) comprar(m);\n  }\n  producir();\n}', learn:'Un objeto guarda datos con nombre; meta[m] busca el valor de la clave m.'})
];
