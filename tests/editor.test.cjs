const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

const mount = (page, opts) => page.evaluate((o) => {
  const h = document.createElement('div'); h.id = 'edhost'; document.body.appendChild(h);
  window.__chg = [];
  window.__ed = mountEditor(h, Object.assign({ onChange: (v) => window.__chg.push(v) }, o));
}, opts || {});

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
    await page.evaluate(() => __ed.setValue('x'.repeat(30000)));
    assert.strictEqual(await page.evaluate(() => __ed.getValue().length), 30000);
    await page.evaluate(() => { __ed.destroy(); });
    assert.strictEqual(await page.locator('#edhost textarea').count(), 0);
    assert.deepStrictEqual(app.errors, []);
  } finally { await app.close(); }
});
