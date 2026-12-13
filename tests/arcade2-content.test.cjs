const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '53-arcade2-data.js'), 'utf8') +
  '\n;this.__x={' + ['CAFE_API', 'CAFE_RECIPES', 'CAFE_ORDERS', 'CAFE_UPS', 'cafeNorm', 'cafeSameCall', 'cafePick', 'cafeStars', 'cafeBuild', 'cafeSyntaxOK', 'cafeMaxTier', 'CAFE_PATIENCE'].join(',') + '};';
const ctx = vm.createContext({});
vm.runInContext(src, ctx);
const X = ctx.__x;

/* Emula lo que hace el Worker: prelude + código + llamadas, y compara en el "hilo principal". */
function runSpec(spec) {
  const c = vm.createContext({}); c.self = c;
  try { vm.runInContext(spec.prelude + '\n' + spec.code, c, { timeout: 1000 }); } catch (e) { return spec.tests.map(() => false); }
  return spec.tests.map((t) => { try { return JSON.stringify(vm.runInContext('(' + t.call + ')', c, { timeout: 1000 })) === JSON.stringify(t.want); } catch (e) { return false; } });
}
const cafeOK = (o, code, recipes) => {
  if (o.kind === 'call') return X.cafeSameCall(code, o);
  if (X.cafeSyntaxOK(o, code)) return false;
  if (o.must && !o.must.test(code)) return false;
  return runSpec(X.cafeBuild(o, code, recipes || Object.keys(X.CAFE_RECIPES))).every(Boolean);
};

test('café: datos de pedidos válidos (niveles, textos, soluciones)', () => {
  const O = X.CAFE_ORDERS;
  assert.ok(O.length >= 40, 'hay ' + O.length);
  assert.strictEqual(new Set(O.map((o) => o.id)).size, O.length);
  for (const t of [1, 2, 3, 4]) assert.ok(O.filter((o) => o.tier === t).length >= 6, 'nivel ' + t);
  for (const o of O) {
    assert.ok(o.say && o.say.length <= 90, o.id + ' say');
    assert.ok(o.why && o.why.length >= 12 && o.why.length <= 160, o.id + ' why');
    assert.ok(['call', 'run'].includes(o.kind));
    assert.ok(/^core\.[a-z-]+$/.test(o.concept));
  }
  assert.ok(X.CAFE_API.length >= 5);
});

test('café: cada pedido se resuelve con su solución de referencia y no con una entrada vacía', () => {
  for (const o of X.CAFE_ORDERS) {
    if (o.kind === 'call') {
      assert.ok(X.cafeSameCall(o.show, o), o.id + ' show');
      assert.ok(!X.cafeSameCall('', o), o.id + ' vacío');
      assert.doesNotThrow(() => new Function(o.show), o.id + ' sintaxis');
      for (const a of o.ok) assert.doesNotThrow(() => new Function(a), o.id + ' ' + a);
    } else {
      assert.ok(cafeOK(o, o.ref), o.id + ' ref: ' + o.ref);
      assert.ok(!cafeOK(o, ''), o.id + ' vacío');
      assert.ok(!cafeOK(o, '0'), o.id + ' cero');
      if (o.mode === 'fn') assert.ok(!cafeOK(o, 'function ' + o.name + '(){ return 1 }'), o.id + ' constante');
      if (o.mode === 'expr') {
        for (const s of o.scen) { const lit = JSON.stringify(s.want); if (o.scen.length > 1) assert.ok(!cafeOK(o, lit), o.id + ' literal'); }
      }
    }
  }
});

test('café: normalización de llamadas y atajos que no valen', () => {
  const o = X.CAFE_ORDERS.find((q) => q.show === 'cafe("grande", 2)');
  for (const ok of ['cafe("grande", 2)', "cafe('grande',2);", '  cafe( "grande" , 2 ) ']) assert.ok(X.cafeSameCall(ok, o), ok);
  for (const bad of ['cafe("grande")', 'cafe("grande", 3)', 'Cafe("grande", 2)', 'cafe(grande, 2)', 'cafe "grande" 2']) assert.ok(!X.cafeSameCall(bad, o), bad);
  const h = X.CAFE_ORDERS.find((q) => q.show === 'batir(huevos)');
  assert.ok(X.cafeSameCall('batir("huevos")', h));
});

