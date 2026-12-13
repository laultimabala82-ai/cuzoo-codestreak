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

/* =====================================================================
   3. RITMO DE CÓDIGO
   ===================================================================== */
/* Canciones: tempo (bpm) y líneas de código real. Cada token es lo que se teclea (separados por espacios). */
const RITMO_SONGS = [
 {id:'r01', title:'Variables al ritmo', lang:'js', bpm:60, concept:'core.variables', lines:[
  ['let nombre = "Ana";', 'let crea una variable y = le da un valor.'],
  ['let edad = 12;', 'Un número se guarda sin comillas.'],
  ['const PI = 3.14;', 'const crea una variable que no cambia.'],
  ['edad = edad + 1;', 'Sube la edad en uno: se calcula y se vuelve a guardar.'],
  ['let activo = true;', 'true y false son los booleanos.'],
  ['console.log(nombre);', 'console.log muestra el valor en la consola.']]},
 {id:'r02', title:'Funciones flecha', lang:'js', bpm:64, concept:'js.arrow', lines:[
  ['const doble = n => n * 2;', 'Una función flecha recibe n y devuelve su doble.'],
  ['const suma = (a,b) => a + b;', 'Con varios datos van entre paréntesis.'],
  ['const hola = () => "hola";', 'Sin datos, los paréntesis van vacíos.'],
  ['const nada = () => {};', 'Las llaves vacías son un cuerpo sin órdenes.'],
  ['console.log(doble(4));', 'Llamas a la función y muestras lo que devuelve: 8.']]},
 {id:'r03', title:'Si esto, entonces aquello', lang:'js', bpm:62, concept:'core.condicionales', lines:[
  ['let edad = 15;', 'Guardamos un dato para decidir con él.'],
  ['let mayor = edad >= 18;', 'Comparar da un booleano: true o false.'],
  ['if (edad>=18) {', 'if abre una decisión: lo de dentro solo si es verdad.'],
  ['console.log("adulto");', 'Esto se muestra si la condición es verdadera.'],
  ['} else {', 'else es el camino cuando la condición es falsa.'],
  ['console.log("menor");', 'Esto se muestra si no se cumple.'],
  ['}', 'La llave cierra el bloque.']]},
 {id:'r04', title:'Bucle sin fin (casi)', lang:'js', bpm:66, concept:'core.bucles', lines:[
  ['let suma = 0;', 'Un acumulador empieza en cero.'],
  ['for (let i=0;i<3;i++) {', 'for repite: i va de 0 a 2.'],
  ['suma = suma + i;', 'En cada vuelta se suma i al acumulador.'],
  ['}', 'Fin del cuerpo del bucle.'],
  ['console.log(suma);', 'Al terminar se muestra la suma: 3.']]},
 {id:'r05', title:'Listas y objetos', lang:'js', bpm:68, concept:'core.arrays', lines:[
  ['const lista = [1,2,3];', 'Los corchetes crean una lista.'],
  ['lista.push(4);', 'push añade un elemento al final.'],
  ['const caja = {ancho:10};', 'Las llaves con nombre: valor crean un objeto.'],
  ['caja.ancho = 20;', 'Cambias una propiedad con el punto.'],
  ['console.log(lista[0]);', 'lista[0] es el primer elemento: se cuenta desde 0.'],
  ['console.log(lista.length);', 'length dice cuántos elementos hay.']]},
 {id:'r06', title:'Funciones con function', lang:'js', bpm:64, concept:'core.funciones', lines:[
  ['function sumar(a,b) {', 'function crea una función con nombre y datos.'],
  ['return a + b;', 'return devuelve el resultado.'],
  ['}', 'La llave cierra la función.'],
  ['let total = sumar(2,3);', 'Llamas a la función y guardas lo que devuelve.'],
  ['let doble = sumar(total,total);', 'Puedes usar el resultado como dato de otra llamada.'],
  ['console.log(total);', 'Se muestra 5.']]},
 {id:'r07', title:'Etiquetas HTML', lang:'html', bpm:62, concept:'html.etiquetas', lines:[
  ['<div class="caja">', 'Una etiqueta abre un bloque; class le pone nombre para el CSS.'],
  ['<h1>Hola</h1>', 'h1 es el título principal.'],
  ['<p>Texto</p>', 'p es un párrafo.'],
  ['<img src="a.png" alt="foto">', 'img muestra una imagen; src dice cuál y alt la describe.'],
  ['<a href="#">Ir</a>', 'a crea un enlace.'],
  ['<ul>', 'ul abre una lista.'],
  ['<li>Uno</li>', 'li es un elemento de la lista.'],
  ['</ul>', 'Cierra la lista.'],
  ['</div>', 'Cierra el bloque que abrió <div>.']]},
 {id:'r08', title:'Estilos CSS', lang:'css', bpm:66, concept:'css.selectores', lines:[
  ['.caja {', 'El punto selecciona los elementos con esa clase.'],
  ['color: red;', 'color cambia el color del texto.'],
  ['margin: 10px;', 'margin separa la caja de lo de alrededor.'],
  ['padding: 8px;', 'padding da aire por dentro.'],
  ['border: 1px solid blue;', 'border dibuja un borde: grosor, estilo y color.'],
  ['font-size: 20px;', 'font-size cambia el tamaño de la letra.'],
  ['}', 'Cierra las reglas de .caja.']]},
 {id:'r09', title:'Consulta SQL', lang:'sql', bpm:64, concept:'data.select', lines:[
  ['SELECT nombre, edad', 'SELECT elige las columnas que quieres ver.'],
  ['FROM alumnos', 'FROM dice de qué tabla.'],
  ['WHERE edad > 10', 'WHERE filtra las filas que cumplen la condición.'],
  ['AND edad < 15', 'AND añade otra condición que también debe cumplirse.'],
  ['ORDER BY nombre;', 'ORDER BY ordena el resultado; el ; termina la consulta.']]},
 {id:'r10', title:'Python en calma', lang:'py', bpm:60, concept:'py.variables', lines:[
  ['nombre = "Ana"', 'En Python no hace falta let ni ;.'],
  ['edad = 12', 'Un número entero.'],
  ['print(nombre)', 'print muestra algo en pantalla.'],
  ['if edad > 10:', 'if con dos puntos abre la decisión.'],
  ['    print("grande")', 'La sangría (espacios) marca lo que va dentro del if.'],
  ['for i in range(3):', 'for repite: i vale 0, 1 y 2.'],
  ['    print(i)', 'Dentro del for, con sangría.']]},
 {id:'r11', title:'Clic en el botón', lang:'js', bpm:72, concept:'js.eventos', lines:[
  ['const btn = document.querySelector("button");', 'Busca el primer botón de la página.'],
  ['function hola() {', 'Crea la función que se ejecutará al hacer clic.'],
  ['alert("Hola");', 'Muestra una ventanita con el mensaje.'],
  ['}', 'Cierra la función.'],
  ['btn.addEventListener("click",hola);', 'Cuando hagan clic en btn, se ejecuta hola.']]}
];
const RITMO_BEATS_PER_TOKEN = 2, RITMO_LEAD_BEATS = 4, RITMO_PERFECT_MS = 250, RITMO_GOOD_MS = 600;
function ritmoTokens(song){
  const out = [];
  song.lines.forEach((ln, li) => {
    const toks = ln[0].trim().split(/\s+/);
    toks.forEach((t, ti) => out.push({text:t, line:li, idx:ti, lineEnd:ti === toks.length - 1, why:ln[1], code:ln[0].trim()}));
  });
  return out;
}
/* Tiempo (ms desde el inicio) en que cada token debe cruzar la línea. Un pequeño respiro tras cada línea. */
function ritmoSchedule(song){
  const beat = 60000 / song.bpm, toks = ritmoTokens(song);
  let b = RITMO_LEAD_BEATS;
  toks.forEach(t => { t.time = Math.round(b * beat); b += RITMO_BEATS_PER_TOKEN + (t.lineEnd ? 1 : 0); });
  return toks;
}
/* d = ahora - tiempo del token. 'early' no cuenta (aún no es el compás), null = ya pasó. */
function ritmoJudge(d){
  const a = Math.abs(d);
  if(a <= RITMO_PERFECT_MS) return 'perfect';
  if(a <= RITMO_GOOD_MS) return 'good';
  return d < 0 ? 'early' : 'late';
}
const ritmoMult = streak => Math.min(4, 1 + Math.floor(streak / 5));
function ritmoPoints(kind, streak){ return Math.round((kind === 'perfect' ? 100 : 60) * ritmoMult(streak)); }
function ritmoGrade(perfect, good, total){
  const acc = total ? (perfect + 0.6 * good) / total : 0;
  const g = acc >= 0.95 ? 'S' : acc >= 0.8 ? 'A' : acc >= 0.55 ? 'B' : 'C';
  return {acc:acc, grade:g, stars:{S:3, A:2, B:1, C:0}[g]};
}
function ritmoValid(song){
  const code = song.lines.map(l => l[0]).join('\n');
  if(song.lang === 'js'){ try{ new Function(code); }catch(e){ return 'js: ' + e.message; } }
  else if(song.lang === 'html'){
    const st = [], re = /<(\/?)([a-zA-Z0-9]+)[^>]*>/g; let m;
    while((m = re.exec(code))){ const v = /^(img|br|input|hr|meta|link)$/i.test(m[2]); if(v) continue; if(m[1]){ if(st.pop() !== m[2].toLowerCase()) return 'html: etiqueta sin cerrar ' + m[2]; } else st.push(m[2].toLowerCase()); }
    if(st.length) return 'html: sin cerrar ' + st.join(',');
  }
  else if(song.lang === 'css'){ if((code.match(/\{/g) || []).length !== (code.match(/\}/g) || []).length) return 'css: llaves'; if(!/^[^\n]*\{\n(?:[a-z-]+: [^;\n]+;\n)+\}$/.test(code.replace(/^\./, '.'))) return 'css: forma'; }
  else if(song.lang === 'sql'){ if(!/^SELECT [\s\S]+\nFROM [\s\S]+;$/.test(code)) return 'sql: forma'; }
  else if(song.lang === 'py'){ if(/;|\{|\}|\b(let|const|var)\b/.test(code)) return 'py: sintaxis de otro lenguaje'; if(!/^(\s*)(for|if)\b.*:$/m.test(code)) return 'py: sin bloque'; }
  else return 'lenguaje desconocido';
  return '';
}

