/* ============================================================
   DICCIONARIO (V9 UX): palabras clave explicadas con calma.
   - GLOSSARY: término + definición en palabras sencillas + mini ejemplo.
   - glossLink(term, label): devuelve el HTML de una "chip" ¿Qué significa?
   - [[término]] o [[término|texto]] en una explicación (texto ya escapado) se
     convierte en chip al mostrarse (glossify). Funciona sin conexión.
   ============================================================ */
const GLOSSARY = [
 {id:'programa', term:'Programa', aka:['programas'], def:'Una lista de instrucciones que el ordenador sigue en orden, como una receta de cocina.', ex:'console.log("Hola");'},
 {id:'codigo', term:'Código', aka:['código fuente'], def:'Las instrucciones de un programa escritas con letras y símbolos que el ordenador entiende.', ex:'let edad = 10;'},
 {id:'lenguaje', term:'Lenguaje de programación', aka:['lenguaje','lenguajes'], def:'Un idioma especial para darle órdenes al ordenador. JavaScript, Python y SQL son lenguajes.', ex:'JavaScript'},
 {id:'instruccion', term:'Instrucción', aka:['instrucciones','orden','órdenes'], def:'Una orden suelta que el ordenador hace. Un programa es una lista de instrucciones.', ex:'console.log("Hola");'},
 {id:'algoritmo', term:'Algoritmo', aka:['algoritmos'], def:'Los pasos para resolver algo, pensados antes de escribir el código. Una receta es un algoritmo.', ex:'1) Abre la nevera 2) Saca un huevo 3) Cocínalo'},
 {id:'ejecutar', term:'Ejecutar', aka:['correr','ejecución','ejecuta','ejecuto'], def:'Pedirle al ordenador que haga lo que dice el código. En CodeQuest se hace con el botón Probar o Ejecutar.', ex:'Pulsar «Probar»'},
 {id:'consola', term:'Consola', aka:['salida','pantalla de salida'], def:'Una pantallita donde el programa escribe mensajes para ti.', ex:'console.log("Hola") escribe Hola en la consola'},
 {id:'console.log', term:'console.log', aka:['log'], def:'La orden que muestra algo en la consola. Lo que pongas entre paréntesis es lo que aparece.', ex:'console.log("Hola");'},
 {id:'editor', term:'Editor', aka:['editor de código'], def:'El cuadro donde escribes tu código. Tiene colores para que lo leas mejor y una barra de símbolos para el móvil.', ex:'El cuadro negro donde escribes'},
 {id:'sintaxis', term:'Sintaxis', aka:['gramática'], def:'Las reglas de escritura de un lenguaje: dónde van las comillas, los paréntesis y el punto y coma.', ex:'console.log("Hola"); ← cada símbolo cuenta'},
 {id:'comentario', term:'Comentario', aka:['comentarios'], def:'Una nota para personas dentro del código. El ordenador la ignora. En JavaScript empieza con //.', ex:'// Esto es una nota'},
 {id:'variable', term:'Variable', aka:['variables'], def:'Una caja con nombre donde guardas un dato para usarlo después.', ex:'let edad = 10;'},
 {id:'constante', term:'Constante', aka:['const','constantes'], def:'Una variable que no cambia después de crearla. Se crea con const.', ex:'const pi = 3.14;'},
 {id:'let', term:'let', aka:[], def:'La palabra que crea una variable nueva. Significa «sea», como en «sea x igual a 5».', ex:'let puntos = 0;'},
 {id:'asignacion', term:'Asignación', aka:['asignar','asigno'], def:'Guardar un valor dentro de una variable usando el signo =. No significa «igual» de mates: significa «guarda esto aquí».', ex:'puntos = 5;'},
 {id:'valor', term:'Valor', aka:['valores','dato','datos'], def:'Lo que hay dentro de una variable: un número, un texto, un sí o un no…', ex:'En let edad = 10; el valor es 10'},
 {id:'tipo', term:'Tipo de dato', aka:['tipo','tipos'], def:'La clase de cosa que es un valor: número, texto, sí/no… Cada tipo se comporta distinto.', ex:'5 es número, "5" es texto'},
 {id:'numero', term:'Número', aka:['números','number'], def:'Un valor con el que puedes hacer cuentas. Se escribe sin comillas.', ex:'let vidas = 3;'},
 {id:'cadena', term:'Texto (cadena)', aka:['texto','cadena','string','cadenas','textos'], def:'Letras y símbolos entre comillas. Aunque dentro haya un número, si tiene comillas es texto.', ex:'"Hola" o "7"'},
 {id:'comillas', term:'Comillas', aka:[], def:'Los símbolos " " que rodean un texto. Avisan: «esto es texto, no una orden».', ex:'"Bit"'},
 {id:'booleano', term:'Booleano (sí o no)', aka:['booleano','booleanos','boolean','true','false','verdadero','falso'], def:'Un valor con solo dos opciones: true (verdadero) o false (falso). Sirve para tomar decisiones.', ex:'let llueve = true;'},
 {id:'operador', term:'Operador', aka:['operadores'], def:'Un símbolo que hace algo con valores: sumar, restar, comparar…', ex:'+  -  *  /  ===  >'},
 {id:'concatenar', term:'Concatenar (pegar textos)', aka:['concatenación','concatena','pegar'], def:'Unir dos textos en uno. Se hace con el signo +.', ex:'"Ho" + "la" da "Hola"'},
 {id:'comparacion', term:'Comparación', aka:['comparar','comparo'], def:'Preguntar si dos cosas son iguales, mayores o menores. El resultado es true o false.', ex:'5 > 3 es true'},
 {id:'igualdad', term:'=== (igual de verdad)', aka:['===','igualdad estricta'], def:'Pregunta «¿son iguales?». No lo confundas con = que guarda un valor.', ex:'edad === 10'},
 {id:'condicion', term:'Condición', aka:['condiciones','condicional'], def:'Una pregunta de sí o no que el programa se hace antes de decidir qué camino seguir.', ex:'edad >= 18'},
 {id:'if', term:'if (si)', aka:['si','if/else'], def:'Significa «si». Haz esto solo si la condición es verdadera.', ex:'if (llueve) { … }'},
 {id:'else', term:'else (si no)', aka:['si no','sino'], def:'El camino alternativo de un if: lo que se hace cuando la condición es falsa.', ex:'if (sol) { … } else { … }'},
 {id:'bucle', term:'Bucle', aka:['bucles','ciclo','loop','repetir','repetición'], def:'Una forma de repetir instrucciones sin copiarlas muchas veces.', ex:'for (let i = 0; i < 3; i++) { … }'},
 {id:'for', term:'for', aka:['bucle for'], def:'Un bucle que cuenta: tiene un inicio, una condición para seguir y un paso en cada vuelta.', ex:'for (let i = 1; i <= 3; i++)'},
 {id:'while', term:'while (mientras)', aka:['bucle while'], def:'Un bucle que repite mientras una condición sea verdadera.', ex:'while (hambre) { comer(); }'},
 {id:'iteracion', term:'Vuelta (iteración)', aka:['iteración','iteraciones','vuelta','vueltas'], def:'Cada vez que un bucle repite sus instrucciones.', ex:'Un bucle de 3 vueltas'},
 {id:'bucleinfinito', term:'Bucle infinito', aka:['infinito'], def:'Un bucle que nunca termina porque su condición siempre es verdadera. Hay que evitarlo.', ex:'while (true) { }'},
 {id:'funcion', term:'Función', aka:['funciones'], def:'Una receta con nombre: guardas unos pasos y los usas cuando quieras, las veces que quieras.', ex:'function saludar() { … }'},
 {id:'llamar', term:'Llamar a una función', aka:['llamada','llamar','llamo','invocar'], def:'Usar una función ya creada, escribiendo su nombre con paréntesis.', ex:'saludar();'},
 {id:'parametro', term:'Parámetro', aka:['parámetros','argumento','argumentos'], def:'Un dato que una función recibe para trabajar, como un ingrediente de la receta.', ex:'function doble(n) { … }'},
 {id:'retorno', term:'Retorno (return)', aka:['return','devolver','devuelve','retornar'], def:'El resultado que una función entrega cuando termina.', ex:'return n * 2;'},
 {id:'lista', term:'Lista (array)', aka:['array','arrays','listas','arreglo'], def:'Una fila de valores guardados juntos y en orden, entre corchetes.', ex:'["rojo", "azul", "verde"]'},
 {id:'indice', term:'Índice', aka:['índice','posición','indices','índices'], def:'El número de posición de algo en una lista. Se empieza a contar desde 0.', ex:'colores[0] es "rojo"'},
 {id:'objeto', term:'Objeto', aka:['objetos'], def:'Un grupo de datos con nombre, como una ficha: cada dato tiene una etiqueta.', ex:'{ nombre: "Ana", edad: 12 }'},
 {id:'propiedad', term:'Propiedad', aka:['propiedades'], def:'Un dato dentro de un objeto, con su nombre.', ex:'ana.edad'},
 {id:'metodo', term:'Método', aka:['métodos'], def:'Una función que pertenece a un objeto o a un valor. Se usa con un punto.', ex:'"hola".toUpperCase()'},
 {id:'clase', term:'Clase', aka:['clases'], def:'El plano para fabricar objetos parecidos, como el molde de unas galletas.', ex:'class Perro { … }'},
 {id:'error', term:'Error', aka:['errores','mensaje de error'], def:'Un aviso del ordenador de que algo no se pudo hacer. Es normal y te dice qué mirar.', ex:'nombre is not defined'},
 {id:'bug', term:'Bug', aka:['bugs'], def:'Un fallo escondido en un programa que hace que no funcione como debería.', ex:'Un + que debía ser un -'},
 {id:'depurar', term:'Depurar', aka:['depuración','depuro','debug'], def:'Buscar y arreglar los bugs de un programa, como un detective.', ex:'Leer línea a línea buscando el fallo'},
 {id:'definir', term:'Definir', aka:['definida','definido','declarar','declaro'], def:'Crear algo (una variable o una función) para poder usarlo después.', ex:'let color = "rojo";'},
 {id:'ambito', term:'Ámbito (scope)', aka:['scope','local','ámbito'], def:'La zona donde una variable existe. Una variable creada dentro de una función no se ve fuera.', ex:'Dentro de { } de una función'},
 {id:'resto', term:'Resto (módulo %)', aka:['módulo','modulo','%'], def:'Lo que sobra al dividir. Sirve, por ejemplo, para saber si un número es par.', ex:'7 % 3 es 1'},
 {id:'incremento', term:'Incremento (++)', aka:['++','incrementar','sumar uno'], def:'Sumarle 1 a una variable. Se escribe i++.', ex:'i++'},
 {id:'null', term:'undefined / null', aka:['undefined','nulo','vacío'], def:'Significan «no hay valor todavía» o «está vacío». Ocurren, por ejemplo, si una función no devuelve nada.', ex:'let x;  // x es undefined'},
 {id:'html', term:'HTML', aka:[], def:'El lenguaje que da estructura a las páginas web: títulos, párrafos, imágenes…', ex:'<h1>Hola</h1>'},
 {id:'etiqueta', term:'Etiqueta (tag)', aka:['etiquetas','tag','tags'], def:'Una marca de HTML entre < >. Casi siempre se abre y se cierra.', ex:'<p>Texto</p>'},
 {id:'atributo', term:'Atributo', aka:['atributos'], def:'Un dato extra dentro de una etiqueta HTML.', ex:'<img src="gato.png">'},
 {id:'css', term:'CSS', aka:[], def:'El lenguaje que da estilo a una página: colores, tamaños y posiciones.', ex:'p { color: blue; }'},
 {id:'selector', term:'Selector', aka:['selectores'], def:'En CSS, la parte que dice a qué elementos se aplica el estilo.', ex:'h1 { color: red; }  ← h1 es el selector'},
 {id:'dom', term:'DOM', aka:[], def:'La página web convertida en un árbol de piezas que JavaScript puede leer y cambiar.', ex:'document.querySelector("h1")'},
 {id:'navegador', term:'Navegador', aka:['browser'], def:'El programa con el que ves páginas web: Chrome, Firefox, Safari…', ex:'Chrome'},
 {id:'evento', term:'Evento', aka:['eventos'], def:'Algo que pasa en una página: un clic, una tecla, un toque…', ex:'click'},
 {id:'api', term:'API', aka:['apis'], def:'Una puerta para que un programa le pida datos o cosas a otro programa.', ex:'Pedir el tiempo de hoy a un servicio'},
 {id:'json', term:'JSON', aka:[], def:'Una forma de escribir datos como texto para que los programas se los pasen. Se parece a un objeto.', ex:'{"nombre":"Ana"}'},
 {id:'sql', term:'SQL', aka:[], def:'El lenguaje para hacerle preguntas a una base de datos.', ex:'SELECT nombre FROM alumnos;'},
 {id:'basededatos', term:'Base de datos', aka:['bd','tabla'], def:'Un lugar organizado donde se guardan muchos datos, como una hoja de cálculo gigante.', ex:'Una tabla de alumnos'},
 {id:'python', term:'Python', aka:[], def:'Un lenguaje de programación conocido por ser fácil de leer.', ex:'print("Hola")'},
 {id:'javascript', term:'JavaScript', aka:['js'], def:'El lenguaje de las páginas web. Es el que usas en la mayoría de CodeQuest.', ex:'console.log("Hola");'},
 {id:'test', term:'Prueba (test)', aka:['pruebas','tests'], def:'Una comprobación automática: el ordenador mira si tu código da el resultado esperado.', ex:'doble(2) debe dar 4'},
 {id:'pista', term:'Pista', aka:['pistas'], def:'Una ayuda para cuando te atascas. Pedirla no es trampa: es aprender.', ex:'El botón 💡 Pista'},
 {id:'parsons', term:'Ordenar líneas', aka:['parsons'], def:'Un reto donde el código viene desordenado y tú lo pones en el orden correcto.', ex:'Arrastrar líneas hasta que tengan sentido'},
 {id:'xp', term:'XP (puntos de experiencia)', aka:['experiencia','puntos'], def:'Puntos que ganas por aprender. Solo sirven para celebrar tu avance: nunca se pierden.', ex:'+25 XP por acertar'},
 {id:'racha', term:'Racha', aka:['rachas'], def:'Los días seguidos que has practicado. Si faltas un día, no pasa nada: se puede retomar.', ex:'🔥 3 días'},
 {id:'cqr', term:'CQR', aka:[], def:'La medida de CodeQuest de cuánto sabes programar, de 1 a 1000. Sube con la práctica real.', ex:'CQR 120'}
];

