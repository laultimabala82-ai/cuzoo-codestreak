/* ============================================================
   CONTENIDO — Preguntas
   ============================================================ */
const Q_CORE = [
 {id:'core_01',track:'core',lang:'General',code:'¿Qué valor tiene x después de ejecutar  x = 5  sin más instrucciones?',isText:true,opts:['5','null','0','undefined'],ans:0,exp:'x vale 5. En JavaScript una variable sin valor sería undefined, pero aquí se le asignó 5.'},
 {id:'core_02',track:'core',lang:'General',code:'¿Cuál de estos valores es VERDADERO en la mayoría de lenguajes?',isText:true,opts:['0','""','[]','-1'],ans:3,exp:'-1 es verdadero porque no es cero ni cadena vacía. 0, "" y [] se evalúan como falsos en contexto booleano.'},
 {id:'core_03',track:'core',lang:'General',code:'¿Qué imprime esta lógica?  if (edad >= 18 AND puede_votar) { "mayor" } else { "menor" }',isText:true,opts:['"mayor" siempre','"menor" siempre','Depende de ambos: debe cumplir las dos','Error de sintaxis'],ans:2,exp:'El operador AND exige que las dos condiciones sean verdaderas; si falta una, cae al else.'},
 {id:'core_04',track:'core',lang:'General',code:'¿Qué diferencia hay entre un bucle FOR y un WHILE?',isText:true,opts:['Ninguna, son iguales','FOR repite un número controlado de veces; WHILE repite mientras se cumpla una condición','WHILE es más rápido','FOR solo sirve para números'],ans:1,exp:'FOR tiene el número de iteraciones explícito en su cabecera; WHILE depende de una condición que puede no terminar.'},
 {id:'core_05',track:'core',lang:'General',code:'¿Cuál es la salida de  for (let i = 0; i < 3; i++) { console.log(i) }',isText:true,opts:['1 2 3','0 1 2','0 1 2 3','1 2'],ans:1,exp:'i empieza en 0 y la condición es i < 3, así que imprime 0, 1 y 2 (tres veces).'},
 {id:'core_06',track:'core',lang:'General',code:'Un bucle que nunca termina se llama…',isText:true,opts:['Bucle infinito','Bucle roto','Bucle anidado','Bucle recursivo'],ans:0,exp:'Bucle infinito: la condición nunca se hace falsa. Es el error clásico al olvidar incrementar el contador.'},
 {id:'core_07',track:'core',lang:'General',code:'¿Por qué se usan funciones?',isText:true,opts:['Para hacer el código más corto siempre','Para reutilizar lógica y darle un nombre','Para que el programa arranque más rápido','Solo por estilo'],ans:1,exp:'Una función empaqueta lógica con un nombre: la llamas cuando quieras y cambias la lógica en un solo sitio.'},
 {id:'core_08',track:'core',lang:'General',code:'¿Qué hace "return" dentro de una función?',isText:true,opts:['Imprime en pantalla','Sale de la función entregando un valor','Repite la función','Nada especial'],ans:1,exp:'return termina la función y entrega un valor a quien la llamó. Sin return, la función entrega undefined.'},
 {id:'core_09',track:'core',lang:'General',code:'¿Complejidad de buscar en una lista ORDENADA dividiendo por la mitad?',isText:true,opts:['O(n)','O(log n)','O(n²)','O(1)'],ans:1,exp:'Cada comparación descarta la mitad de los candidatos, por eso el tiempo crece de forma logarítmica.'},
 {id:'core_10',track:'core',lang:'General',code:'¿Qué estructura es LIFO (último en entrar, primero en salir)?',isText:true,opts:['Cola','Pila (stack)','Lista enlazada','Tabla hash'],ans:1,exp:'La pila saca primero lo último que se apiló. Piensa en una pila de platos.'},
 {id:'core_11',track:'core',lang:'General',code:'¿Qué significa que un algoritmo sea O(n²)?',isText:true,opts:['Que tarda n milisegundos','Que el trabajo crece como el cuadrado de n: al doblar n, se cuadruplica','Que solo funciona con 2 elementos','Que usa el doble de memoria'],ans:1,exp:'Ejemplo: comparar cada elemento con todos los demás. Con 1000 elementos son ~1.000.000 de comparaciones.'},
 {id:'core_12',track:'core',lang:'General',code:'Ordenar una lista de n elementos con el algoritmo de la burbuja cuesta…',isText:true,opts:['O(n log n) siempre','O(n)','O(n²) en el peor caso','O(log n)'],ans:2,exp:'La burbuja compara vecinos repetidamente; en el peor caso (lista ya ordenada al revés) hace n(n-1)/2 comparaciones.'},
 {id:'core_13',track:'core',lang:'General',code:'¿Qué significa la complejidad O(1)?',isText:true,opts:['Que tarda 1 segundo','Que el tiempo no depende del tamaño de los datos','Que solo hay un dato','Que es constante en memoria'],ans:1,exp:'Acceder a un elemento por índice en un array, o leer una variable, es O(1): sin importar el tamaño.'},
 {id:'core_14',track:'core',lang:'General',code:'¿Qué estructura de datos responde más rápido a "¿existe la clave X?"?',isText:true,opts:['Lista enlazada','Tabla hash (diccionario)','Cola','Pila'],ans:1,exp:'Un hash calcula la posición de la clave directamente: promedio O(1) en vez de recorrer todo.'},
 {id:'core_15',track:'core',lang:'General',code:'Un algoritmo "in-place" significa que…',isText:true,opts:['Se ejecuta rápido','Modifica la estructura original sin crear una copia extra','Usa más memoria','Necesita internet'],ans:1,exp:'In-place = en el sitio: el algoritmo trabaja sobre la estructura original, sin copia extra. Ahorra memoria, pero puede ser más difícil de revertir.'},
 {id:'core_16',track:'core',lang:'General',code:'¿Qué es un "caso borde" (edge case)?',isText:true,opts:['Un error difícil de ver','Un caso límite: lista vacía, cero elementos, valores negativos','El caso más común','Un tipo de bug de red'],ans:1,exp:'Son las situaciones límite. Si tu función falla con una lista vacía, ahí suele estar el bug.'},
 {id:'core_17',track:'core',lang:'General',code:'¿Qué valor tiene 5 / 2 en división entera y 5 % 2?',isText:true,opts:['2.5 y 1','2 y 1','2.5 y 2','3 y 1'],ans:1,exp:'// o división entera da 2; el resto % da 1 (5 = 2*2 + 1).'},
 {id:'core_18',track:'core',lang:'General',code:'¿Qué es la complejidad "amortizada"?',isText:true,opts:['El coste medio de una operación a lo largo de toda una secuencia','El coste de la primera operación','El coste de la peor operación aislada','El total de memoria'],ans:0,exp:'El coste amortizado promedia muchas operaciones: si la primera cuesta 10.000 y las siguientes 1, el promedio puede ser O(1).'},
];

const Q_JS = [
 {id:'js_13',track:'js',lang:'JS',code:'console.log(typeof null)',opts:['"object"','"null"','"undefined"','"number"'],ans:0,exp:'typeof null devuelve "object" por un bug histórico de JS que nunca se corrigió por compatibilidad.'},
 {id:'js_14',track:'js',lang:'JS',code:'console.log([1,2,3].map(x=>x*2))',opts:['[1,2,3]','[2,4,6]','[1,4,9]','6'],ans:1,exp:'map transforma cada elemento y devuelve un array nuevo con la misma longitud.'},
 {id:'js_15',track:'js',lang:'JS',code:'console.log(0.1+0.2===0.3)',opts:['true','false','NaN','undefined'],ans:1,exp:'Por representación binaria de los flotantes da 0.30000000000000004, no 0.3 exacto.'},
 {id:'js_16',track:'js',lang:'JS',code:'console.log([..."abc"])',opts:['"abc"','["a","b","c"]','["abc"]','Error'],ans:1,exp:'El spread descompone un iterable (string, array, Set) en elementos sueltos.'},
 {id:'js_17',track:'js',lang:'JS',code:'console.log([1,2,3].filter(n=>n>1))',opts:['[1,2]','[2,3]','[1]','[3]'],ans:1,exp:'filter devuelve solo los elementos que cumplen la condición, aquí 2 y 3.'},
 {id:'js_18',track:'js',lang:'JS',code:'console.log(2**3**2)',opts:['64','512','12','Error'],ans:1,exp:'El operador ** es asociativo a la derecha: 2**(3**2) = 2**9 = 512.'},
 {id:'js_19',track:'js',lang:'JS',code:'console.log([1,2,3][::-1])',opts:['[1,2,3]','[3,2,1]','[3,2]','Error'],ans:1,exp:'El paso -1 invierte la lista: empieza en el final y retrocede.'},
 {id:'js_20',track:'js',lang:'JS',code:'console.log(bool(""))',opts:['True','False','None','Error'],ans:1,exp:'La cadena vacía es falsy: se convierte a false al usarla como booleano.'},
 {id:'js_21',track:'js',lang:'JS',code:'console.log(len("hello"))',opts:['4','5','6','Error'],ans:1,exp:'length cuenta los caracteres de la cadena hello: 5.'},
 {id:'js_22',track:'js',lang:'JS',code:'¿Qué estructura es inmutable?',opts:['list','dict','tuple','set'],ans:2,exp:'La tupla es inmutable: una vez creada no se puede modificar, así que es segura para compartir.'},
 {id:'js_23',track:'js',lang:'JS',code:'console.log([1,2,3].includes(2))',opts:['true','false','2','undefined'],ans:0,exp:'includes devuelve true si el valor está en el array; no devuelve el índice.'},
 {id:'js_24',track:'js',lang:'JS',code:'console.log("5"+3)',opts:['8','"53"','NaN','Error'],ans:1,exp:'Si uno de los operandos es string, + concatena en vez de sumar.'},
 {id:'js_25',track:'js',lang:'JS',code:'console.log("5"-3)',opts:['2','"53"','NaN','Error'],ans:0,exp:'El operador - no tiene versión string: convierte el texto a número y resta.'},
 {id:'js_26',track:'js',lang:'JS',code:'console.log(typeof [])',opts:['"array"','"object"','"list"','"undefined"'],ans:1,exp:'Los arrays son objetos. Usa Array.isArray(x) para distinguirlos.'},
 {id:'js_27',track:'js',lang:'JS',code:'console.log(null ?? "x")',opts:['null','"x"','undefined','Error'],ans:1,exp:'?? devuelve la derecha solo si la izquierda es null o undefined (no si es 0, "" o false).'},
];

