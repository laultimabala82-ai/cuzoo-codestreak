const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '52-arcade-data.js'), 'utf8') +
  '\n;this.__x={ARC_SNIPPETS,ARC_OBSTACLES,ARC_BATTLES,ARC_LANG,battlePrelude,battleWrap,battleReplay,battleStars,arcNormTyped,arcSame,arcRunnerSame,arcRunnerNorm};';
const ctx = vm.createContext({});
vm.runInContext(src, ctx);
const X = ctx.__x;
const clone = (o) => JSON.parse(JSON.stringify(o));

function runCode(def, code) {
  const g = '__g' + Math.random().toString(36).slice(2), b = '__b' + Math.random().toString(36).slice(2);
  const c = vm.createContext({}); c.self = c;
  vm.runInContext(X.battlePrelude(def, g, b) + '\n' + X.battleWrap(code, b) + '\n;', c, { timeout: 1500 });
  return JSON.parse(JSON.stringify(vm.runInContext(g + '()', c, { timeout: 1500 })));
}

test('arcade data: pool de comandos >=150, sin duplicados, con significado', () => {
  const S = X.ARC_SNIPPETS;
  assert.ok(S.length >= 150, 'hay ' + S.length);
  const codes = new Set(S.map((s) => s.code));
  assert.strictEqual(codes.size, S.length, 'códigos duplicados');
  assert.strictEqual(new Set(S.map((s) => s.id)).size, S.length);
  for (const s of S) {
    assert.ok(X.ARC_LANG[s.lang], s.code + ': lenguaje');
    assert.ok(s.d >= 1 && s.d <= 3, s.code + ': dificultad');
    assert.ok(typeof s.why === 'string' && s.why.length >= 8 && s.why.length <= 140, s.code + ': significado');
    assert.ok(s.code.length >= 3 && s.code.length <= 60 && !/\n/.test(s.code), s.code + ': longitud');
    assert.strictEqual(s.code, s.code.trim());
  }
  for (const l of Object.keys(X.ARC_LANG)) assert.ok(S.filter((s) => s.lang === l).length >= 10, l);
  for (const d of [1, 2, 3]) assert.ok(S.filter((s) => s.d === d).length >= 30, 'nivel ' + d);
});

test('arcade data: los snippets JS parsean y los demás lenguajes cumplen su forma', () => {
  for (const s of X.ARC_SNIPPETS) {
    if (s.lang === 'js') assert.doesNotThrow(() => new Function(s.code + s.x), s.code);
    else if (s.lang === 'html') assert.ok(/^<[A-Za-z!][^<>]*>/.test(s.code), s.code);
    else if (s.lang === 'css') assert.ok(/:/.test(s.code) && /[;}]$/.test(s.code), s.code);
    else if (s.lang === 'sql') assert.ok(/^(SELECT|INSERT|UPDATE|DELETE|CREATE)\b/.test(s.code) && /;$/.test(s.code), s.code);
    else if (s.lang === 'py') assert.ok(!/;$/.test(s.code) && !/\b(let|const|var)\b/.test(s.code), s.code);
  }
});

test('arcade: normalización al teclear (mayúsculas importan, espacios de los lados no)', () => {
  assert.ok(X.arcSame('  let edad = 12;  ', 'let edad = 12;'));
  assert.ok(X.arcSame('let  edad = 12;', 'let edad = 12;'));
  assert.ok(!X.arcSame('Let edad = 12;', 'let edad = 12;'));
  assert.ok(!X.arcSame('let edad = 12', 'let edad = 12;'));
});

test('bit runner: obstáculos por tramos, accept lists', () => {
  const O = X.ARC_OBSTACLES;
  for (const t of [1, 2, 3, 4]) assert.ok(O.filter((o) => o.tier === t).length >= 6, 'tramo ' + t);
  const by = (s) => O.find((o) => o.show === s);
  assert.ok(X.arcRunnerSame('saltar()', by('saltar()')));
  assert.ok(X.arcRunnerSame(' saltar(); ', by('saltar()')));
  assert.ok(!X.arcRunnerSame('saltar', by('saltar()')));
  assert.ok(!X.arcRunnerSame('Saltar()', by('saltar()')));
  assert.ok(X.arcRunnerSame('y+=1', by('y = y + 1')) && X.arcRunnerSame('y++', by('y = y + 1')) && X.arcRunnerSame('y=y+1', by('y = y + 1')));
  assert.ok(X.arcRunnerSame('if (lava) { saltar(); }', by('if(lava) saltar()')));
  assert.ok(X.arcRunnerSame('for (let i = 0; i < 3; i++) saltar()', by('repetir 3 saltar()')));
  assert.ok(!X.arcRunnerSame('repetir 2 saltar()', by('repetir 3 saltar()')));
  for (const o of O) { assert.ok(o.why && o.icon); assert.ok(X.arcRunnerSame(o.show, o), o.show); }
});

test('batallas: >=12, solución gana, programa vacío pierde, 3 pistas', () => {
  const B = X.ARC_BATTLES;
  assert.ok(B.length >= 12);
  for (const b of B) {
    const def = clone(b);
    assert.strictEqual(b.hints.length, 3, b.id);
    assert.ok(b.par > 0 && b.solutionCode && b.starter != null && b.learn, b.id);
    const r = runCode(def, b.solutionCode);
    assert.strictEqual(r.err, null, b.id + ' error ' + r.err);
    const rp = X.battleReplay(def, r.acts);
    assert.ok(rp.win, b.id + ' la solución no gana (' + rp.over + ')');
    assert.ok(X.battleStars(def, rp) >= 1, b.id);
    assert.ok(!X.battleReplay(def, []).win, b.id + ' el programa vacío no debe ganar');
    const empty = runCode(def, '');
    assert.ok(!X.battleReplay(def, empty.acts).win, b.id + ' vacío (worker)');
  }
});

test('batallas: acciones inválidas o forjadas no ganan; el resultado sale de la repetición', () => {
  const def = clone(X.ARC_BATTLES[11]);
  const rp = X.battleReplay(def, ['ganar', 'win', '__proto__', 'atacar_99']);
  assert.ok(!rp.win);
  const forged = runCode(def, 'var win=true; this.result="win"; try{ postMessage({t:"done"}) }catch(e){}');
  assert.ok(!X.battleReplay(def, forged.acts).win);
});
