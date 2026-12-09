/* La app debe arrancar sin errores dentro de un iframe con sandbox sin allow-same-origin
   (como la vista previa de artefactos de Claude): sin service worker ni localStorage. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

test('arranca sin errores en un iframe con sandbox sin allow-same-origin', { timeout: 60000 }, async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('https://host.test/**', r => {
      if (r.request().url().endsWith('/outer')) {
        return r.fulfill({ contentType: 'text/html', body: '<iframe sandbox="allow-scripts allow-forms allow-popups" src="/inner" style="width:400px;height:700px"></iframe>' });
      }
      return r.fulfill({ contentType: 'text/html', body: html });
    });
    await page.goto('https://host.test/outer');
    const frame = await (async () => {
      for (let i = 0; i < 50; i++) { const f = page.frames().find(x => x.url().endsWith('/inner')); if (f) return f; await page.waitForTimeout(100); }
    })();
    await frame.waitForSelector('section.island', { timeout: 15000 });
    await page.waitForTimeout(1500);
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); }
});
