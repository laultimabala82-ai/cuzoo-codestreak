// Renderer: one camera pipeline from the poster-style map down to close-up cars. DOM-free apart from the canvas.
// World units are metres; the camera is {x, y, s} (centre, pixels per metre) and blends map <-> follow.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const FONT = 'Helvetica, Arial, sans-serif';

  class Renderer {
    constructor(cv) {
      this.cv = cv; this.g = cv.getContext('2d');
      this.view = { w: 1, h: 1, dpr: 1 };
      this.follow = null;                 // null = map, 'leader', or a Car
      this.zoom = 7;                      // px per metre while following
      this.t = 0;                         // 0 = map, 1 = fully zoomed on the followed car
      this.fx = 0; this.fy = 0;           // smoothed follow point
      this.sensors = true;
      this.skids = []; this.puffs = [];
      this.cur = { x: 0, y: 0, s: 1 };
    }
    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), r = this.cv.parentElement.getBoundingClientRect();
      this.cv.width = r.width * dpr; this.cv.height = r.height * dpr; this.cv.style.width = r.width + 'px'; this.cv.style.height = r.height + 'px';
      this.view = { w: r.width, h: r.height, dpr };
    }

    // ---- per-track static geometry (Path2D in world coordinates), built once ----
    prep(T) {
      if (T._r) return T._r;
      const r = (T._r = {}), N = T.N, rng = A.rng(T.id * 977 + 5), b = T.bounds, pad = 700;
      const mk = (fn) => { const p = new Path2D(); fn(p); return p; };
      r.center = mk((p) => { for (let i = 0; i < N; i++) i ? p.lineTo(T.x[i], T.y[i]) : p.moveTo(T.x[i], T.y[i]); p.closePath(); });
      // kerbs on the inside of every real corner
      r.kerbs = mk((p) => {
        let on = false;
        for (let i = 0; i <= N; i++) {
          const j = i % N, k = T.k[j], hot = Math.abs(k) > 1 / 130;
          if (hot) {
            const n = Math.sign(k) * T.w, x = T.x[j] - Math.sin(T.th[j]) * n, y = T.y[j] + Math.cos(T.th[j]) * n;
            on ? p.lineTo(x, y) : p.moveTo(x, y); on = true;
          } else on = false;
        }
      });
      // faint "land use" blobs and thin background roads, in world space, like the posters' grey regions
      r.blobs = []; r.roads = new Path2D();
      const W = b.x1 - b.x0 + pad * 2, H = b.y1 - b.y0 + pad * 2;
      for (let k = 0; k < Math.round((W * H) / 1.6e6) + 10; k++) {
        const bx = b.x0 - pad + rng() * W, by = b.y0 - pad + rng() * H, n = 7, p = new Path2D(), rad0 = 180 + rng() * 500;
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, rad = rad0 * (0.5 + rng()); const x = bx + Math.cos(a) * rad, y = by + Math.sin(a) * rad * 0.8; i ? p.lineTo(x, y) : p.moveTo(x, y); }
        p.closePath(); r.blobs.push(p);
      }
      for (let k = 0; k < Math.round((W * H) / 4e5) + 25; k++) {
        let x = b.x0 - pad + rng() * W, y = b.y0 - pad + rng() * H; r.roads.moveTo(x, y);
        for (let i = 0; i < 6; i++) { x += (rng() - 0.5) * 700; y += (rng() - 0.5) * 700; r.roads.lineTo(x, y); }
      }
      return r;
    }

    // ---- cameras ----
    mapCam(T) {
      const b = T.bounds, v = this.view, mx = 50, top = 80, bot = 150, sw = v.w - mx * 2, sh = v.h - top - bot;
      const s = Math.min(sw / (b.x1 - b.x0), sh / (b.y1 - b.y0)), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      return { x: cx, y: cy - (top + sh / 2 - v.h / 2) / s, s };
    }
    target(race) { return this.follow === 'leader' ? race.leader : this.follow; }
    camera(race, dt) {
      const M = this.mapCam(race.track), c = this.target(race);
      this.t += ((c ? 1 : 0) - this.t) * clamp(dt * 7, 0, 1);
      if (c) {
        const lx = c.x + Math.cos(c.h) * c.v * 0.35, ly = c.y + Math.sin(c.h) * c.v * 0.35, k = clamp(dt * 6, 0, 1);
        if (this.t < 0.05 && !this.snapped) { this.fx = lx; this.fy = ly; }
        this.fx += (lx - this.fx) * k; this.fy += (ly - this.fy) * k;
        this.snapped = true;
      } else this.snapped = false;
      const e = this.t * this.t * (3 - 2 * this.t), F = { x: this.fx, y: this.fy, s: this.zoom };
      this.cur = { x: M.x + (F.x - M.x) * e, y: M.y + (F.y - M.y) * e, s: M.s * Math.pow(F.s / M.s, e) };
      return e;
    }
    toScreen(wx, wy) { const c = this.cur, v = this.view; return [(wx - c.x) * c.s + v.w / 2, (wy - c.y) * c.s + v.h / 2]; }
    pick(px, py, race) {
      let best = null, bd = 22 * 22;
      for (const c of race.cars) { const [x, y] = this.toScreen(c.x, c.y), d = (x - px) ** 2 + (y - py) ** 2; if (d < bd) { bd = d; best = c; } }
      return best;
    }

    // ---- tyre marks and dust, fed by what the cars are doing ----
    update(race) {
      if (this.lastRace !== race) { this.skids.length = 0; this.puffs.length = 0; this.lastRace = race; }
      const T = race.track, t = race.t;
      for (const c of race.cars) {
        if (c.state === 'recover') { c.px = undefined; continue; }
        const a = c.lastA;
        if (c.px !== undefined && Math.hypot(c.x - c.px, c.y - c.py) < 40) {
          const brake = a && a[1] < -0.6 && c.v > 25, slide = c.over > 0.5;
          if (brake || slide) {
            const cs = Math.cos(c.h), sn = Math.sin(c.h);
            for (const side of [-0.9, 0.9]) {
              const ox = -sn * side, oy = cs * side;
              this.skids.push([c.px + ox, c.py + oy, c.x - 1.3 * cs + ox, c.y - 1.3 * sn + oy, t, slide ? 0.5 : 0.28]);
            }
            if (this.skids.length > 2600) this.skids.splice(0, 400);
          }
          if (Math.abs(c.loc.d) > T.w && c.v > 6 && this.puffs.length < 260) this.puffs.push({ x: c.x, y: c.y, r: 0.8, t, life: 1.6, c: '120,105,85' });
          else if (c.over > 0.5 && this.puffs.length < 260) this.puffs.push({ x: c.x - Math.cos(c.h) * 1.8, y: c.y - Math.sin(c.h) * 1.8, r: 0.6, t, life: 1.1, c: '190,190,190' });
        }
        c.px = c.x; c.py = c.y;
      }
      this.puffs = this.puffs.filter((p) => t - p.t < p.life && t >= p.t);
    }

    // ---- drawing ----
    draw(race, season, ui = {}) {
      const g = this.g, v = this.view, T = race.track, R = this.prep(T), dt = ui.dt || 0.016;
      this.update(race);
      const e = this.camera(race, dt), cam = this.cur, s = cam.s, dpr = v.dpr, W = T.w * 2;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#262626'; g.fillRect(0, 0, v.w, v.h);
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (v.w / 2 - cam.x * s), dpr * (v.h / 2 - cam.y * s));
      g.lineJoin = 'round'; g.lineCap = 'round';

      g.fillStyle = '#383838'; for (const p of R.blobs) g.fill(p);
      g.strokeStyle = '#464646'; g.lineWidth = 1 / s; g.stroke(R.roads);
      g.strokeStyle = '#303030'; g.lineWidth = W + 34; g.stroke(R.center);               // gravel / run-off band
      g.strokeStyle = '#fff'; g.lineWidth = Math.max(W + 1.4, 5 / s); g.stroke(R.center);  // poster line == road edge lines
      const close = clamp((s - 1.4) / 2, 0, 1);                                            // how far into "road surface" detail we are
      if (close > 0) {
        g.globalAlpha = close;
        g.strokeStyle = '#cdcdcd'; g.lineWidth = W - 0.5; g.stroke(R.center);
        g.strokeStyle = '#bdbdbd'; g.lineWidth = 3.4; g.stroke(R.center);                  // rubbered-in line
        g.setLineDash([7, 11]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.3; g.stroke(R.center); g.setLineDash([]);
        g.strokeStyle = '#d8232a'; g.lineWidth = 1.5; g.stroke(R.kerbs);
        g.setLineDash([2.6, 2.6]); g.strokeStyle = '#fff'; g.stroke(R.kerbs); g.setLineDash([]);
        const p0 = T.at(0), nx = -Math.sin(p0.th), ny = Math.cos(p0.th);                    // chequered start line
        for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
          g.fillStyle = (i + j) % 2 ? '#111' : '#fff';
          g.beginPath(); const ox = nx * (i - 5) * 2 + Math.cos(p0.th) * (j * 2 - 1), oy = ny * (i - 5) * 2 + Math.sin(p0.th) * (j * 2 - 1);
          g.moveTo(p0.x + ox, p0.y + oy); g.lineTo(p0.x + ox + nx * 2, p0.y + oy + ny * 2); g.lineTo(p0.x + ox + nx * 2 + Math.cos(p0.th) * 2, p0.y + oy + ny * 2 + Math.sin(p0.th) * 2); g.lineTo(p0.x + ox + Math.cos(p0.th) * 2, p0.y + oy + Math.sin(p0.th) * 2); g.fill();
        }
        g.globalAlpha = 1;
      }
      // tyre marks
      if (s > 1.2) {
        g.lineWidth = 0.5;
        for (const k of this.skids) { const a = (1 - (race.t - k[4]) / 40) * k[5]; if (a <= 0) continue; g.strokeStyle = `rgba(20,20,20,${a})`; g.beginPath(); g.moveTo(k[0], k[1]); g.lineTo(k[2], k[3]); g.stroke(); }
      }
      // memory of mistakes: red scars where the cars keep getting it wrong
      for (const [k, val] of season.shared.m) {
        if (Math.floor(k / 100000) !== T.id || val < 0.15) continue;
        const p = T.at(((k % 100000) + 0.5) * 20);
        g.fillStyle = `rgba(255,60,40,${Math.min(0.7, val / 2.5) * (e > 0.5 ? 0.28 : 1)})`;
        g.beginPath(); g.arc(p.x, p.y, Math.max(9, 5 / s) + Math.min(3, val) * 4, 0, 6.283); g.fill();
      }
      // dust / smoke
      for (const p of this.puffs) { const k = (race.t - p.t) / p.life; g.fillStyle = `rgba(${p.c},${0.5 * (1 - k)})`; g.beginPath(); g.arc(p.x, p.y, p.r + k * 3.2, 0, 6.283); g.fill(); }

      const lead = race.leader, focus = this.target(race), px4 = 4.6 * s;
      // what the followed car "sees": its five rays, green = free, red = edge close
      if (focus && this.sensors && e > 0.6 && focus.lastX) {
        for (let i = 0; i < 5; i++) {
          const d = focus.lastX[i] * A.RAY_LEN, an = focus.h + A.RAYS[i], hit = focus.lastX[i] < 0.99;
          g.strokeStyle = hit ? `rgba(255,${Math.round(190 * focus.lastX[i])},60,.75)` : 'rgba(110,255,150,.35)'; g.lineWidth = 1.2 / s * 1.6;
          g.beginPath(); g.moveTo(focus.x, focus.y); g.lineTo(focus.x + Math.cos(an) * d, focus.y + Math.sin(an) * d); g.stroke();
          if (hit) { g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(focus.x + Math.cos(an) * d, focus.y + Math.sin(an) * d, 1.2 / s * 3, 0, 6.283); g.fill(); }
        }
      }
      const order = [...race.cars].sort((a, b) => (a === focus) - (b === focus) || (a === lead) - (b === lead));
      for (const c of order) {
        if (px4 < 11) {                                             // far away: poster-style dot
          g.globalAlpha = c.state === 'recover' ? 0.35 : 1;
          g.fillStyle = c.color; g.strokeStyle = c === lead ? '#fff' : '#111'; g.lineWidth = (c === lead ? 2 : 1) / s;
          g.beginPath(); g.arc(c.x, c.y, Math.max(4, Math.min(8, s * 7 * 2.2)) / s, 0, 6.283); g.fill(); g.stroke();
          g.globalAlpha = 1;
        } else this.car(g, c, c === focus, race.t);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.overlay(race, season, ui, e, focus);
    }

    car(g, c, focused, t) {
      g.save(); g.translate(c.x, c.y); g.rotate(c.h);
      const rec = c.state === 'recover';
      g.globalAlpha = rec ? 0.4 + 0.2 * Math.sin(t * 14) : 1;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0.25, 0.35, 2.5, 1.15, 0, 0, 6.283); g.fill();        // shadow
      const wheel = (x, y, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = '#111'; g.fillRect(-0.45, -0.28, 0.9, 0.56); g.fillStyle = '#2b2b2b'; g.fillRect(-0.3, -0.28, 0.3, 0.56); g.restore(); };
      const st = (c.steer || 0) * 0.5;
      g.fillStyle = '#1c1c1c'; g.fillRect(-2.35, -0.95, 0.45, 1.9);                                                        // rear wing
      g.fillStyle = c.color; g.fillRect(-2.35, -0.95, 0.12, 1.9);
      wheel(-1.3, -1.1, 0); wheel(-1.3, 1.1, 0); wheel(1.45, -1.05, st); wheel(1.45, 1.05, st);
      g.fillStyle = '#1c1c1c'; g.fillRect(2.0, -1.0, 0.45, 2.0); g.fillStyle = c.color; g.fillRect(2.38, -1.0, 0.07, 2.0);   // front wing
      g.fillStyle = c.color; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.08;                                        // body
      g.beginPath();
      [[2.35, 0.18], [1.5, 0.28], [0.9, 0.62], [0.2, 0.88], [-1.2, 0.82], [-1.95, 0.5], [-2.05, 0.3]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      [[-2.05, -0.3], [-1.95, -0.5], [-1.2, -0.82], [0.2, -0.88], [0.9, -0.62], [1.5, -0.28], [2.35, -0.18]].forEach(([x, y]) => g.lineTo(x, y));
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-1.4, -0.12, 2.9, 0.24);                                          // stripe
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(0.15, 0, 0.55, 0.4, 0, 0, 6.283); g.fill();                         // cockpit
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0.05, 0, 0.3, 0, 6.283); g.fill();                                       // helmet
      if (c.lastA && c.lastA[1] < -0.3) { g.fillStyle = '#ff2a2a'; g.fillRect(-2.1, -0.38, 0.14, 0.76); g.fillStyle = 'rgba(255,40,40,.25)'; g.fillRect(-3, -0.8, 1.2, 1.6); }   // brake lights
      if (rec) { g.fillStyle = (Math.floor(t * 4) % 2) ? '#ffb000' : 'transparent'; g.fillRect(0.9, -0.85, 0.3, 0.3); g.fillRect(0.9, 0.55, 0.3, 0.3); }
      g.fillStyle = '#000'; g.font = 'bold 0.85px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.num, -0.7, 0.55 * 0 + 0.55);
      if (focused) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.12; g.setLineDash([0.6, 0.6]); g.beginPath(); g.ellipse(0, 0, 3.4, 2.2, 0, 0, 6.283); g.stroke(); }
      g.restore();
    }

    overlay(race, season, ui, e, focus) {
      const g = this.g, v = this.view, T = race.track;
      // poster title block + compass fade out as we zoom in
      if (e < 0.98) {
        g.globalAlpha = 1 - e; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.font = '300 12px ' + FONT; if (T.sub) g.fillText(T.sub, v.w / 2, v.h - 112);
        g.font = '400 ' + Math.min(34, (v.w * 0.9) / (T.name.length * 0.62)) + 'px ' + FONT; g.fillText(T.name, v.w / 2, v.h - 78);
        g.font = '300 14px ' + FONT; const hw = g.measureText(T.country).width / 2 + 14;            // rules sit either side of the country, whatever its length
        g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(v.w / 2 - hw - 54, v.h - 50); g.lineTo(v.w / 2 - hw, v.h - 50); g.moveTo(v.w / 2 + hw, v.h - 50); g.lineTo(v.w / 2 + hw + 54, v.h - 50); g.stroke();
        g.fillText(T.country, v.w / 2, v.h - 45);
        g.font = '300 11px ' + FONT; g.fillStyle = '#ccc'; g.fillText(T.coords, v.w / 2, v.h - 22);
        g.fillStyle = '#fff'; g.font = '14px ' + FONT; g.fillText('N', v.w - 40, 34);
        g.beginPath(); g.moveTo(v.w - 40, 42); g.lineTo(v.w - 49, 76); g.lineTo(v.w - 40, 68); g.lineTo(v.w - 31, 76); g.closePath(); g.fill();
        g.globalAlpha = 1;
      }
      if (focus && e > 0.5) { this.minimap(race, focus); this.card(race, focus, e); }
      if (ui.banner) { g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, v.h / 2 - 36, v.w, 72); g.fillStyle = '#fff'; g.font = '600 18px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(ui.banner, v.w / 2, v.h / 2 + 7, v.w - 20); }
      if (race.t < 2) { g.fillStyle = '#fff'; g.font = '600 28px ' + FONT; g.textAlign = 'center'; g.fillText('●  ●  ●  ●  ●'.slice(0, 1 + Math.floor(race.t * 2.5) * 3), v.w / 2, 60); }
      // soft vignette
      const gr = g.createRadialGradient(v.w / 2, v.h / 2, Math.min(v.w, v.h) * 0.35, v.w / 2, v.h / 2, Math.max(v.w, v.h) * 0.75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = gr; g.fillRect(0, 0, v.w, v.h);
    }

    minimap(race, focus) {
      const g = this.g, v0 = this.view, T = race.track, b = T.bounds, bw = v0.h < 450 ? 92 : 128, bh = v0.h < 450 ? 68 : 96, x0 = 10, y0 = 10, sc = Math.min((bw - 14) / (b.x1 - b.x0), (bh - 14) / (b.y1 - b.y0));
      const mx = (wx) => x0 + bw / 2 + (wx - (b.x0 + b.x1) / 2) * sc, my = (wy) => y0 + bh / 2 + (wy - (b.y0 + b.y1) / 2) * sc;
      g.fillStyle = 'rgba(20,20,20,.75)'; g.fillRect(x0, y0, bw, bh); g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, bw, bh);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i <= T.N; i += 4) { const j = i % T.N; i ? g.lineTo(mx(T.x[j]), my(T.y[j])) : g.moveTo(mx(T.x[j]), my(T.y[j])); } g.stroke();
      for (const c of race.cars) { g.fillStyle = c.color; g.beginPath(); g.arc(mx(c.x), my(c.y), c === focus ? 4 : 2.2, 0, 6.283); g.fill(); if (c === focus) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); } }
    }

    card(race, c, e) {
      const g = this.g, v = this.view, w = Math.min(250, v.w - 20), h = 104, x = 10, y = v.h - h - 10, ord = race.order(), pos = ord.indexOf(c) + 1;
      g.globalAlpha = e; g.fillStyle = 'rgba(20,20,20,.78)'; g.fillRect(x, y, w, h); g.fillStyle = c.color; g.fillRect(x, y, 5, h);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.font = '600 15px ' + FONT; g.fillText(`#${c.num}  ${c.team.name}`, x + 14, y + 22);
      g.font = '12px ' + FONT; g.fillStyle = '#bbb'; g.fillText(`P${pos}/20 · lap ${Math.max(0, Math.floor(c.dist / race.track.length)) + 1} · ${Object.values(c.mistakes).reduce((a, b) => a + b, 0)} mistakes`, x + 14, y + 40);
      g.fillStyle = '#fff'; g.font = '600 22px ' + FONT; g.fillText(Math.round(c.v * 3.6) + ' km/h', x + 14, y + 68);
      const a = c.lastA || [0, 0], bx = x + 130, bw = w - 144;
      g.font = '10px ' + FONT; g.fillStyle = '#888'; g.fillText('STEER', bx, y + 52); g.fillText('THROTTLE / BRAKE', bx, y + 86);
      g.fillStyle = '#333'; g.fillRect(bx, y + 56, bw, 8); g.fillRect(bx, y + 90, bw, 8);
      g.fillStyle = '#4da6ff'; g.fillRect(bx + bw / 2, y + 56, (a[0] * bw) / 2, 8);
      g.fillStyle = a[1] >= 0 ? '#7dff6b' : '#ff5a4d'; g.fillRect(bx + bw / 2, y + 90, (a[1] * bw) / 2, 8);
      g.globalAlpha = 1;
    }
  }
  A.Renderer = Renderer;
})();