const _glossNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const GLOSS_INDEX = (function(){
  const m = {};
  GLOSSARY.forEach(g=>{
    [g.id, g.term].concat(g.aka||[]).forEach(k=>{ const n=_glossNorm(k); if(n && !m[n]) m[n]=g; });
  });
  return m;
})();
function glossFind(term){ return GLOSS_INDEX[_glossNorm(term)] || null; }
/* Chip «¿Qué significa?» lista para insertar en HTML (el texto se escapa). */
function glossLink(term, label){
  const g = glossFind(term);
  const txt = label!=null ? label : (g ? g.term : term);
  if(!g) return esc(txt);
  return '<button type="button" class="gloss" data-gloss="'+esc(g.id)+'" aria-label="'+esc(txt)+': ¿qué significa?">'+esc(txt)+'</button>';
}
/* Convierte marcadores [[término]] / [[término|texto]] dentro de los nodos de texto de root.
   No toca código (pre, code, textarea, editor) ni las chips ya creadas. */
const GLOSS_MARK = /\[\[[^\]|]+(?:\|[^\]]+)?\]\]/;
function glossify(root){
  if(!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n=>{
    if(!GLOSS_MARK.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;   // solo marcadores válidos: nunca reescribe texto sin cambios (evitaría bucles del observador)
    const p = n.parentElement;
    if(!p || p.closest('pre,code,textarea,.ed,.gloss,script,style')) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  const nodes = []; while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n=>{
    const parts = n.nodeValue.split(/(\[\[[^\]]+\]\])/);
    const frag = document.createDocumentFragment();
    parts.forEach(p=>{
      const m = /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/.exec(p);
      if(!m){ if(p) frag.appendChild(document.createTextNode(p)); return; }
      const g = glossFind(m[1]);
      const label = m[2] || m[1];
      if(!g){ frag.appendChild(document.createTextNode(label)); return; }
      const b = document.createElement('button');
      b.type='button'; b.className='gloss'; b.dataset.gloss=g.id;
      b.setAttribute('aria-label', label+': ¿qué significa?');
      b.textContent = label;
      frag.appendChild(b);
    });
    n.parentNode.replaceChild(frag, n);
  });
}
/* Solo en textos explicativos (nunca en código: un [[0]] de un array no es un marcador). */
const GLOSS_SAFE = '.beat-intro,.ex-note,.why,.fb,.q-detail,.code-hint,.todo-line,.q-text,.hint-line,.coach';
function glossifyIn(root){
  if(!root) return;
  if(root.matches && root.matches(GLOSS_SAFE)) glossify(root);
  root.querySelectorAll(GLOSS_SAFE).forEach(glossify);
}
/* Quita los marcadores de un texto (para usos sin HTML). */
function glossStrip(s){ return String(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_,a,b)=>b||a); }