const Q_PY = [
 {id:'py_13',track:'py',lang:'Python',code:'print([1,2,3][::-1])',opts:['[1,2,3]','[3,2,1]','[3,2]','Error'],ans:1,exp:'El paso -1 invierte la lista en Python también.'},
 {id:'py_14',track:'py',lang:'Python',code:'print(10//3, 10%3)',opts:['3.33 1','3 1','3 3','Error'],ans:1,exp:'// es división entera y % es el resto: 10 = 3*3 + 1.'},
 {id:'py_15',track:'py',lang:'Python',code:'print("ab"*3)',opts:['ababab','ab3','Error','ab ab ab'],ans:0,exp:'Multiplicar un string por un entero lo repite ese número de veces.'},
 {id:'py_16',track:'py',lang:'Python',code:'print(sorted([3,1,2], reverse=True))',opts:['[1,2,3]','[3,2,1]','None','Error'],ans:1,exp:'sorted devuelve una lista nueva; reverse=True la ordena de mayor a menor.'},
 {id:'py_17',track:'py',lang:'Python',code:'print({1,1,2})',opts:['{1, 1, 2}','{1, 2}','[1, 2]','Error'],ans:1,exp:'Un set no admite elementos repetidos: {1,1,2} es {1,2}.'},
 {id:'py_18',track:'py',lang:'Python',code:'print(not None)',opts:['True','False','None','Error'],ans:0,exp:'None es falsy, así que not None es True.'},
 {id:'py_19',track:'py',lang:'Python',code:'print(dict(a=1).get("b", 0))',opts:['None','0','KeyError','1'],ans:1,exp:'get(key, default) devuelve el valor por defecto si la clave no existe, sin lanzar error.'},
 {id:'py_20',track:'py',lang:'Python',code:'print("{}!".format(1))',opts:['{}!','1!','None','Error'],ans:1,exp:'format sustituye los marcadores {}. En Python 3.6+ lo normal es usar f-strings: f"{1}!".'},
 {id:'py_21',track:'py',lang:'Python',code:'print(type([]) == list)',opts:['True','False','0','Error'],ans:0,exp:'type(x) devuelve el tipo; compararlo con list da True.'},
 {id:'py_22',track:'py',lang:'Python',code:'print(1 == 1.0)',opts:['True','False','1','Error'],ans:0,exp:'En Python 1 == 1.0 es True: se comparan valores, no tipos. Para comparar tipos usa type() o isinstance().'},
];

const Q_CSS = [
 {id:'css_13',track:'css',lang:'CSS',code:'¿Qué propiedad cambia el color del texto?',opts:['background','font-color','color','text-style'],ans:2,exp:'La propiedad es color. font-color no existe en CSS.'},
 {id:'css_14',track:'css',lang:'CSS',code:'¿Qué hace display: flex?',opts:['Oculta el elemento','Activa layout flexible','Flota el elemento','Centra el texto'],ans:1,exp:'Flexbox organiza los hijos en un eje principal y permite alinearlos y distribuirlos.'},
 {id:'css_15',track:'css',lang:'CSS',code:'¿Qué propiedad añade espacio interno?',opts:['margin','padding','border','gap'],ans:1,exp:'padding es el espacio interno; margin es el externo (separación con otros elementos).'},
 {id:'css_16',track:'css',lang:'CSS',code:'¿Qué hace position: absolute?',opts:['Fija a la ventana','Se posiciona respecto al ancestro posicionado más cercano','Sigue el flujo normal','Oculta el elemento'],ans:1,exp:'absolute saca el elemento del flujo y usa como referencia el ancestro con position distinto de static.'},
 {id:'css_17',track:'css',lang:'CSS',code:'¿Qué unidad es relativa al ancho de la ventana?',opts:['px','em','vw','pt'],ans:2,exp:'1vw es el 1% del ancho del viewport. 1rem es el tamaño de fuente de la raíz.'},
 {id:'css_18',track:'css',lang:'CSS',code:'¿Cómo seleccionas la clase "caja"?',opts:['#caja','.caja','caja','*caja'],ans:1,exp:'Las clases usan punto; # es para ids y * es el selector universal.'},
];

const Q_DATA = [
 {id:'data_13',track:'data',lang:'SQL',code:'¿Qué hace INNER JOIN?',opts:['Une sin condición','Solo filas que coinciden en ambas tablas','Une todo a la izquierda','Borra duplicados'],ans:1,exp:'INNER JOIN devuelve solo las filas que tienen coincidencia en las dos tablas.'},
 {id:'data_14',track:'data',lang:'SQL',code:'¿Qué cláusula filtra grupos después de GROUP BY?',opts:['WHERE','HAVING','ORDER BY','LIMIT'],ans:1,exp:'WHERE filtra filas antes de agrupar; HAVING filtra los grupos ya formados.'},
 {id:'data_15',track:'data',lang:'SQL',code:'¿Qué hace SELECT DISTINCT?',opts:['Ordena','Elimina filas duplicadas del resultado','Cuenta filas','Une tablas'],ans:1,exp:'DISTINCT devuelve solo valores únicos en las columnas seleccionadas.'},
];

const Q_EXTRA = [];

/* ============================================================
   CONTENIDO — Retos de ordenar bloques (Scratch-like)
   ============================================================ */
