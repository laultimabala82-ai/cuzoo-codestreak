// Spline tracks. Internal frame is canvas-like (y down). Lateral d > 0 is on the +steer side of travel.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const TAU = Math.PI * 2;

  function catmull(P, seg) {
    const out = [], n = P.length;
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      for (let k = 0; k < seg; k++) {
        const t = k / seg, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    return out;
  }

  class Track {
    // points: control points (any scale); length: target lap length in metres.
    constructor({ id, name, country, coords, points, length, width = 20, ds = 4 }) {
      Object.assign(this, { id, name, country, coords, w: width / 2, ds });
      const dense = catmull(points, 24), n0 = dense.length;
      let len = 0;
      for (let i = 0; i < n0; i++) { const a = dense[i], b = dense[(i + 1) % n0]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
      const sc = length / len, N = Math.round(length / ds);
      this.N = N; this.ds = length / N; this.length = length;
      this.x = new Float64Array(N); this.y = new Float64Array(N);
      let seg = 0, acc = 0, a = dense[0], b = dense[1 % n0], segLen = Math.hypot(b[0] - a[0], b[1] - a[1]) * sc;
      for (let i = 0; i < N; i++) {
        const target = i * this.ds;
        while (acc + segLen < target && seg < n0 - 1) { acc += segLen; seg++; a = dense[seg]; b = dense[(seg + 1) % n0]; segLen = Math.hypot(b[0] - a[0], b[1] - a[1]) * sc; }
        const t = segLen ? (target - acc) / segLen : 0;
        this.x[i] = (a[0] + (b[0] - a[0]) * t) * sc; this.y[i] = (a[1] + (b[1] - a[1]) * t) * sc;
      }
      this.th = new Float64Array(N); this.k = new Float64Array(N);
      for (let i = 0; i < N; i++) { const j = (i + 1) % N, h = (i - 1 + N) % N; this.th[i] = Math.atan2(this.y[j] - this.y[h], this.x[j] - this.x[h]); }
      for (let i = 0; i < N; i++) {
        let d = this.th[(i + 2) % N] - this.th[(i - 2 + N) % N];
        while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
        this.k[i] = d / (4 * this.ds);
      }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < N; i++) { x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]); y0 = Math.min(y0, this.y[i]); y1 = Math.max(y1, this.y[i]); }
      this.bounds = { x0, x1, y0, y1 };
      this.maxK = Math.max(...Array.from(this.k, Math.abs));
      this.buckets = Math.ceil(length / 20);
    }
    // Nearest centreline point near `hint` (index, window +-win; hint<0 = global search). Fills `out`.
    locate(px, py, hint, win, out) {
      const N = this.N, X = this.x, Y = this.y;
      let bi = 0, bd = 1e18;
      if (hint < 0) { for (let i = 0; i < N; i++) { const d = (X[i] - px) ** 2 + (Y[i] - py) ** 2; if (d < bd) { bd = d; bi = i; } } }
      else for (let j = -win; j <= win; j++) { const i = (hint + j + N) % N, d = (X[i] - px) ** 2 + (Y[i] - py) ** 2; if (d < bd) { bd = d; bi = i; } }
      // project on the nearer of the two adjacent segments
      let best = null;
      for (const s0 of [(bi - 1 + N) % N, bi]) {
        const s1 = (s0 + 1) % N, ux = X[s1] - X[s0], uy = Y[s1] - Y[s0], l2 = ux * ux + uy * uy;
        let t = ((px - X[s0]) * ux + (py - Y[s0]) * uy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = X[s0] + ux * t, cy = Y[s0] + uy * t, dd = (px - cx) ** 2 + (py - cy) ** 2;
        if (!best || dd < best.dd) best = { dd, s0, t, ux, uy, cx, cy };
      }
      const l = Math.sqrt(best.ux * best.ux + best.uy * best.uy), nx = -best.uy / l, ny = best.ux / l;
      out.i = bi; out.s = (best.s0 + best.t) * this.ds; out.d = (px - best.cx) * nx + (py - best.cy) * ny; out.th = Math.atan2(best.uy, best.ux);
      return out;
    }
    at(s) { const f = (((s / this.ds) % this.N) + this.N) % this.N, i = f | 0, j = (i + 1) % this.N, t = f - i; return { x: this.x[i] + (this.x[j] - this.x[i]) * t, y: this.y[i] + (this.y[j] - this.y[i]) * t, th: this.th[i] }; }
    curv(s) { return this.k[((Math.round(s / this.ds) % this.N) + this.N) % this.N]; }
    ctx(s) { return this.id * 100000 + ((Math.floor((((s % this.length) + this.length) % this.length) / 20)) % this.buckets); }
  }

  const NORDSCHLEIFE = [[295, 585], [230, 575], [180, 550], [150, 500], [135, 440], [105, 375], [160, 310], [180, 270], [205, 215], [200, 195], [225, 175], [262, 182], [300, 170], [335, 152], [378, 138], [385, 160], [375, 185], [400, 200], [440, 215], [480, 225], [520, 225], [565, 205], [600, 180], [650, 195], [668, 240], [655, 275], [630, 310], [600, 345], [560, 365], [525, 375], [520, 390], [545, 405], [550, 440], [520, 460], [460, 500], [400, 520], [340, 550], [315, 570]];
  const SPA = [[252, 152], [226, 152], [222, 170], [240, 192], [262, 225], [285, 275], [300, 330], [298, 380], [275, 422], [235, 455], [200, 490], [180, 525], [190, 558], [228, 568], [280, 572], [340, 578], [400, 588], [438, 575], [445, 540], [432, 480], [410, 420], [385, 355], [360, 290], [340, 245], [330, 215], [292, 175]];

  // Hand-built stress test: 16 direction changes, hairpins down to ~27 m radius, a chicane on the straight, 6 km.
  const GAUNTLET = [[330,662],[450,664],[520,640],[575,668],[640,664],[740,652],[820,612],[862,552],[850,492],[808,455],[755,448],[705,470],[672,512],[628,514],[598,482],[602,432],[642,402],[700,398],[748,372],[760,320],[812,296],[866,300],[900,250],[890,190],[846,150],[790,160],[760,205],[715,222],[672,190],[640,140],[585,112],[525,128],[500,178],[455,205],[400,190],[358,145],[300,128],[245,150],[225,205],[262,250],[320,262],[365,300],[350,350],[305,385],[255,372],[222,330],[170,325],[120,355],[112,410],[160,440],[210,420],[240,455],[215,500],[160,520],[130,565],[170,610],[230,632],[285,650]];

  function valid(t, minR) {
    if (t.maxK > 1 / minR) return false;
    const gap = 3.2 * t.w * 2, step = 2;
    for (let i = 0; i < t.N; i += step) for (let j = i + 50; j < t.N; j += step) {
      if (Math.min(j - i, t.N - (j - i)) < 50) continue;
      if ((t.x[i] - t.x[j]) ** 2 + (t.y[i] - t.y[j]) ** 2 < gap * gap) return false;
    }
    return true;
  }

  // Round 1/2 are hand-shaped after the posters; everything else is a seeded procedural circuit.
  // key: 'nord' | 'spa' | 'gauntlet' | 'gp' (procedural) forces a track; default calendar: 3 named circuits, then procedural.
  A.TRACK_KEYS = { nord: 'Nürburgring', spa: 'Spa-Francorchamps', gauntlet: 'Apex Gauntlet (6 km, super complex)', gp: 'Random circuit' };
  A.makeTrack = function (round, seed = 1, key) {
    if (!key) key = round === 0 ? 'nord' : round === 1 ? 'spa' : round === 2 ? 'gauntlet' : 'gp';
    if (key === 'gauntlet') return new Track({ id: 3, name: 'APEX GAUNTLET', sub: '(SUPER-COMPLEX)', country: 'THE HARDEST LAP', coords: '16 direction changes · min radius 27 m · 6.0 km', points: GAUNTLET, length: 6000 });
    if (key === 'nord') return new Track({ id: 1, name: 'NÜRBURGRING', sub: '(NORDSCHLEIFE)', country: 'GERMANY', coords: '50°20\'07.1"N 6°56\'24.6"E', points: NORDSCHLEIFE, length: 4600 });
    if (key === 'spa') return new Track({ id: 2, name: 'SPA-FRANCORCHAMPS', sub: '', country: 'BELGIUM', coords: '50°26\'8.39" N 5°58\'10.19" E', points: SPA, length: 3900 });
    const rng = A.rng(seed * 7919 + round * 104729);
    for (let attempt = 0; attempt < 80; attempt++) {
      const n = 9 + rng.int(6), sx = 0.8 + rng() * 0.6, pts = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (rng() - 0.5) * 0.35, r = 0.5 + rng() * 0.5; pts.push([Math.cos(a) * r * sx, Math.sin(a) * r]); }
      const t = new Track({ id: 10 + round, name: 'GRAND PRIX ' + String(Math.max(1, round - 2)).padStart(2, '0'), sub: '', country: 'SEED ' + ((seed * 31 + round) % 9973), coords: (30 + rng() * 30).toFixed(4) + '°N ' + (rng() * 20).toFixed(4) + '°E', points: pts, length: 2600 + rng() * 1800 });
      if (valid(t, 34)) return t;
    }
    const ell = []; for (let i = 0; i < 12; i++) ell.push([Math.cos((i / 12) * TAU) * 1.4, Math.sin((i / 12) * TAU)]);
    return new Track({ id: 10 + round, name: 'GRAND PRIX ' + String(Math.max(1, round - 2)).padStart(2, '0'), sub: '', country: 'OVAL', coords: '', points: ell, length: 3000 });
  };
  A.Track = Track; A.trackValid = valid;
})();
