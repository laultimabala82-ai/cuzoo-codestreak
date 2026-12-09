const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

const INDEX_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

/* La bienvenida y las tarjetas "Cómo se juega" salen solas en perfiles nuevos. Las pruebas existentes
   las desactivan con esta clave (aparte del estado); las pruebas de UX pasan { ux: true } para verlas. */
const UX_OFF_KEY = 'codequest_ux_off';
async function muteUx(context) {
  await context.addInitScript((k) => { try { localStorage.setItem(k, '1'); } catch (e) {} }, UX_OFF_KEY);
}

async function openApp(opts = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext(opts.viewport ? { viewport: opts.viewport, deviceScaleFactor: opts.deviceScaleFactor || 1 } : {});
  if (!opts.ux) await muteUx(context);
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

module.exports = { openApp, INDEX_URL, muteUx };
