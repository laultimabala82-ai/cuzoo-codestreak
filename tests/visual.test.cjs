const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const MOODS = ['happy', 'think', 'cheer', 'oops', 'sleep'];

/* ---- WCAG ---- */
function parseColors(s) {
  const out = [];
  const re = /rgba?\(([^)]*)\)|color\(srgb ([^)]*)\)/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1] !== undefined) {
      const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
      out.push({ r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] });
    } else {
      const p = m[2].split(/[ \/]+/).filter(Boolean).map(Number);
      out.push({ r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p[3] === undefined ? 1 : p[3] });
    }
  }
  return out;
}
const over = (top, bot) => {
  const a = top.a + bot.a * (1 - top.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const f = (c) => (top[c] * top.a + bot[c] * bot.a * (1 - top.a)) / a;
  return { r: f('r'), g: f('g'), b: f('b'), a };
};
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Capas de fondo de un elemento hacia arriba: cada capa es una lista de opciones de color (peor caso en degradados).
const LAYERS_FN = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const layers = [];
  for (let n = el; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.backgroundImage && cs.backgroundImage !== 'none') layers.push(cs.backgroundImage);
    layers.push(cs.backgroundColor);
    if (/^rgb\(/.test(cs.backgroundColor) || /^color\(srgb [^/)]*\)$/.test(cs.backgroundColor)) {
      if (!(cs.backgroundImage && cs.backgroundImage !== 'none')) break;
    }
  }
  const cs = getComputedStyle(el);
  return { color: cs.color, layers, size: parseFloat(cs.fontSize), text: (el.textContent || '').trim().slice(0, 30) };
};

function worstContrast(info) {
  let backs = [{ r: 255, g: 255, b: 255, a: 1 }];
  // de la capa más baja a la más alta
  for (const layer of info.layers.slice().reverse()) {
    const opts = parseColors(layer);
    if (!opts.length) continue;
    const next = [];
    for (const b of backs) for (const o of opts) next.push(over(o, b));
    backs = next;
  }
  const fg = parseColors(info.color)[0];
  let worst = Infinity;
  for (const b of backs) worst = Math.min(worst, ratio(over(fg, b), b));
  return worst;
}

async function setTheme(page, theme) {
  await page.evaluate((t) => { state.settings.theme = t; applyTheme(); }, theme);
  await page.waitForTimeout(50);
}

const MAP_ELS = {
  'HUD': '#hudXp',
  'título de nodo (isla)': '#mapIslands .island-head h3',
  'botón primario': '#btnContinue',
  'texto tenue': '#mapIslands .island-head .meta',
};
const RUN_ELS = {
  'pregunta': '.q-stem',
  'opciones': '.opt .txt',
  'pista': '#rFb',
  'texto de isla/lenguaje': '.q-lang',
};

async function checkAll(page, els, label, fails) {
  for (const [name, sel] of Object.entries(els)) {
    const info = await page.evaluate(LAYERS_FN, sel);
    if (!info) { fails.push(label + ' ' + name + ': no existe ' + sel); continue; }
    const r = worstContrast(info);
    if (!(r >= 4.5)) fails.push(label + ' ' + name + ' (' + sel + ') contraste ' + r.toFixed(2));
  }
}