const BLOCKS = [
 {id:'b_core_1',track:'core',title:'Programa en orden',prompt:'Ordena las líneas para que el programa se comporte como debe.',
  blocks:[
   {t:'let nombre = "Ada"',kind:'var'},
   {t:'console.log("Hola " + nombre)',kind:'body'},
   {t:'let total = 10 + 5',kind:'var'},
   {t:'console.log(total)',kind:'body'}],
  exp:'Primero declaras, luego usas. Usar una variable antes de crearla te da undefined.'},
 {id:'b_core_2',track:'core',title:'Bucle que acumula',prompt:'Ordena el bucle que suma del 1 al N.',
  blocks:[
   {t:'let total = 0',kind:'var'},
   {t:'para i de 1 a N',kind:'loop'},
   {t:'total = total + i',kind:'body'},
   {t:'mostrar total',kind:'body'}],
  exp:'El acumulador se inicializa a 0 ANTES del bucle, si no se perdería el valor en cada vuelta.'},
 {id:'b_core_3',track:'core',title:'Decisión',prompt:'Ordena la lógica de "subir de nivel".',
  blocks:[
   {t:'nivel = 1',kind:'var'},
   {t:'si nivel < 10',kind:'cond'},
   {t:'nivel = nivel + 1',kind:'body'},
   {t:'sino',kind:'cond'},
   {t:'mostrar "maestro"',kind:'body'}],
  exp:'Se comprueba la condición y, si no se cumple, se ejecuta el sino.'},
 {id:'b_core_4',track:'core',title:'Búsqueda binaria',prompt:'Ordena los pasos del algoritmo de búsqueda binaria.',
  blocks:[
   {t:'bajo = 0, alto = n - 1',kind:'var'},
   {t:'mientras bajo <= alto',kind:'loop'},
   {t:'mid = (bajo + alto) // 2',kind:'body'},
   {t:'si arr[mid] == objetivo: devolver mid',kind:'cond'},
   {t:'si arr[mid] < objetivo: bajo = mid + 1',kind:'body'},
   {t:'sino: alto = mid - 1',kind:'body'}],
  exp:'En cada vuelta se descarta media lista: por eso es O(log n).'},
 {id:'b_core_5',track:'core',title:'Arranque de programa',prompt:'Ordena las fases de un programa bien hecho.',
  blocks:[
   {t:'importar librerías',kind:'var'},
   {t:'definir funciones',kind:'var'},
   {t:'leer entrada',kind:'body'},
   {t:'procesar datos',kind:'body'},
   {t:'mostrar resultado',kind:'body'}],
  exp:'Definir antes de usar: leer entrada → procesar → mostrar. Es el flujo clásico de un programa.'},
 {id:'b_js_1',track:'js',title:'Duplicar un array',prompt:'Ordena las líneas para duplicar el array con map.',
  blocks:[
   {t:'const numeros = [1, 2, 3]',kind:'var'},
   {t:'const doble = numeros.map(n => n * 2)',kind:'body'},
   {t:'console.log(doble)',kind:'body'}],
  exp:'map devuelve un array nuevo: el original no se toca.'},
 {id:'b_js_2',track:'js',title:'Solo los pares',prompt:'Ordena las líneas para filtrar los números pares.',
  blocks:[
   {t:'const numeros = [1, 2, 3, 4]',kind:'var'},
   {t:'const pares = numeros.filter(n => n % 2 === 0)',kind:'body'},
   {t:'console.log(pares)',kind:'body'}],
  exp:'El resto % 2 vale 0 exactamente en los números pares.'},
 {id:'b_js_3',track:'js',title:'Promesas encadenadas',prompt:'Ordena el encadenado de una promesa.',
  blocks:[
   {t:'const p = fetch(url)',kind:'body'},
   {t:'.then(r => r.json())',kind:'body'},
   {t:'.catch(e => console.error(e))',kind:'body'}],
  exp:'then transforma el resultado y catch captura el error: siempre va al final.'},
 {id:'b_js_4',track:'js',title:'Desestructurar',prompt:'Ordena las líneas para extraer propiedades de un objeto.',
  blocks:[
   {t:'const user = { nombre: "Ana", edad: 30 }',kind:'var'},
   {t:'const { nombre, edad } = user',kind:'body'},
   {t:'console.log(nombre, edad)',kind:'body'}],
  exp:'La desestructuración crea variables a partir de las claves del objeto.'},
 {id:'b_py_1',track:'py',title:'Lista por comprensión',prompt:'Ordena las líneas para crear la lista de cuadrados.',
  blocks:[
   {t:'numeros = [1, 2, 3, 4]',kind:'var'},
   {t:'cuadrados = [n ** 2 for n in numeros]',kind:'body'},
   {t:'print(cuadrados)',kind:'body'}],
  exp:'La comprensión de listas es un bucle que construye la lista en una sola línea.'},
 {id:'b_py_2',track:'py',title:'Contar palabras',prompt:'Ordena el programa que cuenta la frecuencia de cada palabra.',
  blocks:[
   {t:'texto = "a b a"',kind:'var'},
   {t:'conteo = {}',kind:'var'},
   {t:'for palabra in texto.split():',kind:'loop'},
   {t:'conteo[palabra] = conteo.get(palabra, 0) + 1',kind:'body'},
   {t:'print(conteo)',kind:'body'}],
  exp:'get(clave, 0) devuelve 0 la primera vez, así que el contador arranca en 1.'},
 {id:'b_py_3',track:'py',title:'Manejar errores',prompt:'Ordena el bloque try/except.',
  blocks:[
   {t:'try:',kind:'cond'},
   {t:'resultado = operacion()',kind:'body'},
   {t:'print(resultado)',kind:'body'},
   {t:'except Exception as e:',kind:'cond'},
   {t:'print("Error:", e)',kind:'body'}],
  exp:'try protege el bloque que puede fallar; except captura la excepción y permite seguir.'},
 {id:'b_py_4',track:'py',title:'Función con parámetros',prompt:'Ordena la definición y el uso de una función.',
  blocks:[
   {t:'def saludar(nombre):',kind:'var'},
   {t:'return "Hola " + nombre',kind:'ret'},
   {t:'saludar("Ana")',kind:'body'}],
  exp:'Se define primero (def) y luego se llama. El return entrega el valor.'},
 {id:'b_css_1',track:'css',title:'Centrar con Flexbox',prompt:'Ordena las tres propiedades para centrar un div.',
  blocks:[
   {t:'display: flex',kind:'body'},
   {t:'justify-content: center',kind:'body'},
   {t:'align-items: center',kind:'body'}],
  exp:'Sin display:flex no hay ejes. justify-content centra en horizontal y align-items en vertical.'},
 {id:'b_css_2',track:'css',title:'Tarjeta',prompt:'Ordena las declaraciones de una tarjeta redondeada con aire.',
  blocks:[
   {t:'padding: 20px',kind:'body'},
   {t:'border-radius: 16px',kind:'body'},
   {t:'box-shadow: 0 4px 10px rgba(0,0,0,.3)',kind:'body'}],
  exp:'El padding da espacio interno, el radio redondea y la sombra da profundidad.'},
 {id:'b_css_3',track:'css',title:'La cascada',prompt:'Ordena las reglas y descubre cuál gana.',
  blocks:[
   {t:'.card { color: red; }',kind:'body'},
   {t:'.card { color: blue; }',kind:'body'},
   {t:'.card { color: green; }',kind:'body'}],
  exp:'En la cascada, cuando la especificidad es igual gana la ÚLTIMA regla declarada.'},
 {id:'b_css_4',track:'css',title:'Grid de tres columnas',prompt:'Ordena las líneas de un grid de tres columnas iguales.',
  blocks:[
   {t:'display: grid',kind:'body'},
   {t:'grid-template-columns: 1fr 1fr 1fr',kind:'body'},
   {t:'gap: 12px',kind:'body'}],
  exp:'1fr significa "una fracción del espacio disponible": tres 1fr = tres columnas iguales.'},
 {id:'b_data_1',track:'data',title:'Agrupar y contar',prompt:'Ordena la consulta que cuenta usuarios por ciudad.',
  blocks:[
   {t:'SELECT city, COUNT(*) AS total',kind:'body'},
   {t:'FROM users',kind:'body'},
   {t:'GROUP BY city',kind:'body'},
   {t:'HAVING COUNT(*) > 2',kind:'body'},
   {t:'ORDER BY total DESC',kind:'body'}],
  exp:'Orden de ejecución: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.'},
 {id:'b_data_2',track:'data',title:'Unir dos tablas',prompt:'Ordena la consulta que une usuarios con sus pedidos.',
  blocks:[
   {t:'SELECT u.name, o.total',kind:'body'},
   {t:'FROM users u',kind:'body'},
   {t:'JOIN orders o ON o.user_id = u.id',kind:'body'},
   {t:'WHERE u.active = TRUE',kind:'body'},
   {t:'ORDER BY o.total DESC',kind:'body'}],
  exp:'El ON define cómo se relacionan las filas de las dos tablas.'},
 {id:'b_data_3',track:'data',title:'Normalización',prompt:'Ordena los pasos de la normalización.',
  blocks:[
   {t:'1FN: valores atómicos',kind:'var'},
   {t:'2FN: sin dependencias parciales',kind:'var'},
   {t:'3FN: sin dependencias transitivas',kind:'var'}],
  exp:'Se normaliza de menor a mayor: 1FN → 2FN → 3FN, y cada paso asume el anterior.'},
 {id:'b_api_1',track:'api',title:'Enviar datos',prompt:'Ordena un POST con cuerpo JSON.',
  blocks:[
   {t:'await fetch(url, {',kind:'body'},
   {t:'method: "POST",',kind:'body'},
   {t:'headers: { "Content-Type": "application/json" },',kind:'body'},
   {t:'body: JSON.stringify(data)',kind:'body'},
   {t:'})',kind:'body'}],
  exp:'El header Content-Type avisa al servidor de que el cuerpo es JSON.'},
 {id:'b_api_2',track:'api',title:'Ciclo de una petición',prompt:'Ordena el ciclo completo de una llamada a una API.',
  blocks:[
   {t:'preparar la petición (URL, método, headers)',kind:'var'},
   {t:'enviar al servidor',kind:'body'},
   {t:'el servidor valida y responde',kind:'body'},
   {t:'revisar el status code',kind:'cond'},
   {t:'si 2xx: leer el JSON',kind:'body'},
   {t:'si no: manejar el error',kind:'body'}],
  exp:'Primero comprueba el status: un 404 no tiene JSON que leer, aunque la respuesta "no haya fallado" en la red.'},
 {id:'b_oop_1',track:'oop',title:'Anatomía de una clase',prompt:'Ordena las partes de una clase.',
  blocks:[
   {t:'class Perro',kind:'var'},
   {t:'constructor(nombre)',kind:'var'},
   {t:'this.nombre = nombre',kind:'body'},
   {t:'ladrido() → "Guau"',kind:'body'},
   {t:'new Perro("Rex")',kind:'body'}],
  exp:'El constructor prepara el objeto; this apunta al objeto que se está creando.'},
 {id:'b_oop_2',track:'oop',title:'Polimorfismo',prompt:'Ordena la idea de polimorfismo.',
  blocks:[
   {t:'clase Base: define speak()',kind:'var'},
   {t:'clase Perro: speak() → "Guau"',kind:'body'},
   {t:'clase Gato: speak() → "Miau"',kind:'body'},
   {t:'la misma llamada, distinto resultado',kind:'body'}],
  exp:'El mismo mensaje produce comportamientos distintos según el tipo real del objeto.'},
];

/* ============================================================
   CONTENIDO — Nodos del mapa
   ============================================================ */
