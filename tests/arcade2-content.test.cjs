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