/* =====================================================================
   4. AVENTURA DE TEXTO: analizador y motor puros (sin eval, sin DOM)
   ===================================================================== */
const ADV_MAX_SRC = 200, ADV_MAX_TOK = 140, ADV_MAX_DEPTH = 12, ADV_MAX_STEPS = 400;
function advNorm(s){ return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase(); }
function advTokenize(src){
  src = String(src == null ? '' : src);
  if(src.length > ADV_MAX_SRC) return {error:'Ese comando es demasiado largo. Prueba con uno más corto.'};
  const toks = []; let i = 0;
  const idStart = /[A-Za-z_$À-ɏ]/, idPart = /[A-Za-z0-9_$À-ɏ]/;
  while(i < src.length){
    const c = src[i];
    if(/\s/.test(c)){ i++; continue; }
    if(c === '"' || c === "'"){
      let j = i + 1, out = '';
      while(j < src.length && src[j] !== c){ if(src[j] === '\\' && j + 1 < src.length){ out += src[j+1]; j += 2; } else out += src[j++]; }
      if(j >= src.length) return {error:'Falta cerrar las comillas ' + c + '.'};
      toks.push({k:'str', v:out, p:i}); i = j + 1; continue;
    }
    if(/[0-9]/.test(c)){ let j = i; while(j < src.length && /[0-9.]/.test(src[j])) j++; const n = parseFloat(src.slice(i, j)); if(!isFinite(n)) return {error:'No entiendo ese número.'}; toks.push({k:'num', v:n, p:i}); i = j; continue; }
    if(idStart.test(c)){ let j = i; while(j < src.length && idPart.test(src[j])) j++; toks.push({k:'id', v:src.slice(i, j), p:i}); i = j; continue; }
    const three = src.substr(i, 3), two = src.substr(i, 2);
    if(three === '===' || three === '!=='){ toks.push({k:'op', v:three, p:i}); i += 3; continue; }
    if(['==', '!=', '<=', '>=', '&&', '||'].indexOf(two) >= 0){ toks.push({k:'op', v:two, p:i}); i += 2; continue; }
    if('(){}[],;.!=<>+'.indexOf(c) >= 0){ toks.push({k:'op', v:c, p:i}); i++; continue; }
    return {error:'No reconozco el carácter «' + c + '». Usa letras, números, comillas y ( ) { } [ ] , ;'};
  }
  if(toks.length > ADV_MAX_TOK) return {error:'Ese comando es demasiado largo. Prueba con uno más corto.'};
  return {toks:toks};
}
/* Devuelve {ast} o {error}. Programa = lista de sentencias. */
function advParse(src){
  const tk = advTokenize(src);
  if(tk.error) return {error:tk.error};
  const T = tk.toks; let pos = 0, depth = 0;
  const fail = msg => { const e = new Error(msg); e.adv = true; throw e; };
  const peek = () => T[pos] || null;
  const isOp = v => { const t = peek(); return !!t && t.k === 'op' && t.v === v; };
  const isId = v => { const t = peek(); return !!t && t.k === 'id' && t.v === v; };
  const eatOp = v => { if(isOp(v)){ pos++; return true; } return false; };
  const needOp = (v, msg) => { if(!eatOp(v)) fail(msg || ('Falta «' + v + '».')); };
  const nest = fn => { if(++depth > ADV_MAX_DEPTH) fail('Demasiado anidado: simplifica el comando.'); const r = fn(); depth--; return r; };
  function stmt(){
    return nest(() => {
      const t = peek();
      if(!t) fail('Falta una orden.');
      if(isOp('{')){ pos++; const body = []; while(!isOp('}')){ if(!peek()) fail('Falta cerrar la llave «}».'); body.push(stmt()); } pos++; return {t:'block', body:body}; }
      if(t.k === 'id' && (t.v === 'let' || t.v === 'const')){
        pos++; const n = peek();
        if(!n || n.k !== 'id') fail('Después de ' + t.v + ' va el nombre de la variable: let libro = "atlas"');
        pos++; needOp('=', 'Falta el «=» para dar un valor: let ' + n.v + ' = "algo"');
        const e = expr(); eatOp(';'); return {t:'let', name:n.v, e:e};
      }
      if(t.k === 'id' && t.v === 'if'){
        pos++; needOp('(', 'Después de if va la condición entre paréntesis: if(tieneLlave) ...');
        const c = expr(); needOp(')', 'Falta cerrar el paréntesis «)» de la condición.');
        const a = stmt(); let b = null;
        if(isId('else')){ pos++; b = stmt(); }
        return {t:'if', c:c, a:a, b:b};
      }
      if(t.k === 'id' && t.v === 'for'){
        pos++; needOp('(', 'Después de for va el paréntesis: for(const c of cofres) ...');
        const kw = peek(); if(!kw || kw.k !== 'id' || (kw.v !== 'const' && kw.v !== 'let')) fail('Dentro del for empieza con const: for(const c of cofres)');
        pos++; const n = peek(); if(!n || n.k !== 'id') fail('Falta el nombre de la variable: for(const c of cofres)');
        pos++; if(!isId('of')) fail('Falta la palabra «of»: for(const c of cofres)');
        pos++; const list = expr(); needOp(')', 'Falta cerrar el paréntesis «)» del for.');
        return {t:'for', name:n.v, list:list, body:stmt()};
      }
      if(t.k === 'id' && T[pos+1] && T[pos+1].k === 'op' && T[pos+1].v === '=' && !(T[pos+2] && T[pos+2].k === 'op' && T[pos+2].v === '=')){
        pos += 2; const e = expr(); eatOp(';'); return {t:'assign', name:t.v, e:e};
      }
      const e = expr(); eatOp(';');
      if(e.t !== 'call') fail('Eso no es una orden. Las órdenes se escriben como funciones: abrir(puerta)');
      return {t:'expr', e:e};
    });
  }
  function expr(){ return nest(or); }
  function or(){ let l = and(); while(isOp('||')){ pos++; l = {t:'bin', op:'||', l:l, r:and()}; } return l; }
  function and(){ let l = eq(); while(isOp('&&')){ pos++; l = {t:'bin', op:'&&', l:l, r:eq()}; } return l; }
  function eq(){ let l = rel(); while(peek() && peek().k === 'op' && ['==', '!=', '===', '!=='].indexOf(peek().v) >= 0){ const op = peek().v; pos++; l = {t:'bin', op:op, l:l, r:rel()}; } return l; }
  function rel(){ let l = add(); while(peek() && peek().k === 'op' && ['<', '>', '<=', '>='].indexOf(peek().v) >= 0){ const op = peek().v; pos++; l = {t:'bin', op:op, l:l, r:add()}; } return l; }
  function add(){ let l = unary(); while(isOp('+')){ pos++; l = {t:'bin', op:'+', l:l, r:unary()}; } return l; }
  function unary(){ if(isOp('!')){ pos++; return {t:'not', e:unary()}; } return postfix(); }
  function postfix(){
    let e = primary();
    for(;;){
      if(isOp('(')){
        if(e.t !== 'id') fail('Solo se pueden llamar órdenes con su nombre, como abrir(puerta).');
        pos++; const args = [];
        if(!isOp(')')){ do { args.push(expr()); } while(eatOp(',')); }
        needOp(')', 'Falta cerrar el paréntesis «)».');
        e = {t:'call', name:e.v, args:args};
      } else if(isOp('.')){
        pos++; const n = peek(); if(!n || n.k !== 'id') fail('Después del punto va un nombre, como lista.length');
        pos++; e = {t:'member', o:e, name:n.v};
      } else if(isOp('[')){
        pos++; const i = expr(); needOp(']', 'Falta cerrar el corchete «]».'); e = {t:'index', o:e, i:i};
      } else break;
    }
    return e;
  }
  function primary(){
    const t = peek();
    if(!t) fail('Falta algo: el comando termina antes de tiempo.');
    if(t.k === 'str'){ pos++; return {t:'str', v:t.v}; }
    if(t.k === 'num'){ pos++; return {t:'num', v:t.v}; }
    if(t.k === 'id'){ pos++; if(t.v === 'true' || t.v === 'false') return {t:'bool', v:t.v === 'true'}; return {t:'id', v:t.v}; }
    if(isOp('(')){ pos++; const e = expr(); needOp(')', 'Falta cerrar el paréntesis «)».'); return e; }
    if(isOp('[')){ pos++; const items = []; if(!isOp(']')){ do { items.push(expr()); } while(eatOp(',')); } needOp(']', 'Falta cerrar el corchete «]».'); return {t:'arr', items:items}; }
    fail('No entiendo «' + (t.v === ';' ? ';' : t.v) + '» ahí.');
  }
  try{
    const body = [];
    while(pos < T.length){ if(eatOp(';')) continue; body.push(stmt()); }
    if(!body.length) return {error:'Escribe una orden, por ejemplo ver()'};
    return {ast:body};
  }catch(e){
    if(e && e.adv) return {error:e.message};
    return {error:'No he podido entender ese comando.'};
  }
}
const ADV_VERBS = {ver:[0, 0], mirar:[1, 1], tomar:[1, 1], abrir:[1, 1], usar:[1, 1], ir:[1, 1], hablar:[1, 1], inventario:[0, 0], ayuda:[0, 0], comandos:[0, 0]};
const ADV_VERB_HELP = ['ver()', 'mirar(x)', 'tomar("x")', 'abrir(x)', 'usar(x)', 'ir("lugar")', 'hablar(x)', 'inventario()', 'ayuda()'];
const advCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const advHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function advNew(ep){ return {room:ep.start, inv:(ep.inv || []).slice(), flags:{}, vars:{}, taken:{}, helps:0, used:{}, moves:0, steps:0}; }
function advClone(st){ return {room:st.room, inv:st.inv.slice(), flags:Object.assign({}, st.flags), vars:Object.assign({}, st.vars), taken:Object.assign({}, st.taken), helps:st.helps, used:Object.assign({}, st.used), moves:st.moves, steps:0}; }
function advRoomItems(ep, st){ return (ep.rooms[st.room].items || []).filter(i => !st.taken[st.room + ':' + i] && st.inv.indexOf(i) < 0); }
function advWords(ep){
  const w = {};
  Object.keys(ep.rooms).forEach(r => { w[advNorm(r)] = 1; const R = ep.rooms[r]; Object.keys(R.things || {}).forEach(k => { w[advNorm(k)] = 1; }); (R.items || []).forEach(k => { w[advNorm(k)] = 1; }); Object.keys(R.exits || {}).forEach(k => { w[advNorm(k)] = 1; }); });
  Object.keys(ep.items || {}).forEach(k => { w[advNorm(k)] = 1; });
  w.bit = 1;
  return w;
}
function advDescribe(ep, st){
  const R = ep.rooms[st.room], things = Object.keys(R.things || {}), items = advRoomItems(ep, st), exits = Object.keys(R.exits || {});
  const lines = [R.desc];
  if(things.length) lines.push('Ves: ' + things.join(', ') + '.');
  if(items.length) lines.push('Puedes tomar: ' + items.join(', ') + '.');
  if(exits.length) lines.push('Salidas: ' + exits.join(', ') + '.');
  return lines.join(' ');
}
/* Ejecuta una línea de comandos sobre el estado (se clona). Devuelve {st, out:[{k,t}], err}. */
function advExec(ep, stIn, src){
  const st = advClone(stIn), out = [], words = advWords(ep);
  const say = (k, t) => out.push({k:k, t:t});
  const parsed = advParse(src);
  if(parsed.error){ say('bad', parsed.error); return {st:stIn, out:out, err:parsed.error}; }
  const fail = msg => { const e = new Error(msg); e.adv = true; throw e; };
  const tick = () => { if(++st.steps > ADV_MAX_STEPS) fail('Eso son demasiados pasos de una vez. Prueba con menos.'); };
  const listVar = name => {
    if(advHas(ep.lists || {}, name)) return ep.lists[name].slice();
    if(name === 'objetos') return Object.keys(ep.rooms[st.room].things || {}).concat(advRoomItems(ep, st));
    if(name === 'inventario') return st.inv.slice();
    return undefined;
  };
  const lookupId = name => {
    if(advHas(st.vars, '$' + name)) return st.vars['$' + name];
    if(/^tiene[A-Z]/.test(name)){ const it = name.slice(5); const id = Object.keys(ep.items || {}).find(k => advNorm(k) === advNorm(it)); if(id) return st.inv.indexOf(id) >= 0; }
    if((ep.flags || []).indexOf(name) >= 0) return !!st.flags[name];
    const l = listVar(name); if(l !== undefined) return l;
    if(name === 'enHabitacion') return st.room;
    if(advHas(words, advNorm(name))) return name;
    fail('No conozco «' + name + '». Escribe ver() para ver lo que hay.');
  };
  const ev = e => {
    tick();
    switch(e.t){
      case 'str': return e.v;
      case 'num': return e.v;
      case 'bool': return e.v;
      case 'id': return lookupId(e.v);
      case 'arr': return e.items.map(ev);
      case 'not': return !ev(e.e);
      case 'member': { const o = ev(e.o); if(e.name === 'length' && (Array.isArray(o) || typeof o === 'string')) return o.length; fail('Eso no tiene «' + e.name + '». Prueba con .length en una lista.'); break; }
      case 'index': { const o = ev(e.o), i = ev(e.i); if(!Array.isArray(o)) fail('Los corchetes [n] solo sirven con listas.'); if(typeof i !== 'number' || i % 1 !== 0) fail('El número de posición debe ser entero.'); return o[i]; }
      case 'bin': {
        if(e.op === '&&'){ const l = ev(e.l); return l ? ev(e.r) : l; }
        if(e.op === '||'){ const l = ev(e.l); return l ? l : ev(e.r); }
        const l = ev(e.l), r = ev(e.r);
        switch(e.op){
          case '==': case '===': return typeof l === 'string' && typeof r === 'string' ? advNorm(l) === advNorm(r) : l === r;
          case '!=': case '!==': return typeof l === 'string' && typeof r === 'string' ? advNorm(l) !== advNorm(r) : l !== r;
          case '<': return l < r; case '>': return l > r; case '<=': return l <= r; case '>=': return l >= r;
          case '+': if(typeof l === 'number' && typeof r === 'number') return l + r; if((typeof l === 'string' || typeof l === 'number') && (typeof r === 'string' || typeof r === 'number')) return String(l) + String(r); fail('Con + solo se pueden unir textos o sumar números.');
        }
        break;
      }
      case 'call': return call(e);
    }
    fail('No entiendo esa expresión.');
  };
  const nameArg = (v, verb) => { if(typeof v !== 'string') fail(verb + ' necesita el nombre de algo: ' + verb + '("llave") o ' + verb + '(puerta).'); return advNorm(v); };
  const findThing = (R, n) => Object.keys(R.things || {}).find(k => advNorm(k) === n);
  const findRule = (verb, n) => (ep.rules || []).find(r => r.v === verb && advNorm(r.o) === n && (!r.room || r.room === st.room));
  const invFind = n => st.inv.find(i => advNorm(i) === n);
  const itemName = id => (ep.items && ep.items[id] && ep.items[id].name) || id;
  function call(e){
    const verb = e.name;
    if(!advHas(ADV_VERBS, verb)){
      const known = Object.keys(ADV_VERBS), near = known.find(k => advNorm(k) === advNorm(verb) || (k.length > 3 && advNorm(verb).indexOf(advNorm(k).slice(0, 3)) === 0));
      fail('No conozco la orden «' + verb + '».' + (near ? ' ¿Querías decir ' + near + '(...)?' : ' Escribe comandos() para ver las órdenes.'));
    }
    const ar = ADV_VERBS[verb];
    if(e.args.length < ar[0] || e.args.length > ar[1]) fail(verb + (ar[0] === 0 ? ' no necesita datos: ' + verb + '()' : ' necesita 1 dato: ' + verb + '("algo")') + '.');
    st.used.call = true;
    const R = ep.rooms[st.room];
    if(verb === 'ver'){ say('ok', advDescribe(ep, st)); return true; }
    if(verb === 'inventario'){ say('info', st.inv.length ? 'Llevas: ' + st.inv.map(itemName).join(', ') + '.' : 'No llevas nada todavía.'); return st.inv.slice(); }
    if(verb === 'comandos'){ say('info', 'Órdenes: ' + ADV_VERB_HELP.join(' · ')); return true; }
    if(verb === 'ayuda'){ const h = ep.hints[Math.min(st.helps, ep.hints.length - 1)]; st.helps++; say('bit', 'Bit: ' + h + (st.helps < ep.hints.length ? ' (Escribe ayuda() otra vez si quieres una pista más clara.)' : '')); return true; }
    const arg = ev(e.args[0]); const n = nameArg(arg, verb);
    if(verb === 'mirar'){
      const th = findThing(R, n);
      if(th){ say('info', R.things[th]); return true; }
      const id = Object.keys(ep.items || {}).find(k => advNorm(k) === n);
      if(id && (st.inv.indexOf(id) >= 0 || advRoomItems(ep, st).indexOf(id) >= 0)){ say('info', ep.items[id].look); return true; }
      say('bad', 'No veo «' + arg + '» aquí. Escribe ver().'); return false;
    }
    if(verb === 'tomar'){
      const id = advRoomItems(ep, st).find(i => advNorm(i) === n);
      if(id){ st.taken[st.room + ':' + id] = 1; st.inv.push(id); say('ok', '🎒 Has tomado: ' + itemName(id) + '.'); return true; }
      if(invFind(n)){ say('info', 'Ya llevas ' + arg + '.'); return false; }
      if(findThing(R, n)){ say('bad', 'No puedes tomar «' + arg + '»: es demasiado grande o está fijo.'); return false; }
      say('bad', 'No veo «' + arg + '» aquí para tomar. Escribe ver().'); return false;
    }
    if(verb === 'ir'){
      const exit = Object.keys(R.exits || {}).find(k => advNorm(k) === n);
      if(!exit){ say('bad', 'No hay camino a «' + arg + '». ' + (Object.keys(R.exits || {}).length ? 'Salidas: ' + Object.keys(R.exits).join(', ') + '.' : 'Aquí no hay salidas todavía.')); return false; }
      const X = R.exits[exit];
      if(X.needFlag && !st.flags[X.needFlag]){ say('bad', X.fail || 'Algo te cierra el paso.'); return false; }
      st.room = X.to || exit; st.moves++; say('ok', '➡️ ' + ep.rooms[st.room].name + '. ' + advDescribe(ep, st)); return true;
    }
    /* abrir, usar, hablar: reglas del episodio */
    const th = findThing(R, n), inInv = invFind(n);
    const rule = findRule(verb, n);
    if(!th && !inInv){ say('bad', 'No veo «' + arg + '» aquí. Escribe ver().'); return false; }
    if(!rule){
      if(verb === 'hablar'){ say('bit', n === 'bit' ? 'Bit: ' + (ep.bitSays || '¡Estoy contigo!') : '«' + arg + '» no contesta.'); return true; }
      say('info', 'Con «' + arg + '» no pasa nada con ' + verb + '().'); return false;
    }
    if(rule.set && st.flags[rule.set] && !rule.repeat){ say('info', rule.already || 'Eso ya está hecho.'); return false; }
    const missing = (rule.req || []).filter(i => st.inv.indexOf(i) < 0);
    if(missing.length){ say('bad', rule.fail || ('Te falta: ' + missing.map(itemName).join(', ') + '.')); return false; }
    if(rule.reqFlag && !st.flags[rule.reqFlag]){ say('bad', rule.fail || 'Todavía no se puede.'); return false; }
    if(rule.set) st.flags[rule.set] = true;
    if(rule.give && st.inv.indexOf(rule.give) < 0) st.inv.push(rule.give);
    (rule.remove || []).forEach(i => { const k = st.inv.indexOf(i); if(k >= 0) st.inv.splice(k, 1); });
    say('ok', rule.msg + (rule.give ? ' 🎒 Recibes: ' + itemName(rule.give) + '.' : ''));
    return true;
  }
  const run = node => {
    tick();
    switch(node.t){
      case 'block': node.body.forEach(run); break;
      case 'let': st.vars['$' + node.name] = ev(node.e); st.used.let = true; break;
      case 'assign': if(!advHas(st.vars, '$' + node.name)) fail('«' + node.name + '» todavía no existe: créala con let ' + node.name + ' = ...'); st.vars['$' + node.name] = ev(node.e); break;
      case 'if': st.used.if = true; if(ev(node.c)) run(node.a); else if(node.b) run(node.b); break;
      case 'for': { const l = ev(node.list); if(!Array.isArray(l)) fail('for...of necesita una lista, como cofres.'); st.used.for = true; const key = '$' + node.name, had = advHas(st.vars, key), old = st.vars[key]; l.forEach(v => { st.vars[key] = v; run(node.body); }); if(had) st.vars[key] = old; else delete st.vars[key]; break; }
      case 'expr': ev(node.e); break;
    }
  };
  try{ parsed.ast.forEach(run); }
  catch(e){
    if(e && e.adv){ say('bad', e.message); return {st:advClone(Object.assign({}, st, {steps:0})), out:out, err:e.message, partial:true}; }
    say('bad', 'Algo no ha salido bien con ese comando.'); return {st:stIn, out:out, err:'interno'};
  }
  return {st:st, out:out, err:null};
}
function advWon(ep, st){
  const w = ep.win || {};
  if(w.flag && !st.flags[w.flag]) return false;
  if(w.room && st.room !== w.room) return false;
  if(w.inv && !w.inv.every(i => st.inv.indexOf(i) >= 0)) return false;
  if(!w.flag && !w.room && !w.inv) return false;
  return (ep.needs || []).every(n => st.used[n]);
}