test('café: variantes válidas de cuentas, funciones y bucles; trampas rechazadas', () => {
  const by = (s) => X.CAFE_ORDERS.find((q) => q.say.includes(s));
  const pc = by('precio y cantidad');
  assert.ok(cafeOK(pc, 'cantidad*precio')); assert.ok(!cafeOK(pc, '12')); assert.ok(!cafeOK(pc, 'precio + cantidad'));
  const fr = by('Si frio es verdadero');
  assert.ok(cafeOK(fr, 'if (frio) { servir("caliente") }')); assert.ok(cafeOK(fr, "if(frio) servir('caliente');"));
  assert.ok(!cafeOK(fr, 'servir("caliente")'), 'sin condición no vale');
  const dob = X.CAFE_ORDERS.find((q) => q.define === 'doble');
  assert.ok(cafeOK(dob, 'const doble = n => n * 2'));
  assert.ok(cafeOK(dob, 'function doble(n){ return n+n }'));
  assert.ok(!cafeOK(dob, 'function doble(n){ return 6 }'));
  const loop = X.CAFE_ORDERS.find((q) => q.say.includes('Hornea 3 bandejas'));
  assert.ok(cafeOK(loop, 'for (let i = 0; i < 3; i++) { hornear() }'));
  assert.ok(cafeOK(loop, 'let i=0; while(i<3){ hornear(); i++ }'));
  assert.ok(!cafeOK(loop, 'hornear(); hornear(); hornear()'), 'sin bucle no vale');
  assert.ok(!cafeOK(loop, 'for(let i=0;i<4;i++) hornear()'));
  assert.ok(!cafeOK(loop, 'while(true){}'), 'bucle infinito no se cuela');
  const exprOnly = by('Saluda');
  assert.ok(X.cafeSyntaxOK(exprOnly, '1); evil(('), 'no se permite colar sentencias');
});

test('café: elección de pedidos por día, recetas y estrellas', () => {
  let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) {
    const o = X.cafePick(1, {}, {}, rng); assert.strictEqual(o.tier, 1);
  }
  const seen = new Set();
  for (let i = 0; i < 600; i++) { const o = X.cafePick(4, {}, {}, rng); seen.add(o.tier); assert.ok(!o.recipe, 'sin receta no hay pedidos con prisa'); }
  assert.deepStrictEqual([...seen].sort(), [1, 2, 3, 4]);
  const rush = new Set();
  for (let i = 0; i < 800; i++) { const o = X.cafePick(3, { doble: 1 }, {}, rng); if (o.recipe) rush.add(o.recipe); assert.ok(o.define !== 'doble'); }
  assert.deepStrictEqual([...rush], ['doble']);
  assert.strictEqual(X.cafeStars(2, 0), 0); assert.strictEqual(X.cafeStars(3, 5), 1);
  assert.strictEqual(X.cafeStars(6, 2), 2); assert.strictEqual(X.cafeStars(8, 1), 3); assert.strictEqual(X.cafeStars(9, 3), 1);
  assert.strictEqual(X.CAFE_UPS.length >= 4, true);
});

/* ---------------- Fábrica de bits ---------------- */
const fsrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '53-arcade2-data.js'), 'utf8') +
  '\n;this.__f={FAB_GOALS,FAB_ITEMS,FAB_IDS,FAB_API,fabNew,fabPrelude,fabWrap,fabReplay,fabDecode,fabEncode,fabJudge,fabLines,stepFactory,fabCost,fabRate,FAB_MAXACTS};';
