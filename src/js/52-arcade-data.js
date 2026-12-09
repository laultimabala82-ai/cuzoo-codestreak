/* Arcade (datos + lógica pura): reservorio de comandos para Comando Rush, batallas de bots y obstáculos de Bit Runner.
   Todo lo que decide un resultado (stepBattle, normalizadores) es puro y sin DOM: así lo prueba el validador en Node
   y así lo reproduce el hilo principal sin fiarse del worker. */

/* ---------- Comando Rush: [lenguaje, concepto CQR, dificultad 1-3, código, qué hace, sufijo para validar JS] ---------- */
const ARC_RAW = [
 /* JavaScript · 1 */
 ['js','core.variables',1,'let edad = 12;','Crea una caja llamada edad y guarda dentro el número 12.'],
 ['js','core.variables',1,'const PI = 3.14;','const crea una caja que no se puede cambiar después.'],
 ['js','core.strings',1,'let nombre = "Ana";','Guarda un texto (entre comillas) en la variable nombre.'],
 ['js','core.entrada-salida',1,'console.log("hola")','Muestra la palabra hola en la consola.'],
 ['js','core.entrada-salida',1,'console.log(edad);','Muestra en la consola lo que vale edad.'],
 ['js','core.operadores',1,'let suma = 2 + 3;','Calcula 2 + 3 y guarda el 5 en suma.'],
 ['js','core.booleanos',1,'let activo = true;','Un booleano solo puede ser true (verdadero) o false (falso).'],
 ['js','core.tipos',1,'let vacio = null;','null significa "aquí no hay nada, a propósito".'],
 ['js','core.entrada-salida',1,'alert("Hola");','Abre una ventanita con el mensaje Hola.'],
 ['js','core.operadores',1,'let x = 5 * 4;','El asterisco multiplica: x vale 20.'],
 ['js','core.operadores',1,'x = x + 1;','Suma 1 al valor de x y lo guarda otra vez en x.'],
 ['js','core.operadores',1,'x++;','Sube x en 1. Es la forma corta de x = x + 1.'],
 ['js','core.arrays',1,'let letras = ["a", "b"];','Los corchetes crean una lista con dos textos.'],
 ['js','core.tipos',1,'let n = Number("7");','Convierte el texto "7" en el número 7.'],
 ['js','core.tipos',1,'typeof nombre','Dice de qué tipo es el valor (string, number...).'],
 ['js','core.operadores',1,'Math.max(3, 9)','Devuelve el mayor de los números: 9.'],
 ['js','core.operadores',1,'Math.random()','Devuelve un número al azar entre 0 y 1.'],
 ['js','core.strings',1,'"hola".toUpperCase()','Pasa el texto a MAYÚSCULAS: HOLA.'],
 ['js','core.strings',1,'let t = "Hi".length;','length cuenta cuántas letras tiene el texto.'],
 ['js','core.variables',1,'let puntos = 0;','Empieza la variable puntos en cero.'],
 ['js','core.variables',1,'var vidas = 3;','var es la forma antigua de crear una variable.'],
 ['js','core.operadores',1,'let resto = 7 % 2;','El % da el resto de dividir: 7 entre 2 sobra 1.'],
 ['js','core.booleanos',1,'let es = !activo;','El ! da la vuelta a un booleano: true pasa a false.'],
 /* JavaScript · 2 */
 ['js','core.bucles',2,'for (let i=0;i<3;i++)','Un bucle for repite 3 veces: i vale 0, 1 y 2.','{}'],
 ['js','core.condicionales',2,'if (edad >= 18)','El código de debajo solo se ejecuta si edad es 18 o más.','{}'],
 ['js','core.bucles',2,'while (vidas > 0)','Repite mientras te queden vidas.','{}'],
 ['js','core.funciones',2,'function saludar() {','Empieza la función saludar; el cuerpo va hasta la llave }.','}'],
 ['js','js.arrow',2,'const doble = n => n * 2;','Una función flecha: recibe n y devuelve su doble.'],
 ['js','js.metodos-array',2,'let dobles = lista.map(n => n * 2);','map crea una lista nueva aplicando la función a cada elemento.'],
 ['js','core.arrays',2,'lista.push(4);','push añade el 4 al final de la lista.'],
 ['js','core.arrays',2,'lista.length','Cuántos elementos tiene la lista.'],
 ['js','js.dom-seleccion',2,'document.querySelector("h1")','Busca en la página el primer elemento h1.'],
 ['js','core.operadores',2,'let ok = a === b;','=== compara valor y tipo; ok será true o false.'],
 ['js','core.booleanos',2,'if (x > 5 && y < 3)','&& significa "y a la vez": se deben cumplir las dos cosas.','{}'],
 ['js','core.objetos',2,'const caja = { ancho: 10 };','Un objeto guarda datos con nombre: ancho vale 10.'],
 ['js','core.objetos',2,'caja.ancho = 20;','Cambia la propiedad ancho del objeto caja a 20.'],
 ['js','core.strings',2,'console.log(`Hola ${nombre}`)','Con las comillas invertidas puedes meter variables dentro del texto.'],
 ['js','js.metodos-array',2,'let pares = nums.filter(n => n % 2 === 0);','filter se queda solo con los elementos que cumplen la condición.'],
 ['js','core.funciones',2,'return a + b;','return devuelve el resultado de la función a quien la llamó.'],
 ['js','core.arrays',2,'lista[0]','El primer elemento de la lista: se empieza a contar en 0.'],
 ['js','core.operadores',2,'Math.round(2.5)','Redondea al entero más cercano: 3.'],
 ['js','core.tipos',2,'parseInt("42")','Convierte el texto "42" en el número entero 42.'],
 ['js','js.destructuring',2,'const [a, b] = par;','Saca los dos primeros elementos de par en dos variables.'],
 ['js','js.timers',2,'setTimeout(hola, 1000);','Ejecuta hola una sola vez, dentro de 1000 ms (1 segundo).'],
 ['js','js.eventos',2,'btn.addEventListener("click", saludar);','Cuando hagan clic en btn, se ejecuta saludar.'],
 ['js','js.dom-modificar',2,'elemento.textContent = "Hola";','Cambia el texto que se ve dentro del elemento.'],
 ['js','js.dom-modificar',2,'elemento.classList.add("activo");','Añade la clase activo al elemento (y su estilo CSS).'],
 ['js','js.json',2,'JSON.stringify(obj)','Convierte el objeto en un texto JSON.'],
 ['js','core.bucles',2,'for (const x of lista)','Recorre la lista: x es cada elemento, uno por uno.','{}'],
 ['js','js.spread',2,'let copia = [...lista];','Los tres puntos copian los elementos de lista en una lista nueva.'],
 ['js','core.operadores',2,'let cuadrado = x ** 2;','** es potencia: x elevado a 2.'],
 ['js','core.condicionales',2,'if (nombre === "Ana")','Solo entra si nombre es exactamente "Ana".','{}'],
 ['js','core.bucles',2,'for (let i=0;i<5;i++) {','Empieza un bucle que repite 5 veces lo que haya dentro.','}'],
 /* JavaScript · 3 */
 ['js','js.destructuring',3,'const {nombre, edad} = persona;','Saca las propiedades nombre y edad del objeto persona.'],
 ['js','js.async-await',3,'async function cargar() {','async permite usar await dentro de la función.','}'],
 ['js','js.promesas',3,'fetch(url).then(r => r.json())','Pide datos a una URL y, cuando llegan, los convierte desde JSON.'],
 ['js','js.errores',3,'try {','try prueba código que podría fallar; luego va catch.','} catch(e){}'],
 ['js','js.promesas',3,'promesa.then(r => console.log(r));','then dice qué hacer cuando la promesa se cumple.'],
 ['js','js.metodos-array',3,'lista.reduce((a, b) => a + b, 0)','reduce junta todos los elementos en uno solo (aquí, la suma).'],
 ['js','js.sintaxis',3,'class Perro {','Empieza una clase: una plantilla para crear objetos.','}'],
 ['js','core.objetos',3,'Object.keys(datos)','Devuelve la lista con los nombres de las propiedades.'],
 ['js','js.map-set',3,'new Map()','Crea un Map: un diccionario que acepta cualquier clave.'],
 ['js','js.this',3,'this.nombre = nombre;','Guarda el parámetro en la propiedad nombre del objeto actual.'],
 ['js','js.timers',3,'setInterval(tick, 500);','Ejecuta tick una y otra vez, cada 500 ms.'],
 ['js','js.json',3,'JSON.parse(texto)','Convierte un texto JSON en un objeto de verdad.'],
 ['js','js.sintaxis',3,'let r = a ?? "vacío";','?? usa "vacío" solo si a es null o undefined.'],
 ['js','js.sintaxis',3,'usuario?.nombre','?. evita el error si usuario no existe: devuelve undefined.'],
 ['js','js.metodos-array',3,'arr.sort((a, b) => a - b);','Ordena los números de menor a mayor.'],
 ['js','js.errores',3,'throw new Error("fallo");','Lanza un error a propósito con un mensaje.'],
 ['js','js.sintaxis',3,'localStorage.setItem("clave", "valor");','Guarda un dato en el navegador, aunque cierres la página.'],
 ['js','js.dom-modificar',3,'document.getElementById("app").innerHTML = "";','Busca el elemento con id app y vacía su contenido.'],
 ['js','js.promesas',3,'new Promise(res => setTimeout(res, 100))','Una promesa que se cumple pasados 100 ms.'],
 ['js','js.metodos-array',3,'str.split(",").map(Number)','Corta el texto por comas y convierte cada trozo en número.'],
 ['js','js.closures',3,'const contar = () => ++total;','Una flecha que suma 1 a total (recuerda total: es un closure).'],
 ['js','js.inmutabilidad',3,'const nuevo = {...viejo, edad: 13};','Copia el objeto y cambia solo edad: el original no se toca.'],
 /* HTML */
 ['html','html.etiquetas',1,'<h1>Hola</h1>','h1 es el título más grande de la página.'],
 ['html','html.texto-enlaces',1,'<p>Texto</p>','p es un párrafo de texto.'],
 ['html','html.etiquetas',1,'<br>','Un salto de línea (no necesita etiqueta de cierre).'],
 ['html','html.etiquetas',1,'<hr>','Dibuja una línea horizontal para separar.'],
 ['html','html.imagenes-listas',1,'<img src="gato.png">','Muestra la imagen gato.png.'],
 ['html','html.texto-enlaces',1,'<a href="https://a.es">Ir</a>','Un enlace: al pulsar "Ir" te lleva a esa dirección.'],
 ['html','html.imagenes-listas',1,'<ul>','Empieza una lista con viñetas.'],
 ['html','html.imagenes-listas',1,'<li>Uno</li>','Un elemento de la lista.'],
 ['html','html.formularios',1,'<button>Pulsa</button>','Un botón con el texto Pulsa.'],
 ['html','html.formularios',1,'<input type="text">','Una caja donde escribir texto.'],
 ['html','html.etiquetas',1,'<div class="caja">','div agrupa cosas; class le pone un nombre para dar estilo.'],
 ['html','html.etiquetas',1,'<h2>Título</h2>','Un subtítulo: h2 es más pequeño que h1.'],
 ['html','html.meta-seo',1,'<title>Mi web</title>','El texto que sale en la pestaña del navegador.'],
 ['html','html.texto-enlaces',1,'<strong>Ojo</strong>','Pone el texto en negrita y con más importancia.'],
 ['html','html.imagenes-listas',2,'<img src="a.png" alt="Gato">','alt describe la imagen para quien no puede verla.'],
 ['html','html.formularios',2,'<label for="n">Nombre</label>','Etiqueta de un campo; for la une con el campo de id n.'],
 ['html','html.formularios',2,'<input type="checkbox">','Una casilla que se marca y desmarca.'],
 ['html','html.imagenes-listas',2,'<ol>','Empieza una lista numerada.'],
 ['html','html.tablas',2,'<table>','Empieza una tabla.'],
 ['html','html.tablas',2,'<tr>','Una fila de la tabla.'],
 ['html','html.tablas',2,'<td>1</td>','Una celda de la tabla con el valor 1.'],
 ['html','html.tablas',2,'<th>Nombre</th>','Una celda de cabecera (el título de la columna).'],
 ['html','html.formularios',2,'<form action="/enviar">','Un formulario: al enviarlo, manda los datos a /enviar.'],
 ['html','html.meta-seo',2,'<meta charset="utf-8">','Así se ven bien las tildes y la ñ.'],
 ['html','html.meta-seo',2,'<link rel="stylesheet" href="s.css">','Conecta la página con su hoja de estilos s.css.'],
 ['html','html.etiquetas',2,'<script src="app.js"><\/script>','Carga el código JavaScript de app.js.'],
 ['html','html.semantica',2,'<nav>','La zona de menús y enlaces de navegación.'],
 ['html','html.semantica',2,'<header>','La cabecera de la página o de una sección.'],
 ['html','html.semantica',2,'<footer>','El pie de página.'],
 ['html','html.semantica',2,'<main>','El contenido principal (solo uno por página).'],
 ['html','html.formularios',2,'<textarea></textarea>','Una caja grande para escribir varias líneas.'],
 ['html','html.formularios',2,'<option value="1">Uno</option>','Una opción dentro de un desplegable select.'],
 ['html','html.formularios',3,'<input type="email" required>','Un campo de correo que no se puede dejar vacío.'],
 ['html','html.meta-seo',3,'<meta name="viewport" content="width=device-width">','Hace que la página se ajuste bien al móvil.'],
 ['html','html.formularios',3,'<button type="submit">Enviar</button>','Botón que envía el formulario.'],
 ['html','html.accesibilidad',3,'<a href="#top" aria-label="Subir">','aria-label da un nombre al enlace para lectores de pantalla.'],
 ['html','html.imagenes-listas',3,'<img src="a.jpg" alt="" loading="lazy">','loading lazy carga la imagen solo cuando se acerca.'],
 ['html','html.semantica',3,'<article class="post">','Un bloque con sentido propio, como una entrada de blog.'],
 ['html','html.formularios',3,'<input placeholder="Tu nombre">','Muestra un texto de ayuda gris dentro del campo.'],
 ['html','html.canvas',3,'<canvas id="lienzo"></canvas>','Un lienzo para dibujar con JavaScript.'],
 ['html','html.etiquetas',3,'<html lang="es">','Dice que la página está en español.'],
 /* CSS */
 ['css','css.color-tipografia',1,'color: red;','Pone el color del texto en rojo.'],
 ['css','css.color-tipografia',1,'background: blue;','Pone el fondo de color azul.'],
 ['css','css.color-tipografia',1,'font-size: 16px;','El tamaño de la letra: 16 píxeles.'],
 ['css','css.caja',1,'margin: 0;','Quita el espacio exterior alrededor de la caja.'],
 ['css','css.caja',1,'padding: 8px;','Deja 8 píxeles de espacio dentro de la caja.'],
 ['css','css.color-tipografia',1,'text-align: center;','Centra el texto.'],
 ['css','css.caja',1,'width: 100%;','La caja ocupa todo el ancho disponible.'],
 ['css','css.caja',1,'display: none;','Esconde el elemento por completo.'],
 ['css','css.caja',1,'border: 1px solid black;','Un borde negro, fino y continuo.'],
 ['css','css.color-tipografia',1,'font-weight: bold;','Pone la letra en negrita.'],
 ['css','css.flexbox',2,'display: flex;','Activa Flexbox: los hijos se colocan en fila.'],
 ['css','css.flexbox',2,'justify-content: center;','Centra los hijos en el eje principal.'],
 ['css','css.flexbox',2,'align-items: center;','Centra los hijos en el eje cruzado (el vertical).'],
 ['css','css.caja',2,'border-radius: 8px;','Redondea las esquinas.'],
 ['css','css.caja',2,'box-shadow: 0 2px 4px gray;','Dibuja una sombra suave bajo la caja.'],
 ['css','css.selectores',2,'.caja { color: red; }','Todo lo que tenga class="caja" se pone con texto rojo.'],
 ['css','css.selectores',2,'#titulo { margin: 0; }','El elemento con id titulo no tendrá margen.'],
 ['css','css.pseudoclases',2,'a:hover { color: blue; }','Los enlaces se ponen azules al pasar el ratón por encima.'],
 ['css','css.color-tipografia',2,'p { line-height: 1.5; }','Separa las líneas de los párrafos para leer mejor.'],
 ['css','css.flexbox',2,'gap: 12px;','Deja 12 píxeles de hueco entre los hijos.'],
 ['css','css.posicion',2,'position: absolute;','Coloca el elemento libremente respecto a su contenedor.'],
 ['css','css.flexbox',2,'flex-direction: column;','Los hijos se colocan en columna en vez de en fila.'],
 ['css','css.transiciones',2,'opacity: 0.5;','Pone el elemento semitransparente.'],
 ['css','css.caja',2,'overflow: hidden;','Corta lo que se salga de la caja.'],
 ['css','css.pseudoclases',2,'cursor: pointer;','Muestra la manita del ratón sobre el elemento.'],
 ['css','css.grid',3,'display: grid;','Activa CSS Grid: filas y columnas.'],
 ['css','css.grid',3,'grid-template-columns: 1fr 1fr;','Crea dos columnas del mismo ancho.'],
 ['css','css.responsive',3,'@media (max-width: 600px) { }','Reglas que solo valen en pantallas de hasta 600 px.'],
 ['css','css.transiciones',3,'transition: all 0.3s ease;','Los cambios de estilo tardan 0,3 s en suavizarse.'],
 ['css','css.variables-css',3,'--color: #09f;','Define una variable CSS llamada --color.'],
 ['css','css.variables-css',3,'color: var(--color);','Usa el valor de la variable --color.'],
 ['css','css.animaciones',3,'transform: rotate(45deg);','Gira el elemento 45 grados.'],
 ['css','css.posicion',3,'position: sticky; top: 0;','Se queda pegado arriba al hacer scroll.'],
 ['css','css.caja',3,'box-sizing: border-box;','El ancho incluye el padding y el borde.'],
 ['css','css.selectores',3,'.a > .b { margin: 0; }','Selecciona los .b que son hijos directos de .a.'],
 ['css','css.flexbox',3,'flex: 1 1 auto;','El elemento puede crecer y encogerse según el espacio.'],
 ['css','css.animaciones',3,'animation: giro 2s infinite;','Repite la animación giro cada 2 segundos, sin parar.'],
 ['css','css.posicion',3,'z-index: 10;','Pone el elemento por encima de los que tienen número menor.'],
 ['css','css.caja',3,'min-height: 100vh;','Alto mínimo: toda la altura de la pantalla.'],
 /* Python */
 ['py','py.variables',1,'print("hola")','Muestra hola en pantalla.'],
 ['py','py.variables',1,'nombre = "Ana"','Guarda el texto Ana en la variable nombre.'],
 ['py','py.variables',1,'edad = 12','Guarda el número 12. En Python no hace falta let ni punto y coma.'],
 ['py','py.tipos',1,'x = 3 + 4','Suma 3 + 4 y guarda 7 en x.'],
 ['py','py.variables',1,'print(x)','Muestra lo que vale x.'],
 ['py','py.strings',1,'len("hola")','Cuenta las letras: 4.'],
 ['py','py.tipos',1,'type(5)','Dice de qué tipo es el valor: int.'],
 ['py','py.tipos',1,'numero = int("7")','Convierte el texto "7" en el número entero 7.'],
 ['py','py.strings',1,'nombre.upper()','Pasa el texto a mayúsculas.'],
 ['py','py.listas',1,'lista = [1, 2, 3]','Crea una lista con tres números.'],
 ['py','py.bucles',2,'for i in range(3):','Repite 3 veces; i vale 0, 1 y 2. Los dos puntos son obligatorios.'],
 ['py','py.condicionales',2,'if edad >= 18:','Si edad es 18 o más, se ejecuta lo que va sangrado debajo.'],
 ['py','py.bucles',2,'while vidas > 0:','Repite mientras queden vidas.'],
 ['py','py.funciones',2,'def saludar():','Define la función saludar.'],
 ['py','py.listas',2,'lista.append(4)','Añade el 4 al final de la lista.'],
 ['py','py.strings',2,'print(f"Hola {nombre}")','La f delante deja meter variables dentro del texto con llaves.'],
 ['py','py.funciones',2,'return a + b','Devuelve el resultado de la función.'],
 ['py','py.dicts',2,'d = {"a": 1}','Un diccionario: la clave "a" guarda el valor 1.'],
 ['py','py.dicts',2,'d["a"]','Lee el valor guardado en la clave "a".'],
 ['py','py.variables',2,'nombre = input("Nombre: ")','Pregunta al usuario y guarda lo que escriba.'],
 ['py','py.listas',2,'nums[0]','El primer elemento de la lista.'],
 ['py','py.listas',2,'"a" in lista','Dice si "a" está en la lista: True o False.'],
 ['py','py.modulos',2,'import math','Trae el módulo math con funciones matemáticas.'],
 ['py','py.condicionales',2,'elif x < 0:','Otra condición que se mira si la anterior no se cumplió.'],
 ['py','py.condicionales',2,'else:','Lo que pasa si ninguna condición anterior se cumple.'],
 ['py','py.comprensiones',3,'[n * 2 for n in nums]','Una lista nueva con el doble de cada número.'],
 ['py','py.comprensiones',3,'{k: v for k, v in d.items()}','Un diccionario nuevo a partir de las parejas de d.'],
 ['py','py.clases',3,'class Perro:','Empieza la clase Perro, una plantilla de objetos.'],
 ['py','py.clases',3,'def __init__(self, nombre):','El constructor: se ejecuta al crear un Perro.'],
 ['py','py.clases',3,'self.nombre = nombre','Guarda el nombre dentro del objeto.'],
 ['py','py.archivos',3,'with open("a.txt") as f:','Abre un archivo y lo cierra solo al terminar.'],
 ['py','py.excepciones',3,'try:','Prueba código que podría fallar.'],
 ['py','py.excepciones',3,'except ValueError:','Qué hacer si ocurre un ValueError.'],
 ['py','py.dicts',3,'for k, v in d.items():','Recorre las parejas clave-valor del diccionario.'],
 ['py','py.listas',3,'sorted(nums, reverse=True)','Devuelve los números ordenados de mayor a menor.'],
 ['py','py.excepciones',3,'raise ValueError("mal")','Lanza un error a propósito con un mensaje.'],
 ['py','py.funciones',3,'def f(a, b=2):','b=2 es un valor por defecto: se puede no pasar.'],
 ['py','py.listas',3,'nums = list(map(int, datos))','Convierte cada dato en un número entero.'],
 /* SQL */
 ['sql','data.select',1,'SELECT * FROM usuarios;','Pide todas las columnas de todos los usuarios.'],
 ['sql','data.select',1,'SELECT nombre FROM gatos;','Pide solo la columna nombre de la tabla gatos.'],
 ['sql','data.agregaciones',1,'SELECT COUNT(*) FROM pedidos;','Cuenta cuántas filas hay.'],
 ['sql','data.select',1,'SELECT DISTINCT ciudad FROM u;','Muestra cada ciudad una sola vez, sin repetir.'],
 ['sql','data.where',2,'SELECT * FROM u WHERE edad > 18;','Solo las filas cuya edad sea mayor que 18.'],
 ['sql','data.order-by',2,'SELECT * FROM u ORDER BY nombre;','Ordena el resultado por nombre.'],
 ['sql','data.order-by',2,'SELECT * FROM u LIMIT 5;','Solo las 5 primeras filas.'],
 ['sql','data.insert-update',2,"INSERT INTO u (nombre) VALUES ('Ana');",'Añade una fila nueva con el nombre Ana.'],
 ['sql','data.insert-update',2,'UPDATE u SET edad = 13 WHERE id = 1;','Cambia la edad a 13 solo en la fila con id 1.'],
 ['sql','data.delete',2,'DELETE FROM u WHERE id = 2;','Borra solo la fila con id 2. Sin WHERE se borraría todo.'],
 ['sql','data.ddl',2,'CREATE TABLE u (id INT);','Crea una tabla u con una columna id.'],
 ['sql','data.agregaciones',2,'SELECT AVG(precio) FROM p;','Calcula el precio medio.'],
 ['sql','data.group-by',3,'SELECT ciudad, COUNT(*) FROM u GROUP BY ciudad;','Cuenta cuántos usuarios hay en cada ciudad.'],
 ['sql','data.joins',3,'SELECT * FROM a JOIN b ON a.id = b.a_id;','Une dos tablas emparejando sus filas por id.'],
 ['sql','data.where',3,"SELECT * FROM u WHERE nombre LIKE 'A%';",'Nombres que empiezan por A (% es "lo que sea").'],
 ['sql','data.ddl',3,'CREATE TABLE u (id INT PRIMARY KEY);','id será la clave primaria: única en cada fila.'],
 ['sql','data.order-by',3,'SELECT * FROM u ORDER BY edad DESC LIMIT 3;','Las 3 personas de más edad (DESC = de mayor a menor).'],
 ['sql','data.group-by',3,'SELECT ciudad FROM u GROUP BY ciudad HAVING COUNT(*) > 1;','Ciudades con más de un usuario (HAVING filtra grupos).']
];
const ARC_SNIPPETS = ARC_RAW.map((r, i) => ({id:'s' + i, lang:r[0], concept:r[1], d:r[2], code:r[3], why:r[4], x:r[5] || ''}));
const ARC_LANG = {js:'JS', html:'HTML', css:'CSS', py:'PY', sql:'SQL'};

