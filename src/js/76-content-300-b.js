/* ============================================================
   CONTENIDO V8 — Paquete E: conceptos 71-100 del CQR
   (api: paginación, WebSockets; dbg: bisección, tests unitarios, reproducir, logs, perfilado, TDD;
    py: 20 conceptos de Python; data: SELECT y WHERE) y proyectos del hito Constructor.
   Solo usa addQuestions / addActivities / addLevels. Cada ítem lleva `concept` explícito.
   Python y SQL NO se ejecutan en la app: usan example, predict, trace, parsons, bug y fill con accept.
   Sus fill llevan kind:'prod' (el alumno ESCRIBE código en los huecos) para contar como producción en el CQR;
   las salidas se verificaron con python3 / sqlite3 (informe de la tarea 30e).
   Tablas SQL: alumnos(id, nombre, curso, nota) y cursos(id, titulo).
   ============================================================ */
(function(){
const J = (...l) => l.join('\n');
const DQ = (c, list) => list.map(x => Object.assign({track:c.split('.')[0], lang:({api:'API',dbg:'JS',py:'Python',data:'SQL'})[c.split('.')[0]], concept:c}, x));
const DA = (c, list) => list.map(x => Object.assign({track:c.split('.')[0], concept:c}, x));
const S = (...ids) => ids.map(id => /^v8-e-q-/.test(id) ? {type:'q',id} : {ref:id});
const T = (id, prompt, starter, solution, tests, hints) => ({id, type:'code', prompt, starter, solution, tests, hints});
const q = (id, code, opts, exp) => ({id:'v8-e-q-'+id, code, isText:true, opts, ans:0, exp});
/* fill de py/data: se escribe código en los huecos, así que cuenta como producción */
const PF = (id, goal, template, blanks) => ({id, type:'fill', kind:'prod', goal, template, blanks});
const B = (accept, hint) => ({accept, hint});

const C = {pag:'api.paginacion', ws:'api.websockets', bis:'dbg.biseccion', tu:'dbg.tests-unitarios', rep:'dbg.reproducir', log:'dbg.logs',
  per:'dbg.perfilado', tdd:'dbg.tdd',
  var:'py.variables', tip:'py.tipos', con:'py.condicionales', buc:'py.bucles', fun:'py.funciones', lis:'py.listas', dic:'py.dicts',
  tup:'py.tuplas-sets', str:'py.strings', cmp:'py.comprensiones', arc:'py.archivos', exc:'py.excepciones', mod:'py.modulos', cla:'py.clases',
  dec:'py.decoradores', gen:'py.generadores', env:'py.venv', typ:'py.typing', std:'py.stdlib', pyt:'py.pytest', sel:'data.select', whe:'data.where'};
const T_AL = J('-- alumnos: (1,Ana,1,8) (2,Beto,1,5) (3,Cira,2,9)','--          (4,Dani,2,6) (5,Eva,2,7)','-- cursos: (1,Mates) (2,Lengua)');

/* ---------- Preguntas ---------- */
addQuestions([].concat(
 DQ(C.bis,[q('bis1','El fallo apareció entre la versión 10 (buena) y la 20 (mala). Pruebas la 15 y falla. ¿Dónde sigues buscando?',['Entre la 10 y la 15','Entre la 15 y la 20','En la 20','En la 1'],'Bisección: cada prueba descarta la mitad del rango. Si la 15 ya falla, el cambio culpable está entre la 10 y la 15.')]),
 DQ(C.tu,[q('tu1','¿Qué debe hacer un buen test unitario?',['Comprobar una cosa pequeña y fallar si el resultado no es el esperado','Probar todo el programa de una vez','Imprimir resultados sin comparar','Depender del resultado de otros tests'],'Un test unitario es pequeño, independiente y compara un resultado real con uno esperado.')]),
 DQ(C.rep,[q('rep1','¿Qué es un caso mínimo que reproduce un bug?',['La entrada más pequeña con la que el fallo sigue ocurriendo','El programa entero','Un test que siempre pasa','Una captura de pantalla'],'Quitar todo lo que sobra hasta que solo quede lo que provoca el fallo te dice dónde mirar.')]),
 DQ(C.log,[q('log1','¿Qué nivel de log usarías para un fallo que impide guardar los datos?',['ERROR','INFO','DEBUG','Ninguno'],'ERROR es para fallos reales; INFO para hitos normales y DEBUG para detalles de desarrollo.')]),
 DQ(C.per,[q('per1','Antes de optimizar un programa lento, ¿qué conviene hacer primero?',['Medir para encontrar el cuello de botella','Reescribirlo entero','Quitar todas las funciones','Cambiar de lenguaje'],'Perfilar es medir dónde se va el tiempo: optimizar sin medir suele mejorar lo que no importa.')])
));

/* ---------- Actividades: api y dbg (JavaScript real, con tests) ---------- */
addActivities([].concat(
 /* ===== api · paginación ===== */
 DA(C.pag,[
  {id:'v8-e-pag-p1',type:'predict',code:J('function pagina(datos, n, tam) {','  return datos.slice((n - 1) * tam, n * tam);','}','console.log(pagina([1, 2, 3, 4, 5, 6, 7], 3, 3).join());'),opts:['7','7,8,9','(vacío)','4,5,6'],correct:0,why:'La página 3 con tamaño 3 va del índice 6 al 9: slice(6, 9) solo encuentra el último elemento, el 7.'},
  T('v8-e-pag-code1','Escribe totalPaginas(total, tam): cuántas páginas hacen falta para mostrar total elementos con tam por página.',
   J('function totalPaginas(total, tam) {','  // tu código','}'),
   J('function totalPaginas(total, tam) {','  return Math.ceil(total / tam);','}'),
   [{call:'totalPaginas(10, 3)',want:4},{call:'totalPaginas(9, 3)',want:3},{call:'totalPaginas(0, 5)',want:0},{call:'totalPaginas(1, 10)',want:1,hidden:true}],
   ['Divide el total entre el tamaño de página.','La última página puede quedar a medias: hay que redondear hacia arriba.','return Math.ceil(total / tam);']),
  T('v8-e-pag-code2','Escribe paginar(datos, pagina, tam): devuelve {items, hayMas}. items son los elementos de esa página (empieza en 1) y hayMas es true si quedan elementos después.',
   J('function paginar(datos, pagina, tam) {','  // tu código','}'),
   J('function paginar(datos, pagina, tam) {','  const desde = (pagina - 1) * tam;','  const hasta = desde + tam;','  return { items: datos.slice(desde, hasta), hayMas: hasta < datos.length };','}'),
   [{call:'paginar([1, 2, 3, 4, 5], 1, 2)',want:{items:[1,2],hayMas:true}},{call:'paginar([1, 2, 3, 4, 5], 3, 2)',want:{items:[5],hayMas:false}},{call:'paginar([], 1, 2)',want:{items:[],hayMas:false}},{call:'paginar([1, 2, 3, 4], 2, 2)',want:{items:[3,4],hayMas:false},hidden:true}],
   ['Calcula desde = (pagina - 1) * tam y hasta = desde + tam.','items sale de datos.slice(desde, hasta).','hayMas es hasta < datos.length.'])
 ]),
 /* ===== api · websockets ===== */
 DA(C.ws,[
  {id:'v8-e-ws-p1',type:'predict',code:J('const mensajes = [];','const canal = { alRecibir: null, emitir(m) { if (this.alRecibir) this.alRecibir(m); } };','canal.alRecibir = (m) => mensajes.push(m.toUpperCase());','canal.emitir("hola");','canal.emitir("ok");','console.log(mensajes.join(" "));'),opts:['HOLA OK','hola ok','OK HOLA','2'],correct:0,why:'Cada emitir llama a alRecibir, que guarda el mensaje en mayúsculas. Un WebSocket real funciona igual: el servidor "empuja" mensajes y tu función los recibe cuando llegan.'},
  T('v8-e-ws-code1','Escribe crearBus(): devuelve un objeto con suscribir(fn), que guarda la función, y emitir(msg), que llama a todas las funciones guardadas con msg y devuelve cuántas había.',
   J('function crearBus() {','  // tu código','}'),
   J('function crearBus() {','  const oyentes = [];','  return {','    suscribir(fn) { oyentes.push(fn); },','    emitir(msg) { oyentes.forEach((f) => f(msg)); return oyentes.length; }','  };','}'),
   [{call:'crearBus().emitir("x")',want:0},{call:'(() => { const b = crearBus(); const r = []; b.suscribir((m) => r.push(m)); b.suscribir((m) => r.push(m + "!")); b.emitir("a"); return r; })()',want:['a','a!']},{call:'(() => { const b = crearBus(); b.suscribir(() => {}); b.suscribir(() => {}); return b.emitir(1); })()',want:2},{call:'(() => { const b = crearBus(); let n = 0; b.suscribir(() => n++); b.emitir(); b.emitir(); return n; })()',want:2,hidden:true}],
   ['Guarda las funciones en un array dentro de crearBus.','emitir recorre el array y llama a cada función con msg.','Devuelve oyentes.length al final de emitir.']),
  T('v8-e-ws-code2','Escribe esperaReconexion(intento): milisegundos que se espera antes de reconectar. Empieza en 1000 y se duplica en cada intento (intento 0 = 1000, 1 = 2000...), con un máximo de 30000.',
   J('function esperaReconexion(intento) {','  // tu código','}'),
   J('function esperaReconexion(intento) {','  return Math.min(1000 * 2 ** intento, 30000);','}'),
   [{call:'esperaReconexion(0)',want:1000},{call:'esperaReconexion(3)',want:8000},{call:'esperaReconexion(10)',want:30000},{call:'esperaReconexion(4)',want:16000,hidden:true}],
   ['La espera crece como 1000 * 2^intento.','Usa 2 ** intento y limita con Math.min.','return Math.min(1000 * 2 ** intento, 30000);'])
 ]),
 /* ===== dbg · bisección ===== */
 DA(C.bis,[
  {id:'v8-e-bis-p1',type:'predict',code:J('const datos = [1, 2, 3, 4, 5, 6, 7, 8];','let lo = 0, hi = datos.length - 1, pasos = 0;','while (lo < hi) {','  const mid = Math.floor((lo + hi) / 2);','  if (datos[mid] >= 6) hi = mid;','  else lo = mid + 1;','  pasos++;','}','console.log(datos[lo], pasos);'),opts:['6 3','6 4','5 3','6 2'],correct:0,why:'Buscar el primer valor >= 6 en 8 elementos: mid=3 (4) sube lo a 4; mid=5 (6) baja hi a 5; mid=4 (5) sube lo a 5. Tres pasos y datos[5] = 6.'},
  {id:'v8-e-bis-bug',type:'bug',goal:'Debe devolver el índice del primer elemento "malo" (suponiendo que todos los de después también lo son)',
   lines:['function primerMalo(lista, esMalo) {','  let lo = 0, hi = lista.length - 1;','  while (lo < hi) {','    const mid = Math.floor((lo + hi) / 2);','    if (esMalo(lista[mid])) hi = mid - 1;','    else lo = mid + 1;','  }','  return lo;','}'],bugLine:4,
   fixes:['    if (esMalo(lista[mid])) hi = mid;','    if (esMalo(lista[mid])) hi = mid + 1;','    if (!esMalo(lista[mid])) hi = mid - 1;'],correctFix:0,
   why:'Si lista[mid] es malo, el primer malo puede ser el propio mid, así que hi debe quedarse en mid (no mid - 1). Con mid - 1 te saltas la respuesta.'}
 ]),
 /* ===== dbg · tests unitarios ===== */
 DA(C.tu,[
  {id:'v8-e-tu-ex',type:'example',title:'Un test a mano',
   lines:['function suma(a, b) { return a + b; }','function test(nombre, real, esperado) {','  console.log(nombre + ": " + (real === esperado ? "OK" : "FALLA"));','}','test("suma básica", suma(2, 3), 5);','test("con cero", suma(0, 0), 0);'],
   notes:[{line:1,text:'Un test compara el resultado real con el esperado.'},{line:4,text:'Cada llamada a test es un caso: una entrada y la salida que debería dar.'},{line:5,text:'Los casos límite (como el cero) son los que más bugs destapan.'}],
   check:{q:'¿Qué imprime la última línea?',opts:['con cero: OK','con cero: FALLA','suma básica: OK','Nada'],correct:0}},
  {id:'v8-e-tu-p1',type:'predict',code:J('function doble(n) { return n + n; }','const casos = [[2, 4], [5, 10], [0, 1]];','let fallos = 0;','for (const [entrada, esperado] of casos) {','  if (doble(entrada) !== esperado) fallos++;','}','console.log(fallos);'),opts:['1','0','3','2'],correct:0,why:'doble(2) = 4 y doble(5) = 10 pasan; doble(0) = 0 no es 1. Solo falla un caso (el del dato esperado equivocado).'},
  {id:'v8-e-tu-bug',type:'bug',goal:'Debe comprobar que 3 NO es par (el test de ahora nunca puede fallar)',
   lines:['function esPar(n) { return n % 2 === 0; }','function test(real, esperado) { return real === esperado; }','console.log(test(esPar(3), esPar(3)));'],bugLine:2,
   fixes:['console.log(test(esPar(3), false));','console.log(test(esPar(3), esPar(4)));','console.log(test(esPar(3), 3));'],correctFix:0,
   why:'Un test que compara el resultado con la misma llamada siempre pasa. El valor esperado debe escribirse a mano: false.'},
  {id:'v8-e-tu-fill',type:'fill',goal:'Un comprobador mínimo',
   template:J('function comprobar(real, esperado) {','  return real ___ esperado ? "OK" : "FALLA";','}'),
   blanks:[{accept:['==='],hint:'Igualdad estricta.'}],
   tests:[{call:'comprobar(4, 4)',want:'OK'},{call:'comprobar(4, 5)',want:'FALLA'},{call:'comprobar("a", "a")',want:'OK'},{call:'comprobar(1, "1")',want:'FALLA'}]}
 ]),
 /* ===== dbg · reproducir ===== */
 DA(C.rep,[
  {id:'v8-e-rep-ex',type:'example',title:'Reproducir antes de arreglar',
   lines:['function promedio(lista) {','  let suma = 0;','  for (const n of lista) suma += n;','  return suma / lista.length;','}','console.log(promedio([4, 6]));','console.log(promedio([]));'],
   notes:[{line:5,text:'Con datos normales todo parece correcto.'},{line:6,text:'El reporte decía "a veces sale NaN": probar con una lista vacía lo reproduce siempre.'},{line:3,text:'0 / 0 es NaN: la causa está aquí, cuando lista.length vale 0.'}],
   check:{q:'¿Qué imprime la última línea?',opts:['NaN','0','undefined','Error'],correct:0}},
  {id:'v8-e-rep-bug',type:'bug',goal:'Debe devolver el último elemento (con [1, 2, 3] ahora da undefined)',
   lines:['function ultimo(lista) {','  return lista[lista.length];','}','console.log(ultimo([1, 2, 3]));'],bugLine:1,
   fixes:['  return lista[lista.length - 1];','  return lista[lista.length + 1];','  return lista.length - 1;'],correctFix:0,
   why:'Los índices llegan hasta length - 1. lista[length] se sale del array y da undefined: reproducir con [1, 2, 3] lo deja claro.'},
  T('v8-e-rep-code1','Escribe primeraQueFalla(fn, entradas): devuelve la primera entrada para la que fn lanza un error, o null si ninguna lo hace.',
   J('function primeraQueFalla(fn, entradas) {','  // tu código','}'),
   J('function primeraQueFalla(fn, entradas) {','  for (const e of entradas) {','    try { fn(e); } catch (err) { return e; }','  }','  return null;','}'),
   [{call:'primeraQueFalla((x) => { if (x < 0) throw new Error("n"); return x; }, [3, 1, -2, -5])',want:-2},{call:'primeraQueFalla((x) => x * 2, [1, 2, 3])',want:null},{call:'primeraQueFalla(() => 1, [])',want:null},{call:'primeraQueFalla((x) => JSON.parse(x), ["1", "{mal", "2"])',want:'{mal',hidden:true}],
   ['Recorre las entradas una a una.','Llama a fn(e) dentro de un try; si salta el catch, devuelve e.','Al terminar el bucle sin fallos, return null.'])
 ]),
 /* ===== dbg · logs ===== */
 DA(C.log,[
  {id:'v8-e-log-ex',type:'example',title:'Registrar lo que pasa',
   lines:['const logs = [];','function log(nivel, msg) { logs.push("[" + nivel + "] " + msg); }','log("INFO", "inicio");','log("ERROR", "fallo al guardar");','console.log(logs.length);'],
   notes:[{line:1,text:'Una función log centraliza el formato: nivel y mensaje.'},{line:2,text:'INFO cuenta lo que ocurre con normalidad.'},{line:3,text:'ERROR marca lo que ha ido mal: es lo primero que se busca al depurar.'}],
   check:{q:'¿Qué imprime la última línea?',opts:['2','1','0','[ERROR] fallo al guardar'],correct:0}},
  {id:'v8-e-log-p1',type:'predict',code:J('const logs = [];','function log(nivel, msg) { logs.push(nivel + ":" + msg); }','log("INFO", "a");','log("ERROR", "b");','log("INFO", "c");','console.log(logs.filter((l) => l.startsWith("INFO")).length);'),opts:['2','1','3','0'],correct:0,why:'Se guardan tres registros y dos empiezan por INFO. Filtrar por nivel es la forma habitual de leer logs largos.'},
  {id:'v8-e-log-bug',type:'bug',goal:'Debe registrar el contenido del usuario (ahora sale "[object Object]")',
   lines:['const usuario = { id: 7, rol: "admin" };','console.log("Usuario: " + usuario);'],bugLine:1,
   fixes:['console.log("Usuario: " + JSON.stringify(usuario));','console.log("Usuario: " + usuario.toString());','console.log("Usuario: " - usuario);'],correctFix:0,
   why:'Concatenar un objeto con un texto lo convierte con toString(), que da "[object Object]". JSON.stringify muestra su contenido real.'},
  {id:'v8-e-log-fill',type:'fill',goal:'Un formato de log uniforme: [NIVEL] mensaje',
   template:J('function formatear(nivel, msg) {','  return "[" + ___ + "] " + ___;','}'),
   blanks:[{accept:['nivel.toUpperCase()'],hint:'El nivel va en mayúsculas.'},{accept:['msg'],hint:'Después va el mensaje.'}],
   tests:[{call:'formatear("info", "hola")',want:'[INFO] hola'},{call:'formatear("error", "no guarda")',want:'[ERROR] no guarda'},{call:'formatear("Debug", "")',want:'[DEBUG] '}]},
  T('v8-e-log-code1','Escribe filtrarLogs(logs, nivel): recibe una lista de objetos {nivel, msg} y devuelve los msg (solo el texto) de los que tienen ese nivel.',
   J('function filtrarLogs(logs, nivel) {','  // tu código','}'),
   J('function filtrarLogs(logs, nivel) {','  return logs.filter((l) => l.nivel === nivel).map((l) => l.msg);','}'),
   [{call:'filtrarLogs([{nivel: "INFO", msg: "a"}, {nivel: "ERROR", msg: "b"}, {nivel: "INFO", msg: "c"}], "INFO")',want:['a','c']},{call:'filtrarLogs([{nivel: "INFO", msg: "a"}], "ERROR")',want:[]},{call:'filtrarLogs([], "INFO")',want:[]},{call:'filtrarLogs([{nivel: "ERROR", msg: "x"}, {nivel: "ERROR", msg: "y"}], "ERROR")',want:['x','y'],hidden:true}],
   ['Primero quédate con los logs del nivel pedido (filter).','Después extrae solo el mensaje (map).','logs.filter((l) => l.nivel === nivel).map((l) => l.msg)'])
 ]),
 /* ===== dbg · perfilado ===== */
 DA(C.per,[
  {id:'v8-e-per-ex',type:'example',title:'Contar el trabajo',
   lines:['let operaciones = 0;','function buscar(lista, x) {','  for (const v of lista) {','    operaciones++;','    if (v === x) return true;','  }','  return false;','}','buscar([1, 2, 3, 4, 5], 4);','console.log(operaciones);'],
   notes:[{line:3,text:'Un contador es el perfilador más simple: mide cuánto trabajo hace el código.'},{line:4,text:'Al encontrar el valor, la función termina antes.'},{line:8,text:'Medir (no adivinar) dice dónde se gasta el esfuerzo.'}],
   check:{q:'¿Qué imprime la última línea?',opts:['4','5','1','0'],correct:0}},
  {id:'v8-e-per-p1',type:'predict',code:J('let llamadas = 0;','function cuadrado(n) { llamadas++; return n * n; }','const cache = {};','function rapido(n) { if (!(n in cache)) cache[n] = cuadrado(n); return cache[n]; }','rapido(4); rapido(4); rapido(5);','console.log(llamadas);'),opts:['2','3','1','0'],correct:0,why:'rapido(4) calcula y guarda; la segunda vez lee la caché sin llamar a cuadrado. Solo se calculan el 4 y el 5: dos llamadas.'},
  {id:'v8-e-per-bug',type:'bug',goal:'Debe medir cuánto tarda trabajo() (ahora el tiempo sale negativo)',
   lines:['const inicio = Date.now();','trabajo();','const tiempo = inicio - Date.now();','console.log(tiempo);'],bugLine:2,
   fixes:['const tiempo = Date.now() - inicio;','const tiempo = Date.now() + inicio;','const tiempo = inicio * Date.now();'],correctFix:0,
   why:'El tiempo transcurrido es el instante final menos el inicial: Date.now() - inicio.'},
  {id:'v8-e-per-fill',type:'fill',goal:'Memoizar: guardar el resultado de cada entrada',
   template:J('function memoizar(fn) {','  const cache = new Map();','  return function (x) {','    if (!cache.has(x)) cache.set(x, ___);','    return cache.get(x);','  };','}'),
   blanks:[{accept:['fn(x)'],hint:'Calcula el resultado solo la primera vez.'}],
   tests:[{call:'(() => { let n = 0; const f = memoizar((x) => { n++; return x * 2; }); f(2); f(2); f(3); return n; })()',want:2},{call:'memoizar((x) => x + 1)(4)',want:5},{call:'(() => { const f = memoizar((x) => x * 3); f(1); return f(1); })()',want:3}]},
  T('v8-e-per-code1','Escribe sinDuplicados(lista): devuelve una lista nueva con los valores sin repetir y en su orden de aparición. Hazlo en una sola pasada usando un Set (no includes dentro de un bucle).',
   J('function sinDuplicados(lista) {','  // tu código','}'),
   J('function sinDuplicados(lista) {','  return [...new Set(lista)];','}'),
   [{call:'sinDuplicados([1, 2, 2, 3, 1])',want:[1,2,3]},{call:'sinDuplicados([])',want:[]},{call:'sinDuplicados(["a", "a"])',want:['a']},{call:'sinDuplicados([5, 5, 5, 4])',want:[5,4],hidden:true}],
   ['Un Set solo guarda valores únicos y respeta el orden de inserción.','Conviértelo otra vez en array con el spread.','return [...new Set(lista)];'])
 ]),
 /* ===== dbg · tdd ===== */
 DA(C.tdd,[
  T('v8-e-tdd-code1','TDD: primero los tests, luego el código. Escribe esBisiesto(anio): divisible entre 4, salvo los divisibles entre 100 que no lo sean entre 400.',
   J('function esBisiesto(anio) {','  // tu código','}'),
   J('function esBisiesto(anio) {','  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;','}'),
   [{call:'esBisiesto(2024)',want:true},{call:'esBisiesto(2023)',want:false},{call:'esBisiesto(1900)',want:false},{call:'esBisiesto(2000)',want:true,hidden:true}],
   ['Hay tres reglas: múltiplo de 4, excepto de 100, pero sí de 400.','(anio % 4 === 0 && anio % 100 !== 0) cubre los dos primeros casos.','return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;']),
  T('v8-e-tdd-code2','TDD con FizzBuzz: escribe fizzbuzz(n). Devuelve "FizzBuzz" si n es múltiplo de 3 y de 5, "Fizz" si solo de 3, "Buzz" si solo de 5 y, si no, el número como texto.',
   J('function fizzbuzz(n) {','  // tu código','}'),
   J('function fizzbuzz(n) {','  if (n % 15 === 0) return "FizzBuzz";','  if (n % 3 === 0) return "Fizz";','  if (n % 5 === 0) return "Buzz";','  return String(n);','}'),
   [{call:'fizzbuzz(3)',want:'Fizz'},{call:'fizzbuzz(10)',want:'Buzz'},{call:'fizzbuzz(7)',want:'7'},{call:'fizzbuzz(15)',want:'FizzBuzz',hidden:true}],
   ['Comprueba primero el caso más específico (múltiplo de 15).','Después 3, después 5, y al final el número como texto.','if (n % 15 === 0) return "FizzBuzz"; if (n % 3 === 0) …'])
 ])
));

/* ---------- Actividades: Python y SQL (no se ejecutan en la app) ---------- */
const P = (c, list) => DA(c, list);
addActivities([].concat(
 /* ===== A: variables, tipos, condicionales ===== */
 P(C.var,[
  PF('v8-e-pyvar-f1','Intercambia el contenido de dos variables',J('a = 3','b = 8','a, b = ___, ___','print(a, b)'),[B(['b'],'Lo que valía b pasa a a.'),B(['a'],'Y lo que valía a pasa a b.')]),
  PF('v8-e-pyvar-f2','Suma 5 puntos y construye un saludo',J('puntos = 10','puntos ___ 5','nombre = "Ana"','saludo = "Hola " ___ nombre','print(puntos, saludo)'),[B(['+='],'Operador que suma y guarda.'),B(['+'],'Une dos textos.')])
 ]),
 P(C.tip,[
  {id:'v8-e-pyt-p1',type:'predict',code:J('print(type(3 / 1).__name__, type(3 // 1).__name__)'),opts:['float int','int int','float float','int float'],correct:0,why:'La división / siempre da float (3.0); la división entera // entre enteros da int (3).'},
  PF('v8-e-pyt-f1','Convierte tipos para poder sumar y concatenar',J('texto = "41"','n = ___(texto)','msg = "Tengo " + ___(n + 1) + " años"','print(msg)'),[B(['int'],'Texto a entero.'),B(['str'],'Número a texto.')]),
  PF('v8-e-pyt-f2','Quita los decimales de dos maneras distintas',J('x = 7.9','print(___(x), ___(x))'),[B(['int'],'Corta la parte decimal.'),B(['round'],'Redondea al entero más cercano.')])
 ]),
 P(C.con,[
  {id:'v8-e-pyc-p1',type:'predict',code:J('n = 15','if n % 3 == 0 and n % 5 == 0:','    print("A")','elif n % 3 == 0:','    print("B")','else:','    print("C")'),opts:['A','B','C','A y B'],correct:0,why:'15 es múltiplo de 3 y de 5: se cumple la primera condición y el resto (elif, else) se salta.'},
  PF('v8-e-pyc-f1','Clasifica una nota',J('nota = 7','if nota ___ 9:','    print("Sobresaliente")','___ nota >= 5:','    print("Aprobado")','else:','    print("Suspenso")'),[B(['>='],'Nueve o más.'),B(['elif'],'"Si no, y si..."')]),
  PF('v8-e-pyc-f2','Para conducir hacen falta dos cosas',J('edad = 15','carnet = True','if edad >= 18 ___ carnet:','    print("Puede conducir")','___:','    print("No puede")'),[B(['and'],'Las dos condiciones a la vez.'),B(['else'],'El caso contrario.')])
 ]),
 /* ===== B: bucles, funciones ===== */
 P(C.buc,[
  PF('v8-e-pylb-f1','Suma los números del 1 al 4',J('total = 0','for n in ___(1, 5):','    total ___ n','print(total)'),[B(['range'],'Genera la secuencia.'),B(['+='],'Suma y guarda.')]),
  PF('v8-e-pylb-f2','Duplica hasta pasar de 100',J('n = 1','while n ___ 100:','    n ___ 2','print(n)'),[B(['<'],'Mientras siga siendo menor.'),B(['*='],'Multiplica y guarda.')])
 ]),
 P(C.fun,[
  {id:'v8-e-pyfn-p1',type:'predict',code:J('def f(a, b=2):','    return a * b','print(f(3), f(3, 4))'),opts:['6 12','6 6','3 12','12 12'],correct:0,why:'Sin segundo argumento, b vale 2 (por defecto): 3 * 2 = 6. Con f(3, 4), b vale 4: 12.'},
  {id:'v8-e-pyfn-bug',type:'bug',goal:'Debe imprimir 16',
   lines:['def cuadrado(n):','    n * n','print(cuadrado(4))'],bugLine:1,
   fixes:['    return n * n','    print(n * n)','    return n'],correctFix:0,
   why:'Calcular n * n no basta: sin return la función devuelve None. Con print mostraría 16 y luego None.'},
  PF('v8-e-pyfn-f1','Define y usa una función',J('___ doble(n):','    ___ n * 2','print(doble(21))'),[B(['def'],'Palabra que define funciones.'),B(['return'],'Entrega el resultado.')]),
  PF('v8-e-pyfn-f2','Un parámetro con valor por defecto',J('def saludar(nombre=___):','    return "Hola, " ___ nombre','print(saludar())'),[B(['"mundo"',"'mundo'",'"amigo"',"'amigo'",'"todos"',"'todos'",'"amiga"',"'amiga'",'"gente"',"'gente'"],'Un texto entre comillas, por ejemplo "mundo".'),B(['+'],'Une los textos.')])
 ]),
 /* ===== C: listas, dicts, tuplas y sets ===== */
 P(C.lis,[
  PF('v8-e-pyli-f1','Añade un elemento y ordena la lista',J('nums = [5, 3, 8]','nums.___(1)','nums.___()','print(nums)'),[B(['append'],'Añade al final.'),B(['sort'],'Ordena de menor a mayor.')]),
  PF('v8-e-pyli-f2','Un corte y el último elemento',J('l = [10, 20, 30, 40, 50]','print(l[___:4], l[___])'),[B(['1'],'El corte empieza en el segundo elemento.'),B(['-1'],'Índice negativo: el último.')])
 ]),
 P(C.dic,[
  {id:'v8-e-pydi-p1',type:'predict',code:J('d = {"a": 1}','d["b"] = d.get("b", 0) + 5','print(d)'),opts:["{'a': 1, 'b': 5}","{'a': 1}","{'a': 1, 'b': 0}",'KeyError'],correct:0,why:'d.get("b", 0) da 0 porque "b" no existe; 0 + 5 = 5 y se crea la clave nueva.'},
  PF('v8-e-pydi-f1','Cuenta cuántas veces sale cada letra',J('conteo = {}','for letra in "casa":','    conteo[letra] = conteo.___(letra, 0) + 1','print(conteo[___])'),[B(['get'],'Lee la clave o un valor por defecto.'),B(['"a"',"'a'"],'La letra que se repite.')]),
  PF('v8-e-pydi-f2','Muestra quién tiene más de 10 años',J('edades = {"Ana": 12, "Leo": 9}','for nombre, edad in edades.___():','    if edad ___ 10:','        print(nombre)'),[B(['items'],'Recorre pares (clave, valor).'),B(['>','>='],'Mayor que.')])
 ]),
 P(C.tup,[
  {id:'v8-e-pyts-p1',type:'predict',code:J('s = {1, 2, 2, 3, 3, 3}','print(len(s), 2 in s)'),opts:['3 True','6 True','3 False','6 False'],correct:0,why:'Un set no guarda repetidos: queda {1, 2, 3}, de tamaño 3, y el 2 sí está.'},
  PF('v8-e-pyts-f1','Intersección y unión de conjuntos',J('a = {1, 2, 3}','b = {2, 3, 4}','print(a ___ b, a ___ b)'),[B(['&'],'Solo lo común.'),B(['|'],'Todo, sin repetir.')]),
  PF('v8-e-pyts-f2','Desempaqueta una tupla',J('punto = (3, 4)','x, ___ = punto','print(x ___ y)'),[B(['y'],'Segunda coordenada.'),B(['+'],'Suma las dos.')])
 ]),
 /* ===== D: cadenas, comprensiones ===== */
 P(C.str,[
  {id:'v8-e-pystr-p1',type:'predict',code:J('s = "python"','print(s[1:4], s.upper())'),opts:['yth PYTHON','pyt PYTHON','yth python','pyth PYTHON'],correct:0,why:'s[1:4] toma los índices 1, 2 y 3: "yth". upper() devuelve el texto en mayúsculas.'},
  {id:'v8-e-pystr-bug',type:'bug',goal:'Debe imprimir "Hola Ana, tienes 12"',
   lines:['nombre = "Ana"','edad = 12','print("Hola " + nombre + ", tienes " + edad)'],bugLine:2,
   fixes:['print("Hola " + nombre + ", tienes " + str(edad))','print("Hola " + nombre + ", tienes " + int(edad))','print("Hola " + nombre + ", tienes " - edad)'],correctFix:0,
   why:'No se puede sumar un texto con un entero (TypeError). Hay que convertir con str(edad).'},
  PF('v8-e-pystr-f1','Limpia y pon en mayúsculas',J('frase = "  hola mundo  "','print(frase.___().___())'),[B(['strip'],'Quita los espacios de los extremos.'),B(['upper'],'Mayúsculas.')]),
  PF('v8-e-pystr-f2','Una f-string',J('nombre = "Leo"','puntos = 9','print(___"{nombre} tiene {___} puntos")'),[B(['f'],'La letra que activa las llaves.'),B(['puntos'],'La variable que se inserta.')])
 ]),
 P(C.cmp,[
  PF('v8-e-pyk-f1','Los cuadrados de una lista',J('nums = [1, 2, 3, 4]','cuadrados = [n ___ 2 for n ___ nums]','print(cuadrados)'),[B(['**'],'Potencia.'),B(['in'],'Recorre los elementos.')]),
  PF('v8-e-pyk-f2','Palabras largas en mayúsculas',J('palabras = ["sol", "luna", "mar"]','largas = [p.upper() for p in palabras ___ len(p) ___ 3]','print(largas)'),[B(['if'],'Filtro.'),B(['>'],'Más de 3 letras.')])
 ]),
 /* ===== E: archivos, excepciones ===== */
 P(C.arc,[
  {id:'v8-e-pyar-p1',type:'predict',code:J('with open("nota.txt", "w") as f:','    f.write("uno\\ndos\\n")','with open("nota.txt") as f:','    lineas = f.readlines()','print(len(lineas), lineas[1].strip())'),opts:['2 dos','3 dos','2 uno','1 uno'],correct:0,why:'Se escriben dos líneas. readlines() las devuelve con su salto de línea; lineas[1] es "dos\\n" y strip() lo limpia.'},
  {id:'v8-e-pyar-bug',type:'bug',goal:'Debe guardar "hola" en datos.txt',
   lines:['f = open("datos.txt", "r")','f.write("hola")','f.close()'],bugLine:0,
   fixes:['f = open("datos.txt", "w")','f = open("datos.txt", "read")','f = open("datos.txt")'],correctFix:0,
   why:'El modo "r" solo permite leer: write daría error. Para escribir se abre con "w" (o "a" para añadir).'},
  PF('v8-e-pyar-f1','Escribe un archivo con with',J('___ open("saludo.txt", "w") ___ f:','    f.write("hola")','print(open("saludo.txt").read())'),[B(['with'],'Cierra el archivo solo.'),B(['as'],'Nombre del archivo abierto.')]),
  PF('v8-e-pyar-f2','Escribe tres líneas y léelas de golpe',J('with open("lista.txt", "w") as f:','    for n in range(3):','        f.___(str(n) + "\\n")','with open("lista.txt") as f:','    print(f.___().split())'),[B(['write'],'Escribe texto.'),B(['read'],'Lee todo el contenido.')])
 ]),
 P(C.exc,[
  {id:'v8-e-pyex-p1',type:'predict',code:J('out = []','try:','    int("abc")','    out.append("ok")','except ValueError:','    out.append("error")','finally:','    out.append("fin")','print(out)'),opts:["['error', 'fin']","['ok', 'fin']","['error']","['ok', 'error', 'fin']"],correct:0,why:'int("abc") lanza ValueError antes de añadir "ok": se ejecuta el except y, pase lo que pase, el finally.'},
  PF('v8-e-pyex-f1','Captura una división entre cero',J('___:','    print(10 / 0)','except ___:','    print("no se puede dividir")'),[B(['try'],'Bloque que puede fallar.'),B(['ZeroDivisionError','Exception','ArithmeticError'],'El error de dividir entre 0.')]),
  PF('v8-e-pyex-f2','Lanza tu propio error y captúralo',J('def edad_valida(e):','    if e < 0:','        ___ ValueError("negativa")','    return e','try:','    edad_valida(-1)','except ValueError ___ err:','    print(err)'),[B(['raise'],'Lanza un error.'),B(['as'],'Da nombre al error capturado.')])
 ]),
 /* ===== F: módulos, stdlib, entornos y pytest ===== */
 P(C.mod,[
  PF('v8-e-pymod-f1','Usa el módulo math',J('___ math','print(math.___(16))'),[B(['import'],'Trae el módulo.'),B(['sqrt'],'Raíz cuadrada.')]),
  PF('v8-e-pymod-f2','Importa solo lo que necesitas',J('from math ___ ceil, floor','print(ceil(2.1), ___(2.9))'),[B(['import'],'Después de from va import.'),B(['floor'],'Redondea hacia abajo.')])
 ]),
 P(C.std,[
  PF('v8-e-pystd-f1','Fechas con datetime',J('from datetime import date','d = date(2024, 3, 15)','print(d.___(), d.___)'),[B(['weekday'],'Día de la semana (lunes = 0).'),B(['year'],'El año.')]),
  PF('v8-e-pystd-f2','De diccionario a JSON y vuelta',J('import json','datos = {"a": 1}','texto = json.___(datos)','print(texto, json.___(texto)["a"])'),[B(['dumps'],'Convierte a texto JSON.'),B(['loads'],'Convierte el texto en datos.')])
 ]),
 P(C.env,[
  PF('v8-e-pyvenv-f1','Crea y activa un entorno virtual (en la terminal)',J('python -m ___ .venv','source .venv/bin/___'),[B(['venv'],'Módulo que crea entornos.'),B(['activate'],'Script que lo activa.')]),
  PF('v8-e-pyvenv-f2','Instala una librería y guarda la lista (en la terminal)',J('pip ___ requests','pip ___ > requirements.txt'),[B(['install'],'Instala paquetes.'),B(['freeze'],'Lista lo instalado.')])
 ]),
 P(C.pyt,[
  {id:'v8-e-pytst-p1',type:'predict',code:J('def suma(a, b):','    return a + b','def test_suma():','    assert suma(2, 3) == 5','try:','    test_suma()','    print("pasa")','except AssertionError:','    print("falla")'),opts:['pasa','falla','AssertionError','None'],correct:0,why:'assert no hace nada si la condición es verdadera: 2 + 3 == 5, así que el test pasa.'},
  {id:'v8-e-pytst-bug',type:'bug',goal:'El test debe comprobar que doble(3) vale 6 (ahora da SyntaxError)',
   lines:['def doble(n):','    return n * 2','','def test_doble():','    assert doble(3) = 6'],bugLine:4,
   fixes:['    assert doble(3) == 6','    assert doble(3) => 6','    assert(doble(3), 6)'],correctFix:0,
   why:'= asigna y == compara. Un assert necesita una comparación. Con paréntesis y coma se crea una tupla, que siempre es verdadera.'},
  PF('v8-e-pytst-f1','Un test con assert',J('def es_par(n):','    return n % 2 == 0','','def test_es_par():','    ___ es_par(4)','    assert not es_par(___)'),[B(['assert'],'Comprueba una condición.'),B(['3','1','5','7','9'],'Un número impar.')]),
  PF('v8-e-pytst-f2','Comprobar que se lanza un error',J('import pytest','','def dividir(a, b):','    return a / b','','def test_cero():','    with pytest.___(ZeroDivisionError):','        dividir(___, 0)'),[B(['raises'],'Espera que salte un error.'),B(['1','2','3','5','10'],'Cualquier número: el divisor es 0.')])
 ]),
 /* ===== G: clases, decoradores ===== */
 P(C.cla,[
  {id:'v8-e-pycl-p1',type:'predict',code:J('class Contador:','    def __init__(self):','        self.n = 0','    def sumar(self):','        self.n += 1','a = Contador()','b = Contador()','a.sumar(); a.sumar(); b.sumar()','print(a.n, b.n)'),opts:['2 1','3 3','2 2','1 1'],correct:0,why:'Cada objeto tiene su propio n: a suma dos veces (2) y b una (1).'},
  {id:'v8-e-pycl-bug',type:'bug',goal:'Debe imprimir Rex (ahora da AttributeError)',
   lines:['class Perro:','    def __init__(self, nombre):','        nombre = nombre','p = Perro("Rex")','print(p.nombre)'],bugLine:2,
   fixes:['        self.nombre = nombre','        self.nombre == nombre','        this.nombre = nombre'],correctFix:0,
   why:'nombre = nombre solo toca la variable local. Para guardarlo en el objeto hay que usar self.nombre = nombre.'},
  PF('v8-e-pycl-f1','Define una clase con un método',J('___ Coche:','    def __init__(self, marca):','        self.marca = marca','    def describir(___):','        return "Coche " + self.marca','print(Coche("Seat").describir())'),[B(['class'],'Palabra que define clases.'),B(['self'],'Primer parámetro de todo método.')]),
  PF('v8-e-pycl-f2','Un método que modifica el objeto',J('class Cuenta:','    def __init__(self, saldo):','        self.saldo = saldo','    def ingresar(self, x):','        self.saldo ___ x','        return self.___','c = Cuenta(10)','print(c.ingresar(5))'),[B(['+='],'Suma y guarda.'),B(['saldo'],'El atributo que devuelve.')])
 ]),
 P(C.dec,[
  {id:'v8-e-pydec-p1',type:'predict',code:J('def gritar(f):','    def envoltorio():','        return f().upper()','    return envoltorio','','@gritar','def hola():','    return "hola"','print(hola())'),opts:['HOLA','hola','envoltorio','None'],correct:0,why:'@gritar sustituye hola por envoltorio, que llama a la original y pone el resultado en mayúsculas.'},
  PF('v8-e-pydec-f1','Un decorador que duplica el resultado',J('def doble(f):','    def envoltorio(x):','        return ___ * f(x)','    return ___','','@doble','def sumar_uno(x):','    return x + 1','print(sumar_uno(4))'),[B(['2'],'Multiplica el resultado por 2.'),B(['envoltorio'],'El decorador devuelve la función nueva.')]),
  PF('v8-e-pydec-f2','Un decorador que registra cada llamada',J('def registrar(f):','    def envoltorio(*args):','        print("llamando a", f.__name__)','        return f(___)','    return envoltorio','','___registrar','def multiplicar(a, b):','    return a * b','print(multiplicar(3, 4))'),[B(['*args'],'Pasa los mismos argumentos.'),B(['@'],'Símbolo del decorador.')])
 ]),
 /* ===== H: generadores, anotaciones de tipos ===== */
 P(C.gen,[
  {id:'v8-e-pygen-p1',type:'predict',code:J('def cuenta():','    yield 1','    yield 2','    yield 3','g = cuenta()','print(next(g), next(g))'),opts:['1 2','1 1','1 2 3','3 3'],correct:0,why:'Cada next() reanuda el generador hasta el siguiente yield: primero 1, luego 2.'},
  PF('v8-e-pygen-f1','Un generador de números pares',J('def pares(n):','    for i in range(n):','        if i % 2 ___ 0:','            ___ i','print(list(pares(7)))'),[B(['=='],'Comparar con 0.'),B(['yield'],'Entrega un valor y se pausa.')]),
  PF('v8-e-pygen-f2','Una expresión generadora',J('gen = (n * n ___ n in range(4))','print(___(gen))'),[B(['for'],'Recorre range(4).'),B(['sum'],'Suma todos los valores.')])
 ]),
 P(C.typ,[
  {id:'v8-e-pytyp-p1',type:'predict',code:J('def f(x: int) -> str:','    return str(x * 2)','print(f("3"))'),opts:['33','6','TypeError','Error de tipos'],correct:0,why:'Las anotaciones no se comprueban al ejecutar: "3" * 2 es "33" y str("33") es "33". Solo ayudan a leer y a herramientas como mypy.'},
  PF('v8-e-pytyp-f1','Anota parámetro y resultado',J('def doble(n___ int) ___ int:','    return n * 2','print(doble(4))'),[B([':'],'Tras el nombre del parámetro.'),B(['->'],'Antes del tipo devuelto.')]),
  PF('v8-e-pytyp-f2','Una lista de enteros anotada',J('def total(xs: ___[int]) -> ___:','    return sum(xs)','print(total([1, 2, 3]))'),[B(['list'],'El tipo lista.'),B(['int'],'La suma de enteros es un entero.')])
 ]),
 /* ===== data: SELECT y WHERE ===== */
 P(C.sel,[
  {id:'v8-e-dse-p1',type:'predict',code:J(T_AL,'SELECT nombre, nota FROM alumnos WHERE curso = 1;'),opts:['Ana 8, Beto 5','Ana 8, Cira 9','Beto 5','Ana 1, Beto 1'],correct:0,why:'Solo Ana y Beto están en el curso 1; se muestran las dos columnas pedidas, nombre y nota.'},
  PF('v8-e-dse-f1','La nota de Eva',J("SELECT ___ FROM ___ WHERE nombre = 'Eva';"),[B(['nota'],'La columna que quieres ver.'),B(['alumnos'],'La tabla.')]),
  PF('v8-e-dse-f2','Los cursos que existen, sin repetir',J('SELECT ___ curso FROM alumnos;'),[B(['DISTINCT'],'Elimina las filas repetidas.')])
 ]),
 P(C.whe,[
  {id:'v8-e-dwh-p1',type:'predict',code:J(T_AL,'SELECT nombre FROM alumnos WHERE nota BETWEEN 6 AND 8 AND curso = 2;'),opts:['Dani, Eva','Dani, Eva, Cira','Ana, Dani, Eva','Eva'],correct:0,why:'BETWEEN 6 AND 8 incluye los extremos. Del curso 2: Cira (9) queda fuera; Dani (6) y Eva (7) entran. Ana tiene 8 pero es del curso 1.'},
  PF('v8-e-dwh-f1','Alumnos del curso 2 con menos de 8',J('SELECT nombre FROM alumnos WHERE curso = 2 ___ nota < 8;'),[B(['AND'],'Las dos condiciones a la vez.')]),
  PF('v8-e-dwh-f2','Nombres que empiezan por C, o con nota 5 o 6',J("SELECT nombre FROM alumnos WHERE nombre ___ 'C%' OR nota ___ (5, 6);"),[B(['LIKE'],'Busca un patrón de texto.'),B(['IN'],'Pertenece a una lista.')])
 ])
));

/* ---------- Niveles (al final de cada isla) ---------- */
addLevels([
 {id:'v8-e-api-paginacion-ws',track:'api',title:'Paginación y WebSockets en práctica',icon:'📄',steps:S('v8-e-pag-p1','v8-e-ws-p1','v8-e-pag-code1','v8-e-pag-code2','v8-e-ws-code1','v8-e-ws-code2')},
 {id:'v8-e-dbg-logs',track:'dbg',title:'Logs en práctica',icon:'📜',steps:S('v8-e-log-ex','v8-e-q-log1','v8-e-log-p1','v8-e-log-bug','v8-e-log-fill','v8-e-log-code1')},
 {id:'v8-e-dbg-reproducir',track:'dbg',title:'Reproducir y bisecar',icon:'🧭',steps:S('v8-e-rep-ex','v8-e-q-rep1','v8-e-bis-p1','v8-e-q-bis1','v8-e-rep-bug','v8-e-bis-bug','v8-e-rep-code1')},
 {id:'v8-e-dbg-tests-tdd',track:'dbg',title:'Tests unitarios y TDD',icon:'🧪',steps:S('v8-e-tu-ex','v8-e-q-tu1','v8-e-tu-p1','v8-e-tu-bug','v8-e-tu-fill','v8-e-tdd-code1','v8-e-tdd-code2')},
 {id:'v8-e-dbg-perfilado',track:'dbg',title:'Perfilado en práctica',icon:'⏱️',steps:S('v8-e-per-ex','v8-e-q-per1','v8-e-per-p1','v8-e-per-bug','v8-e-per-fill','v8-e-per-code1')},
 {id:'v8-e-py-basicos',track:'py',title:'Variables, tipos y condicionales',icon:'🐍',steps:S('v8-e-pyt-p1','v8-e-pyc-p1','v8-e-pyvar-f1','v8-e-pyvar-f2','v8-e-pyt-f1','v8-e-pyt-f2','v8-e-pyc-f1','v8-e-pyc-f2')},
 {id:'v8-e-py-bucles-funciones',track:'py',title:'Bucles y funciones en práctica',icon:'🔄',steps:S('v8-e-pyfn-p1','v8-e-pyfn-bug','v8-e-pylb-f1','v8-e-pylb-f2','v8-e-pyfn-f1','v8-e-pyfn-f2')},
 {id:'v8-e-py-colecciones',track:'py',title:'Listas, diccionarios y conjuntos',icon:'🗃️',steps:S('v8-e-pydi-p1','v8-e-pyts-p1','v8-e-pyli-f1','v8-e-pyli-f2','v8-e-pydi-f1','v8-e-pydi-f2','v8-e-pyts-f1','v8-e-pyts-f2')},
 {id:'v8-e-py-texto',track:'py',title:'Cadenas y comprensiones',icon:'🔤',steps:S('v8-e-pystr-p1','v8-e-pystr-bug','v8-e-pystr-f1','v8-e-pystr-f2','v8-e-pyk-f1','v8-e-pyk-f2')},
 {id:'v8-e-py-archivos-errores',track:'py',title:'Archivos y excepciones',icon:'📁',steps:S('v8-e-pyar-p1','v8-e-pyex-p1','v8-e-pyar-bug','v8-e-pyar-f1','v8-e-pyar-f2','v8-e-pyex-f1','v8-e-pyex-f2')},
 {id:'v8-e-py-herramientas',track:'py',title:'Módulos, stdlib, entornos y pytest',icon:'🧰',steps:S('v8-e-pytst-p1','v8-e-pytst-bug','v8-e-pymod-f1','v8-e-pymod-f2','v8-e-pystd-f1','v8-e-pystd-f2','v8-e-pyvenv-f1','v8-e-pyvenv-f2','v8-e-pytst-f1','v8-e-pytst-f2')},
 {id:'v8-e-py-clases-decoradores',track:'py',title:'Clases y decoradores',icon:'🏷️',steps:S('v8-e-pycl-p1','v8-e-pydec-p1','v8-e-pycl-bug','v8-e-pycl-f1','v8-e-pycl-f2','v8-e-pydec-f1','v8-e-pydec-f2')},
 {id:'v8-e-py-generadores-tipos',track:'py',title:'Generadores y anotaciones',icon:'⚙️',steps:S('v8-e-pygen-p1','v8-e-pytyp-p1','v8-e-pygen-f1','v8-e-pygen-f2','v8-e-pytyp-f1','v8-e-pytyp-f2')},
 {id:'v8-e-data-select-where',track:'data',title:'SELECT y WHERE en práctica',icon:'🔍',steps:S('v8-e-dse-p1','v8-e-dwh-p1','v8-e-dse-f1','v8-e-dse-f2','v8-e-dwh-f1','v8-e-dwh-f2')}
]);

/* ============================================================
   Proyectos del hito Constructor (CQR 100): web interactiva + juego jugable.
   kind 'webjs': HTML + CSS de las partes webcode y JS de las partes code, más `glue` (el cableado de eventos,
   fijo) en una sola página descargable. Las funciones puras se prueban con tests; la página las usa.
   ============================================================ */
const TL = (call, want, hidden) => hidden ? {call, want, hidden:true} : {call, want};
const chain = (pid, concept, steps) => {
  let acc = '';
  return steps.map((s, k) => {
    const starter = k === 0 ? s.todo + '\n' : acc + '\n\n' + s.todo + '\n';
    acc = acc ? acc + '\n\n' + s.add : s.add;
    return {id:pid + '-' + s.n, type:'code', track:'lab', concept, prompt:s.prompt, starter, solution:acc, tests:s.tests, hints:s.hints};
  });
};
const refsOf = (list) => list.map(a => ({ref:a.id}));

/* --- Web interactiva: contador y lista --- */
const WEB_HTML = J('<main class="app">','  <h1>Mi contador</h1>','  <p class="cuenta">Cuenta: <span id="cuenta">0</span></p>','  <div class="botones">','    <button type="button" id="menos">-1</button>','    <button type="button" id="mas">+1</button>','    <button type="button" id="reset">Reiniciar</button>','  </div>','  <h2>Mi lista</h2>','  <input id="nuevo" type="text" placeholder="Escribe algo" aria-label="Nuevo elemento">','  <button type="button" id="agregar">Añadir</button>','  <ul id="lista"></ul>','</main>');
const WEB_CSS = J('.app { max-width: 360px; margin: 24px auto; padding: 16px; font-family: system-ui, sans-serif; text-align: center; }','#cuenta { font-size: 48px; font-weight: 700; color: #7c5cff; }','.botones { display: flex; gap: 8px; justify-content: center; }','button { background-color: #7c5cff; color: #ffffff; border-radius: 8px; padding: 8px 14px; cursor: pointer; }','#lista { text-align: left; }');
const webP1 = {id:'v8-e-hito-web-1',type:'webcode',track:'lab',concept:'lab.proyecto-web',
  prompt:'Parte 1/5 · La estructura.\nCrea un <main class="app"> con un <span id="cuenta"> que muestre 0.\nDentro de <div class="botones"> pon tres botones con los ids menos, mas y reset.\nAñade un campo de texto id="nuevo" con aria-label, un botón id="agregar" y una lista vacía <ul id="lista">.',
  starterHTML:'<!-- Tu página interactiva aquí -->',starterCSS:'',solution:{html:WEB_HTML,css:''},
  checks:[{desc:'Un <main> con la clase "app"',selector:'main.app'},{desc:'Un <span id="cuenta"> con el texto 0',selector:'span#cuenta',text:'0'},{desc:'Exactamente tres botones dentro de .botones',selector:'.botones button',count:3},{desc:'Botones con los ids menos, mas y reset',selector:'#menos, #mas, #reset',count:3},{desc:'Un campo #nuevo con aria-label',selector:'input#nuevo[aria-label]'},{desc:'Un botón #agregar',selector:'button#agregar'},{desc:'Una lista <ul id="lista">',selector:'ul#lista'}],
  hints:['Todo va dentro de <main class="app">. El número es <span id="cuenta">0</span>.','Los tres botones van en <div class="botones"> con id="menos", id="mas" e id="reset".','Añade <input id="nuevo" type="text" aria-label="Nuevo elemento">, <button id="agregar"> y <ul id="lista"></ul>.']};
const webP2 = {id:'v8-e-hito-web-2',type:'webcode',track:'lab',concept:'lab.proyecto-web',
  prompt:'Parte 2/5 · El estilo.\nCentra la app: max-width 360px y text-align center.\nPon el número en 48px de color #7c5cff.\nColoca los botones en fila (display flex, separación de 8px) con fondo #7c5cff y esquinas de 8px.',
  starterHTML:WEB_HTML,starterCSS:'',solution:{html:WEB_HTML,css:WEB_CSS},
  checks:[{desc:'.app con max-width de 360px',selector:'main.app',style:{maxWidth:'360px'}},{desc:'.app con el texto centrado',selector:'main.app',style:{textAlign:'center'}},{desc:'#cuenta de 48px y color #7c5cff',selector:'#cuenta',style:{fontSize:'48px',color:'#7c5cff'}},{desc:'.botones en fila (display flex) con separación de 8px',selector:'.botones',style:{display:'flex',columnGap:'8px'}},{desc:'Botones con fondo #7c5cff',selector:'button',style:{backgroundColor:'#7c5cff'}},{desc:'Botones con esquinas de 8px',selector:'button',style:{borderTopLeftRadius:'8px'}}],
  hints:['Escribe reglas para .app, #cuenta, .botones y button.','.app { max-width: 360px; text-align: center; } y #cuenta { font-size: 48px; color: #7c5cff; }','.botones { display: flex; gap: 8px; } button { background-color: #7c5cff; border-radius: 8px; }']};
const webJs = chain('v8-e-hito-web','lab.proyecto-web',[
 {n:3,todo:'// Parte 3: escribe siguiente(cuenta, accion)',prompt:'Parte 3/5 · La lógica del contador.\nsiguiente(cuenta, accion) devuelve el nuevo valor de la cuenta.\n"mas" suma 1, "menos" resta 1 (sin bajar de 0) y "reset" vuelve a 0.\nCualquier otra acción deja la cuenta igual.',
  add:J('function siguiente(cuenta, accion) {','  if (accion === "mas") return cuenta + 1;','  if (accion === "menos") return Math.max(0, cuenta - 1);','  if (accion === "reset") return 0;','  return cuenta;','}'),
  tests:[TL('siguiente(3, "mas")',4),TL('siguiente(3, "menos")',2),TL('siguiente(0, "menos")',0),TL('siguiente(9, "reset")',0),TL('siguiente(5, "otra")',5,true)],
  hints:['Un if por cada acción conocida.','Para no bajar de 0 usa Math.max(0, cuenta - 1).','Al final, return cuenta para las acciones desconocidas.']},
 {n:4,todo:'// Parte 4: añade agregarItem(lista, texto) y quitarItem(lista, i)',prompt:'Parte 4/5 · La lista.\nagregarItem(lista, texto) devuelve una lista NUEVA con el texto (sin espacios sobrantes) al final.\nSi el texto queda vacío o ya está en la lista, devuelve la lista igual.\nquitarItem(lista, i) devuelve una lista nueva sin la posición i.',
  add:J('function agregarItem(lista, texto) {','  const t = texto.trim();','  if (t === "" || lista.includes(t)) return lista;','  return [...lista, t];','}','','function quitarItem(lista, i) {','  return lista.filter((x, k) => k !== i);','}'),
  tests:[TL('agregarItem([], "  pan ")',['pan']),TL('agregarItem(["pan"], "pan")',['pan']),TL('agregarItem(["pan"], "   ")',['pan']),TL('quitarItem(["a", "b", "c"], 1)',['a','c']),TL('(() => { const l = []; agregarItem(l, "x"); return l.length; })()',0,true),TL('quitarItem(["a"], 5)',['a'],true)],
  hints:['agregarItem: limpia con trim() y comprueba con includes().','Crea la lista nueva con [...lista, t]; no uses push.','quitarItem: lista.filter((x, k) => k !== i)']},
 {n:5,todo:'// Parte 5: añade renderLista(lista)',prompt:'Parte 5/5 · Dibujar la lista.\nrenderLista(lista) devuelve el HTML: un <li> por elemento, con el texto ESCAPADO (& < > pasan a &amp; &lt; &gt;).\nCada <li> lleva un botón de quitar: <li>texto <button type="button" data-i="0">quitar</button></li>',
  add:J('function escapar(t) {','  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");','}','','function renderLista(lista) {','  return lista.map((t, i) => "<li>" + escapar(t) + " <button type=\\"button\\" data-i=\\"" + i + "\\">quitar</button></li>").join("");','}'),
  tests:[TL('renderLista([])',''),TL('renderLista(["a"])','<li>a <button type="button" data-i="0">quitar</button></li>'),TL('renderLista(["x", "y"]).split("<li>").length',3),TL('renderLista(["<b>"])','<li>&lt;b&gt; <button type="button" data-i="0">quitar</button></li>'),TL('renderLista(["a&b"])','<li>a&amp;b <button type="button" data-i="0">quitar</button></li>',true)],
  hints:['Primero una función escapar(t) con tres replace (empieza por &).','map((t, i) => "<li>" + escapar(t) + " <button ...>") y join("").','Las comillas dentro del texto se escriben con \\" o con comillas simples fuera.']}
]);
const WEB_GLUE = J('let cuenta = 0, items = [];','function pintar() {','  document.getElementById("cuenta").textContent = cuenta;','  document.getElementById("lista").innerHTML = renderLista(items);','}','["mas", "menos", "reset"].forEach(function (a) {','  document.getElementById(a).addEventListener("click", function () { cuenta = siguiente(cuenta, a); pintar(); });','});','document.getElementById("agregar").addEventListener("click", function () {','  const campo = document.getElementById("nuevo");','  items = agregarItem(items, campo.value);','  campo.value = "";','  pintar();','});','document.getElementById("lista").addEventListener("click", function (e) {','  const i = e.target.getAttribute("data-i");','  if (i !== null) { items = quitarItem(items, Number(i)); pintar(); }','});','pintar();');
const webParts = [webP1, webP2].concat(webJs);

/* --- Juego jugable: piedra, papel o tijera --- */
const gameJs = chain('v8-e-hito-juego','lab.proyecto-juego',[
 {n:1,todo:'// Parte 1: escribe resultado(jugador, rival)',prompt:'Parte 1/5 · Las reglas.\nresultado(jugador, rival) recibe "piedra", "papel" o "tijera" y devuelve "gana", "pierde" o "empate" para el jugador.\nLa piedra gana a la tijera, la tijera al papel y el papel a la piedra.',
  add:J('function resultado(jugador, rival) {','  if (jugador === rival) return "empate";','  const gana = { piedra: "tijera", papel: "piedra", tijera: "papel" };','  return gana[jugador] === rival ? "gana" : "pierde";','}'),
  tests:[TL('resultado("piedra", "tijera")','gana'),TL('resultado("piedra", "papel")','pierde'),TL('resultado("papel", "papel")','empate'),TL('resultado("tijera", "papel")','gana'),TL('resultado("papel", "tijera")','pierde',true)],
  hints:['Primero el empate: si las dos jugadas son iguales.','Un objeto puede guardar qué jugada vence a cuál: { piedra: "tijera", ... }.','return gana[jugador] === rival ? "gana" : "pierde";']},
 {n:2,todo:'// Parte 2: añade jugadaMaquina(n)',prompt:'Parte 2/5 · La máquina.\njugadaMaquina(n) recibe un número n entre 0 y 1 (como Math.random()) y devuelve la jugada.\nDe 0 a 1/3 "piedra", de 1/3 a 2/3 "papel" y el resto "tijera" (con n = 1 también "tijera").',
  add:J('function jugadaMaquina(n) {','  const jugadas = ["piedra", "papel", "tijera"];','  return jugadas[Math.min(2, Math.floor(n * 3))];','}'),
  tests:[TL('jugadaMaquina(0)','piedra'),TL('jugadaMaquina(0.5)','papel'),TL('jugadaMaquina(0.99)','tijera'),TL('jugadaMaquina(1)','tijera',true),TL('jugadaMaquina(0.34)','papel',true)],
  hints:['Guarda las tres jugadas en un array.','El índice es Math.floor(n * 3).','Si n vale 1 el índice sería 3: limítalo con Math.min(2, ...).']},
 {n:3,todo:'// Parte 3: añade actualizar(marcador, res)',prompt:'Parte 3/5 · El marcador.\nactualizar(marcador, res) recibe {ganadas, perdidas, empates} y el resultado ("gana", "pierde" o "empate").\nDevuelve un marcador NUEVO con ese contador sumado. No modifiques el original.',
  add:J('function actualizar(marcador, res) {','  const m = { ...marcador };','  if (res === "gana") m.ganadas++;','  else if (res === "pierde") m.perdidas++;','  else m.empates++;','  return m;','}'),
  tests:[TL('actualizar({ganadas: 0, perdidas: 0, empates: 0}, "gana")',{ganadas:1,perdidas:0,empates:0}),TL('actualizar({ganadas: 1, perdidas: 1, empates: 0}, "pierde")',{ganadas:1,perdidas:2,empates:0}),TL('actualizar({ganadas: 0, perdidas: 0, empates: 2}, "empate")',{ganadas:0,perdidas:0,empates:3}),TL('(() => { const m = {ganadas: 0, perdidas: 0, empates: 0}; actualizar(m, "gana"); return m.ganadas; })()',0,true)],
  hints:['Copia el marcador con { ...marcador } antes de cambiarlo.','Un if / else if por cada resultado.','Devuelve la copia: return m;']},
 {n:4,todo:'// Parte 4: añade ganadorFinal(marcador, objetivo)',prompt:'Parte 4/5 · El final.\nganadorFinal(marcador, objetivo) devuelve "jugador" si ganadas ha llegado al objetivo.\nDevuelve "maquina" si perdidas ha llegado al objetivo, y null mientras nadie lo alcance.',
  add:J('function ganadorFinal(marcador, objetivo) {','  if (marcador.ganadas >= objetivo) return "jugador";','  if (marcador.perdidas >= objetivo) return "maquina";','  return null;','}'),
  tests:[TL('ganadorFinal({ganadas: 3, perdidas: 1, empates: 0}, 3)','jugador'),TL('ganadorFinal({ganadas: 1, perdidas: 3, empates: 2}, 3)','maquina'),TL('ganadorFinal({ganadas: 2, perdidas: 2, empates: 5}, 3)',null),TL('ganadorFinal({ganadas: 0, perdidas: 0, empates: 0}, 1)',null,true)],
  hints:['Compara ganadas y perdidas con el objetivo.','Usa >= para que valga también si se pasa.','Si ninguno lo alcanza, return null.']}
]);
const GAME_HTML = J('<main class="juego">','  <h1>Piedra, papel o tijera</h1>','  <p>Gana quien llegue primero a 3 victorias.</p>','  <div class="mano">','    <button type="button" class="jugada" data-jugada="piedra">Piedra</button>','    <button type="button" class="jugada" data-jugada="papel">Papel</button>','    <button type="button" class="jugada" data-jugada="tijera">Tijera</button>','  </div>','  <p class="resumen">Marcador: <span id="marcador">0 - 0</span></p>','  <p id="mensaje" aria-live="polite">Elige tu jugada</p>','</main>');
const GAME_CSS = J('.juego { max-width: 420px; margin: 24px auto; text-align: center; font-family: system-ui, sans-serif; }','.mano { display: flex; gap: 8px; justify-content: center; }','.jugada { font-size: 20px; padding: 12px 16px; background-color: #ff5d7e; color: #ffffff; border-radius: 12px; cursor: pointer; }','#marcador { font-size: 32px; font-weight: 700; }');
const gameWeb = {id:'v8-e-hito-juego-5',type:'webcode',track:'lab',concept:'lab.proyecto-juego',
  prompt:'Parte 5/5 · La carcasa del juego.\nCrea <main class="juego"> con tres botones class="jugada" (data-jugada piedra, papel y tijera) dentro de <div class="mano">.\nAñade un <span id="marcador"> con 0 - 0 y un <p id="mensaje" aria-live="polite">.\nEstilo: .juego centrado y de 420px, botones en fila (flex), .jugada de 20px con fondo #ff5d7e y esquinas de 12px, y el marcador en 32px.',
  starterHTML:'<!-- Tu juego aquí -->',starterCSS:'',solution:{html:GAME_HTML,css:GAME_CSS},
  checks:[{desc:'Un <main> con la clase "juego"',selector:'main.juego'},{desc:'Exactamente tres botones .jugada con data-jugada',selector:'button.jugada[data-jugada]',count:3},{desc:'Un botón con data-jugada="tijera"',selector:'button[data-jugada="tijera"]'},{desc:'Un #marcador con el texto 0 - 0',selector:'span#marcador',text:'0 - 0'},{desc:'Un párrafo #mensaje con aria-live',selector:'p#mensaje[aria-live]'},{desc:'.juego de 420px con el texto centrado',selector:'main.juego',style:{maxWidth:'420px',textAlign:'center'}},{desc:'.mano en fila (display flex)',selector:'.mano',style:{display:'flex'}},{desc:'.jugada de 20px, fondo #ff5d7e y esquinas de 12px',selector:'.jugada',style:{fontSize:'20px',backgroundColor:'#ff5d7e',borderTopLeftRadius:'12px'}},{desc:'#marcador de 32px',selector:'#marcador',style:{fontSize:'32px'}}],
  hints:['Estructura: <main class="juego"> con h1, <div class="mano">, el marcador y el mensaje.','Cada botón: <button type="button" class="jugada" data-jugada="piedra">Piedra</button> (y papel, tijera).','CSS: .juego { max-width: 420px; text-align: center; } .mano { display: flex; } .jugada { font-size: 20px; background-color: #ff5d7e; border-radius: 12px; } #marcador { font-size: 32px; }']};
const GAME_GLUE = J('let marcador = { ganadas: 0, perdidas: 0, empates: 0 };','document.querySelectorAll(".jugada").forEach(function (b) {','  b.addEventListener("click", function () {','    const yo = b.getAttribute("data-jugada"), ella = jugadaMaquina(Math.random());','    const r = resultado(yo, ella);','    marcador = actualizar(marcador, r);','    document.getElementById("marcador").textContent = marcador.ganadas + " - " + marcador.perdidas;','    const fin = ganadorFinal(marcador, 3);','    document.getElementById("mensaje").textContent = "Tú: " + yo + " · Máquina: " + ella + " → " + r + (fin ? ". ¡Fin de la partida: gana " + fin + "!" : "");','    if (fin) marcador = { ganadas: 0, perdidas: 0, empates: 0 };','  });','});');
const gameParts = gameJs.concat([gameWeb]);

addActivities([].concat(webParts, gameParts, [
 {id:'v8-e-hito-web-proj',type:'project',track:'lab',concept:'lab.proyecto-web',kind:'webjs',title:'Mi página interactiva',badge:'Constructor web',parts:refsOf(webParts),glue:WEB_GLUE},
 {id:'v8-e-hito-juego-proj',type:'project',track:'lab',concept:'lab.proyecto-juego',kind:'webjs',title:'Piedra, papel o tijera',badge:'Constructor de juegos',parts:refsOf(gameParts),glue:GAME_GLUE}
]));
addLevels([
 {id:'v8-e-hito-web',track:'lab',title:'Hito: página interactiva',icon:'🧩',steps:S('v8-e-hito-web-proj')},
 {id:'v8-e-hito-juego',track:'lab',title:'Hito: juego jugable',icon:'🎮',steps:S('v8-e-hito-juego-proj')}
]);
})();