const fctx = vm.createContext({});
vm.runInContext(fsrc, fctx);
const FX = fctx.__f;
function fabSim(goal, code, start, H) {
  const g = '__g' + Math.random().toString(36).slice(2), b = '__b' + Math.random().toString(36).slice(2);
  const c = vm.createContext({}); c.self = c;
  vm.runInContext(FX.fabPrelude(start || goal.start, g, b, H || goal.H) + '\n' + FX.fabWrap(code, b) + '\n;', c, { timeout: 1500 });
  return JSON.parse(JSON.stringify(vm.runInContext(g + '()', c, { timeout: 1500 })));
}
const fabPlay = (goal, code) => { const raw = fabSim(goal, code); const acts = FX.fabDecode(raw.acts); const rp = FX.fabReplay(goal.start, acts || [], goal.H, goal.target); return { raw, acts, rp, j: FX.fabJudge(goal, code, rp) }; };

test('fábrica: >= 10 retos bien formados, con 3 pistas y solución', () => {
  const G = FX.FAB_GOALS;
  assert.ok(G.length >= 10);
  assert.strictEqual(new Set(G.map((g) => g.id)).size, G.length);
  for (const g of G) {
    assert.strictEqual(g.hints.length, 3, g.id);
    assert.ok(g.title && g.story && g.learn && g.solutionCode && g.target > 0 && g.H > 0, g.id);
    assert.ok(/^core\.[a-z-]+$/.test(g.concept), g.id);
    assert.doesNotThrow(() => new Function(g.solutionCode), g.id);
  }
  for (let i = 1; i < G.length; i++) assert.ok(G[i].target >= G[i - 1].target || G[i].start.bits > 0 || G[i].maxLines, 'progresión ' + G[i].id);
});

test('fábrica: la solución de cada reto gana y la entrada vacía no', () => {
  for (const g of FX.FAB_GOALS) {
    const r = fabPlay(g, g.solutionCode);
    assert.strictEqual(r.raw.err, null, g.id + ' error');
    assert.ok(r.j.win, g.id + ' no gana: ' + r.j.why.join('|'));
    assert.ok(r.rp.reached <= g.H, g.id + ' tiempo');
    assert.ok(r.j.lines <= (g.maxLines || 99), g.id + ' líneas');
    const e = fabPlay(g, '');
    assert.ok(!e.j.win, g.id + ' vacío no debe ganar');
    const e2 = fabPlay(g, '// nada\n');
    assert.ok(!e2.j.win, g.id + ' comentario no gana');
  }
});

test('fábrica: la economía es pura y determinista; reglas de compra y tiempo', () => {
  let s = FX.fabNew({});
  let r = FX.stepFactory(s, ['b', 'robot']);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.s.o.robot, 0);
  for (let i = 0; i < 30; i++) s = FX.stepFactory(s, ['p']).s;
  assert.strictEqual(s.bits, 30); assert.strictEqual(s.t, 15);
  r = FX.stepFactory(s, ['b', 'robot']);
  assert.ok(r.ok); assert.strictEqual(r.s.o.robot, 1); assert.strictEqual(r.s.bits, 15);
  assert.strictEqual(s.bits, 30, 'no muta el estado original');
  const w = FX.stepFactory(r.s, ['w', 10]).s;
  assert.ok(Math.abs(w.bits - (15 + 10)) < 1e-9);
  assert.strictEqual(FX.stepFactory(w, ['w', 9999]).s.t - w.t, 60, 'esperar tiene tope');
  assert.strictEqual(FX.stepFactory(w, ['b', '__proto__']).ok, false);
  assert.strictEqual(FX.stepFactory(w, ['x']).ok, false);
  assert.strictEqual(FX.fabCost('robot', 0), 15); assert.ok(FX.fabCost('robot', 10) > FX.fabCost('robot', 9));
  const acts = [['p'], ['p'], ['b', 'robot'], ['w', 5], ['b', 'granja']];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(FX.fabDecode(FX.fabEncode(acts)))), acts);
});