/* Texto que se compara al teclear: sin espacios a los lados, rachas de espacios = un espacio; mayúsculas importan. */
function arcNormTyped(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function arcSame(typed, code){ return arcNormTyped(typed) === arcNormTyped(code); }

/* ---------- Bit Runner: obstáculos con el comando que hay que teclear ---------- */
/* [tramo 1-4, icono, texto, aceptados extra, qué hace]. Se compara sin espacios ni «;». */
const ARC_OBST_RAW = [
 [1,'🪨','saltar()',[],'Salta por encima del obstáculo.'],
 [1,'🦅','agacharse()',[],'Te agachas para que el pájaro pase por encima.'],
 [1,'🌊','nadar()',[],'Cruzas el agua nadando.'],
 [1,'🧱','trepar()',[],'Trepas por el muro.'],
 [1,'🚧','esquivar()',[],'Te apartas del obstáculo.'],
 [1,'🌵','correr()',[],'Aceleras para pasar de largo.'],
 [1,'🕳️','saltar()',[],'Un agujero: se salta.'],
 [1,'🦘','rebotar()',[],'Rebotas como un muelle.'],
 [2,'🪨','y = y + 1',['y += 1','y++'],'Subes 1 en la altura y: ¡Bit salta un escalón!'],
 [2,'🐢','velocidad = 2',[],'Guardas el valor 2 en velocidad.'],
 [2,'🏔️','altura = 2 * 3',[],'Calculas 2 por 3 y lo guardas en altura.'],
 [2,'🧗','x = x + 2',['x += 2'],'Avanzas 2 casillas en x.'],
 [2,'⭐','puntos = puntos + 10',['puntos += 10'],'Sumas 10 a tus puntos.'],
 [2,'🔋','energia = 5',[],'Cargas la variable energia con 5.'],
 [2,'🎈','salto = 3',[],'Guardas el 3 en salto: más alto.'],
 [2,'🌀','bonus = bonus * 2',['bonus *= 2'],'Duplicas el valor de bonus.'],
 [3,'🌋','if(lava) saltar()',[],'Si hay lava, salta.'],
 [3,'🦅','if(techo) agacharse()',[],'Si hay techo bajo, agáchate.'],
 [3,'🪨','if(roca) saltar()',[],'Si hay una roca, salta.'],
 [3,'🧱','if(muro) trepar()',[],'Si hay un muro, trepa.'],
 [3,'🌊','if(agua) nadar()',[],'Si hay agua, nada.'],
 [3,'💔','if(vida < 3) curar()',[],'Si te queda poca vida, cúrate.'],
 [3,'🕳️','if(hoyo) saltar()',[],'Si hay un hoyo, salta.'],
 [3,'🔥','if(fuego) esquivar()',[],'Si hay fuego, esquívalo.'],
 [4,'🪨','repetir 3 saltar()',[],'Saltas tres veces seguidas.'],
 [4,'🦅','repetir 2 agacharse()',[],'Te agachas dos veces.'],
 [4,'🌵','repetir 4 correr()',[],'Corres cuatro pasos.'],
 [4,'🌋','while(lava) saltar()',[],'Mientras haya lava, sigues saltando.'],
 [4,'🌊','repetir 3 nadar()',[],'Nadas tres brazadas.'],
 [4,'🧱','repetir 2 trepar()',[],'Trepas dos veces.'],
 [4,'🪨','for(i=0;i<2;i++) saltar()',[],'Un bucle for: saltas dos veces.'],
 [4,'⭐','repetir 5 rebotar()',[],'Rebotas cinco veces.']
];
function arcRunnerNorm(s){ return String(s == null ? '' : s).replace(/[\s;]+/g, ''); }
/* Variantes aceptadas: las del dato, con/sin llaves en if/while/for y «repetir N cmd» como for. */
function arcRunnerAccept(o){
  const set = {};
  const add = s => { set[arcRunnerNorm(s)] = 1; };
  add(o.show); (o.accept || []).forEach(add);
  let m = /^if\((.+)\)(\w+\(\))$/.exec(arcRunnerNorm(o.show));
  if(m) add('if(' + m[1] + '){' + m[2] + '}');
  m = /^while\((.+)\)(\w+\(\))$/.exec(arcRunnerNorm(o.show));
  if(m) add('while(' + m[1] + '){' + m[2] + '}');
  m = /^repetir(\d)(\w+\(\))$/.exec(arcRunnerNorm(o.show));
  if(m){ ['for(i=0;i<' + m[1] + ';i++)', 'for(leti=0;i<' + m[1] + ';i++)'].forEach(f => { add(f + m[2]); add(f + '{' + m[2] + '}'); }); }
  return Object.keys(set);
}
const ARC_OBSTACLES = ARC_OBST_RAW.map((r, i) => {
  const o = {id:'o' + i, tier:r[0], icon:r[1], show:r[2], accept:r[3], why:r[4]};
  o.ok = arcRunnerAccept(o);
  return o;
});
function arcRunnerSame(typed, o){ return o.ok.indexOf(arcRunnerNorm(typed)) >= 0; }

/* ---------- Batalla de bots: simulación pura ---------- */
/* Autocontenida (sin referencias externas): se serializa dentro del Worker y la reproduce el hilo principal.
   Acciones: atacar, atacar_N, avanzar, huir, esperar, curar. Primero actúas tú y luego los enemigos. */
function stepBattle(def, st, action){
  const me = {x:st.me.x, hp:st.me.hp, pot:st.me.pot};
  const es = st.es.map(e => ({x:e.x, hp:e.hp, awake:e.awake, cd:e.cd}));
  const ev = [];
  const out = over => ({st:{t:st.t, me:me, es:es, over:over}, ev:ev});
  if(st.over) return out(st.over);
  const L = def.len, R = def.range || 1, atk = def.me.atk, hpMax = def.me.hp;
  const dist = e => Math.abs(e.x - me.x);
  const nearest = () => { let b = -1, bd = 1e9; for(let i = 0; i < es.length; i++) if(es[i].hp > 0){ const d = dist(es[i]); if(d < bd){ bd = d; b = i; } } return b; };
  const free = (x, self) => { if(x < 0 || x >= L || x === me.x) return false; for(let i = 0; i < es.length; i++) if(es[i] !== self && es[i].hp > 0 && es[i].x === x) return false; return true; };
  const hit = i => { if(i >= 0 && i < es.length && es[i].hp > 0 && dist(es[i]) <= R){ es[i].hp = Math.max(0, es[i].hp - atk); ev.push({k:'hit', who:'e' + i, n:atk}); } else ev.push({k:'miss'}); };
  const a = String(action);
  const ni = nearest();
  if(a === 'atacar') hit(ni);
  else if(/^atacar_[0-9]$/.test(a)) hit(+a.slice(7));
  else if(a === 'avanzar'){
    if(ni >= 0){ const nx = me.x + (es[ni].x > me.x ? 1 : -1); let blocked = nx < 0 || nx >= L; for(let i = 0; i < es.length; i++) if(es[i].hp > 0 && es[i].x === nx) blocked = true; if(!blocked){ me.x = nx; ev.push({k:'move'}); } }
  } else if(a === 'huir'){
    if(ni >= 0){ const nx = me.x + (es[ni].x > me.x ? -1 : 1); let blocked = nx < 0 || nx >= L; for(let i = 0; i < es.length; i++) if(es[i].hp > 0 && es[i].x === nx) blocked = true; if(!blocked){ me.x = nx; ev.push({k:'move'}); } }
  } else if(a === 'curar'){
    if(me.pot > 0 && me.hp < hpMax){ me.pot--; const h = Math.min(hpMax, me.hp + 4) - me.hp; me.hp += h; ev.push({k:'heal', n:h}); } else ev.push({k:'miss'});
  }
  let over = null;
  let left = 0; for(let i = 0; i < es.length; i++) if(es[i].hp > 0) left++;
  if(left === 0) over = 'win';
  else {
    for(let i = 0; i < es.length; i++){
      const e = es[i], cfg = def.enemies[i];
      if(e.hp <= 0) continue;
      const d = dist(e), kind = cfg.kind;
      if(!e.awake){ if(d <= 2 || e.hp < cfg.hp) e.awake = true; else continue; }
      const strike = () => { me.hp = Math.max(0, me.hp - cfg.atk); ev.push({k:'hurt', who:'e' + i, n:cfg.atk}); };
      const chase = () => { const nx = e.x + (me.x > e.x ? 1 : -1); if(free(nx, e)){ e.x = nx; ev.push({k:'emove', who:'e' + i}); } };
      if(kind === 'guard'){ if(d <= 1) strike(); }
      else if(kind === 'archer'){ if(d <= 3) strike(); }
      else if(kind === 'slow'){ if(d > 1) chase(); else if(e.cd <= 0){ strike(); e.cd = 1; } else e.cd--; }
      else { if(d > 1) chase(); else strike(); }   // chaser, sleeper (despierto)
    }
    if(me.hp <= 0) over = 'lose';
  }
  const t = st.t + 1;
  if(!over && t >= def.maxTicks) over = 'time';
  return {st:{t:t, me:me, es:es, over:over}, ev:ev};
}
function battleStart(def){
  return {t:0, me:{x:def.me.x, hp:def.me.hp, pot:def.potions | 0}, es:def.enemies.map(e => ({x:e.x, hp:e.hp, awake:e.kind !== 'sleeper', cd:0})), over:null};
}
const BATTLE_ACTION_RE = /^(atacar|atacar_[0-9]|avanzar|huir|esperar|curar)$/;
/* Reproduce una lista de acciones con stepBattle (la única fuente de verdad del resultado). */
function battleReplay(def, acts){
  let st = battleStart(def);
  const states = [st], evs = [[]], used = [];
  const lim = Math.min(acts.length, def.maxTicks);
  for(let i = 0; i < lim && !st.over; i++){
    const a = BATTLE_ACTION_RE.test(String(acts[i])) ? String(acts[i]) : 'esperar';
    const r = stepBattle(def, st, a); st = r.st; states.push(st); evs.push(r.ev); used.push(a);
  }
  while(!st.over){ const r = stepBattle(def, st, 'esperar'); st = r.st; states.push(st); evs.push(r.ev); used.push('esperar'); }
  return {states:states, evs:evs, acts:used, over:st.over, win:st.over === 'win', ticks:st.t, hpLeft:st.me.hp};
}
function battleStars(def, rp){
  if(!rp.win) return 0;
  let s = 1;
  if(rp.hpLeft * 2 >= def.me.hp) s = 2;
  if(s === 2 && rp.ticks <= def.par) s = 3;
  return s;
}
/* Prelude de confianza del Worker: acciones en una clausura, un único canal de salida (getter de nombre aleatorio). */
function battlePrelude(def, getter, brain){
  return '(function(){' +
    'var stepBattle=' + stepBattle.toString() + ';' +
    'var startBattle=' + battleStart.toString() + ';' +
    'var def=' + JSON.stringify(def) + ';var FIN={};' +
    'var st=startBattle(def),acts=[],tickDone=false,script=def.mode==="script",err=null;' +
    'function doAct(a){var r=stepBattle(def,st,a);st=r.st;acts[acts.length]=a;}' +
    'function act(a){if(script){if(st.over)throw FIN;doAct(a);}else{if(tickDone)return;tickDone=true;doAct(a);}}' +
    'function near(){var b=-1,bd=1e9;for(var i=0;i<st.es.length;i++)if(st.es[i].hp>0){var d=Math.abs(st.es[i].x-st.me.x);if(d<bd){bd=d;b=i;}}return b;}' +
    'function dist(){var i=near();return i<0?99:Math.abs(st.es[i].x-st.me.x);}' +
    'var fns={atacar:function(i){act(typeof i==="number"&&i>=0&&i<=9&&i%1===0?"atacar_"+i:"atacar")},moverHacia:function(){act("avanzar")},huir:function(){act("huir")},esperar:function(){act("esperar")},curar:function(){act("curar")},' +
      'enemigoCerca:function(){return dist()<=(def.range||1)},distancia:function(){return dist()},vida:function(){return st.me.hp},' +
      'vidaEnemigo:function(){var i=near();return i<0?0:st.es[i].hp},pociones:function(){return st.me.pot},' +
      'quedanEnemigos:function(){return near()>=0},' +
      'enemigos:function(){var r=[];for(var i=0;i<st.es.length;i++)r[i]={dist:Math.abs(st.es[i].x-st.me.x),vida:st.es[i].hp,tipo:def.enemies[i].kind};return r}};' +
    'var defProp=Object.defineProperty;' +
    'Object.keys(fns).forEach(function(k){defProp(self,k,{value:fns[k],writable:false,configurable:false,enumerable:false})});' +
    'function run(){acts.length=0;st=startBattle(def);err=null;' +
      'if(script){try{self[' + JSON.stringify(brain) + ']()}catch(e){if(e!==FIN)err=String((e&&e.message)||e).slice(0,200)}}' +
      'else{for(var k=0;k<def.maxTicks&&!st.over;k++){tickDone=false;try{self[' + JSON.stringify(brain) + ']()}catch(e){if(e!==FIN){err=String((e&&e.message)||e).slice(0,200);break}}if(!tickDone)doAct("esperar");}}' +
      'var r=[];for(var i=0;i<acts.length&&i<def.maxTicks;i++)r[i]=acts[i];return {acts:r,err:err};}' +
    'defProp(self,' + JSON.stringify(getter) + ',{value:run,writable:false,configurable:false,enumerable:false});' +
  '})();';
}
/* El código del jugador va dentro de una función (un cuerpo de función válido no puede cerrarla antes de tiempo). */
function battleWrap(code, brain){ return 'var ' + brain + '=function(){\n' + String(code) + '\n};'; }
const ARC_API = ['atacar(i)', 'moverHacia()', 'huir()', 'esperar()', 'curar()', 'enemigoCerca()', 'distancia()', 'vida()', 'vidaEnemigo()', 'pociones()', 'quedanEnemigos()', 'enemigos()'];

const BAT = (o) => Object.assign({len:10, range:1, potions:0, maxTicks:40, me:{x:0, hp:10, atk:2}}, o);
const ARC_BATTLES = [
 BAT({id:'b01', title:'Primer duelo', mode:'tick', skill:'Llamar a una orden', par:3,
  story:'Un guardia vigila delante de ti. Tu código se ejecuta en cada turno: una orden por turno.',
  enemies:[{x:1, hp:6, atk:1, kind:'guard', name:'Guardia'}],
  hints:['La orden para golpear es atacar();','Escribe atacar(); y pulsa Luchar. Se repite solo en cada turno.','Solución: atacar();'],
  starter:'// Se ejecuta en cada turno\n', solutionCode:'atacar();',
  learn:'Una orden es una llamada: el nombre y los paréntesis, atacar().'}),
 BAT({id:'b02', title:'Se acerca el enemigo', mode:'tick', skill:'if / else', par:6,
  story:'Un perseguidor viene hacia ti desde lejos. Solo puedes golpear si está pegado a ti.',
  enemies:[{x:6, hp:6, atk:1, kind:'chaser', name:'Perseguidor'}],
  hints:['enemigoCerca() dice si el enemigo está a tu alcance (true o false).','if (enemigoCerca()) { atacar(); } else { moverHacia(); }','Si está cerca atacas; si no, te acercas con moverHacia().'],
  starter:'// Se ejecuta en cada turno\nif (/* ¿está cerca? */) {\n  \n} else {\n  \n}\n',
  solutionCode:'if (enemigoCerca()) { atacar(); } else { moverHacia(); }',
  learn:'if/else decide qué hacer según lo que ves: si se cumple, una cosa; si no, otra.'}),
 BAT({id:'b03', title:'Cura a tiempo', mode:'tick', skill:'else if', par:10, potions:2,
  story:'Este perseguidor pega fuerte. Tienes 2 pociones: si tu vida baja mucho, cúrate.',
  me:{x:0, hp:8, atk:2},
  enemies:[{x:5, hp:10, atk:2, kind:'chaser', name:'Bruto'}],
  hints:['vida() te dice cuánta vida tienes y pociones() cuántas te quedan.','Primero mira si vida() < 5 y hay pociones: curar(). Si no, ataca o acércate.','if (vida() < 5 && pociones() > 0) { curar(); } else if (enemigoCerca()) { atacar(); } else { moverHacia(); }'],
  starter:'// Se ejecuta en cada turno\nif (vida() < 5 && pociones() > 0) {\n  curar();\n} else if (/* ¿cerca? */) {\n  \n} else {\n  \n}\n',
  solutionCode:'if (vida() < 5 && pociones() > 0) { curar(); } else if (enemigoCerca()) { atacar(); } else { moverHacia(); }',
  learn:'else if encadena varias condiciones: se prueban en orden y se hace la primera que se cumple.'}),
 BAT({id:'b04', title:'El arquero', mode:'tick', skill:'Comparar números', par:10,
  story:'Un arquero dispara si estás a 3 casillas o menos. Acércate rápido y golpéale.',
  enemies:[{x:6, hp:6, atk:1, kind:'archer', name:'Arquero'}],
  hints:['distancia() devuelve cuántas casillas hay hasta el enemigo.','Si distancia() > 1 todavía no llegas: moverHacia(). Si no, atacar().','if (distancia() > 1) { moverHacia(); } else { atacar(); }'],
  starter:'// Se ejecuta en cada turno\nif (distancia() > 1) {\n  \n} else {\n  \n}\n',
  solutionCode:'if (distancia() > 1) { moverHacia(); } else { atacar(); }',
  learn:'Los operadores > < >= <= === comparan números y dan true o false.'}),
 BAT({id:'b05', title:'Ahora con bucle', mode:'script', skill:'while', par:9,
  story:'Desde ahora tu código corre UNA sola vez, así que necesitas un bucle: cada orden es un turno.',
  enemies:[{x:6, hp:8, atk:1, kind:'chaser', name:'Perseguidor'}],
  hints:['while (condición) { ... } repite mientras la condición sea true.','quedanEnemigos() es true mientras quede algún enemigo vivo.','while (quedanEnemigos()) { if (enemigoCerca()) { atacar(); } else { moverHacia(); } }'],
  starter:'// Corre una sola vez: usa un bucle\nwhile (/* quedan enemigos */) {\n  \n}\n',
  solutionCode:'while (quedanEnemigos()) { if (enemigoCerca()) { atacar(); } else { moverHacia(); } }',
  learn:'while repite el bloque mientras su condición siga siendo true.'}),
 BAT({id:'b06', title:'Bucle con pociones', mode:'script', skill:'while + if', par:13, potions:2,
  story:'Un duro enemigo, un bucle y dos pociones. Que tu vida no llegue a cero.',
  me:{x:0, hp:10, atk:2},
  enemies:[{x:5, hp:14, atk:2, kind:'chaser', name:'Gorila'}],
  hints:['Dentro del while, lo primero es cuidar la vida.','Si vida() < 5 y pociones() > 0, curar(). Si no, ataca o acércate.','while (quedanEnemigos()) { if (vida() < 5 && pociones() > 0) curar(); else if (enemigoCerca()) atacar(); else moverHacia(); }'],
  starter:'while (quedanEnemigos()) {\n  if (vida() < 5 && pociones() > 0) {\n    curar();\n  } else if (/* cerca */) {\n    \n  } else {\n    \n  }\n}\n',
  solutionCode:'while (quedanEnemigos()) { if (vida() < 5 && pociones() > 0) curar(); else if (enemigoCerca()) atacar(); else moverHacia(); }',
  learn:'Dentro de un bucle puedes poner if/else: el bucle repite y el if decide.'}),
 BAT({id:'b07', title:'Tu propia función', mode:'script', skill:'Funciones', par:12, potions:2,
  story:'Crea una función cuidarme() que se cure cuando haga falta, y úsala en tu bucle.',
  me:{x:0, hp:10, atk:2},
  enemies:[{x:4, hp:12, atk:2, kind:'chaser', name:'Oso'}],
  hints:['function cuidarme() { ... } agrupa órdenes con un nombre.','cuidarme() devuelve true si se curó. Luego: if (!cuidarme()) { ... }','function cuidarme() { if (vida() < 5 && pociones() > 0) { curar(); return true; } return false; }'],
  starter:'function cuidarme() {\n  // devuelve true si se curó\n  \n  return false;\n}\n\nwhile (quedanEnemigos()) {\n  if (!cuidarme()) {\n    \n  }\n}\n',
  solutionCode:'function cuidarme() { if (vida() < 5 && pociones() > 0) { curar(); return true; } return false; }\nwhile (quedanEnemigos()) { if (!cuidarme()) { if (enemigoCerca()) atacar(); else moverHacia(); } }',
  learn:'Una función con nombre guarda un trozo de código para usarlo cuando quieras.'}),
 BAT({id:'b08', title:'Combo de golpes', mode:'script', skill:'Función con parámetro', par:9,
  story:'Escribe golpear(n): da n golpes seguidos. El guardia está a 3 casillas: acércate primero.',
  enemies:[{x:3, hp:10, atk:1, kind:'guard', name:'Guardia grande'}],
  hints:['Un parámetro es un dato que recibe la función: function golpear(n) { ... }','Dentro usa for (let i = 0; i < n; i++) { atacar(); }','function golpear(n) { for (let i = 0; i < n; i++) { atacar(); } } moverHacia(); moverHacia(); golpear(5);'],
  starter:'function golpear(n) {\n  // repite atacar() n veces\n  \n}\n\nmoverHacia();\nmoverHacia();\ngolpear(5);\n',
  solutionCode:'function golpear(n) { for (let i = 0; i < n; i++) { atacar(); } }\nmoverHacia();\nmoverHacia();\ngolpear(5);',
  learn:'Los parámetros hacen la función flexible: golpear(5) y golpear(2) usan el mismo código.'}),
 BAT({id:'b09', title:'Dos objetivos', mode:'script', skill:'Arrays y objetivos', par:7, range:2,
  story:'Tu lanza alcanza 2 casillas. Un escudero (aguanta) y un mago frágil que pega muy fuerte. enemigos() es una lista: [0] escudero, [1] mago.',
  me:{x:0, hp:10, atk:2},
  enemies:[{x:1, hp:8, atk:1, kind:'guard', name:'Escudero'},{x:2, hp:2, atk:4, kind:'archer', name:'Mago'}],
  hints:['atacar(1) golpea al enemigo número 1 de la lista (se cuenta desde 0).','Primero el que más daño hace: el mago (posición 1). Después el escudero (posición 0).','atacar(1); while (quedanEnemigos()) { atacar(0); }'],
  starter:'// enemigos()[0] = escudero, enemigos()[1] = mago\natacar(/* ¿a quién primero? */);\nwhile (quedanEnemigos()) {\n  atacar(0);\n}\n',
  solutionCode:'atacar(1);\nwhile (quedanEnemigos()) { atacar(0); }',
  learn:'Un array es una lista con posiciones que empiezan en 0: enemigos()[1] es el segundo.'}),
 BAT({id:'b10', title:'El más débil primero', mode:'script', skill:'Recorrer un array', par:8, range:2,
  story:'Tres enemigos a tiro. Recorre la lista enemigos() y ataca siempre al que tenga menos vida.',
  me:{x:0, hp:12, atk:2},
  enemies:[{x:1, hp:6, atk:1, kind:'guard', name:'Soldado'},{x:2, hp:2, atk:3, kind:'archer', name:'Mago'},{x:2, hp:4, atk:2, kind:'archer', name:'Ballestero'}],
  hints:['let lista = enemigos(); lista[i].vida es la vida del enemigo i.','Recorre con for (let i = 0; i < lista.length; i++) y guarda el índice del de menos vida (que siga vivo: vida > 0).','while (quedanEnemigos()) { let lista = enemigos(); let mejor = -1; for (let i = 0; i < lista.length; i++) { if (lista[i].vida > 0 && (mejor < 0 || lista[i].vida < lista[mejor].vida)) mejor = i; } atacar(mejor); }'],
  starter:'while (quedanEnemigos()) {\n  let lista = enemigos();\n  let mejor = -1;\n  for (let i = 0; i < lista.length; i++) {\n    // ¿está vivo y tiene menos vida que el mejor?\n    \n  }\n  atacar(mejor);\n}\n',
  solutionCode:'while (quedanEnemigos()) {\n  let lista = enemigos();\n  let mejor = -1;\n  for (let i = 0; i < lista.length; i++) {\n    if (lista[i].vida > 0 && (mejor < 0 || lista[i].vida < lista[mejor].vida)) mejor = i;\n  }\n  atacar(mejor);\n}',
  learn:'Para elegir un objetivo se recorre el array comparando y guardando el mejor índice.'}),
 BAT({id:'b11', title:'Escuadrón', mode:'script', skill:'Función + array', par:10, range:2, potions:2,
  story:'Un soldado, un mago y un gorila que se acerca. Mezcla todo: función, array, bucle y pociones.',
  me:{x:0, hp:10, atk:2},
  enemies:[{x:1, hp:4, atk:1, kind:'guard', name:'Soldado'},{x:2, hp:2, atk:3, kind:'archer', name:'Mago'},{x:5, hp:8, atk:2, kind:'chaser', name:'Gorila'}],
  hints:['Haz una función masDebil() que devuelva el índice del enemigo vivo con menos vida a tu alcance (dist <= 2).','Si no hay nadie a tiro (-1), acércate con moverHacia(). Si vida() < 5 y hay pociones: curar().','Estructura: function masDebil() {...}  while (quedanEnemigos()) { if (vida()<5 && pociones()>0) curar(); else { let k = masDebil(); if (k >= 0) atacar(k); else moverHacia(); } }'],
  starter:'function masDebil() {\n  let lista = enemigos();\n  let mejor = -1;\n  for (let i = 0; i < lista.length; i++) {\n    // vivo, a tiro (dist <= 2) y con menos vida\n    \n  }\n  return mejor;\n}\n\nwhile (quedanEnemigos()) {\n  \n}\n',
  solutionCode:'function masDebil() {\n  let lista = enemigos();\n  let mejor = -1;\n  for (let i = 0; i < lista.length; i++) {\n    if (lista[i].vida > 0 && lista[i].dist <= 2 && (mejor < 0 || lista[i].vida < lista[mejor].vida)) mejor = i;\n  }\n  return mejor;\n}\nwhile (quedanEnemigos()) {\n  if (vida() < 5 && pociones() > 0) curar();\n  else { let k = masDebil(); if (k >= 0) atacar(k); else moverHacia(); }\n}',
  learn:'Una función que devuelve un índice te deja reutilizar la elección del objetivo.'}),
 BAT({id:'b12', title:'Jefe final: Gran Glitch', mode:'script', skill:'Todo junto', par:14, range:2, potions:3,
  story:'El Gran Glitch y sus dos ayudantes. Usa todo lo aprendido: bucle, condiciones, funciones y listas.',
  me:{x:0, hp:12, atk:2},
  enemies:[{x:1, hp:4, atk:1, kind:'guard', name:'Ayudante'},{x:2, hp:2, atk:3, kind:'archer', name:'Ayudante'},{x:4, hp:12, atk:2, kind:'chaser', name:'Gran Glitch'}],
  hints:['Cura cuando vida() < 5 y queden pociones; si no, elige al más débil a tu alcance.','Si nadie está a tu alcance (dist <= 2), moverHacia().','Es el mismo plan que el Escuadrón: función masDebil() + bucle while + curar().'],
  starter:'// Tienes 3 pociones. ¡Tú puedes!\nwhile (quedanEnemigos()) {\n  \n}\n',
  solutionCode:'function masDebil() {\n  let lista = enemigos();\n  let mejor = -1;\n  for (let i = 0; i < lista.length; i++) {\n    if (lista[i].vida > 0 && lista[i].dist <= 2 && (mejor < 0 || lista[i].vida < lista[mejor].vida)) mejor = i;\n  }\n  return mejor;\n}\nwhile (quedanEnemigos()) {\n  if (vida() < 5 && pociones() > 0) curar();\n  else { let k = masDebil(); if (k >= 0) atacar(k); else moverHacia(); }\n}',
  learn:'Programar es combinar piezas pequeñas: condiciones, bucles, funciones y listas.'})
];