/* ---------- Episodios ---------- */
const ADV_EPISODES = [
 {id:'e1', title:'La puerta cerrada', concept:'core.funciones', needs:[], start:'sotano', reward:{xp:25, gems:1},
  intro:'Bit y tú despertáis en un sótano. ¡Hay que salir! Aquí las órdenes se escriben como funciones: el nombre de la acción y, entre paréntesis, con qué. Prueba con ver().',
  goal:'Sal del sótano.', bitSays:'¡Estoy contigo! Escribe ver() para mirar alrededor.',
  rooms:{
   sotano:{name:'Sótano', desc:'Un sótano húmedo. Una puerta de madera cierra la salida y hay una mesa con algo brillante.',
    art:'  ┌──────────┐\n  │ 🚪   🪑 🔑│\n  │          │\n  │   🤖     │\n  └──────────┘',
    things:{puerta:'Una puerta de madera con una cerradura. Parece necesitar una llave.', mesa:'Una mesa vieja. Sobre ella brilla una llave.'}, items:['llave'],
    exits:{afuera:{needFlag:'puertaAbierta', fail:'La puerta está cerrada con llave.'}}},
   afuera:{name:'El jardín', desc:'¡Aire fresco! Has salido al jardín. Bit salta de alegría.', art:'  🌳  ☀️  🌳\n  🌷 🤖 🌷\n  ~~~~~~~~~~~', things:{}, items:[], exits:{}}},
  items:{llave:{name:'🔑 Llave', look:'Una llave pequeña de hierro.'}},
  flags:['puertaAbierta'],
  rules:[{v:'abrir', o:'puerta', room:'sotano', req:['llave'], set:'puertaAbierta', msg:'¡Clic! La llave gira y la puerta se abre.', fail:'Está cerrada con llave. Necesitas una llave: mira la mesa.', already:'La puerta ya está abierta.'}],
  win:{room:'afuera'}, solution:['tomar("llave")', 'abrir(puerta)', 'ir("afuera")'],
  hints:['Mira alrededor con ver(). Algo brilla sobre la mesa.', 'Primero toma la llave con tomar("llave"). Los textos van entre comillas.', 'Prueba: tomar("llave"), luego abrir(puerta) y por último ir("afuera").'],
  learned:{code:'abrir(puerta)', why:'Una orden es una llamada a función: nombre + paréntesis. Lo de dentro (un texto entre comillas o un nombre) es el dato.'}},
 {id:'e2', title:'El cofre del faro', concept:'core.condicionales', needs:['if'], start:'faro', reward:{xp:30, gems:1},
  intro:'Un faro antiguo guarda un cofre con un mapa. Esta vez puedes decidir con if: si tienes la llave, abre el cofre.',
  goal:'Consigue el mapa del cofre usando un if.', bitSays:'Un if es como preguntar: ¿tienes la llave? Si sí, haz esto.',
  rooms:{faro:{name:'Faro', desc:'La sala del faro huele a sal. Un cofre de hierro descansa junto a un estante.',
    art:'      🔦\n     ┌─┐\n   ┌─┴─┴─┐\n   │📦  🗝️│\n   └─────┘',
    things:{cofre:'Un cofre de hierro con cerradura.', estante:'Un estante con polvo.'}, items:['llave'], exits:{}}},
  items:{llave:{name:'🗝️ Llave', look:'Una llave de latón.'}, mapa:{name:'🗺️ Mapa', look:'Un mapa con una X marcada.'}},
  flags:['cofreAbierto'],
  rules:[{v:'abrir', o:'cofre', req:['llave'], set:'cofreAbierto', give:'mapa', msg:'El cofre se abre con un crujido.', fail:'El cofre está cerrado con llave.', already:'El cofre ya está abierto.'}],
  win:{inv:['mapa']}, solution:['tomar("llave")', 'if(tieneLlave) abrir(cofre)'],
  hints:['Hay una llave en la sala: tomar("llave").', 'Después usa if(tieneLlave) para decidir. tieneLlave es verdadero cuando llevas la llave.', 'Solución: tomar("llave") y luego if(tieneLlave) abrir(cofre)'],
  learned:{code:'if(tieneLlave) abrir(cofre)', why:'if ejecuta la orden solo cuando la condición es verdadera. tieneLlave vale true si llevas la llave.'}},
 {id:'e3', title:'La biblioteca de las variables', concept:'core.variables', needs:['let'], start:'biblioteca', reward:{xp:30, gems:1},
  intro:'En la biblioteca hay tres libros que Bit necesita. Para no repetir nombres, guarda uno en una variable con let y úsala.',
  goal:'Toma los tres libros usando una variable (let).', bitSays:'Una variable es una cajita con nombre: let libro = "atlas"',
  rooms:{biblioteca:{name:'Biblioteca', desc:'Estanterías hasta el techo. Tres libros asoman: un atlas, un diario y un cuento.',
    art:'  📚📚📚📚📚\n  📚 📕📗📘 📚\n  📚  🤖   📚',
    things:{estanteria:'Estantes llenos de libros viejos.', cartel:'Un cartel: «let libro = "atlas"; tomar(libro)». ¡Y luego cambia el valor!'}, items:['atlas', 'diario', 'cuento'], exits:{}}},
  items:{atlas:{name:'📕 Atlas', look:'Un atlas del mundo.'}, diario:{name:'📗 Diario', look:'El diario de un explorador.'}, cuento:{name:'📘 Cuento', look:'Un cuento con dragones.'}},
  flags:[], rules:[],
  win:{inv:['atlas', 'diario', 'cuento']}, solution:['let libro = "atlas"', 'tomar(libro)', 'libro = "diario"', 'tomar(libro)', 'libro = "cuento"', 'tomar(libro)'],
  hints:['Lee el cartel con mirar(cartel). Una variable guarda un nombre.', 'Escribe let libro = "atlas" y luego tomar(libro).', 'Después cambia el valor: libro = "diario" y vuelve a tomar(libro). Repite con "cuento".'],
  learned:{code:'let libro = "atlas"', why:'let crea una variable: una caja con nombre. Puedes usar su valor en cualquier orden y cambiarlo con libro = "otro".'}},
 {id:'e4', title:'Los tres cofres', concept:'core.bucles', needs:['for'], start:'cueva', reward:{xp:35, gems:2},
  intro:'Una cueva con tres cofres. Abrirlos uno a uno cansa. Hay una lista llamada cofres y un bucle for...of que la recorre.',
  goal:'Abre los tres cofres con un bucle.', bitSays:'cofres es una lista. for(const c of cofres) hace algo con cada cofre.',
  rooms:{cueva:{name:'Cueva', desc:'Una cueva brillante con tres cofres de colores.', art:'  ⛰️⛰️⛰️⛰️⛰️\n  📦  📦  📦\n    🤖',
    things:{cofre1:'Un cofre rojo.', cofre2:'Un cofre azul.', cofre3:'Un cofre verde.'}, items:[], exits:{}}},
  items:{pieza1:{name:'🔴 Pieza 1', look:'Una pieza roja.'}, pieza2:{name:'🔵 Pieza 2', look:'Una pieza azul.'}, pieza3:{name:'🟢 Pieza 3', look:'Una pieza verde.'}},
  lists:{cofres:['cofre1', 'cofre2', 'cofre3']}, flags:['c1', 'c2', 'c3'],
  rules:[1, 2, 3].map(n => ({v:'abrir', o:'cofre' + n, set:'c' + n, give:'pieza' + n, msg:'¡El cofre ' + n + ' se abre!', already:'Ese cofre ya está abierto.'})),
  win:{inv:['pieza1', 'pieza2', 'pieza3']}, solution:['for(const c of cofres) abrir(c)'],
  hints:['Hay una lista llamada cofres con los tres cofres.', 'for(const c of cofres) repite una orden para cada elemento c de la lista.', 'Solución: for(const c of cofres) abrir(c)'],
  learned:{code:'for(const c of cofres) abrir(c)', why:'for...of recorre una lista: c vale cada elemento, uno por uno, y la orden se repite para todos.'}},
 {id:'e5', title:'La cueva del tesoro', concept:'core.arrays', needs:['for', 'if'], start:'tesoro', reward:{xp:40, gems:2},
  intro:'¡Última aventura! Tres cofres cerrados y una salida sellada. Combina todo: toma la llave, recorre los cofres y abre solo si tienes la llave.',
  goal:'Abre los cofres con for e if y escapa por la salida.', bitSays:'Combina: for(const c of cofres){ if(tieneLlave) abrir(c) }',
  rooms:{tesoro:{name:'Cueva del tesoro', desc:'Monedas, cofres cerrados y una gran puerta de piedra: la salida.', art:'  🪙 💎 🪙 💎 🪙\n  📦  📦  📦\n  🗝️  🤖  🚪',
    things:{cofre1:'Un cofre con candado.', cofre2:'Otro cofre con candado.', cofre3:'El tercer cofre, también cerrado.', salida:'Una puerta de piedra con tres huecos para gemas.'}, items:['llave'], exits:{fuera:{needFlag:'salidaAbierta', fail:'La salida sigue sellada.'}}},
   fuera:{name:'¡Libres!', desc:'La luz del sol os recibe. ¡Lo habéis conseguido!', art:'  ☀️  🌈  ☀️\n  🌳 🤖 🌳', things:{}, items:[], exits:{}}},
  items:{llave:{name:'🗝️ Llave', look:'Abre los candados.'}, gema1:{name:'💎 Gema 1', look:'Una gema.'}, gema2:{name:'💎 Gema 2', look:'Una gema.'}, gema3:{name:'💎 Gema 3', look:'Una gema.'}},
  lists:{cofres:['cofre1', 'cofre2', 'cofre3']}, flags:['c1', 'c2', 'c3', 'salidaAbierta'],
  rules:[1, 2, 3].map(n => ({v:'abrir', o:'cofre' + n, req:['llave'], set:'c' + n, give:'gema' + n, msg:'¡Clic! El cofre ' + n + ' se abre.', fail:'Está cerrado con candado: necesitas la llave.', already:'Ese cofre ya está abierto.'}))
   .concat([{v:'abrir', o:'salida', req:['gema1', 'gema2', 'gema3'], set:'salidaAbierta', msg:'Las gemas encajan y la puerta de piedra se abre.', fail:'Faltan gemas: están dentro de los cofres.', already:'La salida ya está abierta.'}]),
  win:{room:'fuera'}, solution:['tomar("llave")', 'for(const c of cofres){ if(tieneLlave) abrir(c) }', 'abrir(salida)', 'ir("fuera")'],
  hints:['Primero necesitas la llave y luego abrir los cofres: mira con ver().', 'Recorre cofres con for y abre dentro con if(tieneLlave).', 'Solución: tomar("llave"), for(const c of cofres){ if(tieneLlave) abrir(c) }, abrir(salida), ir("fuera")'],
  learned:{code:'for(const c of cofres){ if(tieneLlave) abrir(c) }', why:'Puedes combinar un bucle y una condición: el bucle repite y el if decide en cada vuelta.'}}
];