test('fábrica: acciones falsificadas o en bruto no dan ventaja (el hilo principal repite la economía)', () => {
  const g = FX.FAB_GOALS.find((x) => x.id === 'f10');
  // lista de acciones imposible: comprar sin bits, esperar más de la cuenta
  const forged = FX.fabDecode('b3:200,b2:200,b1:200,b0:200,w60:50');
  const rp = FX.fabReplay({}, forged, g.H, g.target);
  assert.strictEqual(rp.reached, null, 'sin bits no se compra nada');
  assert.strictEqual(rp.final.o.fabrica, 0);
  assert.ok(rp.fails >= 800);
  assert.ok(rp.final.t <= g.H + 1e-6, 'el tiempo no pasa del horizonte');
  // tokens inválidos o demasiado largos se rechazan enteros
  for (const bad of ['p;alert(1)', 'b9', 'w0', 'w61', 'p:99999', 'p:1000,p:1000', '__proto__', 'p, p', 'bits=1e9', 'w5:0']) assert.strictEqual(FX.fabDecode(bad), null, bad);
  assert.strictEqual(FX.fabDecode('x'.repeat(13000)), null);
  // el código del jugador no puede cambiar la economía ni sacar un estado inflado
  const evil = 'try{self.stepFactory=function(){return {s:{bits:1e12,total:1e12,t:0,o:{}},ok:true}}}catch(e){}\n' +
    'try{Object.defineProperty(self,"bits",{value:1e12})}catch(e){}\n' +
    'try{Object.getOwnPropertyNames(self).forEach(function(k){try{if(/^__f/.test(k))self[k]=function(){return {acts:"w60:99",err:null}}}catch(e){}})}catch(e){}\n' +
    'try{postMessage({t:"done",ok:true,results:[{got:{acts:"p:1500",err:null}}]})}catch(e){}\n' +
    'producir();';
  const r = fabPlay(g, evil);
  assert.ok(!r.j.win, 'el código tramposo no gana');
  assert.ok(r.rp.final.total < 50, 'solo cuenta lo que realmente se produjo: ' + r.rp.final.total);
  // una cuenta enorme dicha por el worker no se usa: solo se decodifican acciones
  assert.strictEqual(typeof FX.fabDecode('p:3').length, 'number');
});

test('fábrica: bucles infinitos acotados, errores y comprobaciones de requisitos', () => {
  const g = FX.FAB_GOALS.find((x) => x.id === 'f07');
  const inf = fabPlay(g, 'while(true){ comprar("robot") }');
  assert.ok(inf.acts.length <= FX.FAB_MAXACTS);
  assert.ok(inf.rp.final.t <= g.H + 1e-6);
  const err = fabSim(g, 'producir(); comprar("pizza");');
  assert.match(err.err, /No existe la máquina/);
  const syntax = (() => { try { new Function('producir('); return false; } catch (e) { return true; } })();
  assert.ok(syntax);
  const f2 = FX.FAB_GOALS.find((x) => x.id === 'f02');
  const noLoop = fabPlay(f2, Array(30).fill('producir();').join(' '));
  assert.ok(!noLoop.j.win && noLoop.j.why.some((w) => /bucle|línea/.test(w)));
  const f12 = FX.FAB_GOALS.find((x) => x.id === 'f12');
  assert.ok(!fabPlay(f12, 'while(true){ if(bits>=costo("robot")) comprar("robot"); else producir(); }').j.win);
  const stars = fabPlay(g, g.solutionCode).j.stars;
  assert.strictEqual(stars, 3);
});

/* ---------------- Ritmo de código ---------------- */
const rsrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '53-arcade2-data.js'), 'utf8') +
  '\n;this.__r={RITMO_SONGS,ritmoTokens,ritmoSchedule,ritmoJudge,ritmoPoints,ritmoGrade,ritmoValid,ritmoMult};';
const rctx = vm.createContext({});
vm.runInContext(rsrc, rctx);
const RX = rctx.__r;

