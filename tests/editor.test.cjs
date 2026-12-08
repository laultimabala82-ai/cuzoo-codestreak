const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const mount = (page, opts) => page.evaluate((o) => {
  const h = document.createElement('div'); h.id = 'edhost'; document.body.appendChild(h);
  window.__chg = [];
  window.__ed = mountEditor(h, Object.assign({ onChange: (v) => window.__chg.push(v) }, o));
}, opts || {});

const mount2 = (page, lang, value) => page.evaluate(([l, v]) => {
  const h = document.createElement('div'); h.id = 'edhost2'; document.body.appendChild(h);
  window.__ed2 = mountEditor(h, { lang: l, value: v });
}, [lang, value]);

test('editor: autoindent, autocierre, Tab, barra, getValue', async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  const { page } = app;
  try {
    await mount(page, { lang: 'js' });
    const ta = page.locator('#edhost textarea');
    assert.ok(await ta.getAttribute('aria-label'));
    assert.strictEqual(await ta.getAttribute('spellcheck'), 'false');
    await ta.focus();
    await page.keyboard.type('function f(');
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'function f()');
    await page.keyboard.type(')');
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'function f()', 'overtype');
    await page.keyboard.type(' {');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'function f() {\n  \n}');
    await page.keyboard.type('x');
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'function f() {\n  x  \n}');
    assert.strictEqual(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA');
    await page.keyboard.press('Shift+Tab');
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'function f() {\nx  \n}');

    await page.evaluate(() => __ed.setValue('a'));
    await page.evaluate(() => __ed.focus());
    await page.keyboard.press('End');
    await page.locator('#edhost .ed-symbols button', { hasText: /^\)$/ }).click();
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), 'a)');
    assert.ok((await page.evaluate(() => __chg)).includes('a)'));

    const btns = page.locator('#edhost .ed-symbols button');
    assert.ok(await btns.count() === 14);
    for (const b of await btns.all()) {
      assert.ok(await b.isVisible());
      assert.ok((await b.boundingBox()).height >= 44);
    }
    const bar = await page.locator('#edhost .ed-symbols').boundingBox();
    assert.ok(bar.x >= 0 && bar.x < 375);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('editor: vacío, pegado grande, escape de HTML, destroy', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await mount(page, { lang: 'html', value: '' });
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), '');
    await page.evaluate(() => __ed.setValue('<b onclick="x">&amp; "hola" 12</b>'));
    assert.strictEqual(await page.locator('#edhost pre b, #edhost pre img').count(), 0);
    assert.ok((await page.locator('#edhost pre').textContent()).includes('<b onclick'));
    await mount2(page, 'js', 'const a=1;\n'.repeat(3000));
    assert.strictEqual(await page.evaluate(() => __ed2.getValue().length), 33000);
    assert.strictEqual(await page.locator('#edhost2 .ed-k, #edhost2 .ed-n').count(), 0, 'highlight skipped');
    await page.evaluate(() => { document.querySelector('#edhost2 textarea').focus(); });
    await page.keyboard.press('Control+End');
    await page.keyboard.type('zz');
    assert.ok((await page.evaluate(() => __ed2.getValue())).endsWith('zz'));
    await page.evaluate(() => __ed.setValue('</pre><img src=x onerror=window.__pwned=1>'));
    await page.waitForTimeout(100);
    assert.strictEqual(await page.evaluate(() => window.__pwned), undefined);
    assert.strictEqual(await page.locator('#edhost img').count(), 0);
    await page.evaluate(() => { __ed.destroy(); });
    assert.strictEqual(await page.locator('#edhost textarea').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('editor: línea larga mantiene cursor visible y capas alineadas', async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  const { page } = app;
  try {
    await mount(page, { lang: 'js' });
    await page.locator('#edhost textarea').focus();
    await page.keyboard.type('a'.repeat(200));
    const r = await page.evaluate(() => {
      const box = document.querySelector('#edhost .ed-box'), pre = box.querySelector('pre'), ta = box.querySelector('textarea');
      return { sl: box.scrollLeft, cw: box.clientWidth, pw: pre.getBoundingClientRect().width,
        pl: pre.getBoundingClientRect().left, tl: ta.getBoundingClientRect().left, tsl: ta.scrollLeft };
    });
    assert.ok(r.sl > 0);
    assert.ok(r.sl + r.cw >= r.pw - 12 - 1, JSON.stringify(r));
    assert.strictEqual(r.pl, r.tl);
    assert.strictEqual(r.tsl, 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('editor: Esc y Tab / Shift+Tab salen del editor', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await mount(page, {});
    for (const combo of ['Tab', 'Shift+Tab']) {
      await page.evaluate(() => __ed.focus());
      await page.keyboard.press('Escape');
      await page.keyboard.press(combo);
      assert.notStrictEqual(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA', combo);
    }
    await page.evaluate(() => __ed.focus());
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA');
  } finally { await app.close(); }
});

test('editor: teclado virtual (visualViewport) y destroy', async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  const { page } = app;
  try {
    await page.evaluate(() => {
      window.__vv = { a: 0, r: 0 };
      const a = visualViewport.addEventListener.bind(visualViewport), r = visualViewport.removeEventListener.bind(visualViewport);
      visualViewport.addEventListener = (...x) => { __vv.a++; return a(...x); };
      visualViewport.removeEventListener = (...x) => { __vv.r++; return r(...x); };
      const sp = document.createElement('div'); sp.style.height = '450px'; document.body.appendChild(sp);
    });
    await mount(page, {});
    await page.evaluate(() => __ed.focus());
    await page.setViewportSize({ width: 375, height: 340 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ b: document.querySelector('#edhost .ed-symbols').getBoundingClientRect().bottom, h: innerHeight, f: document.activeElement.tagName }));
    assert.ok(r.b <= r.h, JSON.stringify(r));
    assert.strictEqual(r.f, 'TEXTAREA');
    await page.evaluate(() => __ed.destroy());
    const c = await page.evaluate(() => __vv);
    assert.ok(c.a >= 1 && c.r >= c.a, JSON.stringify(c));
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});

test('editor: beforeinput (IME) autoindent, autocierre y overtype', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await mount(page, {});
    await page.evaluate(() => __ed.focus());
    const bi = (type, data) => page.evaluate(([t, d]) => {
      const ta = document.querySelector('#edhost textarea');
      const ev = new InputEvent('beforeinput', { inputType: t, data: d, bubbles: true, cancelable: true });
      ta.dispatchEvent(ev);
      return ev.defaultPrevented;
    }, [type, data]);
    assert.ok(await bi('insertText', '{'));
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), '{}');
    assert.ok(await bi('insertLineBreak', null));
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), '{\n  \n}');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Home');
    assert.ok(await bi('insertText', '}'));
    assert.strictEqual(await page.evaluate(() => __ed.getValue()), '{\n  \n}');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#edhost textarea').selectionStart), 6);
    const n = await page.evaluate(() => __chg.length);
    assert.ok(n >= 2);
  } finally { await app.close(); }
});

