const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

const INDEX_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

async function openApp(opts = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext(opts.viewport ? { viewport: opts.viewport } : {});
  if (opts.seed) {
    await context.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, opts.seed);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(INDEX_URL);
  return { page, browser, errors, close: () => browser.close() };
}

module.exports = { openApp, INDEX_URL };