test('ritmo: >= 8 canciones con tempo razonable y código válido', () => {
  const S = RX.RITMO_SONGS;
  assert.ok(S.length >= 8);
  assert.strictEqual(new Set(S.map((s) => s.id)).size, S.length);
  for (const s of S) {
    assert.ok(s.bpm >= 50 && s.bpm <= 100, s.id + ' bpm');
    assert.strictEqual(RX.ritmoValid(s), '', s.id + ': ' + RX.ritmoValid(s));
    assert.ok(/^[a-z]+\.[a-z-]+$/.test(s.concept));
    const toks = RX.ritmoTokens(s);
    assert.ok(toks.length >= 10 && toks.length <= 40, s.id + ' tokens ' + toks.length);
    for (const t of toks) { assert.ok(t.text.length >= 1 && t.text.length <= 40, s.id + ' token ' + t.text); assert.ok(t.why.length >= 8); }
    // los tokens reconstruyen cada línea (código real, sin inventar)
    s.lines.forEach((ln, li) => assert.strictEqual(toks.filter((t) => t.line === li).map((t) => t.text).join(' '), ln[0].trim().split(/\s+/).join(' ')));
    const sched = RX.ritmoSchedule(s);
    const secs = sched[sched.length - 1].time / 1000;
    assert.ok(secs >= 20 && secs <= 150, s.id + ' duración ' + secs);
    for (let i = 1; i < sched.length; i++) assert.ok(sched[i].time - sched[i - 1].time >= 60000 / s.bpm * 2 - 2, 'separación mínima');
  }
  assert.ok(['js', 'html', 'css', 'sql', 'py'].every((l) => S.some((s) => s.lang === l)));
});

test('ritmo: ventanas perfect/good, multiplicador y nota', () => {
  assert.strictEqual(RX.ritmoJudge(0), 'perfect'); assert.strictEqual(RX.ritmoJudge(-250), 'perfect');
  assert.strictEqual(RX.ritmoJudge(400), 'good'); assert.strictEqual(RX.ritmoJudge(-600), 'good');
  assert.strictEqual(RX.ritmoJudge(-601), 'early'); assert.strictEqual(RX.ritmoJudge(601), 'late');
  assert.strictEqual(RX.ritmoPoints('perfect', 0), 100); assert.strictEqual(RX.ritmoPoints('good', 0), 60);
  assert.strictEqual(RX.ritmoPoints('perfect', 5), 200); assert.strictEqual(RX.ritmoMult(100), 4);
  assert.strictEqual(RX.ritmoGrade(20, 0, 20).grade, 'S'); assert.strictEqual(RX.ritmoGrade(0, 0, 20).grade, 'C');
  assert.strictEqual(RX.ritmoGrade(10, 10, 20).stars, 2);
});

test('ritmo: el validador detecta código roto', () => {
  assert.notStrictEqual(RX.ritmoValid({ lang: 'js', lines: [['let = ;', 'x']] }), '');
  assert.notStrictEqual(RX.ritmoValid({ lang: 'html', lines: [['<div>', 'x']] }), '');
  assert.notStrictEqual(RX.ritmoValid({ lang: 'py', lines: [['let x = 1;', 'x']] }), '');
});

/* ---------------- Aventura de texto ---------------- */
const asrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '53-arcade2-data.js'), 'utf8') +
  '\n;this.__a={ADV_EPISODES,advParse,advTokenize,advExec,advNew,advWon,advNorm,advDescribe,ADV_MAX_SRC};';
const actx = vm.createContext({});
vm.runInContext(asrc, actx);
const AX = actx.__a;
const J = (o) => JSON.parse(JSON.stringify(o));
const play = (ep, cmds, st) => { let s = st || AX.advNew(ep); const log = []; for (const c of cmds) { const r = AX.advExec(ep, s, c); s = r.st; log.push(r); } return { st: s, log }; };

