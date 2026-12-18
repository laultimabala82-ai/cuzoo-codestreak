// Browser layer: poster-style renderer + HUD + main loop. Everything simulation/AI lives in engine/ and game/{track,sim,season}.js.
(function () {
  const A = Apex, $ = (id) => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  // The page may run in a sandboxed frame where even *touching* localStorage throws: probe it, and play without saving if blocked.
  let store = null;
  try { store = window.localStorage; store.getItem('apex-probe'); } catch (e) { store = null; }
  const season = new A.Season({ rounds: 30, storage: store });
  const resumed = season.load();
  let race = season.nextRace(), speed = 4, paused = false, tab = 'live', bg = null, view = null, banner = '', acc = 0, last = performance.now(), cool = 0;
  const fmt = (t) => (t === Infinity || t == null ? '-' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'));

  // ---------- poster rendering ----------
  function layout() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.parentElement.getBoundingClientRect();
    cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = { w: r.width, h: r.height };
    bg = null;
  }
  function fit(T) {
    const b = T.bounds, mx = 50, top = 80, bot = 150, sw = view.w - mx * 2, sh = view.h - top - bot;
    const s = Math.min(sw / (b.x1 - b.x0), sh / (b.y1 - b.y0));
    return { s, ox: mx + (sw - (b.x1 - b.x0) * s) / 2 - b.x0 * s, oy: top + (sh - (b.y1 - b.y0) * s) / 2 - b.y0 * s };
  }
  const P = (T, x, y) => { const f = T._fit; return [x * f.s + f.ox, y * f.s + f.oy]; };
  function buildBg(T) {
    T._fit = fit(T);
    const o = document.createElement('canvas'), dpr = cv.width / view.w; o.width = cv.width; o.height = cv.height;
    const c = o.getContext('2d'); c.scale(dpr, dpr);
    c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, view.w, view.h);
    const r = A.rng(T.id * 977 + 5), cx = view.w / 2, cy = view.h / 2 - 20;
    c.fillStyle = '#3c3c3c';
    for (let k = 0; k < 16; k++) {            // faint "land use" blobs, like the posters' grey regions
      const bx = cx + (r() - 0.5) * view.w * 0.9, by = cy + (r() - 0.5) * view.h * 0.7, n = 7;
      c.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, rad = 50 + r() * 120; c.lineTo(bx + Math.cos(a) * rad, by + Math.sin(a) * rad * 0.8); }
      c.closePath(); c.fill();
    }
    c.strokeStyle = '#484848'; c.lineWidth = 1;
    for (let k = 0; k < 40; k++) {            // thin background roads
      c.beginPath(); let x = r() * view.w, y = r() * view.h; c.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 140; y += (r() - 0.5) * 140; c.lineTo(x, y); }
      c.stroke();
    }
    c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.lineCap = 'round';
    c.lineWidth = Math.max(4, T.w * 2 * T._fit.s * 0.8);
    c.beginPath();
    for (let i = 0; i <= T.N; i += 2) { const [x, y] = P(T, T.x[i % T.N], T.y[i % T.N]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.stroke();
    const [sx, sy] = P(T, T.x[0], T.y[0]); c.strokeStyle = '#e03030'; c.lineWidth = 3; c.beginPath();
    c.moveTo(sx - Math.sin(T.th[0]) * 9, sy + Math.cos(T.th[0]) * 9); c.lineTo(sx + Math.sin(T.th[0]) * 9, sy - Math.cos(T.th[0]) * 9); c.stroke();
    // title block + compass
    c.fillStyle = '#fff'; c.textAlign = 'center';
    c.font = '300 12px Helvetica, Arial, sans-serif'; if (T.sub) c.fillText(T.sub, view.w / 2, view.h - 112);
    c.font = '400 ' + Math.min(34, (view.w * 0.9) / (T.name.length * 0.62)) + 'px Helvetica, Arial, sans-serif'; c.fillText(T.name, view.w / 2, view.h - 78);
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(view.w / 2 - 90, view.h - 50); c.lineTo(view.w / 2 - 36, view.h - 50); c.moveTo(view.w / 2 + 36, view.h - 50); c.lineTo(view.w / 2 + 90, view.h - 50); c.stroke();
    c.font = '300 14px Helvetica, Arial, sans-serif'; c.fillText(T.country, view.w / 2, view.h - 45);
    c.font = '300 11px Helvetica, Arial, sans-serif'; c.fillStyle = '#ccc'; c.fillText(T.coords, view.w / 2, view.h - 22);
    c.fillStyle = '#fff'; c.font = '14px Helvetica, Arial, sans-serif'; c.fillText('N', view.w - 40, 34);
    c.beginPath(); c.moveTo(view.w - 40, 42); c.lineTo(view.w - 49, 76); c.lineTo(view.w - 40, 68); c.lineTo(view.w - 31, 76); c.closePath(); c.fill();
    T._bg = o;
  }
  function draw() {
    const T = race.track;
    if (!T._bg || !bg || bg !== T) { buildBg(T); bg = T; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(T._bg, 0, 0); g.setTransform(cv.width / view.w, 0, 0, cv.width / view.w, 0, 0);
    // memory of mistakes: red scars on the segments the cars keep getting wrong
    for (const [k, v] of season.shared.m) {
      if (Math.floor(k / 100000) !== T.id || v < 0.15) continue;
      const s = ((k % 100000) + 0.5) * 20, p = T.at(s), [x, y] = P(T, p.x, p.y);
      g.fillStyle = `rgba(255,60,40,${Math.min(0.75, v / 2.5)})`; g.beginPath(); g.arc(x, y, 5 + Math.min(3, v) * 3, 0, 6.283); g.fill();
    }
    const lead = race.leader, rad = Math.max(4, Math.min(8, T._fit.s * 7));
    for (const c of race.cars) {
      const [x, y] = P(T, c.x, c.y);
      g.globalAlpha = c.state === 'recover' ? 0.35 : 1;
      g.fillStyle = c.color; g.strokeStyle = c === lead ? '#fff' : '#111'; g.lineWidth = c === lead ? 2 : 1;
      g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill(); g.stroke();
      if (rad >= 6) { g.fillStyle = '#000'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText(c.num, x, y + 2.5); }
    }
    g.globalAlpha = 1;
    if (banner) { g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, view.h / 2 - 36, view.w, 72); g.fillStyle = '#fff'; g.font = '600 20px Helvetica, Arial'; g.textAlign = 'center'; g.fillText(banner, view.w / 2, view.h / 2 + 7); }
    if (race.t < 2) { g.fillStyle = '#fff'; g.font = '600 28px Helvetica, Arial'; g.textAlign = 'center'; g.fillText('●  ●  ●  ●  ●'.slice(0, 1 + Math.floor(race.t * 2.5) * 3), view.w / 2, 60); }
  }

  // ---------- HUD ----------
  const tr = (...c) => '<tr>' + c.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
  const dot = (c) => `<i class="dot" style="background:${c}"></i>`;
  function hud() {
    const T = race.track, ord = race.order(), lead = ord[0];
    $('hd').innerHTML = `<b>SEASON ${season.seasonNo}</b> · Round ${season.round + 1}/${season.rounds} · ${T.name} · ${race.endless ? 'ENDLESS' : race.laps + ' lap' + (race.laps > 1 ? 's' : '') + ' (adaptive)'} · ${fmt(race.t)}`;
    let h = '';
    if (tab === 'live') {
      h = '<table><tr><th>P</th><th>#</th><th>Team</th><th>Lap</th><th>Gap</th><th>Err</th></tr>' + ord.map((c, i) => tr(i + 1, dot(c.color) + c.num, c.team.name, Math.max(0, Math.floor(c.dist / T.length)) + 1, i ? '-' + Math.max(0, lead.dist - c.dist).toFixed(0) + 'm' : 'leader', (c.state === 'recover' ? '⟲ ' : '') + Object.values(c.mistakes).reduce((a, b) => a + b, 0))).join('') + '</table>';
    } else if (tab === 'season') {
      h = '<h4>Drivers</h4><table>' + season.standings().map((s, i) => tr(i + 1, dot(s.car.color) + '#' + s.car.num, s.car.team.name, s.pts, s.wins ? s.wins + 'W' : '')).join('') + '</table><h4>Constructors</h4><table>' + season.constructors().map((t, i) => tr(i + 1, dot(t.color) + t.name, t.pts)).join('') + '</table>';
      if (season.champion) h = `<p class="champ">Last season champion: #${season.champion.car.num} ${season.champion.car.team.name} (${season.champion.pts} pts)</p>` + h;
    } else {
      const k = {}; race.cars.forEach((c) => { for (const n in c.mistakes) k[n] = (k[n] || 0) + c.mistakes[n]; });
      const tot = Object.values(k).reduce((a, b) => a + b, 0) || 1, m = lead.mind;
      h = `<h4>Field competence</h4><div class="bar"><div style="width:${(season.curriculum.competence * 100).toFixed(0)}%"></div></div>
      <p>${(season.curriculum.competence * 100).toFixed(0)}% · evolution σ ${season.evolution.sigma.toFixed(3)} · explore σ ${m.sigma.toFixed(2)} · races ${season.totalRaces}</p>
      <h4>Mistakes this race</h4>` + Object.entries(k).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="row"><span>${n}</span><div class="bar"><div style="width:${(v / tot) * 100}%"></div></div><span>${v}</span></div>`).join('') +
      `<h4>Leader's brain (#${lead.num})</h4><p>lessons ${m.mem.lessons.length} · watched ${m.teach.length} · loss ${m.loss.toFixed(3)}<br>danger map: ${season.shared.m.size} scarred segments</p><canvas id="spark" width="380" height="90"></canvas><p class="dim">mistakes/km (red, lower is better) and competence (green)</p>`;
    }
    $('pane').innerHTML = h;
    if (tab === 'mind') spark();
  }
  function spark() {
    const c = $('spark').getContext('2d'), H = season.curriculum.history.slice(-60);
    c.clearRect(0, 0, 380, 90); if (H.length < 2) return;
    const mx = Math.max(...H.map((x) => x.mpk), 1);
    [['mpk', '#ff5a4d', mx], ['competence', '#7dff6b', 1]].forEach(([k, col, m]) => { c.strokeStyle = col; c.beginPath(); H.forEach((x, i) => { const px = (i / (H.length - 1)) * 378 + 1, py = 86 - (x[k] / m) * 80; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); });
  }

  // ---------- loop ----------
  function endRace() {
    const rec = season.finishRace(), w = race.order()[0];
    banner = `${rec.track}: winner #${rec.winner} · ${rec.mpk.toFixed(1)} mistakes/km · field competence ${(rec.competence * 100).toFixed(0)}%`;
    cool = 1.6;
  }
  function frame(now) {
    const dtReal = Math.min(0.1, (now - last) / 1000); last = now;
    if (cool > 0) { cool -= dtReal; if (cool <= 0) { banner = ''; race = season.nextRace(); } }
    else if (!paused) {
      acc += dtReal * (speed === 0 ? 1e6 : speed); const t0 = performance.now();
      while (acc >= A.DT && !race.over) { race.step(); acc -= A.DT; if (performance.now() - t0 > 14) { acc = Math.min(acc, A.DT * 4); break; } }
      if (race.over) endRace();
    }
    draw();
    requestAnimationFrame(frame);
  }
  setInterval(hud, 250);

  // ---------- controls ----------
  document.querySelectorAll('[data-speed]').forEach((b) => (b.onclick = () => { speed = +b.dataset.speed; document.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('on', x === b)); }));
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b)); hud(); }));
  $('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? '▶' : '⏸'; };
  $('finish').onclick = () => { race.endEarly = true; };
  $('endless').onchange = (e) => { season.endless = race.endless = e.target.checked; };
  $('rounds').value = season.rounds; $('rounds').onchange = (e) => { season.rounds = Math.max(1, +e.target.value || 30); season.save(); };
  let armed = 0;                                  // confirm() is blocked in the frame, so Reset asks by a second tap
  $('reset').onclick = () => {
    if (!armed) { $('reset').textContent = 'Really reset?'; armed = setTimeout(() => { armed = 0; $('reset').textContent = 'Reset'; }, 3000); return; }
    season.wipe(); location.reload();
  };
  $('export').onclick = async () => {              // downloads are blocked in the frame: copy the saved brains instead
    const b = $('export'); let msg = 'Copy failed';
    try { await navigator.clipboard.writeText((store && store.getItem('apex-career-v1')) || '{}'); msg = 'Copied'; } catch (e) { /* clipboard refused */ }
    b.textContent = msg; setTimeout(() => (b.textContent = 'Copy brains'), 1800);
  };
  window.addEventListener('resize', layout);
  document.querySelector('[data-speed="4"]').classList.add('on');
  layout(); if (resumed) banner = 'Season resumed from saved brains'; setTimeout(() => (banner = ''), 2500);
  requestAnimationFrame(frame);
  window.apex = { season, get race() { return race; } };    // handy for the console and tests
})();