const LEVELS = [
 {id:'c1',track:'core',title:'Primer contacto',icon:'🧱',qids:['core_01','core_02','core_13'],block:null},
 {id:'c2',track:'core',title:'Decisiones',icon:'🔀',qids:['core_03','core_04'],block:'b_core_3'},
 {id:'c3',track:'core',title:'Repetir sin morir',icon:'🔁',qids:['core_05','core_06','core_14'],block:'b_core_2'},
 {id:'c4',track:'core',title:'Funciones',icon:'🧩',qids:['core_07','core_08','core_16'],block:null},
 {id:'c5',track:'core',title:'Jefe: Algoritmos',icon:'👑',boss:true,qids:['core_09','core_10','core_11','core_12','core_17','core_18'],block:'b_core_4'},

 {id:'j1',track:'js',title:'Variables y tipos',icon:'📦',qids:['js_01','js_02','js_13'],block:null},
 {id:'j2',track:'js',title:'Igual y diferente',icon:'⚖️',qids:['js_03','js_04','js_24','js_25'],block:null},
 {id:'j3',track:'js',title:'Flechas y closures',icon:'➡️',qids:['js_05','js_06','js_26'],block:null},
 {id:'j4',track:'js',title:'Arrays',icon:'📚',qids:['js_07','js_08','js_23','js_27'],block:'b_js_1'},
 {id:'j5',track:'js',title:'Objetos y asíncrono',icon:'🗃️',qids:['js_09','js_10','js_11','js_12'],block:'b_js_3'},
 {id:'j6',track:'js',title:'Jefe: El lenguaje completo',icon:'👑',boss:true,qids:['js_14','js_15','js_16','js_17','js_18','js_19','js_20','js_21','js_22'],block:'b_js_2'},

 {id:'p1',track:'py',title:'Listas y tuplas',icon:'🐍',qids:['py_01','py_02','py_13'],block:null},
 {id:'p2',track:'py',title:'Diccionarios',icon:'🗂️',qids:['py_03','py_04','py_19'],block:'b_py_2'},
 {id:'p3',track:'py',title:'Comprensiones',icon:'♻️',qids:['py_05','py_06','py_14'],block:'b_py_1'},
 {id:'p4',track:'py',title:'Funciones y args',icon:'🧵',qids:['py_07','py_08','py_15'],block:'b_py_4'},
 {id:'p5',track:'py',title:'Clases y errores',icon:'🏗️',qids:['py_09','py_10','py_21'],block:'b_py_3'},
 {id:'p6',track:'py',title:'Jefe: Python moderno',icon:'👑',boss:true,qids:['py_11','py_12','py_16','py_17','py_18','py_20','py_22'],block:null},

 {id:'s1',track:'css',title:'Selectores y cajas',icon:'📐',qids:['css_01','css_02','css_13','css_18'],block:null},
 {id:'s2',track:'css',title:'Flexbox',icon:'↔️',qids:['css_03','css_04'],block:'b_css_1'},
 {id:'s3',track:'css',title:'Grid',icon:'🔲',qids:['css_05','css_06'],block:'b_css_4'},
 {id:'s4',track:'css',title:'Capas y Position',icon:'🧱',qids:['css_07','css_08','css_16'],block:'b_css_3'},
 {id:'s5',track:'css',title:'Jefe: Responsive',icon:'👑',boss:true,qids:['css_09','css_10','css_11','css_12','css_14','css_15','css_17'],block:'b_css_2'},

 {id:'d1',track:'data',title:'Consultar',icon:'🔍',qids:['data_01','data_02','data_13'],block:null},
 {id:'d2',track:'data',title:'Agrupar y filtrar',icon:'🧮',qids:['data_03','data_04','data_14'],block:'b_data_1'},
 {id:'d3',track:'data',title:'Unir tablas',icon:'🔗',qids:['data_05','data_06','data_15'],block:'b_data_2'},
 {id:'d4',track:'data',title:'Claves e índices',icon:'🔑',qids:['data_07','data_08'],block:null},
 {id:'d5',track:'data',title:'Jefe: Modelo de datos',icon:'👑',boss:true,qids:['data_09','data_10','data_11','data_12'],block:'b_data_3'},

 {id:'a1',track:'api',title:'HTTP en 60 s',icon:'🌐',qids:['api_01','api_02'],block:'b_api_1'},
 {id:'a2',track:'api',title:'Verbos REST',icon:'🛠️',qids:['api_03','api_04'],block:null},
 {id:'a3',track:'api',title:'Auth y errores',icon:'🔐',qids:['api_05','api_06'],block:null},
 {id:'a4',track:'api',title:'Jefe: API real',icon:'👑',boss:true,qids:['api_07','api_08','api_09','api_10','api_11','api_12'],block:'b_api_2'},

 {id:'o1',track:'oop',title:'Clases y objetos',icon:'🏛️',qids:['oop_01','oop_02'],block:'b_oop_1'},
 {id:'o2',track:'oop',title:'Herencia y polimorfismo',icon:'🧬',qids:['oop_03','oop_04'],block:'b_oop_2'},
 {id:'o3',track:'oop',title:'Composición y SOLID',icon:'🧩',qids:['oop_05','oop_06','oop_07','oop_08'],block:null},
 {id:'o4',track:'oop',title:'Jefe: Patrones',icon:'👑',boss:true,qids:['oop_09','oop_10','oop_11','oop_12'],block:null},
];

/* ============================================================
   CONTENIDO — Desafíos, escribidor, bugs y parejas
   ============================================================ */
const DRILLS = [
 {id:'d1',skill:'Arrays',lang:'JS',prompt:'Suma los cuadrados de los números pares de un array.',hint:'filter, luego map, luego reduce.',xp:80},
 {id:'d2',skill:'Strings',lang:'JS',prompt:'Invierte las palabras de una frase (no las letras).',hint:'split(" "), reverse(), join(" ").',xp:70},
 {id:'d3',skill:'List comprehension',lang:'Python',prompt:'Crea una lista con los positivos al cubo.',hint:'[x**3 for x in nums if x>0]',xp:80},
 {id:'d4',skill:'Diccionarios',lang:'Python',prompt:'Cuenta la frecuencia de cada palabra en una lista.',hint:'dict.get(p,0)+1 o collections.Counter.',xp:90},
 {id:'d5',skill:'Grid',lang:'CSS',prompt:'Crea un layout de 3 columnas iguales con Grid.',hint:'display:grid; grid-template-columns:1fr 1fr 1fr;',xp:60},
 {id:'d6',skill:'Agregación',lang:'SQL',prompt:'Promedio de edad por ciudad, solo ciudades con más de 2 usuarios.',hint:'GROUP BY city HAVING COUNT(*)>2',xp:100},
 {id:'d7',skill:'Strings',lang:'JS',prompt:'Escribe una función que diga si una palabra es palíndromo.',hint:'Compara la palabra con su versión invertida.',xp:80},
 {id:'d8',skill:'Arrays',lang:'JS',prompt:'Elimina los duplicados de un array.',hint:'new Set(arr) o filter con indexOf.',xp:70},
 {id:'d9',skill:'Bucles',lang:'Python',prompt:'Devuelve el mayor de una lista sin usar max().',hint:'Recorre la lista guardando el mayor visto.',xp:80},
 {id:'d10',skill:'Agregación',lang:'SQL',prompt:'Cuenta usuarios por país, de mayor a menor.',hint:'GROUP BY country ORDER BY COUNT(*) DESC',xp:90},
 {id:'d11',skill:'Flexbox',lang:'CSS',prompt:'Centra un div vertical y horizontalmente con flex.',hint:'justify-content y align-items: center.',xp:60},
 {id:'d12',skill:'Estructuras',lang:'Python',prompt:'Devuelve los elementos que aparecen en las dos listas, sin repetidos.',hint:'set(a) & set(b) o comprensiones con in.',xp:85},
 {id:'d13',skill:'Caché',lang:'JS',prompt:'Implementa una función memoize(fn) que guarde los resultados ya calculados.',hint:'Crea un objeto clave→resultado y devuélvelo si existe.',xp:120},
 {id:'d14',skill:'Consultas',lang:'SQL',prompt:'Devuelve el segundo producto más caro de cada categoría.',hint:'ORDER BY precio DESC + LIMIT 1 por grupo, o una CTE con ROW_NUMBER().',xp:110},
 {id:'d15',skill:'API',lang:'JS',prompt:'Escribe una función que haga fetch con reintentos y timeout.',hint:'Promise.race con setTimeout y un contador de intentos.',xp:120},
];

