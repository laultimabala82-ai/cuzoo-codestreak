/* PWA y entrega: service worker offline, manifest, tamaño, sin recursos externos, caché con hash. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(ROOT, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('no'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(fs.readFileSync(f));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

test('PWA: con el service worker registrado la app recarga sin conexión y el mapa se ve', { timeout: 60000 }, async () => {
  const srv = await serve();
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await require('./helpers.cjs').muteUx(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()), null, { timeout: 15000 });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(async () => { const ks = await caches.keys(); if (!ks.length) return false; const c = await caches.open(ks[0]); return (await c.keys()).length >= 4; }, null, { timeout: 15000 });
    await page.reload(); // ya bajo control del SW
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('section.island', { timeout: 15000 });
    assert.ok(await page.locator('section.island').first().isVisible(), 'el mapa debe verse sin conexión');
    assert.strictEqual(await page.locator('section.island').count(), 13);
    assert.deepStrictEqual(errors.filter((e) => !/Failed to load resource.*net::ERR_INTERNET_DISCONNECTED/.test(e)), []);
  } finally { await browser.close(); srv.close(); }
});

test('manifest.json: name, icons existentes, start_url, scope y descripción V7/V8', () => {
  const m = JSON.parse(read('manifest.json'));
  assert.ok(m.name && m.short_name && m.start_url && m.scope);
  assert.ok(Array.isArray(m.icons) && m.icons.length >= 2);
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), 'falta ' + i.src);
  assert.ok(fs.existsSync(path.join(ROOT, m.start_url.replace(/[#?].*$/, ''))));
  assert.match(m.description, /código/i);
  assert.match(m.description, /minijuegos/i);
  assert.match(m.description, /Mundo vivo/);
  assert.match(m.description, /CQR 1.{1,3}1000/);
});

test('index.html pesa menos de 1.5 MB', () => {
  assert.ok(fs.statSync(path.join(ROOT, 'index.html')).size < 1.5 * 1024 * 1024);
});

test('index.html no carga recursos externos', () => {
  const html = read('index.html');
  // Construcciones que cargan recursos. Solo se permiten URLs relativas (o data:).
  const LOADERS = [
    /<script\b[^>]*\bsrc\s*=\s*["']?\s*(?:https?:)?\/\//i,
    /<link\b[^>]*\bhref\s*=\s*["']?\s*(?:https?:)?\/\//i,
    /<(?:img|iframe|source|audio|video|embed|object)\b[^>]*\b(?:src|data)\s*=\s*["']?\s*(?:https?:)?\/\//i,
    /@import\s+(?:url\(\s*)?["']?\s*https?:/i,
    /\burl\(\s*["']?\s*https?:/,
    /\bfetch\(\s*[`"']\s*https?:/i,
    /\bnew\s+(?:WebSocket|EventSource)\(\s*[`"']\s*(?:https?|wss?):/i,
    /\bimportScripts\(\s*[`"']\s*https?:/i,
    /\bXMLHttpRequest\b[^;]*\.open\([^)]*https?:/i,
    /\bnavigator\.sendBeacon\(\s*[`"']https?:/i,
  ];
  // Excepciones explícitas: texto didáctico de una lección sobre CORS dentro de una cadena de contenido.
  const ALLOWED = ['fetch("https://api.otra.com/datos")'];
  const found = [];
  for (const re of LOADERS) {
    const g = new RegExp(re.source, re.flags + 'g');
    let m;
    while ((m = g.exec(html))) {
      const ctx = html.slice(m.index, m.index + 80);
      if (ALLOWED.some((a) => html.slice(m.index, m.index + a.length) === a)) continue;
      found.push(ctx);
    }
  }
  assert.deepStrictEqual(found, []);
  // URLs absolutas permitidas fuera de cadenas de contenido: solo el espacio de nombres SVG.
  const ns = (html.match(/http:\/\/www\.w3\.org\/\d+\/svg/g) || []).length;
  assert.ok(ns >= 1);
});

test('sw.js: CACHE con hash de build, activos y notificationclick; el hash cambia con index.html', () => {
  const sw = read('sw.js');
  assert.match(sw, /const CACHE = 'codequest-v7-[0-9a-f]{6,}';/);
  for (const a of ['./index.html', './manifest.json', './icon.svg', './icon-maskable.svg']) assert.ok(sw.includes("'" + a + "'"), 'sw no cachea ' + a);
  assert.ok(sw.includes('notificationclick'));
  // el hash corresponde al index.html actual
  const crypto = require('crypto');
  const h = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')).digest('hex').slice(0, 8);
  assert.ok(sw.includes('codequest-v7-' + h), 'sw.js no corresponde al index.html actual (ejecuta node build.mjs)');
});