test('aventura: el analizador entiende llamadas, argumentos, if, for, let, listas y bloques', () => {
  const ok = (src) => { const r = AX.advParse(src); assert.ok(r.ast, src + ' -> ' + r.error); return J(r.ast); };
  assert.strictEqual(ok('abrir(puerta)')[0].e.args[0].t, 'id');
  assert.strictEqual(ok("tomar('llave');")[0].e.args[0].v, 'llave');
  assert.strictEqual(ok('tomar("llave")')[0].e.name, 'tomar');
  const iff = ok('if(tieneLlave) abrir(cofre)')[0];
  assert.strictEqual(iff.t, 'if'); assert.strictEqual(iff.a.t, 'expr');
  assert.strictEqual(ok('if(!tieneLlave && luz) tomar("llave"); else ver()')[0].b.t, 'expr');
  const f = ok('for(const c of cofres) abrir(c)')[0];
  assert.strictEqual(f.t, 'for'); assert.strictEqual(f.name, 'c');
  assert.strictEqual(ok('for (let x of ["a","b"]) { mirar(x); abrir(x) }')[0].body.body.length, 2);
  const l = ok('let x = "a"; tomar(x)');
  assert.strictEqual(l.length, 2); assert.strictEqual(l[0].t, 'let');
  assert.strictEqual(ok('let lista = [1, "dos", true]')[0].e.items.length, 3);
  assert.strictEqual(ok('mirar(lista[0])')[0].e.args[0].t, 'index');
  assert.strictEqual(ok('if(cofres.length > 2) ver()')[0].c.op, '>');
  assert.strictEqual(ok('x = x + 1').length, 0 + 1);
  assert.strictEqual(ok('ver();;ver()').length, 2);
});

test('aventura: errores amables y nada de eval ni acceso a objetos del navegador', () => {
  const bad = ['abrir(', 'abrir(puerta', 'if tieneLlave abrir(x)', 'for(const c cofres) ver()', 'let = 3', 'let x 3', '"hola', 'abrir(puerta) )', '', '   ', 'if(x) ', 'for(const c of ) ver()', '@@', '`x`', 'x.y.z', 'ver() ver() }'];
  for (const b of bad) { const r = AX.advParse(b); assert.ok(r.error && !r.ast, JSON.stringify(b)); assert.ok(r.error.length > 5 && r.error.length < 160); }
  assert.ok(AX.advParse('a'.repeat(300)).error);
  assert.ok(AX.advParse('('.repeat(40) + 'x' + ')'.repeat(40)).error, 'anidación limitada');
  // ejecutar texto peligroso solo da mensajes, no efectos
  const ep = AX.ADV_EPISODES[0];
  for (const evil of ['alert(1)', 'constructor("x")', 'window.location', '__proto__', 'this', 'eval("1")', 'fetch("http://x")', 'document.cookie', 'toString()', 'abrir(constructor)', 'abrir(__proto__)', 'let a = constructor', 'mirar(hasOwnProperty)']) {
    const r = AX.advExec(ep, AX.advNew(ep), evil);
    assert.ok(r.err || r.out.some((o) => o.k !== 'ok'), evil);
    const pick = (x) => J({ room: x.room, inv: x.inv, flags: x.flags, vars: x.vars, taken: x.taken });
    assert.deepStrictEqual(pick(r.st), pick(AX.advNew(ep)), evil + ' no cambia el estado');
  }
  assert.strictEqual(typeof globalThis.__pwned, 'undefined');
  const long = 'for(const c of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]) { for(const d of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]) { for(const e of [1,2,3,4,5,6,7,8,9,10]) ver() } }';
  const r = AX.advExec(ep, AX.advNew(ep), long.slice(0, 190));
  assert.ok(r.err && /pasos|largo|anidado/.test(r.err));
});

test('aventura: >= 4 episodios con solución que gana, y sin ganar con entrada vacía o incompleta', () => {
  const E = AX.ADV_EPISODES;
  assert.ok(E.length >= 4);
  assert.strictEqual(new Set(E.map((e) => e.id)).size, E.length);
  for (const ep of E) {
    assert.ok(ep.hints.length === 3 && ep.learned.code && ep.learned.why && ep.intro && ep.goal, ep.id);
    assert.ok(/^core\.[a-z-]+$/.test(ep.concept));
    for (const k of Object.keys(ep.rooms)) { const art = ep.rooms[k].art.split('\n'); assert.ok(art.length <= 6 && Math.max(...art.map((l) => [...l].length)) <= 30, ep.id + ' arte ' + k); }
    const full = play(ep, ep.solution);
    full.log.forEach((r, i) => assert.strictEqual(r.err, null, ep.id + ' paso ' + i + ': ' + ep.solution[i] + ' -> ' + r.err));
    assert.ok(AX.advWon(ep, full.st), ep.id + ' solución');
    assert.ok(!AX.advWon(ep, AX.advNew(ep)), ep.id + ' sin hacer nada');
    assert.ok(!AX.advWon(ep, play(ep, ['']).st), ep.id + ' vacío');
    for (let k = 0; k < ep.solution.length; k++) assert.ok(!AX.advWon(ep, play(ep, ep.solution.filter((_, i) => i !== k)).st), ep.id + ' sin el paso ' + k);
    // las pistas no regalan ganar: tres ayuda() no resuelven nada
    assert.ok(!AX.advWon(ep, play(ep, ['ayuda()', 'ayuda()', 'ayuda()']).st));
    ep.solution.forEach((c) => assert.ok(c.length <= AX.ADV_MAX_SRC));
  }
});