test('contraste >= 4.5:1 en 8 textos clave, tema oscuro y claro', { timeout: 30000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const fails = [];
    for (const theme of ['dark', 'light']) {
      await setTheme(app.page, theme);
      await app.page.evaluate(() => { toast('Mensaje de prueba', undefined, 60000); });
      await app.page.waitForTimeout(500);
      await checkAll(app.page, MAP_ELS, theme, fails);
      await checkAll(app.page, { 'toast': '#toasts .toast' }, theme, fails);
      await app.page.evaluate(() => { toast('Aviso', 'warn', 60000); toast('Info', 'info', 60000); toast('Mal', 'bad', 60000); });
      await app.page.waitForTimeout(500);
      for (const t of ['warn', 'info', 'bad']) await checkAll(app.page, { ['toast ' + t]: '#toasts .toast.' + t }, theme, fails);
      await app.page.evaluate(() => startLevel('c1'));
      await app.page.waitForSelector('.q-stem', { timeout: 4000 });
      await app.page.locator('#rHint').click();
      await app.page.waitForTimeout(400);
      await checkAll(app.page, RUN_ELS, theme, fails);
      await app.page.locator('.opt').first().click();
      await app.page.waitForTimeout(400);
      await checkAll(app.page, { 'feedback': '#rFb .why', 'opción marcada': '.opt.good .txt, .opt.bad .txt' }, theme, fails);
      await app.page.evaluate(() => closeSheet());
    }
    assert.deepStrictEqual(fails, []);
  } finally { await app.close(); }
});

test('ningún texto visible < 11px y botones >= 44x44 a 375x667 (mapa y reto)', { timeout: 30000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const scan = () => {
      const bad = { small: [], btn: [] };
      const visible = (el) => {
        for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      document.querySelectorAll('body *').forEach((el) => {
        if (!visible(el) || el.closest('.sr')) return;
        const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
        if (own && parseFloat(getComputedStyle(el).fontSize) < 11) bad.small.push(el.tagName + '.' + el.className + ':' + el.textContent.trim().slice(0, 20));
        if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') {
          const r = el.getBoundingClientRect();
          if (r.width < 43.5 || r.height < 43.5) bad.btn.push(el.id + '.' + el.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        }
      });
      return bad;
    };
    for (const theme of ['dark', 'light']) {
      await setTheme(app.page, theme);
      let b = await app.page.evaluate(scan);
      assert.deepStrictEqual(b, { small: [], btn: [] }, 'mapa ' + theme);
      await app.page.evaluate(() => startLevel('c1'));
      await app.page.waitForSelector('.q-stem', { timeout: 4000 });
      await app.page.waitForTimeout(600); // fin de la animación de entrada
      b = await app.page.evaluate(scan);
      assert.deepStrictEqual(b, { small: [], btn: [] }, 'reto ' + theme);
      await app.page.locator('.opt').nth(0).click();
      b = await app.page.evaluate(scan);
      assert.deepStrictEqual(b, { small: [], btn: [] }, 'reto respondido ' + theme);
      await app.page.evaluate(() => closeSheet());
    }
  } finally { await app.close(); }
});

