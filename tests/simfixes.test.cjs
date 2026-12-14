/* V10 (simulador): arreglos de maquetación y ritmo hallados por los bots. */
const test = require('node:test');
const assert = require('node:assert');
const { openApp } = require('./helpers.cjs');

test('la tarjeta «¿Cómo estuvo?» no tapa JUGAR a 375x667', { timeout: 40000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.evaluate(() => { go('map'); showSessionCard(0); });
    const r = await p.evaluate(() => { const c = document.getElementById('sessCard').getBoundingClientRect(), j = document.getElementById('btnContinue').getBoundingClientRect(); return { cardTop: c.top, jugarBottom: j.bottom }; });
    assert.ok(r.cardTop >= r.jugarBottom - 1, 'la tarjeta empieza en ' + r.cardTop + ' y JUGAR acaba en ' + r.jugarBottom);
    await p.locator('#sessCard .mt-fun[data-fun="3"]').click();
    assert.ok(await p.locator('#sessCard .mt-chip').first().isVisible(), 'el motivo aparece tras elegir la cara');
  } finally { await app.close(); }
});

test('mundo: la cuadrícula deja el editor dentro de la pantalla de 667 px', { timeout: 40000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.evaluate(() => startLevel('n7-world-for3'));
    for (let i = 0; i < 12; i++) {
      const t = await p.evaluate(() => (runner.beats[runner.i] || {}).type);
      if (t === 'world') break;
      if (t === 'q') { await p.evaluate(() => { const b = runner.beats[runner.i]; const o = [...document.querySelectorAll('#rOpts .opt')].find((x) => x.textContent.slice(1) === b.q.opts[b.q.ans]); o.click(); }); await p.click('#rNext'); }
      else if (t === 'example') { await p.evaluate(() => { runner.i++; nextBeat(); }); }
      else break;
    }
    await p.waitForSelector('#worldEd');
    const top = await p.evaluate(() => document.querySelector('#worldEd').getBoundingClientRect().top);
    assert.ok(top < 667 - 60, 'editor en y=' + top);
  } finally { await app.close(); }
});

test('con un reto abierto Tab no sale al mapa de atrás (inert) y al cerrar se restaura', { timeout: 40000 }, async () => {
  const app = await openApp({ viewport: { width: 375, height: 667 } });
  try {
    const p = app.page;
    await p.evaluate(() => startLevel('c1'));
    await p.waitForSelector('#rOpts');
    let out = 0;
    for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => { const a = document.activeElement; return a === document.body || !!a.closest('#overlay'); }))) out++; }
    assert.strictEqual(out, 0, 'el foco salió ' + out + ' veces del reto');
    await p.evaluate(() => quitRunner());
    assert.strictEqual(await p.evaluate(() => document.querySelectorAll('[inert]').length), 0);
  } finally { await app.close(); }
});