test('editor: deshacer recorre las ediciones programáticas', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await mount(page, {});
    await page.evaluate(() => __ed.focus());
    await page.keyboard.type('ab');
    await page.keyboard.press('Tab');
    await page.keyboard.type('c');
    const v0 = await page.evaluate(() => __ed.getValue());
    assert.strictEqual(v0, 'ab  c');
    await page.keyboard.press('Control+z');
    const v1 = await page.evaluate(() => __ed.getValue());
    await page.keyboard.press('Control+z');
    const v2 = await page.evaluate(() => __ed.getValue());
    assert.ok(v1.length < v0.length, v1);
    assert.ok(v2.length < v1.length, v1 + '|' + v2);
    const hl = await page.locator('#edhost pre').textContent();
    assert.strictEqual(hl, v2 + '\n');
  } finally { await app.close(); }
});

test('editor: onChange exactamente una vez por edición', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await mount(page, {});
    await page.evaluate(() => __ed.focus());
    const count = () => page.evaluate(() => __chg.length);
    const step = async (label, fn, want) => {
      const before = await count();
      await fn();
      assert.strictEqual((await count()) - before, want, label);
    };
    await step('(', () => page.keyboard.type('('), 1);
    await step('Enter entre ()', () => page.keyboard.press('Enter'), 1);
    await page.evaluate(() => __ed.setValue('')); await page.evaluate(() => __ed.focus());
    await page.keyboard.type('{');
    await step('Enter tras {', () => page.keyboard.press('Enter'), 1);
    await step('Tab', () => page.keyboard.press('Tab'), 1);
    await step('paste', () => page.evaluate(() => {
      const ta = document.querySelector('#edhost textarea');
      const dt = new DataTransfer(); dt.setData('text/plain', 'pq');
      ta.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      document.execCommand('insertText', false, 'pq');
    }), 1);
    await step('fallback IME-like input', () => page.evaluate(() => {
      const ta = document.querySelector('#edhost textarea');
      ta.value += 'z'; ta.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
    }), 1);
  } finally { await app.close(); }
});