test('mascotSVG: aria-label y SVG válido en los 5 estados', { timeout: 15000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate((moods) => moods.map((m) => {
      const s = mascotSVG(m, 80);
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      return { m, s, err: !!doc.querySelector('parsererror'), root: doc.documentElement.nodeName, role: doc.documentElement.getAttribute('role'), label: doc.documentElement.getAttribute('aria-label'), w: doc.documentElement.getAttribute('width') };
    }), MOODS);
    for (const x of r) {
      assert.ok(!x.err, x.m + ' parsererror'); assert.strictEqual(x.root, 'svg');
      assert.strictEqual(x.role, 'img'); assert.ok(/^Bit /.test(x.label), x.label); assert.strictEqual(x.w, '80');
    }
    assert.ok(r.find((x) => x.m === 'cheer').s.includes('aria-label'));
    assert.strictEqual(new Set(r.map((x) => x.s)).size, 5);
    assert.ok(await app.page.evaluate(() => mascotSVG('xx').includes('aria-label')));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('movimiento reducido: ningún .mascot anima; con movimiento normal sí', { timeout: 20000 }, async () => {
  const app = await openApp();
  try {
    const probe = () => {
      let box = document.getElementById('mprobe');
      if (!box) { box = document.createElement('div'); box.id = 'mprobe'; document.body.appendChild(box); }
      box.innerHTML = ['happy', 'think', 'cheer', 'oops', 'sleep'].map((m) => mascotSVG(m, 48)).join('');
      mascotSay('cheer', 'Hola');
      const els = Array.from(document.querySelectorAll('.mascot, .mascot *'));
      const conf = document.createElement('div'); conf.className = 'confetti'; conf.innerHTML = '<i></i>'; document.body.appendChild(conf);
      els.push(conf.firstChild);
      return { n: document.querySelectorAll('.mascot').length, names: els.map((e) => getComputedStyle(e).animationName).filter((a) => a !== 'none') };
    };
    let r = await app.page.evaluate(probe);
    assert.ok(r.n >= 5);
    assert.ok(r.names.length > 0, 'con movimiento normal debería haber animación');
    await app.page.emulateMedia({ reducedMotion: 'reduce' });
    r = await app.page.evaluate(probe);
    assert.deepStrictEqual(r.names, [], 'reduced-motion media');
    await app.page.emulateMedia({ reducedMotion: 'no-preference' });
    await app.page.evaluate(() => { state.settings.motion = true; applyMotion(); });
    r = await app.page.evaluate(probe);
    assert.deepStrictEqual(r.names, [], 'ajuste motion');
  } finally { await app.close(); }
});

test('mascotSay: globo aria-live, escapa texto y se descarta', { timeout: 15000 }, async () => {
  const app = await openApp();
  try {
    await app.page.evaluate(() => mascotSay('think', '<img src=x onerror=alert(1)>Hola'));
    const r = await app.page.evaluate(() => { const b = document.querySelector('.mascot-say'); return { live: b.getAttribute('aria-live'), html: b.innerHTML, imgs: b.querySelectorAll('img').length }; });
    assert.strictEqual(r.live, 'polite'); assert.strictEqual(r.imgs, 0);
    await app.page.waitForFunction(() => !document.querySelector('.mascot-say'), null, { timeout: 8000 });
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('SFX pop/chest/levelup existen, respetan silencio y no lanzan sin AudioContext', { timeout: 15000 }, async () => {
  const app = await openApp();
  try {
    const r = await app.page.evaluate(() => {
      const out = {};
      ['pop', 'chest', 'levelup'].forEach((k) => { out[k] = typeof SFX[k] === 'function'; });
      const A = window.AudioContext, W = window.webkitAudioContext;
      window.AudioContext = undefined; window.webkitAudioContext = undefined;
      try { sfx('pop'); sfx('chest'); sfx('levelup'); out.noctx = true; } catch (e) { out.noctx = false; }
      window.AudioContext = A; window.webkitAudioContext = W;
      state.settings.sound = false;
      try { sfx('pop'); sfx('chest'); sfx('levelup'); out.mute = true; } catch (e) { out.mute = false; }
      return out;
    });
    assert.deepStrictEqual(r, { pop: true, chest: true, levelup: true, noctx: true, mute: true });
  } finally { await app.close(); }
});

test('Mundo vivo usa la mascota en vez del emoji', { timeout: 20000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    await app.page.evaluate(() => {
      const def = { w: 5, h: 1, start: { x: 0, y: 0, dir: 1 }, goal: { x: 4, y: 0 }, walls: [], gems: [], api: ['avanzar', 'girar_izq', 'girar_der', 'recoger', 'hay_pared', 'en_meta'], maxSteps: 20 };
      addActivities([{ type: 'world', id: 't14-w1', track: 'core', prompt: 'Llega', def, hints: ['a', 'b', 'c'], par: 3, solution: 'for(let i=0;i<4;i++) avanzar();' }]);
      addLevels([{ id: 't14a', track: 'core', title: 'W', icon: 'W', steps: [{ ref: 't14-w1' }] }]);
      startLevel('t14a');
    });
    await app.page.waitForSelector('#worldGrid .wd-bot .mascot', { timeout: 4000 });
    assert.strictEqual(await app.page.locator('#worldGrid .wd-bot').innerText().then((t) => t.includes('🤖')), false);
  } finally { await app.close(); }
});
