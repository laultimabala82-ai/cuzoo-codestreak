/* Tutor local: explica un fallo con reglas (sin red). Tono amable, nunca culpa. */
(function(){
const MAXC = 160, CODE_MAX = 5000, TXT_MAX = 2000;
const BAD_WORDS = /mal|error tuyo|incorrecto|fallaste|culpa|torpe/i;
const cut = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const note = (title, why, tryThis) => ({ title: cut(title, 60), why: cut(why, MAXC), tryThis: cut(tryThis, MAXC) });
const safeName = n => (/^[A-Za-z_$][\w$]*$/.test(n || '') && !BAD_WORDS.test(n)) ? n : null;
const isNum = v => typeof v === 'number' && isFinite(v);
const same = (a, b) => { try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; } };
const nil = v => v === undefined || v === null;

function compileSafe(src){
  src = String(src == null ? '' : src);
  if (!src || src.length > 200) return null;
  if (/\([^)]*[+*][^)]*\)\s*[+*{]/.test(src)) return null;   // cuantificadores anidados (ReDoS)
  try { return new RegExp(src, 'i'); } catch (e) { return null; }
}
function currentRung(ctx){
  if (isNum(ctx.rung)) return ctx.rung;
  try {
    if (typeof state !== 'undefined' && state && state.rung) {
      const v = state.rung[ctx.track];
      if (isNum(+v) && +v > 0) return +v;
    }
  } catch (e) {}
  return 3;
}
/* Cuenta delimitadores ignorando cadenas y comentarios */
function balance(code){
  const stack = [], pairs = { ')': '(', ']': '[', '}': '{' };
  let i = 0, extra = null;
  while (i < code.length) {
    const c = code[i], n = code[i + 1];
    if (c === '/' && n === '/') { while (i < code.length && code[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? code.length : e + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      i++;
      while (i < code.length && code[i] !== c && !(c !== '`' && code[i] === '\n')) { if (code[i] === '\\') i++; i++; }
      i++; continue;
    }
    if ('([{'.includes(c)) stack.push(c);
    else if (pairs[c]) { if (stack[stack.length - 1] === pairs[c]) stack.pop(); else if (!extra) extra = c; }
    i++;
  }
  return { open: stack.length ? stack[stack.length - 1] : null, extra };
}
const NAMES = { '(': 'un paréntesis (', '[': 'un corchete [', '{': 'una llave {', ')': 'un paréntesis )', ']': 'un corchete ]', '}': 'una llave }' };
const CLOSE = { '(': ')', '[': ']', '{': '}' };

function generic(ctx, hiddenOnly, hadError){
  const low = currentRung(ctx) <= 3;
  if (hiddenOnly) return note('Un caso que aún no ves', 'Tu código pasa lo que ves, pero un caso extra todavía no coincide.',
    low ? 'Piensa en valores raros: 0, vacío o negativos, y revisa que tu código los cubra.' : 'Prueba límites: 0, vacío, negativos.');
  if (hadError) return note('El programa se detuvo', 'Algo impidió que tu código terminara de ejecutarse.',
    low ? 'Lee el aviso con calma, ve a la línea que nombra y compara con el ejemplo del enunciado.' : 'Revisa la línea que nombra el aviso.');
  return note('Casi: aún no coincide', 'Tu código se ejecuta, pero el resultado todavía no es el esperado.',
    low ? 'Compara lo esperado y lo obtenido en el primer test que falla y busca dónde empiezan a diferir.' : 'Compara esperado y obtenido en el primer test que falla.');
}

function matchNotes(notes, hay){
  for (const n of notes) {
    if (!n || typeof n !== 'object') continue;
    const re = compileSafe(n.match);
    if (!re) continue;
    if (hay.some(h => re.test(h))) return note(n.title || 'Pista', n.why || '', n.tryThis || '');
  }
  return null;
}

function explainError(ctx){
  ctx = ctx || {};
  const code = String(ctx.code == null ? '' : ctx.code).slice(0, CODE_MAX);
  const results = Array.isArray(ctx.results) ? ctx.results : [];
  const vis = results.filter(r => r && !r.hidden);
  const failing = results.filter(r => r && !r.pass);
  const failVis = failing.filter(r => !r.hidden);
  let err = ctx.error == null ? '' : String(ctx.error);
  if (!err) {
    const e = vis.find(r => typeof r.got === 'string' && /^Error: /.test(r.got) && !r.pass);
    if (e) err = e.got.slice(7);
  }
  err = err.slice(0, TXT_MAX);
  if (!err && !failing.length) return null;
  const f = failVis[0];
  const hiddenOnly = !err && !failVis.length;

  /* 1. notas propias de la actividad */
  if (Array.isArray(ctx.errorNotes) && ctx.errorNotes.length) {
    const hay = [err, code];
    failVis.forEach(r => { try { hay.splice(1, 0, cut(typeof r.got === 'string' ? r.got : JSON.stringify(r.got), TXT_MAX)); } catch (e) {} });
    const n = matchNotes(ctx.errorNotes.slice(0, 20), hay.filter(Boolean));
    if (n) return n;
  }

  /* 2. errores de ejecución */
  if (/timeout|tiempo/i.test(err)) return note('El bucle no termina', 'Tu código se quedó repitiendo sin parar, así que se detuvo.', 'Mira la condición del bucle: ¿hay algo dentro que la haga cambiar hasta ser falsa?');
  const und = err.match(/([\w$]+) is not defined/);
  if (und) {
    const nm = safeName(und[1]);
    return note('Esa variable no existe', nm ? 'No encuentro "' + nm + '": no está declarada o está escrita distinto.' : 'Usas un nombre que no está declarado o está escrito distinto.', 'Revisa mayúsculas y letras, o decláralo antes con let o const.');
  }
  if (/Assignment to constant/i.test(err)) return note('Una const no cambia', 'Una variable const guarda un valor fijo y no admite una nueva asignación.', 'Cambia esa const por let si su valor debe variar.');
  if (/is not a function/i.test(err)) return note('Eso no es una función', 'Intentas llamar con () algo que no es una función.', 'Revisa el nombre y quita los () si solo quieres leer un valor.');
  if (/Cannot read propert|Cannot set propert|of (undefined|null)/i.test(err)) return note('Acceso a algo vacío', 'Pides una propiedad de un valor que está vacío (undefined o null).', 'Comprueba que la variable tenga valor antes de usar el punto, o revisa de dónde viene.');
  const syntax = /SyntaxError|Unexpected|missing \)|Invalid or unexpected|Unterminated|Expected/i.test(err);
  const bal = balance(code);
  if (bal.open || bal.extra) {
    if (syntax || err) {
      return bal.open
        ? note('Hay algo sin cerrar', 'Falta cerrar ' + NAMES[bal.open] + ' con su pareja ' + CLOSE[bal.open] + '.', 'Recorre el código y empareja cada apertura con su cierre.')
        : note('Sobra un cierre', 'Hay ' + NAMES[bal.extra] + ' que no tiene su apertura.', 'Revisa cuál sobra o qué apertura se olvidó.');
    }
  }
  if (syntax) return note('Revisa la sintaxis', 'El código no se pudo leer: hay un símbolo o una palabra fuera de lugar.', 'Mira la línea que indica el aviso y busca comas, comillas o símbolos de más o de menos.');

  /* 3. reglas sobre el código */
  const cond = code.match(/\b(?:if|while)\s*\(([^()\n]*)\)/g) || [];
  for (const c of cond) {
    const inner = c.replace(/^[^(]*\(/, '').replace(/\)$/, '').replace(/[=!<>]=+|=>/g, '');
    if (/=/.test(inner)) return note('Asignar no es comparar', 'Dentro del if o while, un solo = guarda un valor; para comparar hace falta ===.', 'Cambia = por === en la condición.');
  }
  const decl = code.match(/function\s+([A-Za-z_$][\w$]*)\s*\(/) || code.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[\w$]+)\s*=>/);
  const hasReturn = /\breturn\b/.test(code);
  const noValue = f && (nil(f.got) || f.got === '');
  if (f && noValue && decl && !/\(/.test(String(f.name))) {
    const nm = decl[1], re = new RegExp('(^|[^\\w$.])' + nm.replace(/\$/g, '\\$') + '\\s*\\(', 'g');
    const calls = (code.match(re) || []).length - (/function\s+/.test(decl[0]) ? 1 : 0);
    if (calls <= 0) return note('Función sin llamar', 'Definir una función no la ejecuta: hasta que la llamas, no hace nada.', 'Invócala al final con su nombre y paréntesis' + (safeName(nm) ? ', por ejemplo ' + nm + '().' : '.'));
  }
  if (/\breturn\s+console\.log\b/.test(code) && (hiddenOnly || (f && nil(f.got)))) return note('console.log no devuelve', 'console.log muestra algo en pantalla, pero no entrega ningún valor a quien llama.', 'Devuelve el valor con return y deja console.log solo para probar.');
  if (decl && !hasReturn && (hiddenOnly ? false : (f && nil(f.got)))) {
    if (/console\.log/.test(code)) return note('console.log no devuelve', 'console.log muestra algo en pantalla, pero no entrega ningún valor a quien llama.', 'Devuelve el valor con return y deja console.log solo para probar.');
    return note('Falta un return', 'La función calcula pero no devuelve nada, así que quien la llama recibe undefined.', 'Escribe return seguido del valor que quieres entregar.');
  }

  /* 4. diferencias entre obtenido y esperado (solo resultados visibles) */
  if (f) {
    const g = f.got, w = f.want;
    const prim = v => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
    const numStr = (x, y) => typeof x === 'string' && isNum(y) && x.trim() !== '' && isFinite(+x);
    if (typeof g !== typeof w && prim(g) && prim(w) && (String(g).toLowerCase() === String(w).toLowerCase() || numStr(g, w) || numStr(w, g)))
      return note('Tipos distintos', 'El valor se parece, pero uno es texto y el otro número (o booleano); no son del mismo tipo.', 'Convierte con Number() o String(), o revisa si una suma mezcla texto con números.');
    if ((typeof g === 'string' && Array.isArray(w)) || (Array.isArray(g) && typeof w === 'string'))
      return note('Texto o lista', 'Un texto y una lista se parecen, pero no son lo mismo.', 'Usa split("") para pasar de texto a lista y join("") para volver.');
    if (typeof g === 'string' && typeof w === 'string') {
      if (g !== w && g.toLowerCase() === w.toLowerCase()) return note('Mayúsculas y minúsculas', 'El texto es casi igual, pero cambian mayúsculas o minúsculas.', 'Compara letra por letra o usa toUpperCase() o toLowerCase().');
      if (g !== w && g.replace(/\s+/g, '') === w.replace(/\s+/g, '')) return note('Sobran o faltan espacios', 'El contenido coincide; solo difieren los espacios o saltos de línea.', 'Revisa los espacios, o usa trim() para quitar los de los bordes.');
      if (g.length > 1 && g.split('').reverse().join('') === w) return note('Orden invertido', 'Tienes los mismos caracteres, pero en orden contrario.', 'Revisa en qué dirección recorres el texto.');
    }
    if (Array.isArray(g) && Array.isArray(w)) {
      if (g.length > 1 && !same(g, w) && same(g.slice().reverse(), w)) return note('Orden invertido', 'Tienes los mismos elementos, pero en orden contrario.', 'Revisa en qué dirección recorres la lista o si te falta un reverse().');
      if (g.length === w.length && !same(g, w) && same(g.map(x => JSON.stringify(x)).sort(), w.map(x => JSON.stringify(x)).sort())) return note('Orden distinto', 'Tienes los mismos elementos, pero en otro orden.', 'Revisa cómo ordenas o en qué orden los vas añadiendo.');
      if (Math.abs(g.length - w.length) === 1) return note('Te falta o sobra uno', 'Tu lista tiene un elemento más o menos de los esperados.', 'Revisa dónde empieza y dónde termina el recorrido, por ejemplo < frente a <=.');
    }
    if (isNum(g) && isNum(w) && Math.abs(g - w) === 1) return note('Te falta o sobra uno', 'Tu resultado se queda a uno de distancia del esperado.', 'Revisa dónde empieza y dónde termina tu cuenta, por ejemplo < frente a <= o 0 frente a 1.');
  }
  return generic(ctx, hiddenOnly, !!err);
}
window.explainError = explainError;
window.__tutorForbidden = BAD_WORDS;
})();