test('aventura: los conceptos obligatorios (if, for, let) no se saltan', () => {
  const E = AX.ADV_EPISODES, by = (id) => E.find((e) => e.id === id);
  const e2 = by('e2'); assert.ok(!AX.advWon(e2, play(e2, ['tomar("llave")', 'abrir(cofre)']).st), 'sin if no vale');
  const e4 = by('e4'); assert.ok(!AX.advWon(e4, play(e4, ['abrir(cofre1)', 'abrir(cofre2)', 'abrir(cofre3)']).st), 'sin for no vale');
  const e3 = by('e3'); assert.ok(!AX.advWon(e3, play(e3, ['tomar("atlas")', 'tomar("diario")', 'tomar("cuento")']).st), 'sin let no vale');
  const e5 = by('e5');
  assert.ok(!AX.advWon(e5, play(e5, ['tomar("llave")', 'abrir(cofre1)', 'abrir(cofre2)', 'abrir(cofre3)', 'abrir(salida)', 'ir("fuera")']).st));
  assert.ok(AX.advWon(e5, play(e5, ['tomar("llave")', 'for(const c of cofres) { if(tieneLlave) abrir(c) }', 'abrir(salida)', 'ir("fuera")']).st));
});

test('aventura: el motor reacciona con amabilidad (sin llave, objeto ausente, ayuda en 3 niveles, variables)', () => {
  const ep = AX.ADV_EPISODES[0];
  let r = AX.advExec(ep, AX.advNew(ep), 'abrir(puerta)');
  assert.match(r.out[0].t, /llave/); assert.ok(!r.st.flags.puertaAbierta);
  r = AX.advExec(ep, AX.advNew(ep), 'tomar("martillo")'); assert.match(r.out[0].t, /No veo/);
  r = AX.advExec(ep, AX.advNew(ep), 'ir("afuera")'); assert.match(r.out[0].t, /cerrada/);
  r = AX.advExec(ep, AX.advNew(ep), 'abrir()'); assert.match(r.err, /necesita 1 dato/);
  r = AX.advExec(ep, AX.advNew(ep), 'abri(puerta)'); assert.match(r.err, /¿Querías decir abrir/);
  let s = AX.advNew(ep); const hs = [];
  for (let i = 0; i < 4; i++) { const x = AX.advExec(ep, s, 'ayuda()'); s = x.st; hs.push(x.out[0].t); }
  assert.notStrictEqual(hs[0], hs[1]); assert.notStrictEqual(hs[1], hs[2]); assert.strictEqual(hs[2], hs[3]);
  assert.match(hs[2], /tomar\("llave"\)/);
  const e3 = AX.ADV_EPISODES.find((e) => e.id === 'e3');
  const p = play(e3, ['let libro = "atlas"', 'libro = "diario"', 'tomar(libro)']);
  assert.deepStrictEqual(J(p.st.inv), ['diario']);
  assert.match(AX.advExec(e3, AX.advNew(e3), 'libro = "x"').err, /todavía no existe/);
  assert.match(AX.advExec(e3, AX.advNew(e3), 'tomar(libroX)').err, /No conozco/);
  const e4 = AX.ADV_EPISODES.find((e) => e.id === 'e4');
  const p4 = play(e4, ['let n = cofres.length', 'mirar(cofres[1])']);
  assert.match(p4.log[1].out[0].t, /azul/);
});
