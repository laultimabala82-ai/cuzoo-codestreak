/* ============================================================
   CONTENIDO V7 — Paquete E: Mundo vivo (world) y Laboratorio (lab)
   world: Bit el robot, en rampa: secuencias -> for -> while -> if con hay_pared() -> funciones propias.
          Cada beat 'world' trae `solution` (la usa el beat) y `solutionCode` (misma cadena, la usa el validador).
   lab: mini-proyectos (beat 'project') de 3-5 partes code/webcode encadenadas: el starter de cada parte
        es la solución de la anterior, así que la última parte contiene el proyecto completo.
   Cuidado: nunca escribir la etiqueta de cierre de script literal en cadenas (rompería index.html).
   ============================================================ */
(function(){
const J = (...l) => l.join('\n');
/* Pregunta: la correcta va primera en `o`; se coloca en la posición k (0-3) para repartir las respuestas. */
const Qa = (id, track, code, o, k, exp, isText) => {
  const opts = o.slice(1); opts.splice(k, 0, o[0]);
  const q = {id, track, lang:'JS', code, opts, ans:k, exp};
  if(isText) q.isText = true;
  return q;
};
const T = (id, track, text, o, k, exp) => Qa(id, track, text, o, k, exp, true);

addTrack('world', {name:'Mundo vivo', short:'MUN', icon:'🤖', color:'#2ee6a8', desc:'Programa a Bit para llegar a la meta'});
addTrack('lab', {name:'Laboratorio', short:'LAB', icon:'🧪', color:'#38e0ff', desc:'Mini-proyectos que sí puedes enseñar'});

/* ---------- Preguntas ---------- */
addQuestions([
 /* world */
 T('n7-world-q01','world','En un programa, las órdenes se ejecutan…',['En orden, de arriba abajo','Al azar','De abajo arriba','Todas a la vez'],1,'Una secuencia se ejecuta línea a línea, en el orden en que está escrita.'),
 T('n7-world-q02','world','Bit mira al este y llama a avanzar() tres veces seguidas sin muros. ¿Cuántas casillas avanza?',['3','1','2','0'],0,'Cada llamada a avanzar() mueve a Bit una casilla hacia donde mira.'),
 T('n7-world-q03','world','Bit mira al este (→). Después de girar_der(), ¿hacia dónde mira?',['Al sur (↓)','Al norte (↑)','Al oeste (←)','Sigue mirando al este'],2,'Girar a la derecha desde el este te deja mirando al sur, como las agujas del reloj.'),
 T('n7-world-q04','world','Bit mira al este (→). Después de girar_izq(), ¿hacia dónde mira?',['Al sur (↓)','Al norte (↑)','Al oeste (←)','Al este (→)'],1,'Girar a la izquierda desde el este te deja mirando al norte.'),
 T('n7-world-q05','world','Si Bit llama a avanzar() con un muro justo delante…',['Se queda donde está: no atraviesa muros','Atraviesa el muro','Vuelve a la casilla de salida','Se borra el programa'],1,'El muro bloquea el paso y Bit no se mueve. Mira bien el mapa antes de avanzar.'),
 T('n7-world-q06','world','¿Qué hace recoger()?',['Recoge la gema de la casilla donde está Bit','Recoge la gema de la casilla de enfrente','Gira a Bit hacia la gema','Borra el mapa'],2,'recoger() solo funciona sobre la casilla en la que Bit está de pie.'),
 Qa('n7-world-q07','world',J('let n = 0;','for (let i = 0; i < 4; i++) {','  n++;','}','console.log(n);'),['4','3','5','0'],3,'El cuerpo del for se ejecuta con i = 0, 1, 2 y 3: cuatro vueltas, n termina en 4.'),
 T('n7-world-q08','world','Un bucle sirve para…',['Repetir órdenes sin copiarlas muchas veces','Borrar variables','Cambiar el color del mapa','Parar el programa'],0,'En vez de escribir avanzar(); veinte veces, lo escribes una vez dentro de un bucle.'),
 Qa('n7-world-q09','world',J('let c = 0;','for (let i = 0; i < 3; i++) {','  c += 2;','}','console.log(c);'),['6','4','8','3'],1,'Tres vueltas sumando 2: 2 + 2 + 2 = 6.'),
 T('n7-world-q10','world','for (let i = 0; i < 6; i++) avanzar();  ¿Cuántas veces avanza Bit?',['6','5','7','1'],2,'i toma los valores 0, 1, 2, 3, 4 y 5: seis vueltas.'),
 T('n7-world-q11','world','Un bucle while se repite…',['Mientras su condición sea verdadera','Solo una vez','Exactamente diez veces','Hasta que Bit se canse'],3,'while (condición) { … } vuelve a empezar mientras la condición siga siendo true.'),
 T('n7-world-q12','world','while (!en_meta()) avanzar();  La condición !en_meta() significa…',['Mientras Bit NO esté en la meta','Mientras Bit esté en la meta','Nunca','Siempre'],0,'El ! niega: en_meta() dice si Bit está en la meta y !en_meta() lo contrario.'),
 T('n7-world-q13','world','Un while cuya condición nunca deja de ser verdadera es un…',['Bucle infinito','Bucle for','Condicional','Parámetro'],2,'Un bucle infinito no termina nunca. En Mundo vivo el robot se detiene al pasar el límite de pasos.'),
 Qa('n7-world-q14','world',J('let n = 10;','while (n > 4) {','  n -= 3;','}','console.log(n);'),['7','1','4','10'],2,'n pasa de 10 a 7 y a 4; con 4 la condición n > 4 ya es falsa y el bucle termina.'),
 T('n7-world-q15','world','hay_pared() devuelve…',['true si hay un muro (o el borde del mapa) justo delante','El número de muros del mapa','La posición de Bit','Siempre false'],0,'Es un sensor: mira la casilla de enfrente y responde true o false.'),
 T('n7-world-q16','world','if (hay_pared()) { girar_der(); } else { avanzar(); }  Si hay muro delante, Bit…',['Gira a la derecha','Avanza','Recoge una gema','No hace nada'],1,'La condición es verdadera, así que se ejecuta el bloque del if y no el del else.'),
 T('n7-world-q17','world','Un if sirve para…',['Tomar una decisión según una condición','Repetir órdenes','Crear imágenes','Terminar siempre el programa'],0,'if (condición) { … } ejecuta su bloque solo cuando la condición es verdadera.'),
 T('n7-world-q18','world','¿Qué se ejecuta si la condición de un if es falsa y hay un else?',['El bloque else','El bloque if','Los dos','Ninguno'],3,'else recoge el caso contrario: "si no".'),
 T('n7-world-q19','world','¿Cómo se crea una función propia en JavaScript?',['function nombre() { … }','repeat nombre() { … }','new nombre = …','if nombre() { … }'],2,'function nombre() { órdenes } guarda un grupo de órdenes bajo un nombre.'),
 T('n7-world-q20','world','Definir una función, ¿ejecuta sus órdenes?',['No: se ejecutan cuando la llamas con nombre()','Sí, en cuanto la defines','Solo si tiene parámetros','Sí, dos veces'],1,'Definirla es "enseñarle" la receta a Bit; llamarla es pedirle que la cocine.'),
 T('n7-world-q21','world','¿Qué ventaja tienen las funciones propias?',['Reutilizar un grupo de órdenes con un solo nombre','Hacer el programa más lento','Evitar usar llaves','Eliminar todos los bucles'],0,'Si repites el mismo grupo de órdenes, ponle nombre y llámalo cuantas veces quieras.'),
 Qa('n7-world-q22','world',J('function dos() { avanzar(); avanzar(); }','dos();','dos();'),['4 casillas','2 casillas','3 casillas','1 casilla'],3,'Cada llamada a dos() avanza dos veces; dos llamadas son cuatro casillas (sin muros).'),
 T('n7-world-q23','world','En function avanzarN(n) { … }, ¿qué es n?',['Un parámetro: un dato que recibe la función al llamarla','El nombre de Bit','Un muro','Un bucle'],2,'avanzarN(3) le pasa el valor 3 a n; la función puede usarlo dentro.'),
 T('n7-world-q24','world','Bit mira hacia el borde del mapa. hay_pared() devuelve…',['true: el borde cuenta como muro','false: el borde no cuenta','Un error','undefined'],1,'Salir del mapa es imposible, así que el borde se comporta como un muro.'),
 /* lab */
 T('n7-lab-q01','lab','Un mini-proyecto se construye mejor…',['Poco a poco, probando cada parte antes de seguir','Todo de golpe, probando solo al final','Copiando sin leer','Sin pensar en el resultado'],0,'Las partes pequeñas se prueban fácil; si algo falla, sabes dónde buscar.'),
 T('n7-lab-q02','lab','Una función pura…',['Con las mismas entradas devuelve siempre lo mismo y no cambia nada fuera de ella','Modifica variables globales cada vez que se llama','Usa números aleatorios','No tiene return'],1,'Entran datos, sale un resultado, y nada más cambia. Por eso son tan fáciles de probar.'),
 T('n7-lab-q03','lab','¿Qué ventaja tienen las funciones puras?',['Se prueban fácil con tests automáticos','Siempre son más rápidas','No necesitan parámetros','Se ejecutan solas'],2,'Un test pasa unos datos y compara el resultado con el esperado; sin efectos ocultos, es sencillo.'),
 Qa('n7-lab-q04','lab',J('function propina(c, p) { return c * p / 100; }','console.log(propina(80, 10));'),['8','80','0.8','Error'],3,'El 10 % de 80 es 80 * 10 / 100 = 8.'),
 Qa('n7-lab-q05','lab','console.log(Math.round(7.456 * 100) / 100);',['7.46','7.5','7.45','746'],0,'7.456 * 100 = 745.6, que se redondea a 746; dividido entre 100 queda 7.46. Es el truco para redondear a 2 decimales.'),
 T('n7-lab-q06','lab','Un test automático compara…',['El resultado real con el resultado esperado','El tamaño de dos archivos','El nombre de dos funciones','Dos colores'],1,'Si coinciden, el test pasa; si no, te muestra qué se esperaba y qué se obtuvo.'),
 Qa('n7-lab-q07','lab',J('const nombre = "Ana";','console.log("Hola, " + nombre + "!");'),['Hola, Ana!','Hola, nombre!','"Hola, Ana!"','Error'],2,'El + une textos: se usa el valor de la variable, no su nombre.'),
 Qa('n7-lab-q08','lab','console.log("Hola amigo".toLowerCase().includes("hola"));',['true','false','Hola','Error'],3,'toLowerCase() da "hola amigo", y ese texto sí incluye "hola".'),
 T('n7-lab-q09','lab','En un bot de respuestas, ¿para qué se usa toLowerCase() sobre el mensaje?',['Para comparar sin importar mayúsculas o minúsculas','Para borrar el mensaje','Para duplicar el mensaje','Para contar las letras'],0,'Así "HOLA", "Hola" y "hola" se tratan igual.'),
 Qa('n7-lab-q10','lab','console.log(Number("abc"));',['0','NaN','abc','Error'],1,'"abc" no es un número: Number lo convierte en NaN ("Not a Number").'),
 T('n7-lab-q11','lab','Validar la entrada de un usuario consiste en…',['Comprobar que tiene el formato esperado antes de usarla','Pedirle su contraseña','Ponerla siempre en mayúsculas','Guardarla sin mirarla'],2,'Un adivina-el-número debe rechazar "abc", 0 o 101 antes de compararlos con el secreto.'),
 Qa('n7-lab-q12','lab',J('const a = [1, 2, 3];','const b = [...a, 4];','console.log(a.length + " " + b.length);'),['3 4','3 3','4 4','Error'],0,'El spread crea un array nuevo: a se queda con 3 elementos y b tiene 4.'),
 Qa('n7-lab-q13','lab','console.log([1, 2, 3, 4].filter(n => n % 2 === 0).join(","));',['2,4','1,3','2','4'],1,'filter se queda con los elementos que cumplen la condición: los pares 2 y 4.'),
 T('n7-lab-q14','lab','¿Cuál de estas operaciones NO modifica el array original?',['[...lista, 5]','lista.push(5)','lista.pop()','lista.splice(0, 1)'],2,'push, pop y splice cambian el array; el spread crea uno nuevo (como en una lista de tareas "pura").'),
 Qa('n7-lab-q15','lab','console.log(100 * 9 / 5 + 32);',['212','132','180','100'],3,'La fórmula de °C a °F es C * 9 / 5 + 32; el agua hierve a 212 °F.'),
 T('n7-lab-q16','lab','¿Qué devuelve una función que no tiene return?',['undefined','0','null','Siempre un error'],0,'Sin return, la función termina y devuelve undefined.'),
 T('n7-lab-q17','lab','En una tarjeta de presentación HTML, ¿qué atributo describe la foto para lectores de pantalla?',['alt','href','src','id'],1,'alt es el texto alternativo de <img>: accesibilidad y respaldo si la imagen no carga.'),
 T('n7-lab-q18','lab','border-radius: 50% en una imagen cuadrada…',['La convierte en un círculo','La oculta','La duplica','La gira'],2,'Un radio del 50 % redondea las esquinas hasta formar un círculo.'),
 T('n7-lab-q19','lab','Descargar tu proyecto como archivo .html permite…',['Abrirlo en cualquier navegador y enseñárselo a otras personas','Que se arregle solo','Verlo únicamente dentro de CodeQuest','Nada: es solo decoración'],3,'Un archivo .html es independiente: lo abres con doble clic, sin instalar nada.'),
 T('n7-lab-q20','lab','Un buen mini-proyecto para enseñar a otros debería…',['Funcionar, estar probado y poder explicarse en pocas frases','Ser lo más largo posible','Tener nombres confusos','Evitar las pruebas'],0,'Si funciona y puedes contarlo en pocas frases, lo has entendido de verdad.'),
 T('n7-lab-q21','lab','Al llamar f(a, b, c), los argumentos se asignan a los parámetros…',['En el mismo orden','Al azar','De derecha a izquierda','Solo se usa el primero'],1,'El primer argumento va al primer parámetro, el segundo al segundo, y así.'),
 T('n7-lab-q22','lab','Un bot que contesta según palabras clave usa sobre todo…',['Condicionales (if) sobre el texto del mensaje','Solo bucles for','Solo variables numéricas','Imágenes'],2,'if (m.includes("hola")) { … } decide qué responder según lo que contiene el mensaje.'),
 T('n7-lab-q23','lab','Dividir un proyecto en funciones pequeñas ayuda a…',['Probar y arreglar cada parte por separado','Que nunca haya errores','Que el código sea ilegible','No escribir pruebas'],0,'Cada función hace una cosa: si algo falla, sabes en cuál mirar.'),
]);

/* ---------- Mundo vivo: mapas y beats ---------- */
/* Mapa en texto: # muro, . suelo, S salida (mira en `dir`: 0=N 1=E 2=S 3=O), G meta, * gema. */
const MAPDEF = (rows, dir, api, maxSteps) => {
  const w = rows[0].length;
  const d = {w, h:rows.length, start:null, goal:null, walls:[], gems:[], api, maxSteps};
  rows.forEach((r, y) => {
    if(r.length !== w) throw new Error('mapa irregular: ' + r);
    [...r].forEach((c, x) => {
      if(c === '#') d.walls.push({x, y});
      else if(c === '*') d.gems.push({x, y});
      else if(c === 'S') d.start = {x, y, dir};
      else if(c === 'G') d.goal = {x, y};
    });
  });
  if(!d.start || !d.goal) throw new Error('mapa sin salida o meta');
  return d;
};
const LINES = s => s.split('\n').filter(l => l.trim()).length;
const A1 = ['avanzar'];
const A2 = ['avanzar','girar_izq','girar_der'];
const A3 = A2.concat(['recoger']);
const A4 = A3.concat(['en_meta']);
const A5 = A3.concat(['hay_pared']);
const A6 = A3.concat(['hay_pared','en_meta']);
const ST = '// Escribe tus órdenes aquí\n';
const WB = (id, prompt, rows, dir, api, solution, hints, starter, maxSteps) => ({
  id, type:'world', track:'world', prompt, def:MAPDEF(rows, dir, api, maxSteps || 300),
  starter:starter || ST, solution, solutionCode:solution, hints, par:LINES(solution)
});

const SOL_SPIRAL = J('while (!en_meta()) {','  if (hay_pared()) girar_der();','  else avanzar();','}');
const SOL_SPIRAL_G = J('while (!en_meta()) {','  recoger();','  if (hay_pared()) girar_der();','  else avanzar();','}');
const SOL_TURN = J('while (!en_meta()) {','  if (hay_pared()) {','    girar_izq();','    if (hay_pared()) {','      girar_der();','      girar_der();','    }','  } else {','    avanzar();','  }','}');
const SOL_TURN_G = J('while (!en_meta()) {','  recoger();','  if (hay_pared()) {','    girar_izq();','    if (hay_pared()) {','      girar_der();','      girar_der();','    }','  } else {','    avanzar();','  }','}');
const SOL_HURDLE_BODY = J('  girar_izq();','  avanzar();','  girar_der();','  avanzar();','  avanzar();','  girar_der();','  avanzar();','  girar_izq();');

addActivities([
 /* ===== secuencias ===== */
 {id:'n7-world-ex-sec',type:'example',track:'world',title:'Programar a Bit: una secuencia',
  lines:['avanzar();','avanzar();','girar_der();','avanzar();'],
  notes:[{line:0,text:'avanzar() mueve a Bit una casilla hacia donde mira.'},{line:2,text:'girar_der() lo gira un cuarto de vuelta a la derecha, sin moverlo de casilla.'},{line:3,text:'Las órdenes se ejecutan en orden, de arriba abajo.'}],
  check:{q:'Bit mira al este. Tras estas 4 líneas, ¿hacia dónde mira?',opts:['Al sur','Al norte','Al este','Al oeste'],correct:0}},
 WB('n7-world-sec-a','Lleva a Bit hasta la meta 🏁. Solo conoces avanzar().',['S...G'],1,A1,
  J('avanzar();','avanzar();','avanzar();','avanzar();'),
  ['Cuenta las casillas entre Bit y la meta: hay 4 pasos.','Cada paso es una llamada a avanzar();','Escribe avanzar(); cuatro veces, una por línea.']),
 /* ===== giros ===== */
 WB('n7-world-giros-a','Bit debe llegar a la meta: avanza, gira y vuelve a avanzar.',['S..','##.','##G'],1,A2,
  J('avanzar();','avanzar();','girar_der();','avanzar();','avanzar();'),
  ['Primero recorre la fila de arriba hasta el final.','En la esquina hay que girar hacia abajo: girar_der().','avanzar() dos veces, girar_der(), avanzar() dos veces.']),
 WB('n7-world-giros-b','Ahora el camino sube: tendrás que girar a la izquierda.',['..G','##.','S..'],1,A2,
  J('avanzar();','avanzar();','girar_izq();','avanzar();','avanzar();'),
  ['Bit mira al este; la meta está arriba a la derecha.','Al llegar a la esquina, girar_izq() lo deja mirando al norte.','avanzar() dos veces, girar_izq(), avanzar() dos veces.']),
 /* ===== gemas ===== */
 WB('n7-world-gemas-a','Recoge las dos gemas 💎 y llega a la meta. Usa recoger() cuando estés encima de una.',['S*.*G'],1,A3,
  J('avanzar();','recoger();','avanzar();','avanzar();','recoger();','avanzar();'),
  ['recoger() solo funciona en la casilla donde está Bit.','Avanza una casilla y recoge; luego avanza dos y vuelve a recoger.','avanzar, recoger, avanzar, avanzar, recoger, avanzar.']),
 WB('n7-world-gemas-b','Recorre el camino, recoge las dos gemas y llega a la meta.',['S.*','##.','G*.'],1,A3,
  J('avanzar();','avanzar();','recoger();','girar_der();','avanzar();','avanzar();','girar_der();','avanzar();','recoger();','avanzar();'),
  ['Hay una gema al final de la primera fila y otra en la última.','Después de recoger la primera, gira a la derecha y baja dos casillas.','Gira a la derecha otra vez, avanza una, recoge y avanza hasta la meta.']),
 /* ===== for ===== */
 {id:'n7-world-ex-for',type:'example',track:'world',title:'Repetir con for',
  lines:['for (let i = 0; i < 3; i++) {','  avanzar();','}'],
  notes:[{line:0,text:'Esta línea dice: repite mientras i sea menor que 3, empezando en 0. Son 3 vueltas.'},{line:1,text:'Lo que está dentro de las llaves se ejecuta en cada vuelta.'}],
  check:{q:'¿Cuántas veces avanza Bit con este for?',opts:['3','2','4','1'],correct:0}},
 WB('n7-world-for1-a','El pasillo es largo: usa un for en vez de escribir avanzar() ocho veces.',['S.......G'],1,A3,
  J('for (let i = 0; i < 8; i++) {','  avanzar();','}'),
  ['La meta está a 8 pasos de Bit.','for (let i = 0; i < 8; i++) { … } repite 8 veces lo de dentro.','Dentro de las llaves va avanzar();']),
 WB('n7-world-for1-b','Un pasillo lleno de gemas: avanza y recoge en cada vuelta.',['S*******G'],1,A3,
  J('for (let i = 0; i < 8; i++) {','  avanzar();','  recoger();','}'),
  ['Hay una gema en cada casilla del pasillo, salvo en la meta.','En cada vuelta haz dos cosas: avanzar() y recoger().','Si recoger() no encuentra gema, no pasa nada: puedes llamarlo siempre.']),
 WB('n7-world-for2-a','El camino sube en escalera. Repite el mismo patrón con un for.',['S.##','#..#','##..','###G'],1,A2,
  J('for (let i = 0; i < 3; i++) {','  avanzar();','  girar_der();','  avanzar();','  girar_izq();','}'),
  ['Fíjate en el patrón: avanzar, girar a la derecha, avanzar, girar a la izquierda.','Ese patrón se repite 3 veces.','Mete las cuatro órdenes dentro de un for de 3 vueltas.']),
 WB('n7-world-for2-b','Escalera más larga con gemas en los peldaños: repite el patrón y recoge.',['S.###','#*.##','##*.#','###*.','####G'],1,A3,
  J('for (let i = 0; i < 4; i++) {','  avanzar();','  girar_der();','  avanzar();','  recoger();','  girar_izq();','}'),
  ['El patrón se repite 4 veces.','Las gemas están justo después de bajar: recoger() tras el segundo avanzar().','avanzar, girar_der, avanzar, recoger, girar_izq.']),
 WB('n7-world-for3-a','Rodea el cuadrado recogiendo las gemas de las esquinas. Puedes usar un for dentro de otro.',['S..*','G##.','.##.','*..*'],1,A3,
  J('for (let i = 0; i < 3; i++) {','  for (let j = 0; j < 3; j++) {','    avanzar();','  }','  recoger();','  girar_der();','}','avanzar();','avanzar();'),
  ['Cada lado tiene 3 pasos y al final hay una gema y un giro.','Lado: avanzar 3 veces, recoger(), girar_der(). Repítelo 3 veces.','Después de los 3 lados, Bit mira al norte: faltan 2 pasos hasta la meta.']),
 /* ===== while ===== */
 {id:'n7-world-ex-while',type:'example',track:'world',title:'Repetir con while',
  lines:['while (!en_meta()) {','  avanzar();','}'],
  notes:[{line:0,text:'en_meta() dice si Bit está en la meta. El ! la niega: "mientras NO esté en la meta".'},{line:1,text:'No hace falta contar los pasos: Bit avanza hasta llegar.'}],
  check:{q:'¿Cuándo deja de repetirse el while?',opts:['Cuando Bit llega a la meta','Después de 3 vueltas','Nunca','Cuando Bit gira'],correct:0}},
 WB('n7-world-while1-a','No cuentes los pasos: avanza mientras no estés en la meta.',['S..........G'],1,A4,
  J('while (!en_meta()) {','  avanzar();','}'),
  ['Con while no hace falta saber cuántos pasos son.','while (!en_meta()) { … } repite mientras Bit no esté en la meta.','Dentro de las llaves solo necesitas avanzar();']),
 WB('n7-world-while1-b','Combina un for y un while: cuatro pasos, un giro y el resto del camino.',['S....','####.','####.','####G'],1,A4,
  J('for (let i = 0; i < 4; i++) {','  avanzar();','}','girar_der();','while (!en_meta()) {','  avanzar();','}'),
  ['Primero cuatro pasos hacia el este (un for sirve).','Luego gira a la derecha: el resto es recto hasta la meta.','Termina con un while (!en_meta()) { avanzar(); }']),
 WB('n7-world-while2-a','Avanza mientras no haya pared delante. Ahora tienes hay_pared().',['S.........G'],1,A5,
  J('while (!hay_pared()) {','  avanzar();','}'),
  ['hay_pared() es true cuando delante hay un muro o el borde del mapa.','El pasillo termina en el borde: avanza mientras NO haya pared.','while (!hay_pared()) { avanzar(); }']),
 WB('n7-world-while2-b','Dos pasillos: recorre el primero recogiendo gemas, gira y recorre el segundo.',['S.*...','#####.','#####*','#####G'],1,A5,
  J('while (!hay_pared()) {','  recoger();','  avanzar();','}','girar_der();','while (!hay_pared()) {','  recoger();','  avanzar();','}'),
  ['Cada pasillo acaba en el borde del mapa: usa hay_pared().','En cada vuelta: recoger() y después avanzar().','El mismo while sirve dos veces, con un girar_der() en medio.']),
 /* ===== if ===== */
 {id:'n7-world-ex-if',type:'example',track:'world',title:'Decidir con if y hay_pared()',
  lines:['if (hay_pared()) {','  girar_der();','} else {','  avanzar();','}'],
  notes:[{line:0,text:'La condición es una pregunta: ¿hay un muro justo delante?'},{line:1,text:'Si la respuesta es sí, Bit gira a la derecha.'},{line:3,text:'Si no, Bit avanza.'}],
  check:{q:'Hay un muro delante de Bit. ¿Qué ejecuta este código?',opts:['girar_der()','avanzar()','Las dos','Ninguna'],correct:0}},
 WB('n7-world-if1-a','Un camino que gira siempre a la derecha. Repite: si hay pared, gira; si no, avanza.',['S...','###.','G...'],1,A6,SOL_SPIRAL,
  ['Usa un while que se repita hasta llegar a la meta.','Dentro del while, un if/else: si hay_pared() gira a la derecha, si no avanza.','while (!en_meta()) { if (hay_pared()) girar_der(); else avanzar(); }']),
 WB('n7-world-if1-b','Una espiral hacia el centro con gemas. La misma idea, y recoge en cada casilla.',['S.*..','####.','..G#*','.###.','..*..'],1,A6,SOL_SPIRAL_G,
  ['Es una espiral: Bit siempre gira a la derecha cuando choca.','Añade recoger() al principio de cada vuelta del while.','while (!en_meta()) { recoger(); if (hay_pared()) girar_der(); else avanzar(); }']),
 WB('n7-world-if2-a','Tres vallas en el camino. Si hay valla, rodéala por arriba; si no, avanza.',['.............','S.#..#..#...G','#############'],1,A6,
  J('while (!en_meta()) {','  if (hay_pared()) {',SOL_HURDLE_BODY.split('\n').map(l => '  ' + l).join('\n'),'  } else {','    avanzar();','  }','}'),
  ['Para rodear una valla: izquierda, un paso, derecha, dos pasos, derecha, un paso, izquierda.','Mete ese rodeo en el if y deja avanzar() en el else.','Todo dentro de while (!en_meta()).']),
 WB('n7-world-if3-a','Un camino con giros a izquierda y a derecha. Prueba girar a la izquierda; si sigue habiendo pared, gira a la derecha dos veces.',['S..#..G','##.#.##','##...##'],1,A6,SOL_TURN,
  ['Cuando choca, Bit no sabe si el camino sigue a izquierda o a derecha.','Gira a la izquierda y comprueba otra vez con hay_pared().','Si aún hay pared, el camino iba a la derecha: gira dos veces a la derecha (queda en esa dirección).']),
 WB('n7-world-if3-b','El mismo truco en un camino más largo, recogiendo gemas por el camino.',['S*.####','##.####','##.*.##','####.##','####.*G'],1,A6,SOL_TURN_G,
  ['Es la misma idea que el nivel anterior, con recoger() añadido.','Recoge al principio de cada vuelta del while.','Copia la solución del giro doble y mete recoger(); al inicio.']),
 /* ===== funciones ===== */
 {id:'n7-world-ex-fun',type:'example',track:'world',title:'Tus propias órdenes: funciones',
  lines:['function dosPasos() {','  avanzar();','  avanzar();','}','dosPasos();','dosPasos();'],
  notes:[{line:0,text:'Aquí defines una orden nueva llamada dosPasos. Todavía no se ejecuta.'},{line:4,text:'Al llamarla con dosPasos(); Bit ejecuta lo que hay dentro de la función.'}],
  check:{q:'¿Cuántas casillas avanza Bit con este programa?',opts:['4','2','1','0'],correct:0}},
 WB('n7-world-fun1-a','Crea una función avanza3() que avance tres casillas y úsala dos veces; el resto, a mano.',['S......G'],1,A3,
  J('function avanza3() {','  avanzar();','  avanzar();','  avanzar();','}','avanza3();','avanza3();','avanzar();'),
  ['Primero define function avanza3() { … } con tres avanzar() dentro.','Después, llámala: avanza3();','Dos llamadas son 6 pasos; falta 1 más: avanzar().']),
 WB('n7-world-fun1-b','Define una función lado() para un lado del cuadrado: tres pasos, recoger y girar.',['S..*','G##.','.##.','*..*'],1,A3,
  J('function lado() {','  avanzar();','  avanzar();','  avanzar();','  recoger();','  girar_der();','}','lado();','lado();','lado();','avanzar();','avanzar();'),
  ['Un lado: avanzar 3 veces, recoger() y girar_der().','Define function lado() { … } y llámala 3 veces.','Después de 3 lados faltan 2 pasos: avanzar(); avanzar();']),
 WB('n7-world-fun2-a','Vallas otra vez, pero ahora con una función saltar() que rodea la valla.',['.............','S.#..#..#...G','#############'],1,A6,
  J('function saltar() {',SOL_HURDLE_BODY,'}','while (!en_meta()) {','  if (hay_pared()) saltar();','  else avanzar();','}'),
  ['Mete el rodeo de la valla en function saltar() { … }.','El while queda muy corto: si hay_pared() saltar(); si no, avanzar().','Define primero la función y después el while.']),
 WB('n7-world-fun3-a','Una función con parámetro: avanzarN(n) avanza n casillas. Úsala para llegar a la meta.',['S...####','###.####','###.....','#######G'],1,A3,
  J('function avanzarN(n) {','  for (let i = 0; i < n; i++) {','    avanzar();','  }','}','avanzarN(3);','girar_der();','avanzarN(2);','girar_izq();','avanzarN(4);','girar_der();','avanzarN(1);'),
  ['avanzarN(n) repite avanzar() n veces con un for.','Camino: 3 al este, giro derecha, 2 al sur, giro izquierda, 4 al este, giro derecha, 1 al sur.','Llama a avanzarN(3); girar_der(); avanzarN(2); … con los números del camino.']),
 /* ===== jefe: 3 rondas ===== */
 WB('n7-world-boss-1','Ronda 1: espiral con gemas. ¡Recógelas todas y llega al centro!',['S.*...','#####.','...G#*','.####.','..*...'],1,A6,SOL_SPIRAL_G,
  ['Es una espiral hacia la derecha, como en el nivel del if.','recoger() al principio de cada vuelta.','while (!en_meta()) { recoger(); if (hay_pared()) girar_der(); else avanzar(); }']),
 WB('n7-world-boss-2','Ronda 2: vallas con gemas. Rodea cada valla con una función y recoge en los tramos rectos.',['...........','S..#.*.#.*G','###########'],1,A6,
  J('function saltar() {',SOL_HURDLE_BODY,'}','while (!en_meta()) {','  recoger();','  if (hay_pared()) saltar();','  else avanzar();','}'),
  ['Reutiliza la función saltar() de las vallas.','En cada vuelta: recoger() primero.','while (!en_meta()) { recoger(); if (hay_pared()) saltar(); else avanzar(); }']),
 WB('n7-world-boss-3','Ronda 3: un camino sinuoso que empieza mirando al norte. ¡Gira a izquierda o derecha según haga falta!',['##.*.','##.#.','.*.#G','.####','S####'],0,A6,SOL_TURN_G,
  ['Bit empieza mirando al norte. Cuando choca, el camino puede ir a cualquier lado.','Gira a la izquierda; si sigue habiendo pared, gira dos veces a la derecha.','Añade recoger() al inicio de cada vuelta del while.']),
 {id:'n7-world-boss-act',type:'boss',track:'world',name:'El Laberinto de Bit',hp:100,
  story:'Bit atraviesa el laberinto: bucles, decisiones y funciones propias. ¡Ya sabes programar un robot!',
  rounds:[{ref:'n7-world-boss-1',dmg:34},{ref:'n7-world-boss-2',dmg:33},{ref:'n7-world-boss-3',dmg:33}]},
]);

/* ---------- Laboratorio: partes encadenadas ---------- */
/* JS puro: cada paso aporta `add` (código) y sus tests. El starter de la parte k es la solución de k-1 + una nota. */
const codeParts = (pid, steps) => {
  let acc = '';
  return steps.map((s, k) => {
    const starter = k === 0 ? s.todo + '\n' : acc + '\n\n' + s.todo + '\n';
    acc = acc ? acc + '\n\n' + s.add : s.add;
    return {id:pid + '-' + (k + 1), type:'code', track:'lab', prompt:s.prompt, starter, solution:acc, tests:s.tests, hints:s.hints};
  });
};
/* HTML/CSS: cada paso da html y css completos; el starter de la parte k es la solución de k-1. */
const webParts = (pid, steps) => steps.map((s, k) => ({
  id:pid + '-' + (k + 1), type:'webcode', track:'lab', prompt:s.prompt,
  starterHTML:k === 0 ? '<!-- Tu tarjeta aquí -->' : steps[k - 1].html, starterCSS:k === 0 ? '' : steps[k - 1].css,
  solution:{html:s.html, css:s.css}, checks:s.checks, hints:s.hints
}));
const refs = (pid, n) => Array.from({length:n}, (_, k) => ({ref:pid + '-' + (k + 1)}));
const TL = (call, want, hidden) => hidden ? {call, want, hidden:true} : {call, want};

/* 1. Tarjeta de presentación */
const CARD1 = J('<article class="tarjeta">','  <h1>Ana Pérez</h1>','  <p class="rol">Futura programadora</p>','</article>');
const FOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%237c5cff'/%3E%3C/svg%3E";
const CARD2 = J('<article class="tarjeta">','  <img src="' + FOTO + '" alt="Foto de Ana">','  <h1>Ana Pérez</h1>','  <p class="rol">Futura programadora</p>','  <ul class="aficiones">','    <li>Dibujar</li>','    <li>Leer</li>','    <li>Programar</li>','  </ul>','  <a href="https://ejemplo.com">Mi sitio</a>','</article>');
const CSS3 = J('.tarjeta {','  max-width: 320px;','  margin: 20px auto;','  padding: 20px;','  background-color: #ffffff;','  border: 2px solid #7c5cff;','  border-radius: 12px;','}');
const CSS4 = J(CSS3,'.tarjeta { text-align: center; }','.tarjeta h1 { color: #7c5cff; font-size: 28px; }','.tarjeta img { width: 96px; height: 96px; border-radius: 50%; }','.tarjeta a { color: #ff5d7e; }');
const tarjeta = webParts('n7-lab-tarjeta', [
 {prompt:'Parte 1/4 · Estructura. Crea un <article> con la clase "tarjeta" que tenga un <h1> con tu nombre y un párrafo <p> con la clase "rol".',html:CARD1,css:'',
  checks:[{desc:'Un <article> con la clase "tarjeta"',selector:'article.tarjeta'},{desc:'Un <h1> dentro de la tarjeta',selector:'article.tarjeta h1'},{desc:'Un <p class="rol"> dentro de la tarjeta',selector:'article.tarjeta p.rol'}],
  hints:['La tarjeta es un <article class="tarjeta"> que envuelve todo.','Dentro: <h1>Tu nombre</h1> y <p class="rol">…</p>.','Cierra con </article>.']},
 {prompt:'Parte 2/4 · Contenido. Añade a la tarjeta una foto con alt, una lista <ul class="aficiones"> con 3 elementos y un enlace https://.',html:CARD2,css:'',
  checks:[{desc:'Una imagen con atributo alt en la tarjeta',selector:'.tarjeta img[alt]'},{desc:'Una lista .aficiones con exactamente 3 <li>',selector:'.tarjeta ul.aficiones > li',count:3},{desc:'Un enlace cuyo href empieza por https://',selector:'.tarjeta a[href^="https://"]'}],
  hints:['La foto es <img src="…" alt="…">; para src puedes poner cualquier dirección o imagen.','<ul class="aficiones"> con tres <li> dentro.','Añade <a href="https://ejemplo.com">Mi sitio</a>.']},
 {prompt:'Parte 3/4 · La caja. En el CSS, dale a .tarjeta un relleno de 20px, fondo blanco (#ffffff) y esquinas redondeadas de 12px.',html:CARD2,css:CSS3,
  checks:[{desc:'.tarjeta con padding de 20px',selector:'article.tarjeta',style:{paddingTop:'20px'}},{desc:'.tarjeta con fondo #ffffff',selector:'article.tarjeta',style:{backgroundColor:'#ffffff'}},{desc:'.tarjeta con border-radius de 12px',selector:'article.tarjeta',style:{borderTopLeftRadius:'12px'}}],
  hints:['Escribe una regla .tarjeta { … } en el CSS.','padding: 20px; background-color: #ffffff; border-radius: 12px;','Puedes añadir también max-width y margin: 20px auto para centrarla.']},
 {prompt:'Parte 4/4 · Estilo. Centra el texto de la tarjeta, pon el <h1> en #7c5cff con 28px, redondea la foto con 50% y colorea el enlace de #ff5d7e.',html:CARD2,css:CSS4,
  checks:[{desc:'Texto centrado en la tarjeta',selector:'article.tarjeta',style:{textAlign:'center'}},{desc:'<h1> de color #7c5cff y 28px',selector:'.tarjeta h1',style:{color:'#7c5cff',fontSize:'28px'}},{desc:'La foto con border-radius 50%',selector:'.tarjeta img',style:{borderTopLeftRadius:'50%'}},{desc:'El enlace de color #ff5d7e',selector:'.tarjeta a',style:{color:'#ff5d7e'}}],
  hints:['Reglas nuevas: .tarjeta h1, .tarjeta img y .tarjeta a.','text-align: center en .tarjeta; color y font-size en el h1.','img { border-radius: 50%; } y a { color: #ff5d7e; }']},
]);

/* 2. Calculadora de propinas */
const propinas = codeParts('n7-lab-prop', [
 {todo:'// Parte 1: escribe propina(cuenta, porcentaje)',prompt:'Parte 1/4 · propina(cuenta, porcentaje) devuelve cuánto es la propina. Ejemplo: el 10 % de 50 son 5.',
  add:J('function propina(cuenta, porcentaje) {','  return Math.round(cuenta * porcentaje) / 100;','}'),
  tests:[TL('propina(50, 10)',5),TL('propina(80, 15)',12),TL('propina(33, 10)',3.3),TL('propina(0, 20)',0,true)],
  hints:['Un porcentaje es "porcentaje entre 100" de la cuenta.','cuenta * porcentaje / 100','return Math.round(cuenta * porcentaje) / 100;']},
 {todo:'// Parte 2: añade total(cuenta, porcentaje)',prompt:'Parte 2/4 · total(cuenta, porcentaje) devuelve la cuenta más la propina. Reutiliza propina().',
  add:J('function total(cuenta, porcentaje) {','  return cuenta + propina(cuenta, porcentaje);','}'),
  tests:[TL('total(50, 10)',55),TL('total(80, 15)',92),TL('total(10, 0)',10,true)],
  hints:['Ya tienes propina(): no repitas la cuenta.','total = cuenta + propina','return cuenta + propina(cuenta, porcentaje);']},
 {todo:'// Parte 3: añade porPersona(cuenta, porcentaje, personas)',prompt:'Parte 3/4 · porPersona(cuenta, porcentaje, personas) reparte el total entre las personas, redondeado a 2 decimales.',
  add:J('function porPersona(cuenta, porcentaje, personas) {','  return Math.round(total(cuenta, porcentaje) / personas * 100) / 100;','}'),
  tests:[TL('porPersona(100, 10, 4)',27.5),TL('porPersona(50, 10, 3)',18.33),TL('porPersona(60, 0, 2)',30),TL('porPersona(90, 10, 1)',99,true)],
  hints:['Divide total(...) entre personas.','Para 2 decimales: Math.round(x * 100) / 100','return Math.round(total(cuenta, porcentaje) / personas * 100) / 100;']},
 {todo:'// Parte 4: añade mensaje(cuenta, porcentaje, personas)',prompt:'Parte 4/4 · mensaje(cuenta, porcentaje, personas) devuelve el texto "Cada persona paga X €".',
  add:J('function mensaje(cuenta, porcentaje, personas) {','  return "Cada persona paga " + porPersona(cuenta, porcentaje, personas) + " €";','}'),
  tests:[TL('mensaje(100, 10, 4)','Cada persona paga 27.5 €'),TL('mensaje(50, 10, 3)','Cada persona paga 18.33 €'),TL('mensaje(20, 0, 2)','Cada persona paga 10 €',true)],
  hints:['Une textos con +.','"Cada persona paga " + (el valor) + " €"','return "Cada persona paga " + porPersona(cuenta, porcentaje, personas) + " €";']},
]);

/* 3. Adivina el número (funciones puras) */
const adivina = codeParts('n7-lab-adiv', [
 {todo:'// Parte 1: escribe pista(secreto, intento)',prompt:'Parte 1/4 · pista(secreto, intento) devuelve "Más alto" si el intento es menor que el secreto, "Más bajo" si es mayor y "¡Acertaste!" si es igual.',
  add:J('function pista(secreto, intento) {','  if (intento < secreto) return "Más alto";','  if (intento > secreto) return "Más bajo";','  return "¡Acertaste!";','}'),
  tests:[TL('pista(50, 25)','Más alto'),TL('pista(50, 75)','Más bajo'),TL('pista(50, 50)','¡Acertaste!'),TL('pista(1, 100)','Más bajo',true)],
  hints:['Compara intento con secreto.','Si intento < secreto, el secreto es más alto.','Tres casos: <, > y el resto (igual).']},
 {todo:'// Parte 2: añade valido(texto)',prompt:'Parte 2/4 · valido(texto) devuelve true solo si el texto es un número entero entre 1 y 100.',
  add:J('function valido(texto) {','  const n = Number(texto);','  return Number.isInteger(n) && n >= 1 && n <= 100;','}'),
  tests:[TL('valido("42")',true),TL('valido("abc")',false),TL('valido("0")',false),TL('valido("101")',false,true),TL('valido("7.5")',false,true)],
  hints:['Convierte con Number(texto): "abc" da NaN.','Number.isInteger(n) comprueba que sea entero.','return Number.isInteger(n) && n >= 1 && n <= 100;']},
 {todo:'// Parte 3: añade intentosMax(rango)',prompt:'Parte 3/4 · intentosMax(rango) dice cuántos intentos bastan con búsqueda binaria entre 1 y rango: el techo de log2(rango + 1).',
  add:J('function intentosMax(rango) {','  return Math.ceil(Math.log2(rango + 1));','}'),
  tests:[TL('intentosMax(100)',7),TL('intentosMax(15)',4),TL('intentosMax(1)',1),TL('intentosMax(1000)',10,true)],
  hints:['Cada intento descarta la mitad de las opciones.','Math.log2(x) y Math.ceil(x) te ayudan.','return Math.ceil(Math.log2(rango + 1));']},
 {todo:'// Parte 4: añade jugar(secreto, intentos)',prompt:'Parte 4/4 · jugar(secreto, intentos) recorre la lista de intentos, ignora los no válidos y devuelve en qué intento válido se acertó (o -1 si nunca).',
  add:J('function jugar(secreto, intentos) {','  let n = 0;','  for (const t of intentos) {','    if (!valido(t)) continue;','    n++;','    if (pista(secreto, Number(t)) === "¡Acertaste!") return n;','  }','  return -1;','}'),
  tests:[TL('jugar(42, [50, 25, 42])',3),TL('jugar(7, [1, 2])',-1),TL('jugar(7, ["x", 7])',1),TL('jugar(100, [200, 0, 100])',1,true)],
  hints:['Un bucle for…of sobre los intentos y un contador n.','Salta los no válidos con continue (sin contarlos).','Si pista(...) es "¡Acertaste!", return n; al final return -1.']},
]);

/* 4. Bot de saludos */
const bot = codeParts('n7-lab-bot', [
 {todo:'// Parte 1: escribe saludo(nombre)',prompt:'Parte 1/4 · saludo(nombre) devuelve "Hola, NOMBRE!".',
  add:J('function saludo(nombre) {','  return "Hola, " + nombre + "!";','}'),
  tests:[TL('saludo("Ana")','Hola, Ana!'),TL('saludo("Leo")','Hola, Leo!'),TL('saludo("")','Hola, !',true)],
  hints:['Une textos con +.','"Hola, " + nombre + "!"','return "Hola, " + nombre + "!";']},
 {todo:'// Parte 2: añade saludoHora(nombre, hora)',prompt:'Parte 2/4 · saludoHora(nombre, hora): antes de las 12 "Buenos días", antes de las 20 "Buenas tardes" y si no "Buenas noches"; seguido de ", NOMBRE!".',
  add:J('function saludoHora(nombre, hora) {','  let s = "Buenas noches";','  if (hora < 12) s = "Buenos días";','  else if (hora < 20) s = "Buenas tardes";','  return s + ", " + nombre + "!";','}'),
  tests:[TL('saludoHora("Ana", 9)','Buenos días, Ana!'),TL('saludoHora("Ana", 15)','Buenas tardes, Ana!'),TL('saludoHora("Ana", 22)','Buenas noches, Ana!'),TL('saludoHora("Ana", 12)','Buenas tardes, Ana!',true),TL('saludoHora("Ana", 20)','Buenas noches, Ana!',true)],
  hints:['Necesitas if / else if / else sobre hora.','Guarda el saludo en una variable y únelo al final.','if (hora < 12) … else if (hora < 20) … y el resto es de noche.']},
 {todo:'// Parte 3: añade responder(mensaje)',prompt:'Parte 3/4 · responder(mensaje): si contiene "hola" (sin importar mayúsculas) responde "Hola, ¿cómo estás?"; si contiene "gracias", "¡De nada!"; si no, "No te he entendido".',
  add:J('function responder(mensaje) {','  const m = mensaje.toLowerCase();','  if (m.includes("hola")) return "Hola, ¿cómo estás?";','  if (m.includes("gracias")) return "¡De nada!";','  return "No te he entendido";','}'),
  tests:[TL('responder("HOLA bot")','Hola, ¿cómo estás?'),TL('responder("Muchas gracias")','¡De nada!'),TL('responder("xyz")','No te he entendido'),TL('responder("Hola, gracias")','Hola, ¿cómo estás?',true)],
  hints:['Pasa el mensaje a minúsculas con toLowerCase().','Usa m.includes("hola") dentro de un if.','Tres salidas: hola, gracias y el caso por defecto.']},
 {todo:'// Parte 4: añade conversacion(mensajes)',prompt:'Parte 4/4 · conversacion(mensajes) recibe una lista de mensajes y devuelve la lista de respuestas del bot.',
  add:J('function conversacion(mensajes) {','  return mensajes.map(m => responder(m));','}'),
  tests:[TL('conversacion(["hola", "gracias", "xyz"])',['Hola, ¿cómo estás?','¡De nada!','No te he entendido']),TL('conversacion(["Hola"])',['Hola, ¿cómo estás?']),TL('conversacion([])',[],true)],
  hints:['Una respuesta por cada mensaje: eso es map.','mensajes.map(m => responder(m))','return mensajes.map(m => responder(m));']},
]);

/* 5. Lista de tareas pura */
const L2 = '[{texto: "a", hecha: false}, {texto: "b", hecha: false}]';
const L3 = '[{texto: "a", hecha: false}, {texto: "b", hecha: true}, {texto: "c", hecha: false}]';
const tareas = codeParts('n7-lab-tar', [
 {todo:'// Parte 1: escribe agregar(lista, texto)',prompt:'Parte 1/5 · agregar(lista, texto) devuelve una lista NUEVA con una tarea más: {texto, hecha: false}. No modifiques la original.',
  add:J('function agregar(lista, texto) {','  return [...lista, { texto: texto, hecha: false }];','}'),
  tests:[TL('agregar([], "leer")',[{texto:'leer',hecha:false}]),TL('agregar([{texto: "a", hecha: true}], "b")',[{texto:'a',hecha:true},{texto:'b',hecha:false}]),TL('(() => { const l = []; agregar(l, "x"); return l.length; })()',0,true)],
  hints:['Una función pura no usa push: crea un array nuevo.','[...lista, algo] copia la lista y añade al final.','return [...lista, { texto: texto, hecha: false }];']},
 {todo:'// Parte 2: añade completar(lista, i)',prompt:'Parte 2/5 · completar(lista, i) devuelve una lista nueva donde la tarea de la posición i tiene hecha: true.',
  add:J('function completar(lista, i) {','  return lista.map((t, k) => (k === i ? { ...t, hecha: true } : t));','}'),
  tests:[TL('completar(' + L2 + ', 1)',[{texto:'a',hecha:false},{texto:'b',hecha:true}]),TL('completar([], 0)',[]),TL('(() => { const l = [{ texto: "a", hecha: false }]; completar(l, 0); return l[0].hecha; })()',false,true)],
  hints:['map recorre la lista y crea una nueva con k (la posición).','Si k === i, devuelve una copia con hecha: true; si no, la tarea tal cual.','{ ...t, hecha: true } copia la tarea cambiando solo hecha.']},
 {todo:'// Parte 3: añade pendientes(lista)',prompt:'Parte 3/5 · pendientes(lista) devuelve solo los textos de las tareas que NO están hechas.',
  add:J('function pendientes(lista) {','  return lista.filter(t => !t.hecha).map(t => t.texto);','}'),
  tests:[TL('pendientes(' + L3 + ')',['a','c']),TL('pendientes([])',[]),TL('pendientes([{texto: "z", hecha: true}])',[],true)],
  hints:['Primero filtra las que no están hechas.','Después map para quedarte solo con el texto.','lista.filter(t => !t.hecha).map(t => t.texto)']},
 {todo:'// Parte 4: añade borrar(lista, i)',prompt:'Parte 4/5 · borrar(lista, i) devuelve una lista nueva sin la tarea de la posición i.',
  add:J('function borrar(lista, i) {','  return lista.filter((t, k) => k !== i);','}'),
  tests:[TL('borrar(' + L2 + ', 0)',[{texto:'b',hecha:false}]),TL('borrar(' + L2 + ', 1)',[{texto:'a',hecha:false}]),TL('borrar(' + L2 + ', 9)',[{texto:'a',hecha:false},{texto:'b',hecha:false}],true)],
  hints:['filter también recibe la posición como segundo parámetro.','Quédate con las tareas cuya posición k NO es i.','return lista.filter((t, k) => k !== i);']},
 {todo:'// Parte 5: añade resumen(lista)',prompt:'Parte 5/5 · resumen(lista) devuelve un texto como "2 de 3 hechas".',
  add:J('function resumen(lista) {','  const hechas = lista.filter(t => t.hecha).length;','  return hechas + " de " + lista.length + " hechas";','}'),
  tests:[TL('resumen(' + L3 + ')','1 de 3 hechas'),TL('resumen([])','0 de 0 hechas'),TL('resumen([{texto: "a", hecha: true}, {texto: "b", hecha: true}])','2 de 2 hechas',true)],
  hints:['Cuenta las hechas con filter(...).length.','El total es lista.length.','return hechas + " de " + lista.length + " hechas";']},
]);

/* 6. Conversor de unidades */
const conv = codeParts('n7-lab-conv', [
 {todo:'// Parte 1: escribe kmAMillas(km)',prompt:'Parte 1/4 · kmAMillas(km): 1 km son 0.621371 millas. Redondea a 2 decimales.',
  add:J('function kmAMillas(km) {','  return Math.round(km * 0.621371 * 100) / 100;','}'),
  tests:[TL('kmAMillas(10)',6.21),TL('kmAMillas(0)',0),TL('kmAMillas(100)',62.14),TL('kmAMillas(42)',26.1,true)],
  hints:['Multiplica los km por 0.621371.','Para 2 decimales: Math.round(x * 100) / 100','return Math.round(km * 0.621371 * 100) / 100;']},
 {todo:'// Parte 2: añade cAF(c) y fAC(f)',prompt:'Parte 2/4 · cAF(c) pasa de °C a °F (c * 9 / 5 + 32) y fAC(f) de °F a °C ((f - 32) * 5 / 9). Redondea ambas a 1 decimal.',
  add:J('function cAF(c) {','  return Math.round((c * 9 / 5 + 32) * 10) / 10;','}','','function fAC(f) {','  return Math.round((f - 32) * 5 / 9 * 10) / 10;','}'),
  tests:[TL('cAF(100)',212),TL('cAF(0)',32),TL('cAF(-40)',-40),TL('fAC(212)',100),TL('fAC(32)',0),TL('fAC(98.6)',37,true),TL('cAF(37)',98.6,true)],
  hints:['Dos funciones: cAF y fAC.','Redondeo a 1 decimal: Math.round(x * 10) / 10','cAF: (c * 9 / 5 + 32); fAC: (f - 32) * 5 / 9']},
 {todo:'// Parte 3: añade kgALibras(kg)',prompt:'Parte 3/4 · kgALibras(kg): 1 kg son 2.20462 libras. Redondea a 2 decimales.',
  add:J('function kgALibras(kg) {','  return Math.round(kg * 2.20462 * 100) / 100;','}'),
  tests:[TL('kgALibras(1)',2.2),TL('kgALibras(10)',22.05),TL('kgALibras(0)',0),TL('kgALibras(70)',154.32,true)],
  hints:['Es la misma idea que kmAMillas.','kg * 2.20462, redondeado a 2 decimales.','return Math.round(kg * 2.20462 * 100) / 100;']},
 {todo:'// Parte 4: añade convertir(valor, tipo)',prompt:'Parte 4/4 · convertir(valor, tipo) elige la conversión según tipo: "km-mi", "c-f", "f-c" o "kg-lb". Con otro tipo devuelve null.',
  add:J('function convertir(valor, tipo) {','  if (tipo === "km-mi") return kmAMillas(valor);','  if (tipo === "c-f") return cAF(valor);','  if (tipo === "f-c") return fAC(valor);','  if (tipo === "kg-lb") return kgALibras(valor);','  return null;','}'),
  tests:[TL('convertir(10, "km-mi")',6.21),TL('convertir(100, "c-f")',212),TL('convertir(10, "kg-lb")',22.05),TL('convertir(5, "xx")',null),TL('convertir(212, "f-c")',100,true)],
  hints:['Un if por cada tipo, que devuelve la función que toca.','Al final, return null para los tipos desconocidos.','if (tipo === "km-mi") return kmAMillas(valor); …']},
]);

addActivities([].concat(tarjeta, propinas, adivina, bot, tareas, conv, [
 {id:'n7-lab-tarjeta-proj',type:'project',track:'lab',kind:'web',title:'Mi tarjeta de presentación',badge:'Diseñador de tarjetas',parts:refs('n7-lab-tarjeta',4)},
 {id:'n7-lab-prop-proj',type:'project',track:'lab',kind:'js',title:'Calculadora de propinas',badge:'Maestro de las propinas',parts:refs('n7-lab-prop',4),
  demo:J('salida(mensaje(100, 10, 4));','salida(mensaje(50, 10, 3));')},
 {id:'n7-lab-adiv-proj',type:'project',track:'lab',kind:'js',title:'Adivina el número',badge:'Adivino experto',parts:refs('n7-lab-adiv',4),
  demo:J('salida(pista(42, 10));','salida("Acertó en el intento " + jugar(42, [50, 25, 42]));','salida("Con 1-100 bastan " + intentosMax(100) + " intentos");')},
 {id:'n7-lab-bot-proj',type:'project',track:'lab',kind:'js',title:'Bot de saludos',badge:'Chatbot junior',parts:refs('n7-lab-bot',4),
  demo:J('salida(saludoHora("Ana", 9));','conversacion(["Hola", "gracias", "blabla"]).forEach(r => salida(r));')},
 {id:'n7-lab-tar-proj',type:'project',track:'lab',kind:'js',title:'Lista de tareas pura',badge:'Organizador pro',parts:refs('n7-lab-tar',5),
  demo:J('let l = agregar([], "estudiar");','l = agregar(l, "practicar");','l = completar(l, 0);','salida(resumen(l));','salida("Pendientes: " + pendientes(l).join(", "));')},
 {id:'n7-lab-conv-proj',type:'project',track:'lab',kind:'js',title:'Conversor de unidades',badge:'Conversor universal',parts:refs('n7-lab-conv',4),
  demo:J('salida("10 km = " + convertir(10, "km-mi") + " mi");','salida("37 °C = " + convertir(37, "c-f") + " °F");','salida("70 kg = " + convertir(70, "kg-lb") + " lb");')},
]));

/* ---------- Niveles ---------- */
const S = (...ids) => ids.map(id => /-q\d\d$/.test(id) ? {type:'q',id} : {ref:id});
addLevels([
 {id:'n7-world-sec',track:'world',title:'Primeras órdenes',icon:'🤖',steps:S('n7-world-ex-sec','n7-world-q01','n7-world-q02','n7-world-sec-a')},
 {id:'n7-world-giros',track:'world',title:'Girar',icon:'↪️',steps:S('n7-world-q03','n7-world-q04','n7-world-giros-a','n7-world-giros-b')},
 {id:'n7-world-gemas',track:'world',title:'Gemas y muros',icon:'💎',steps:S('n7-world-q05','n7-world-q06','n7-world-gemas-a','n7-world-gemas-b')},
 {id:'n7-world-for1',track:'world',title:'Repetir con for',icon:'🔁',steps:S('n7-world-ex-for','n7-world-q08','n7-world-q07','n7-world-for1-a','n7-world-for1-b')},
 {id:'n7-world-for2',track:'world',title:'Patrones que se repiten',icon:'🪜',steps:S('n7-world-q09','n7-world-q10','n7-world-for2-a','n7-world-for2-b')},
 {id:'n7-world-for3',track:'world',title:'Bucles dentro de bucles',icon:'🔲',steps:S('n7-world-for3-a')},
 {id:'n7-world-while1',track:'world',title:'Repetir con while',icon:'♾️',steps:S('n7-world-ex-while','n7-world-q11','n7-world-q12','n7-world-while1-a','n7-world-while1-b')},
 {id:'n7-world-while2',track:'world',title:'Sensores: hay_pared()',icon:'📡',steps:S('n7-world-q13','n7-world-q14','n7-world-while2-a','n7-world-while2-b')},
 {id:'n7-world-if1',track:'world',title:'Decidir con if',icon:'🔀',steps:S('n7-world-ex-if','n7-world-q15','n7-world-q24','n7-world-q17','n7-world-if1-a','n7-world-if1-b')},
 {id:'n7-world-if2',track:'world',title:'Vallas en el camino',icon:'🚧',steps:S('n7-world-q16','n7-world-q18','n7-world-if2-a')},
 {id:'n7-world-if3',track:'world',title:'Izquierda o derecha',icon:'🧭',steps:S('n7-world-if3-a','n7-world-if3-b')},
 {id:'n7-world-fun1',track:'world',title:'Tus propias órdenes',icon:'🧩',steps:S('n7-world-ex-fun','n7-world-q19','n7-world-q20','n7-world-fun1-a','n7-world-fun1-b')},
 {id:'n7-world-fun2',track:'world',title:'Funciones y decisiones',icon:'🦘',steps:S('n7-world-q21','n7-world-fun2-a')},
 {id:'n7-world-fun3',track:'world',title:'Funciones con parámetros',icon:'🎛️',steps:S('n7-world-q23','n7-world-q22','n7-world-fun3-a')},
 {id:'n7-world-boss',track:'world',title:'Jefe: El Laberinto de Bit',icon:'👑',boss:true,
  story:'El Laberinto de Bit pone a prueba todo lo que sabes: bucles, decisiones y funciones.',steps:S('n7-world-boss-act')},
 /* lab */
 {id:'n7-lab-warm',track:'lab',title:'Calentamiento de laboratorio',icon:'⚗️',steps:S('n7-lab-q01','n7-lab-q02','n7-lab-q03','n7-lab-q23','n7-lab-q21','n7-lab-q04','n7-lab-q05','n7-lab-q06','n7-lab-q19','n7-lab-q20')},
 {id:'n7-lab-webq',track:'lab',title:'Antes de la tarjeta',icon:'🖼️',steps:S('n7-lab-q17','n7-lab-q18')},
 {id:'n7-lab-tarjeta',track:'lab',title:'Proyecto: Tarjeta de presentación',icon:'🪪',steps:S('n7-lab-tarjeta-proj')},
 {id:'n7-lab-prop',track:'lab',title:'Proyecto: Calculadora de propinas',icon:'🧾',steps:S('n7-lab-prop-proj')},
 {id:'n7-lab-valq',track:'lab',title:'Antes de adivinar: validar',icon:'🛡️',steps:S('n7-lab-q10','n7-lab-q11')},
 {id:'n7-lab-adiv',track:'lab',title:'Proyecto: Adivina el número',icon:'🎯',steps:S('n7-lab-adiv-proj')},
 {id:'n7-lab-txtq',track:'lab',title:'Antes del bot: textos',icon:'🔤',steps:S('n7-lab-q07','n7-lab-q08','n7-lab-q09','n7-lab-q22')},
 {id:'n7-lab-bot',track:'lab',title:'Proyecto: Bot de saludos',icon:'💬',steps:S('n7-lab-bot-proj')},
 {id:'n7-lab-arrq',track:'lab',title:'Antes de las tareas: listas',icon:'📋',steps:S('n7-lab-q12','n7-lab-q13','n7-lab-q14')},
 {id:'n7-lab-tar',track:'lab',title:'Proyecto: Lista de tareas',icon:'✅',steps:S('n7-lab-tar-proj')},
 {id:'n7-lab-uniq',track:'lab',title:'Antes del conversor: fórmulas',icon:'🧮',steps:S('n7-lab-q15','n7-lab-q16')},
 {id:'n7-lab-conv',track:'lab',title:'Proyecto: Conversor de unidades',icon:'📐',steps:S('n7-lab-conv-proj')},
]);
})();