/* ---------- Hoja del diccionario (su propio overlay: no pisa el reto en curso) ---------- */
function glossEntryHTML(g, open){
  return '<article class="gl-item" data-gl="'+esc(g.id)+'"'+(open?' data-open="1"':'')+'>'+
    '<h4>'+esc(g.term)+'</h4><p>'+esc(g.def)+'</p>'+
    '<p class="gl-ex"><span>Ejemplo:</span> <code>'+esc(g.ex)+'</code></p></article>';
}
function closeGloss(){
  const d = document.getElementById('glossOverlay');
  if(!d) return;
  d.remove();
  const f = window.__glossFocus; window.__glossFocus = null;
  if(f && f.focus && document.contains(f)){ try{ f.focus(); }catch(e){} }
}
/* focusId: muestra primero ese término (desde una chip); sin él, el diccionario completo. */
function openGlossary(focusId){
  closeGloss();
  window.__glossFocus = document.activeElement;
  const d = document.createElement('div');
  d.id = 'glossOverlay'; d.className = 'overlay on gloss-overlay'; d.style.zIndex = '220'; d.dataset.ay = 'gloss';
  const one = focusId ? GLOSSARY.filter(g=>g.id===focusId)[0] : null;
  d.innerHTML = '<div class="sheet gloss-sheet" role="dialog" aria-modal="true" aria-labelledby="glTitle">'+
    '<div class="gl-head"><h3 id="glTitle">📖 '+(one?'¿Qué significa?':'Diccionario')+'</h3>'+
    '<button type="button" class="btn btn-ghost btn-sm" id="glClose" aria-label="Cerrar el diccionario">✕</button></div>'+
    (one ? '<div id="glOne">'+glossEntryHTML(one,true)+'<button type="button" class="btn btn-sm" id="glAll">📖 Ver todo el diccionario</button></div>' : '')+
    '<div id="glFull"'+(one?' hidden':'')+'>'+
      '<p class="tiny dim">Palabras de programación explicadas con calma. Escribe para buscar.</p>'+
      '<label class="sr-only" for="glSearch">Buscar una palabra</label>'+
      '<input type="text" id="glSearch" class="gl-search" role="searchbox" enterkeyhint="search" placeholder="Buscar: variable, bucle, error…" autocomplete="off" autocapitalize="off" spellcheck="false" data-autofocus>'+
      '<p class="tiny dim" id="glCount" role="status" aria-live="polite"></p>'+
      '<div id="glList" class="gl-list"></div>'+
    '</div></div>';
  document.body.appendChild(d);
  const list = d.querySelector('#glList'), inp = d.querySelector('#glSearch'), cnt = d.querySelector('#glCount');
  const paint = ()=>{
    const q = _glossNorm(inp.value);
    const hits = GLOSSARY.filter(g=>!q || _glossNorm(g.term).indexOf(q)>=0 || (g.aka||[]).some(a=>_glossNorm(a).indexOf(q)>=0) || _glossNorm(g.def).indexOf(q)>=0)
      .sort((a,b)=>{
        const ta = q && (_glossNorm(a.term).indexOf(q)>=0 || (a.aka||[]).some(x=>_glossNorm(x).indexOf(q)>=0)) ? 0 : 1;
        const tb = q && (_glossNorm(b.term).indexOf(q)>=0 || (b.aka||[]).some(x=>_glossNorm(x).indexOf(q)>=0)) ? 0 : 1;
        return ta-tb || _glossNorm(a.term).localeCompare(_glossNorm(b.term),'es');   // primero las palabras que coinciden por nombre
      });
    list.innerHTML = hits.length ? hits.map(g=>glossEntryHTML(g)).join('') : '<p class="dim">No encuentro esa palabra. Prueba con otra más corta.</p>';
    cnt.textContent = hits.length===GLOSSARY.length ? GLOSSARY.length+' palabras' : hits.length+(hits.length===1?' palabra encontrada':' palabras encontradas');
  };
  inp.addEventListener('input', paint); paint();
  d.querySelector('#glClose').onclick = closeGloss;
  d.addEventListener('click', e=>{ if(e.target===d) closeGloss(); });
  const all = d.querySelector('#glAll');
  if(all) all.onclick = ()=>{ d.querySelector('#glOne').hidden = true; d.querySelector('#glFull').hidden = false; d.querySelector('#glTitle').textContent='📖 Diccionario'; inp.focus(); };
  d.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); closeGloss(); return; }
    if(e.key==='Tab'){
      const f = Array.from(d.querySelectorAll('button,input')).filter(x=>x.offsetParent!==null && !x.disabled);
      if(!f.length) return;
      const first=f[0], last=f[f.length-1];
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });
  setTimeout(()=>{ try{ (one ? d.querySelector('#glAll') : inp).focus(); }catch(e){} }, 30);
}
document.addEventListener('click', e=>{
  const c = e.target.closest && e.target.closest('.gloss');
  if(c){ e.preventDefault(); sfx('click'); openGlossary(c.dataset.gloss); }
  const o = e.target.closest && e.target.closest('[data-open-glossary]');
  if(o){ sfx('click'); openGlossary(); }
});
