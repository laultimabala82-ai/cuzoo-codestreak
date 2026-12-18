// Browser layer: HUD, controls, camera input and the main loop. Rendering is in render.js; simulation/AI in engine/ and game/{track,sim,season}.js.
(function () {
  const A = Apex, $ = (id) => document.getElementById(id);
  const cv = $('cv'), rd = new A.Renderer(cv);
  // The page may run in a sandboxed frame where even *touching* localStorage throws: probe it, and play without saving if blocked.
  let store = null;
  try { store = window.localStorage; store.getItem('apex-probe'); } catch (e) { store = null; }
  const season = new A.Season({ rounds: 30, storage: store });
  const resumed = season.load();
  let race = season.nextRace(), speed = 4, paused = false, tab = 'live', banner = '', acc = 0, last = performance.now(), cool = 0;
  const fmt = (t) => (t === Infinity || t == null ? '-' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'));

  // ---------- HUD ----------
  const tr = (...c) => '<tr>' + c.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
  const trc = (car, ...c) => `<tr class="pick${rd.follow === car ? ' sel' : ''}" data-n="${car.num}">` + c.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
  const dot = (c) => `<i class="dot" style="background:${c}"></i>`;
  function hud() {
    const T = race.track, ord = race.order(), lead = ord[0];
    $('hd').innerHTML = `<b>SEASON ${season.seasonNo}</b> · Round ${season.round + 1}/${season.rounds} · ${T.name} · ${race.endless ? 'ENDLESS' : race.laps + ' lap' + (race.laps > 1 ? 's' : '') + ' (adaptive)'} · ${fmt(race.t)}`;
    let h = '';
    if (tab === 'live') {
      h = '<table><tr><th>P</th><th>#</th><th>Team</th><th>Lap</th><th>Gap</th><th>Err</th></tr>' + ord.map((c, i) => trc(c, i + 1, dot(c.color) + c.num, c.team.name, Math.max(0, Math.floor(c.dist / T.length)) + 1, i ? '-' + Math.max(0, lead.dist - c.dist).toFixed(0) + 'm' : 'leader', (c.state === 'recover' ? '⟲ ' : '') + Object.values(c.mistakes).reduce((a, b) => a + b, 0))).join('') + '</table>';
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
    rd.draw(race, season, { banner, dt: dtReal });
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
  // ---------- camera: map <-> close-up ----------
  const setCam = () => { $('cmap').classList.toggle('on', !rd.follow); $('clead').classList.toggle('on', rd.follow === 'leader'); };
  const zoom = (f) => { rd.zoom = Math.min(18, Math.max(2.5, rd.zoom * f)); if (!rd.follow) { rd.follow = 'leader'; setCam(); } };
  $('cmap').onclick = () => { rd.follow = null; setCam(); };
  $('clead').onclick = () => { rd.follow = 'leader'; setCam(); };
  $('zin').onclick = () => zoom(1.25); $('zout').onclick = () => zoom(0.8);
  $('sens').onchange = (e) => (rd.sensors = e.target.checked);
  $('pane').onclick = (e) => { const r = e.target.closest('tr.pick'); if (r) { rd.follow = race.cars.find((c) => c.num === +r.dataset.n); setCam(); } };
  const ptrs = new Map(); let downAt = null, pinch = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.offsetX, e.offsetY]); downAt = ptrs.size === 1 ? [e.offsetX, e.offsetY] : null; pinch = 0; });
  cv.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (ptrs.size === 2) { const [p, q] = [...ptrs.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(d / pinch); pinch = d; downAt = null; }
  });
  cv.addEventListener('pointerup', (e) => {
    ptrs.delete(e.pointerId);
    if (downAt && Math.hypot(e.offsetX - downAt[0], e.offsetY - downAt[1]) < 6) {   // a tap: follow the car under it, or go back to the map
      const c = rd.pick(e.offsetX, e.offsetY, race); rd.follow = c || (rd.follow ? null : rd.follow); setCam();
    }
    downAt = null;
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'm') $('cmap').click(); else if (e.key === 'l') $('clead').click(); else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(0.8);
  });
  $('trackpick').onchange = (e) => { season.pick = e.target.value; race.endEarly = true; };      // practise on one circuit: the next races use it
  window.addEventListener('resize', () => rd.resize());
  document.querySelector('[data-speed="4"]').classList.add('on');
  rd.resize(); setCam(); if (resumed) banner = 'Season resumed from saved brains'; setTimeout(() => (banner = ''), 2500);
  requestAnimationFrame(frame);
  window.apex = { season, rd, get race() { return race; } };    // handy for the console and tests
})();
