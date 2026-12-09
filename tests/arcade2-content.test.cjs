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
