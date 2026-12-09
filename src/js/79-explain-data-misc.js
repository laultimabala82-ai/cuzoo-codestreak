/* Explicaciones: retoques, proyectos y jefes. */
cqExplain({
'v8-a-buc-p1':{why:'El bucle suma i en cada vuelta: 1 + 2 + 3 + 4 = **10**. La condición i <= 4 incluye el 4, por eso hay 4 vueltas.',whyNot:{'6':'6 sería 1 + 2 + 3: faltaría la vuelta con i = 4.','24':'24 es 1 × 2 × 3 × 4: aquí se suma, no se multiplica.'}}
}, {force:true});
cqExplain({
'n7-lab-tarjeta-proj':'Una tarjeta web combina estructura (HTML), contenido y estilo (CSS). Construirla por partes te enseña a separar esas tres capas.',
'n7-lab-prop-proj':'Dividir un problema en funciones pequeñas que se reutilizan (propina, total, porPersona) hace el programa más fácil de probar y de entender.',
'n7-lab-adiv-proj':'El juego junta comparaciones (pista), validación de entradas y un bucle que cuenta intentos: tres ideas básicas combinadas en un solo programa.',
'n7-lab-bot-proj':'Un bot sencillo decide la respuesta con condiciones (if) sobre el texto del mensaje y aplica esa decisión a una lista con map.',
'n7-lab-tar-proj':'Trabajar sin modificar la lista original (con spread, map y filter) evita errores difíciles de rastrear: cada función devuelve una lista nueva.',
'n7-lab-conv-proj':'Un conversor es una función por cada fórmula más una que elige cuál usar. Separar las responsabilidades hace fácil añadir más conversiones.',
'v8-e-hito-web-proj':'Una página interactiva separa lo que se ve (HTML), cómo se ve (CSS) y lo que hace (lógica pura). Probar la lógica sola permite estar seguro de que funciona.',
'v8-e-hito-juego-proj':'Un juego se construye con reglas claras (funciones puras), un estado (el marcador) y una pantalla. Si las reglas están bien probadas, la interfaz solo las conecta.',
'n7-js-boss-act':'Este jefe repasa lo básico de JavaScript: leer código, arreglar errores y escribir funciones. Cada ronda te dice por qué su respuesta era la correcta.',
'n7-py-boss-act':'Este jefe repasa lo esencial de Python: sangría, bucles, listas y funciones. Cada ronda explica su respuesta.',
'n7-data-boss-act':'Este jefe repasa SQL: SELECT, WHERE, GROUP BY y JOIN. Cada ronda explica por qué la consulta correcta funciona.',
'n7-html-boss-act':'Este jefe repasa HTML semántico, enlaces, listas y formularios. Cada ronda explica su respuesta.',
'n7-css-boss-act':'Este jefe repasa selectores, el modelo de caja y flexbox. Cada ronda explica su respuesta.',
'n7-api-boss-act':'Este jefe repasa peticiones HTTP, rutas REST, JSON y fetch. Cada ronda explica su respuesta.',
'n7-oop-boss-act':'Este jefe repasa clases, this, herencia y encapsulación. Cada ronda explica su respuesta.',
'n7-dbg-boss-act':'Este jefe repasa cómo leer errores y depurar paso a paso. Cada ronda explica su respuesta.',
'n7-algo-boss-act':'Este jefe repasa búsqueda, contadores, recursión y lógica paso a paso. Cada ronda explica su respuesta.',
'n7-world-boss-act':'Este jefe repasa bucles, decisiones y funciones moviendo a Bit. Cada ronda explica su solución.'
});
(function(){
  /* BUG_QS (retos de Arena) con explicaciones demasiado cortas */
  BUG_QS.forEach(q=>{
    if(q.exp==='Es length, no lenght.') q.exp='La propiedad se llama **length**. JavaScript no avisa del typo: busca "lenght", no existe y devuelve undefined.';
    if(q.exp==='1 + undefined = NaN.') q.exp='obj["c"] no existe y vale undefined. Al sumar 1 + undefined el resultado es **NaN** (no es un número).';
  });
})();