const CODE_CH = [
 {lang:'Python',track:'py',skill:'print',p:'Escribe el código que muestre: Hola',ch:['print(','"Hola"',')'],ok:[/^print\(["']hola["']\)$/],sol:'print("Hola")',hint:'print( + texto entre comillas + )',xp:40},
 {lang:'JS',track:'js',skill:'Variables',p:'Declara una constante llamada nombre con el texto "Ana"',ch:['const ','nombre',' = ','"Ana"',';'],ok:[/^constnombre=["']ana["'];?$/],sol:'const nombre = "Ana";',hint:'const nombre = ...',xp:50},
 {lang:'Python',track:'py',skill:'Bucles',p:'Escribe un bucle for que repita 5 veces (usa i)',ch:['for i in ','range(','5','):'],ok:[/^foriinrange\(5\):$/],sol:'for i in range(5):',hint:'for i in range(N):',xp:60},
 {lang:'SQL',track:'data',skill:'SELECT',p:'Trae todas las columnas de la tabla users',ch:['SELECT ','*',' FROM ','users',';'],ok:[/^select\*fromusers;?$/],sol:'SELECT * FROM users;',hint:'SELECT * FROM tabla',xp:50},
 {lang:'JS',track:'js',skill:'Flechas',p:'Crea la función flecha doble que multiplica n por 2',ch:['const doble = ','n =>',' n * 2',';'],ok:[/^(const|let)doble=\(?n\)?=>(n\*2|\{returnn\*2;?\});?$/],sol:'const doble = n => n * 2;',hint:'const doble = n => ...',xp:70},
 {lang:'JS',track:'js',skill:'Arrays',p:'Filtra los pares del array nums',ch:['nums','.filter(','n => ','n % 2 === 0',')'],ok:[/^(const\w+=)?nums\.filter\(\(?n\)?=>n%2===?0\);?$/],sol:'nums.filter(n => n % 2 === 0)',hint:'filter + resto de dividir entre 2 igual a 0',xp:80},
 {lang:'CSS',track:'css',skill:'Flexbox',p:'Centra un div con flex (3 propiedades en una línea)',ch:['display:flex;','justify-content:center;','align-items:center;'],ok:[/display:flex/,/justify-content:center/,/align-items:center/],sol:'display:flex; justify-content:center; align-items:center;',hint:'display, justify-content y align-items',xp:60},
 {lang:'Python',track:'py',skill:'Diccionarios',p:'Crea un diccionario vacío llamado datos',ch:['datos = ','{}'],ok:[/^datos={}$/],sol:'datos = {}',hint:'nombre = { ... }',xp:40},
 {lang:'JS',track:'js',skill:'Funciones',p:'Define una función saludar que devuelve "hola"',ch:['function saludar() {','return ','"hola"','; }'],ok:[/^functionsaludar\(\)(\{)?return["']hola["'];?\}?$/],sol:'function saludar(){ return "hola"; }',hint:'function saludar() { return ... }',xp:70},
 {lang:'SQL',track:'data',skill:'Filtro',p:'Muestra los usuarios cuyo nombre empieza por A',ch:["SELECT * FROM users WHERE name LIKE 'A%'"],ok:[/^select\*fromuserswherenamelike'a%'?$/],sol:"SELECT * FROM users WHERE name LIKE 'A%';",hint:'LIKE con % al final = empieza por',xp:75},
];

const BUG_QS = [
 {code:'function suma(a, b) {\n  return a - b;\n}',q:'¿Qué está mal?',opts:['Resta en vez de sumar','Falta return','Sobra un parámetro','Nada'],ans:0,exp:'return a - b → debería ser a + b.'},
 {code:'const arr = [1,2,3];\nconsole.log(arr.lenght);',q:'¿Qué está mal?',opts:['lenght es typo de length','Falta punto y coma','arr no existe','Nada'],ans:0,exp:'Es length, no lenght.'},
 {code:'for (let i = 0; i < 10; i--) {\n  console.log(i);\n}',q:'¿Qué está mal?',opts:['i-- debería ser i++','Falta inicialización','Falta condición','Nada'],ans:0,exp:'i-- decrementa: el bucle nunca termina.'},
 {code:'let x = 10;\nif (x = 5) {\n  console.log("cinco");\n}',q:'¿Qué está mal?',opts:['Uso = en vez de ===','x debería ser const','Falta else','Nada'],ans:0,exp:'x = 5 asigna en vez de comparar.'},
 {code:'function f() {\n  return\n  5;\n}',q:'¿Qué está mal?',opts:['return y 5 en líneas distintas → retorna undefined','Falta tipo','Falta llaves','Nada'],ans:0,exp:'El ; implícito tras return corta la función.'},
 {code:'const obj = {a:1, b:2};\nconsole.log(obj.a + obj["c"]);',q:'¿Qué está mal?',opts:['obj["c"] no existe → NaN','obj.a falla','Falta coma','Nada'],ans:0,exp:'1 + undefined = NaN.'},
 {code:'let n = 5;\nwhile (n > 0) {\n  console.log(n);\n}',q:'¿Qué está mal?',opts:['Falta n-- → bucle infinito','Falta return','Falta if','Nada'],ans:0,exp:'n nunca se decrementa: bucle infinito.'},
 {code:'const nums = [1,2,3];\nnums.push(4);\nnums = [];',q:'¿Qué está mal?',opts:['const no se puede reasignar','push no funciona','Falta punto y coma','Nada'],ans:0,exp:'nums es const: no se puede reasignar (sí mutar con push).'},
 {code:'const lista = [1,2,3];\nfor (let i = 0; i <= lista.length; i++) {\n  console.log(lista[i]);\n}',q:'¿Qué está mal?',opts:['Usa <= en vez de < (imprime undefined al final)','Falta const','lista no existe','Nada'],ans:0,exp:'El último índice válido es length-1.'},
 {code:'function saludar(nombre) {\n  console.log("Hola " + nombre)\n}\nsaludar();',q:'¿Qué está mal?',opts:['No se pasa el argumento: imprime "Hola undefined"','Falta return','Nombre mal escrito','Nada'],ans:0,exp:'Un parámetro sin argumento vale undefined.'},
 {code:'const n = 5;\nn = n + 1;',q:'¿Qué está mal?',opts:['const no se puede reasignar','Falta let','n no existe','Nada'],ans:0,exp:'const fija el vínculo: usa let si quieres reasignar.'},
 {code:'JSON.parse("{a: 1}")',q:'¿Qué está mal?',opts:['Las claves JSON van entre comillas dobles','Falta paréntesis','JSON no existe','Nada'],ans:0,exp:'JSON exige comillas dobles en las claves y en los strings.'},
];

const MATCH_QS = [
 {q:'¿Qué hace Array.map()?',opts:['Filtra','Transforma y devuelve un array nuevo','Suma','Ordena'],ans:1,exp:'map transforma cada elemento y devuelve un array nuevo.'},
 {q:'¿Qué hace Array.filter()?',opts:['Transforma','Filtra por condición','Suma','Ordena'],ans:1,exp:'filter devuelve los que cumplen la condición.'},
 {q:'¿Qué hace Array.reduce()?',opts:['Filtra','Transforma','Reduce a un solo valor','Ordena'],ans:2,exp:'reduce acumula todos en un único resultado.'},
 {q:'¿Qué es una Promise?',opts:['Valor futuro','Tipo de array','Función','Error'],ans:0,exp:'Promise representa un resultado que llegará en el futuro.'},
 {q:'¿Qué hace async/await?',opts:['Bloquea el hilo','Espera promesas sin callbacks','Crea un bucle','Importa módulos'],ans:1,exp:'await pausa la función hasta que la promesa se resuelve.'},
 {q:'¿Qué es un closure?',opts:['Un bucle','Una función que recuerda su ámbito','Un objeto','Un error'],ans:1,exp:'Un closure captura las variables del ámbito donde se creó.'},
 {q:'¿Qué hace JSON.parse()?',opts:['A string','String a objeto','Clona','Limpia'],ans:1,exp:'Convierte un texto JSON en un objeto de JavaScript.'},
 {q:'¿Qué es git commit?',opts:['Sube al remoto','Guarda un snapshot local','Crea una rama','Fusiona'],ans:1,exp:'commit guarda un snapshot local en el repositorio.'},
 {q:'¿Qué hace Array.includes()?',opts:['Ordena','Dice si un valor está en el array','Une arrays','Elimina duplicados'],ans:1,exp:'includes devuelve true o false.'},
 {q:'¿Qué hace el operador spread (...)?',opts:['Expande los elementos de un iterable','Compara valores','Declara una variable','Detiene un bucle'],ans:0,exp:'Spread copia o expande elementos de un iterable.'},
];

const BADGES = [
 {id:'first',emoji:'🚀',name:'Primer nodo',check:s=>(s.levelsDone||0)>=1},
 {id:'first_boss',emoji:'👑',name:'Primer jefe',check:s=>(s.bossesDone||0)>=1},
 {id:'streak3',emoji:'🔥',name:'Racha ×3',check:s=>(s.streak||0)>=3},
 {id:'streak7',emoji:'⚡',name:'Racha ×7',check:s=>(s.streak||0)>=7},
 {id:'all_core',emoji:'🧱',name:'Fundamentos',check:s=>Object.keys(s.progress||{}).length>0 && ['c1','c2','c3','c4','c5'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_js',emoji:'🟨',name:'JS completo',check:s=>['j1','j2','j3','j4','j5','j6'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_py',emoji:'🐍',name:'Python completo',check:s=>['p1','p2','p3','p4','p5','p6'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_css',emoji:'🎨',name:'CSS completo',check:s=>['s1','s2','s3','s4','s5'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_data',emoji:'🗄️',name:'Datos completo',check:s=>['d1','d2','d3','d4','d5'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_api',emoji:'🌐',name:'APIs completo',check:s=>['a1','a2','a3','a4'].every(id=>(s.progress[id]||{}).done)},
 {id:'all_oop',emoji:'🏛️',name:'POO completo',check:s=>['o1','o2','o3','o4'].every(id=>(s.progress[id]||{}).done)},
 {id:'exam',emoji:'🎓',name:'Aprobado',check:s=>(s.examScores||[]).some(e=>e.score>=8)},
 {id:'cp',emoji:'📊',name:'Checkpoint',check:s=>(s.checkpoints||[]).length>=1},
 {id:'review20',emoji:'🧠',name:'20 repasos',check:s=>(s.totalQuizzes||0)>=20},
 {id:'perfect',emoji:'💯',name:'Nodo perfecto',check:s=>Object.values(s.progress||{}).some(p=>p.stars===3)},
 {id:'coder',emoji:'⌨️',name:'Escritor',check:s=>(s.codeCount||0)>=5},
 {id:'arena',emoji:'⚔️',name:'Guerrero',check:s=>(s.arenaWins||0)>=1},
];
/* Insignias V7: icon (= emoji), nombre, descripción y condición sobre state (tolerante a campos ausentes). */
(function(){
  const cnt=(s,k)=>((s.counts&&s.counts[k])||0);
  const lvDone=(s,t)=>LEVELS.filter(l=>l.track===t&&(s.progress||{})[l.id]&&s.progress[l.id].done).length;
  const minis=s=>Object.keys((s.log&&s.log.mini)||{}).reduce((a,k)=>a+((s.log.mini[k]&&s.log.mini[k].plays)||0),0);
  const projs=s=>Object.keys(s.projects||{}).filter(k=>s.projects[k]&&s.projects[k].done).length;
  const isl=s=>TRACK_KEYS.filter(t=>lvDone(s,t)>=1).length;
  [
   ['code1','⌨️','Primera misión de código','Resuelve tu primera actividad de código escribiendo tú el programa.',s=>cnt(s,'code')>=1],
   ['bug10','🐛','Cazabugs','Encuentra y arregla 10 bugs.',s=>cnt(s,'bug')>=10],
   ['fill10','🧩','Rellenahuecos','Completa 10 huecos de código correctamente.',s=>cnt(s,'fill')>=10],
   ['boss3','🏰','Tres jefes caídos','Derrota a 3 jefes de isla.',s=>(s.bossesDone||0)>=3],
   ['project1','🧪','Proyecto terminado','Termina tu primer mini-proyecto del Laboratorio.',s=>projs(s)>=1],
   ['project3','🧰','Tres proyectos','Termina 3 mini-proyectos del Laboratorio.',s=>projs(s)>=3],
   ['streak14','🔥','Dos semanas seguidas','Mantén una racha de 14 días.',s=>(s.streak||0)>=14],
   ['world1','🤖','Primer nivel de Mundo vivo','Guía a Bit hasta la meta por primera vez.',s=>lvDone(s,'world')>=1],
   ['world8','🗺️','Piloto de Bit','Completa 8 niveles de Mundo vivo.',s=>lvDone(s,'world')>=8],
   ['chest5','🎁','Cazatesoros','Abre 5 cofres.',s=>cnt(s,'chests')>=5],
   ['mini3','🎮','Jugón','Juega 3 partidas de minijuegos.',s=>minis(s)>=3],
   ['web1','🌐','Constructor de la web','Escribe tu primera página con HTML y CSS.',s=>cnt(s,'webcode')>=1],
   ['bonus1','⏳','Hora extra','Activa la Hora extra por primera vez.',s=>cnt(s,'bonus')>=1],
   ['shield1','🛡️','Racha protegida','Consigue un escudo de racha.',s=>(s.shields||0)>=1],
   ['islands6','🏝️','Explorador de islas','Completa al menos un nivel en 6 islas distintas.',s=>isl(s)>=6],
  ].forEach(a=>BADGES.push({id:a[0],emoji:a[1],icon:a[1],name:a[2],desc:a[3],check:a[4]}));
})();

/* ============================================================
   BANCO AMPLIADO — 12 preguntas por tema (nivel 1 → 12)
   ============================================================ */
const Q_AGENT = [
 /* ---------------- JavaScript ---------------- */
 {id:'js_01',track:'js',lang:'JS',code:'¿Qué palabra clave declara una variable que no puede reasignarse?',isText:true,opts:['var','let','const','mutable'],ans:2,exp:'const fija el vínculo: reasignarlo lanza TypeError. let sí se puede reasignar y var tiene reglas más laxas.'},
 {id:'js_02',track:'js',lang:'JS',code:'console.log(typeof "42")',opts:['"number"','"string"','"object"','"undefined"'],ans:1,exp:'typeof devuelve el tipo en forma de texto. "42" es texto; para obtener un número necesitas Number("42").'},
 {id:'js_03',track:'js',lang:'JS',code:'console.log(1 === "1")',opts:['true','false','"1"','NaN'],ans:1,exp:'=== exige mismo tipo y mismo valor. 1 es número y "1" es texto, así que da false (con == sería true).'},
 {id:'js_04',track:'js',lang:'JS',code:'¿Cuál de estos valores es FALSY (se evalúa como false)?',isText:true,opts:['[]','" "','0','"0"'],ans:2,exp:'Los falsy son 0, "", null, undefined, NaN y false. El array vacío y "0" son truthy porque son objetos/texto no vacíos.'},
 {id:'js_05',track:'js',lang:'JS',code:'const f = () => this;',opts:['Al objeto donde se DEFINIÓ la flecha (ámbito léxico)','Al objeto que llama a la función','Al objeto global, siempre',' Siempre a undefined'],ans:0,exp:'Las funciones flecha no tienen this propio: heredan el del ámbito en el que se crearon.'},
 {id:'js_06',track:'js',lang:'JS',code:'¿Qué es un closure (cierre)?',isText:true,opts:['Una función que recuerda las variables del ámbito donde se creó','Un bloque de código repetido','Un tipo de variable','Un bucle dentro de una función'],ans:0,exp:'Gracias a un closure un contador interno puede vivir entre llamadas: cada llamada "recuerda" su propio estado.'},
 {id:'js_07',track:'js',lang:'JS',code:'console.log([1,2,3].reduce((a,b)=>a+b))',opts:['3','6','[1,2,3]','undefined'],ans:1,exp:'reduce acumula todos los elementos y devuelve un único valor: 1+2+3 = 6.'},
 {id:'js_08',track:'js',lang:'JS',code:'¿Qué método devuelve el PRIMER elemento que cumple una condición?',isText:true,opts:['find','filter','some','includes'],ans:0,exp:'find devuelve el elemento; filter devuelve un array con todos los que cumplen; some devuelve true/false.'},
 {id:'js_09',track:'js',lang:'JS',code:'const { nombre, edad } = usuario',opts:['Crea variables con esas propiedades del objeto','Copia el objeto en otro','Añade propiedades que no existían','No hace nada'],ans:0,exp:'La desestructuración extrae por nombre las propiedades del objeto en una sola línea.'},
 {id:'js_10',track:'js',lang:'JS',code:'¿Qué hace await?',isText:true,opts:['Espera a que una promesa se resuelva y devuelve su valor','Pausa todo el programa','Crea un array','Genera un error'],ans:0,exp:'await solo funciona dentro de una función async y extrae el valor resuelto de la promesa.'},
 {id:'js_11',track:'js',lang:'JS',code:'¿Cuál es la diferencia entre un array y un objeto?',isText:true,opts:['El array es una lista indexada; el objeto un mapa clave-valor','Son exactamente lo mismo','El array solo guarda números','El objeto no puede tener métodos'],ans:0,exp:'El array guarda elementos ordenados por índice (0,1,2…); el objeto guarda propiedades con nombre.'},
 {id:'js_12',track:'js',lang:'JS',code:'¿Qué define una class en JavaScript?',isText:true,opts:['Una plantilla para crear objetos con sus métodos','Un tipo de array especial','Una función asíncrona','Un bloque de estilo'],ans:0,exp:'class es azúcar sintáctico sobre prototipos: define el constructor y los métodos que compartirán las instancias.'},

 /* ---------------- Python ---------------- */
 {id:'py_01',track:'py',lang:'Python',code:'¿Cuál es la diferencia entre una lista y una tupla?',isText:true,opts:['La tupla es inmutable; la lista se puede modificar','La lista no tiene orden','Son idénticas','La tupla solo admite números'],ans:0,exp:'La tupla es inmutable: no se puede cambiar tras crearla. Por eso es más rápida y puede usarse como clave de diccionario.'},
 {id:'py_02',track:'py',lang:'Python',code:'usuario["nombre"]',opts:['Accede al valor de la clave "nombre" del diccionario','Accede al segundo elemento','Crea un diccionario','Da error siempre'],ans:0,exp:'En un diccionario se accede por clave con corchetes. Si la clave no existe salta un KeyError; usa .get(clave, defecto) para evitarlo.'},
 {id:'py_03',track:'py',lang:'Python',code:'¿Cómo se crea una lista vacía en Python?',isText:true,opts:['[] o list()','{}','new Array()','None'],ans:0,exp:'[] y list() crean listas vacías. {} es un diccionario vacío y None es la ausencia de valor.'},
 {id:'py_04',track:'py',lang:'Python',code:'nombre = "Ana"\nf"Hola, {nombre}"',opts:['Una f-string: una cadena con {} que se sustituye por la variable','Un comentario','Un formato de fecha','Una función'],ans:0,exp:'Las f-strings permiten interpolar variables y expresiones dentro de una cadena de forma legible.'},
 {id:'py_05',track:'py',lang:'Python',code:'for i, valor in enumerate(lista):',opts:['Recorre la lista devolviendo índice y valor','Recorre solo los valores pares','Ordena la lista','Crea un diccionario'],ans:0,exp:'enumerate() empareja cada elemento con su posición, sin necesidad de un contador manual.'},
 {id:'py_06',track:'py',lang:'Python',code:'lista.append(x)  vs  lista.extend(otros)',opts:['append añade UN elemento; extend añade varios','append añade varios; extend añade uno','Son idénticas','extend crea una copia'],ans:0,exp:'append("a", "b") no vale: espera un único argumento. extend([1,2]) concatena todos los elementos.'},
 {id:'py_07',track:'py',lang:'Python',code:'@decorador\ndef funcion(): ...',opts:['Una función que envuelve a otra para ampliar su comportamiento','Una clase','Un bucle','Un import'],ans:0,exp:'El decorador recibe la función y devuelve otra (normalmente la envuelve con código extra).'},
 {id:'py_08',track:'py',lang:'Python',code:'try:\n  risky()\nexcept ValueError as e:\n  ...',opts:['Permite gestionar un error sin romper el programa','Repite el bloque hasta que funcione','Crea una clase','Importa un módulo'],ans:0,exp:'try/except captura la excepción concreta indicada y permite seguir con un plan B.'},
 {id:'py_09',track:'py',lang:'Python',code:'a is b   vs   a == b',opts:['is compara identidad (el mismo objeto); == compara valor','No hay diferencia','is es más rápido siempre','== solo funciona con números'],ans:0,exp:'"a" is "a" puede ser False si son cadenas distintas con el mismo contenido; == compara lo que contienen.'},
 {id:'py_10',track:'py',lang:'Python',code:'def f(*args, **kwargs):',opts:['args agrupa los posicionales extra en una tupla; kwargs los de palabra clave en un dict','Repite la función','Crea una lista y un dict fijos','Nada especial'],ans:0,exp:'*args y **kwargs permiten funciones con número variable de argumentos.'},
 {id:'py_11',track:'py',lang:'Python',code:'class Perro:\n    def __init__(self, nombre):',opts:['Define una plantilla de objetos; __init__ prepara cada instancia','Un comentario','Una función que no usa','Un bucle'],ans:0,exp:'__init__ se ejecuta al crear el objeto y normalmente guarda sus atributos con self.'},
 {id:'py_12',track:'py',lang:'Python',code:'def cuenta():\n    i = 0\n    while True:\n        i += 1\n        yield i',opts:['Es un generador: produce valores bajo demanda sin cargar todo en memoria','Es una clase','Ordena la lista','Formatea texto'],ans:0,exp:'Con yield la función devuelve un generador: cada next() produce el siguiente valor y sigue donde se quedó.'},

 /* ---------------- CSS ---------------- */
 {id:'css_01',track:'css',lang:'CSS',code:'¿Qué es el "box model" de CSS?',isText:true,opts:['Cada elemento es una caja con contenido, padding, borde y margen','Cada elemento es una tabla','Solo hay dos capas','Es un tipo de variable'],ans:0,exp:'Contenido → padding → borde → margen. El ancho total depende de cómo sumes esas cuatro partes.'},
 {id:'css_02',track:'css',lang:'CSS',code:'¿Qué selector apunta a un elemento por su id?',isText:true,opts:['#id',' .id','id','*id'],ans:0,exp:'El # precede al id y el . a las clases. El id es único en la página.'},
 {id:'css_03',track:'css',lang:'CSS',code:'box-sizing: border-box;',opts:['El ancho declarado incluye padding y borde','Quita el margen','Fija la altura','Oculta el desbordamiento'],ans:0,exp:'Con border-box el width es el tamaño final de la caja: mucho más predecible al maquetar.'},
 {id:'css_04',track:'css',lang:'CSS',code:'¿Qué controla justify-content en Flexbox?',isText:true,opts:['La distribución de los hijos en el eje principal','El eje secundario','El z-index','El color de fondo'],ans:0,exp:'En flex horizontal el eje principal es horizontal; en column, vertical. align-items hace el resto.'},
 {id:'css_05',track:'css',lang:'CSS',code:'¿Qué selector elige los HIJOS DIRECTOS de un div?',isText:true,opts:['div > p','div p','div + p','div ~ p'],ans:0,exp:'> es el combinador de hijo directo; el espacio es descendiente (cualquier nivel) y + / ~ son hermanos.'},
 {id:'css_06',track:'css',lang:'CSS',code:'¿Para qué sirve la propiedad gap en Grid o Flex?',isText:true,opts:['Para el espacio entre los hijos','Para el margen externo de la caja','Para el borde','Para el relleno interno del contenedor'],ans:0,exp:'gap separa los hijos entre sí sin necesidad de margins que se accumulan en los bordes.'},
 {id:'css_07',track:'css',lang:'CSS',code:'¿Para qué sirve z-index?',isText:true,opts:['Para el orden de apilamiento de elementos posicionados','Para el tamaño','Para la opacidad','Para el color del texto'],ans:0,exp:'Solo afecta a elementos posicionados (o con flex/grid order): un número mayor se dibuja encima.'},
 {id:'css_08',track:'css',lang:'CSS',code:'¿Cuál es la diferencia entre rem y px?',isText:true,opts:['rem es relativo a la fuente de la raíz; px son píxeles fijos','rem no existe','px es relativo y rem absoluto','Son iguales'],ans:0,exp:'1rem = el tamaño de fuente del html (16 px por defecto). Con rem el texto escala con las preferencias del usuario.'},
 {id:'css_09',track:'css',lang:'CSS',code:'@media (max-width: 700px) { ... }',opts:['Aplica reglas según el tamaño de la pantalla','Es un selector','Es una propiedad','Es un framework'],ans:0,exp:'Una media query hace el diseño adaptable: cambias el layout cuando el viewport es estrecho.'},
 {id:'css_10',track:'css',lang:'CSS',code:'position: sticky;',opts:['Se comporta como normal hasta que su contenedor se mueve, y entonces queda fijo','Siempre fijo a la ventana','Nunca se mueve','Oculta el elemento'],ans:0,exp:'Es la base de las cabeceras pegajosas: top: 0 hace que se detenga al hacer scroll.'},
 {id:'css_11',track:'css',lang:'CSS',code:'¿Cómo logras un texto que responde al tamaño de pantalla sin media queries?',isText:true,opts:['Con clamp() y unidades relativas (%, vw, rem)','Con position: absolute','Con z-index','Con display: none'],ans:0,exp:'clamp(min, preferido, max) deja que el texto fluya entre un tamaño mínimo y uno máximo sin saltos.'},
 {id:'css_12',track:'css',lang:'CSS',code:'¿Qué es la cascada en CSS?',isText:true,opts:['El orden en que se resuelven las reglas; gana la última si la especificidad empata','La jerarquía del HTML','El orden del DOM','El orden de carga de los archivos'],ans:0,exp:'Si dos reglas empatan en especificidad, gana la que aparece después en la hoja de estilos.'},

 /* ---------------- Datos / SQL ---------------- */
 {id:'data_01',track:'data',lang:'SQL',code:'¿Qué hace la cláusula SELECT?',isText:true,opts:['Pide columnas y filas de una tabla','Inserta filas','Borra filas','Actualiza valores'],ans:0,exp:'SELECT es la lectura; INSERT, UPDATE y DELETE son las de escritura.'},
 {id:'data_02',track:'data',lang:'SQL',code:'¿Qué es una clave primaria?',isText:true,opts:['Una columna (o conjunto) que identifica de forma única cada fila','Una columna que se puede repetir','Una regla de formato','Un tipo de índice'],ans:0,exp:'La clave primaria no se puede repetir ni quedar vacía: es la identidad de la fila.'},
 {id:'data_03',track:'data',lang:'SQL',code:'¿Qué es una clave foránea?',isText:true,opts:['Una columna que referencia la clave primaria de otra tabla','Una clave que se genera sola','Un índice único','Una vista'],ans:0,exp:'Mantiene la integridad referencial: no puedes insertar una orden de un usuario que no existe.'},
 {id:'data_04',track:'data',lang:'SQL',code:'¿Qué efecto tiene crear un índice?',isText:true,opts:['Acelera las búsquedas a cambio de más espacio y escrituras más lentas','Ordena siempre la tabla','Impide duplicados','Reduce el tamaño de la tabla'],ans:0,exp:'Un índice es como el índice de un libro: buscar es más rápido, pero actualizar cada fila tiene coste.'},
 {id:'data_05',track:'data',lang:'SQL',code:'¿Qué significa ACID en una transacción?',isText:true,opts:['Atomicidad, Consistencia, Aislamiento y Durabilidad','Una marca de agua del motor','Un tipo de consulta','Un formato de fecha'],ans:0,exp:'Las cuatro garantías que hacen fiable una transacción: o pasa todo, o no pasa nada.'},
 {id:'data_06',track:'data',lang:'SQL',code:'BEGIN; UPDATE a; UPDATE b; COMMIT;',opts:['Un grupo de operaciones que se aplica todo o nada','Una consulta de lectura','Un índice','Un trigger'],ans:0,exp:'Si algo falla a mitad, el ROLLBACK deja la base de datos como estaba.'},
 {id:'data_07',track:'data',lang:'SQL',code:'LEFT JOIN vs INNER JOIN',opts:['LEFT JOIN conserva todas las filas de la tabla izquierda, aun sin coincidencia','Son idénticos','LEFT JOIN solo funciona con dos columnas','INNER JOIN nunca devuelve filas'],ans:0,exp:'LEFT JOIN devuelve NULL en las columnas de la derecha cuando no hay coincidencia: ideal para listados completos.'},
 {id:'data_08',track:'data',lang:'SQL',code:'SELECT * FROM t WHERE id IN (SELECT id FROM otra)',opts:['Una subconsulta: una consulta anidada dentro de otra','Un índice','Una vista materializada','Un trigger'],ans:0,exp:'La subconsulta se ejecuta primero y su resultado filtra la consulta principal.'},
 {id:'data_09',track:'data',lang:'SQL',code:'¿Qué busca la normalización?',isText:true,opts:['Organizar los datos para reducir redundancia y dependencias','Duplicar datos para-speed','Evitar índices','Ordenar por fecha'],ans:0,exp:'Cada forma normal reduce la redundancia y hace que las actualizaciones no se contradigan.'},
 {id:'data_10',track:'data',lang:'SQL',code:'¿Qué garantiza la integridad referencial?',isText:true,opts:['Que no haya referencias a filas que no existen','Que los valores sean únicos','Que la tabla esté ordenada','Que las consultas sean rápidas'],ans:0,exp:'La clave foránea impide guardar un id de usuario o producto que no está en su tabla.'},
 {id:'data_11',track:'data',lang:'SQL',code:'CREATE VIEW resumen AS SELECT ...',opts:['Una consulta guardada que se usa como una tabla de solo lectura','Una tabla física duplicada','Un índice','Un permiso'],ans:0,exp:'La vista no guarda datos: recalcula la consulta cada vez, así que siempre está al día.'},
 {id:'data_12',track:'data',lang:'SQL',code:'WITH ranked AS (SELECT ...) SELECT * FROM ranked',opts:['Un CTE: una consulta con nombre reutilizable dentro de otra','Una subconsulta mal formada','Un índice temporal','Una transacción'],ans:0,exp:'El CTE hace legible una consulta compleja y evita copiarte subconsultas largas.'},

 /* ---------------- APIs ---------------- */
 {id:'api_01',track:'api',lang:'API',code:'¿Qué significa HTTP?',isText:true,opts:['HyperText Transfer Protocol','High Transfer Text Process','Un lenguaje de programación','Un sistema de bases de datos'],ans:0,exp:'HTTP es el protocolo con el que el cliente y el servidor intercambian mensajes.'},
 {id:'api_02',track:'api',lang:'API',code:'¿Qué método HTTP se usa para LEER un recurso?',isText:true,opts:['GET','POST','DELETE','PATCH'],ans:0,exp:'GET pide, POST crea, PUT/PATCH actualizan y DELETE borra.'},
 {id:'api_03',track:'api',lang:'API',code:'¿Qué método HTTP se usa para CREAR un recurso nuevo?',isText:true,opts:['POST','GET','HEAD','OPTIONS'],ans:0,exp:'POST envía datos para que el servidor cree el recurso. Suele devolver un 201 con el nuevo recurso.'},
 {id:'api_04',track:'api',lang:'API',code:'Una API responde con el código HTTP 404',opts:['El recurso no existe','Todo correcto','No tienes permiso','Error interno del servidor'],ans:0,exp:'404 = Not Found. Si es un 403 es que no tienes permiso; un 401, que no estás autenticado.'},
 {id:'api_05',track:'api',lang:'API',code:'Una API responde con el código HTTP 401',opts:['No estás autenticado: falta o caduca el token','No tienes permiso sobre ese recurso','El servidor falló','El recurso no existe'],ans:0,exp:'401 significa "no sé quién eres" (falta autenticación). 403 significa "sé quién eres pero no puedes".'},
 {id:'api_06',track:'api',lang:'API',code:'Authorization: Bearer eyJhbGciOi...',opts:['Un token de acceso que demuestra quién eres','El tipo de contenido del cuerpo','El nombre del servidor','La versión de la API'],ans:0,exp:'Bearer significa que el cliente manda el token y el servidor lo valida (típicamente un JWT).'},
 {id:'api_07',track:'api',lang:'API',code:'¿Qué es JSON?',isText:true,opts:['Un formato de texto para datos estructurados (objetos y arrays)','Un lenguaje de programación','Un protocolo de red','Un sistema de ficheros'],ans:0,exp:'Es texto plano con clave-valor: fácil de generar en cualquier lenguaje y de leer en el navegador.'},
 {id:'api_08',track:'api',lang:'API',code:'Una llamada desde el navegador es bloqueada por CORS',opts:['El navegador no permite que otra origen lea la respuesta sin permiso del servidor','La API está caída','Falta el token','La URL está mal escrita'],ans:0,exp:'CORS es un mecanismo del navegador: el servidor debe responder con Access-Control-Allow-Origin para permitir el origen.'},
 {id:'api_09',track:'api',lang:'API',code:'GET /api/usuarios?pagina=2&limite=20',opts:['Ejemplo de paginación: no traes todos los registros de golpe','Un filtro por nombre','Una ordenación','Una petición eliminada'],ans:0,exp:'Paginar es obligatorio cuando hay muchos datos: la respuesta sigue siendo ligera y rápida.'},
 {id:'api_10',track:'api',lang:'API',code:'Un PUT a la misma URL dos veces deja el recurso en el mismo estado',opts:['Es idempotente: repetir la misma petición no cambia el resultado','Falla la segunda vez','Siempre crea un recurso nuevo','Solo funciona con GET'],ans:0,exp:'GET, PUT y DELETE son idempotentes; POST no lo es. Eso permite reintentar con seguridad.'},
 {id:'api_11',track:'api',lang:'API',code:'Una API responde con 429 Too Many Requests',opts:['Has superado el límite de peticiones: haz una pausa y reintenta','La URL no existe','Faltan permisos','El servidor está sobrecargado siempre'],ans:0,exp:'El rate limit protege la API. Suele indicar cuántos segundos esperar en la cabecera Retry-After.'},
 {id:'api_12',track:'api',lang:'API',code:'Reintentar una petición que falla con backoff exponencial',opts:['Espera cada vez más entre reintentos para no saturar el servidor','Reintenta sin parar','Ignora los errores','Cambia el método a POST'],ans:0,exp:'Empezar rápido y espirar cada vez evita la avalancha de reintentos (thundering herd) cuando el servicio vuelve.'},

 /* ---------------- POO ---------------- */
 {id:'oop_01',track:'oop',lang:'OOP',code:'class Coche:\n    def __init__(self, color): ...',opts:['Una plantilla que describe cómo crear objetos de ese tipo','Un tipo de variable','Una función sin efecto','Una tabla de base de datos'],ans:0,exp:'La clase define la estructura (atributos) y el comportamiento (métodos) de sus instancias.'},
 {id:'oop_02',track:'oop',lang:'OOP',code:'mi_coche = Coche("rojo")',opts:['Crea una instancia (un objeto concreto) de la clase Coche','Define una clase nueva','Llama a un método estático','Borra la clase'],ans:0,exp:'La instancia tiene sus propios valores de atributos pero comparte los métodos de la clase.'},
 {id:'oop_03',track:'oop',lang:'OOP',code:'class Coche:\n    ...\nclass CocheElectrico(Coche):\n    ...',opts:['Herencia: la subclase reutiliza y amplía lo de la clase padre','Polimorfismo','Encapsulamiento','Abstracción'],ans:0,exp:'La herencia evita repetir código: el hijo hereda atributos y métodos del padre.'},
 {id:'oop_04',track:'oop',lang:'OOP',code:'Cada clase implementa speak() de forma distinta pero la llamada es la misma',opts:['Polimorfismo: una misma interfaz, comportamientos distintos','Herencia','Serialización','Compilación'],ans:0,exp:'El polimorfismo permite tratar objetos distintos de la misma forma sin saber su clase real.'},
 {id:'oop_05',track:'oop',lang:'OOP',code:'class Cuenta:\n    def __init__(self): self._saldo = 0\n    def saldo(self): return self._saldo',opts:['Encapsulamiento: el estado interno se oculta detrás de una interfaz','Herencia','Polimorfismo','Serialización'],ans:0,exp:'Con el prefijo _ se marca la intención de uso interno; quien la usa llama a saldo() y no toca el dato.'},
 {id:'oop_06',track:'oop',lang:'OOP',code:'Una clase abstracta que define QUÉ hay que hacer pero no CÓMO',opts:['Abstracción','Encapsulamiento','Herencia múltiple','Polimorfismo'],ans:0,exp:'La abstracción oculta la complejidad: el que la usa sabe qué hace, no cómo está implementada.'},
 {id:'oop_07',track:'oop',lang:'OOP',code:'class Motor:\n    ...\nclass Coche:\n    def __init__(self): self.motor = Motor()',opts:['Composición: un objeto está formado por otros objetos','Herencia','Abstracción','Serialización'],ans:0,exp:'La composición suele preferirse a la herencia: acopla menos y se puede cambiar la pieza.'},
 {id:'oop_08',track:'oop',lang:'OOP',code:'¿Qué significa la "S" de SOLID?',isText:true,opts:['Single Responsibility: una clase, una responsabilidad','Subclassing: siempre heredar','Static: todo debe ser estático','Syntax: sintaxis estricta'],ans:0,exp:'Una clase que hace una sola cosa es más fácil de entender, probar y cambiar.'},
 {id:'oop_09',track:'oop',lang:'OOP',code:'Un objeto se registra como oyente y recibe avisos cuando el estado del emisor cambia',opts:['Patrón Observador','Patrón Singleton','Patrón Factory','Patrón Strategy'],ans:0,exp:'Es la base del event listener del navegador, de las colas de mensajes y de los frameworks reactivos.'},
 {id:'oop_10',track:'oop',lang:'OOP',code:'Una clase que garantiza que solo exista una instancia en todo el programa',opts:['Patrón Singleton','Patrón Observador','Patrón Factory','Patrón Decorador'],ans:0,exp:'Útil para recursos únicos (configuración, conexión). Con cuidado: introduce estado global.'},
 {id:'oop_11',track:'oop',lang:'OOP',code:'crear("factura") devuelve una Factura o una FacturaRecta según el tipo',opts:['Patrón Factory: crea objetos sin acoplarse a la clase concreta','Patrón Singleton','Patrón Strategy','Patrón Observer'],ans:0,exp:'El código que llama pide "una factura" sin saber qué clase concreta se va a instanciar.'},
 {id:'oop_12',track:'oop',lang:'OOP',code:'class Servicio:\n    def __init__(self, repo): self.repo = repo',opts:['Inyección de dependencias: las dependencias se reciben desde fuera','Herencia','Polimorfismo','Serialización'],ans:0,exp:'Al recibir el repositorio por parámetro puedes cambiarlo (por un mock en los tests) sin tocar la clase.'},
];

/* ============================================================
   QUESTIONS — Índice maestro
   ============================================================ */
const ALL_QUESTIONS = [].concat(Q_CORE, Q_JS, Q_PY, Q_CSS, Q_DATA, typeof Q_AGENT!=='undefined'?Q_AGENT:[], Q_EXTRA);
const QBY_ID = {};
ALL_QUESTIONS.forEach(q=>{ QBY_ID[q.id]=q; });

