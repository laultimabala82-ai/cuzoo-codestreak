/* Explicaciones: code (escribir una función). Parte 3 (hitos y primeros pasos). */
cqExplain({
'v8-d-hdr-code2':'Los nombres de las cabeceras no distinguen mayúsculas, así que se busca la clave "accept" pasando cada nombre a minúsculas, y se comprueba si el valor menciona "json" o acepta todo ("*/*").',
'v8-e-tdd-code2':'El múltiplo de 15 se comprueba primero: es el caso que cumple 3 y 5 a la vez. Si se probara el 3 antes, el 15 devolvería "Fizz". Un test por caso guía ese orden.',
'v8-e-hito-web-3':'Cada acción es un caso: mas suma 1, menos resta 1 con Math.max(0, ...) para no bajar de 0, y reset vuelve a 0. Una acción desconocida deja la cuenta igual.',
'v8-e-hito-web-4':'La lógica no modifica la lista original: devuelve una nueva con spread o filter. Antes de añadir, se limpia el texto con trim y se comprueba que no esté vacío ni repetido.',
'v8-e-hito-web-5':'Antes de meter texto de un usuario en HTML hay que **escaparlo** (& < >), si no podría colarse código. Después, map crea un <li> por elemento con su botón de quitar.',
'v8-e-hito-juego-1':'Un objeto "quién gana a quién" evita muchos if: gana[jugador] dice a qué le gana. Si el rival es esa jugada, gana; si es igual, empate; si no, pierde.',
'v8-e-hito-juego-2':'Math.random() da un número entre 0 y 1, y se divide ese intervalo en tres tercios iguales: así cada jugada tiene la misma probabilidad.',
'v8-e-hito-juego-3':'Se devuelve un marcador nuevo con {...marcador} y se suma 1 al contador que toca (usando una clave calculada). El original no se modifica.',
'v8-e-hito-juego-4':'Se comprueba si ganadas o perdidas alcanzaron el objetivo para decidir el ganador; mientras nadie llegue, devuelve null. Así el juego sabe cuándo termina.',
'cz-var-code':'let crea la variable, = guarda el valor y las comillas indican que "rojo" es un texto. Sin comillas, rojo sería un nombre de variable que no existe.',
'cz-types-code':'Un texto va entre comillas ("gato") y un número va sin ellas (4). Cada variable lleva su propio let y termina en punto y coma.',
'cz-math-code':'El ordenador calcula 4 * 3 antes de guardar el resultado: entradas vale 12. El asterisco es el símbolo de multiplicar.',
'cz-if-code':'if comprueba la condición temperatura > 25; con 30 se cumple, así que mensaje pasa a "calor". El else es el camino contrario.',
'cz-loop-code':'El for repite 5 veces (i de 0 a 4) y cada vuelta suma 1: estrellas pasa de 0 a 5.',
'cz-fn-code':'La función recibe n y return devuelve n * 3. Sin return no entregaría el resultado a quien la llama.',
'cz-ed-code1':'let crea la variable y las comillas hacen que "Madrid" sea un texto. Pulsar Probar comprueba tu código tantas veces como quieras.',
'cz-ed-code2':'let crea la variable vidas y el 3 va sin comillas porque es un número.',
'cz-err-code':'copia debe tomar el valor de la variable fruta, así que se escribe fruta sin comillas. Con comillas, copia guardaría el texto "fruta" y no "pera".',
'cz-help-code':'true es un valor booleano (verdadero) y se escribe sin comillas. Con comillas sería el texto "true", que no es lo mismo.'
});
