// Race simulation: car physics, sensors, mistake detection, recovery, classification. No DOM.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const DT = 1 / 30, VMAX = 80, WB = 3.6, GRIP = 21, RUNOFF = 14, RAY_LEN = 70, RAY_STEP = 5, RECOVER = 2.5, LIGHTS = 2;
  const RAYS = [-60, -30, 0, 30, 60].map((d) => (d * Math.PI) / 180);
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const tmp = { i: 0, s: 0, d: 0, th: 0 };

  class Car {
    constructor(id, num, team, mind) {
      Object.assign(this, { id, num, team, mind, color: team.color });
      this.loc = { i: 0, s: 0, d: 0, th: 0 };
    }
    reset() {
      Object.assign(this, { v: 0, yaw: 0, steer: 0, dist: 0, ds: 0, laps: 0, lapT0: 0, bestLap: Infinity, state: 'run', slowT: 0, recT: 0, off: null, scrubT: 0, scrubV: 0, mistakes: {}, sev: 0, pen: 0, finished: false, finishT: 0, ctxPrev: -1, ctxMist: false, lastX: null, lastA: null });
    }
  }

  class Race {
    // opts: {track, cars, laps, curriculum, shared, endless, grid:[car,...]}
    constructor(o) {
      Object.assign(this, { onEpoch: o.onEpoch, epochT: 0, epochLen: o.epochLen || 15, track: o.track, cars: o.cars, curr: o.curriculum, shared: o.shared, endless: !!o.endless, laps: o.laps, t: 0, n: 0, over: false, stall: { best: 0, t: 0 } });
      this.target = o.laps * o.track.length;
      this.rng = A.rng(o.seed || 3);
      const T = this.track;
      (o.grid || o.cars).forEach((c, k) => {
        c.reset(); c.e0 = 0; c.s0 = 0;
        const s = -(6 + Math.floor(k / 2) * 9), p = T.at(s), lat = k % 2 ? 4 : -4;
        c.x = p.x - Math.sin(p.th) * lat; c.y = p.y + Math.cos(p.th) * lat; c.h = p.th; c.dist = s;
        T.locate(c.x, c.y, -1, 0, c.loc); c.prevS = c.loc.s; c.mind.resetTrace();
      });
    }
    get leader() { return this.order()[0]; }
    order() {
      return [...this.cars].sort((a, b) => (a.finished !== b.finished ? (a.finished ? -1 : 1) : a.finished ? a.finishT - b.finishT : b.dist - a.dist));
    }
    obs(c) {
      const T = this.track, o = new Float64Array(A.OBS), loc = c.loc, sh = this.shared;
      for (let r = 0; r < RAYS.length; r++) {
        const ang = c.h + RAYS[r], cx = Math.cos(ang), cy = Math.sin(ang);
        let dist = RAY_LEN;
        for (let d = RAY_STEP; d <= RAY_LEN; d += RAY_STEP) {
          T.locate(c.x + cx * d, c.y + cy * d, loc.i, ((d / T.ds) | 0) + 4, tmp);
          if (Math.abs(tmp.d) > T.w) { dist = d; break; }
        }
        o[r] = dist / RAY_LEN;
      }
      const herr = wrap(c.h - loc.th), nb = c.nb, mem = c.mind.mem.scars;
      const scar = (s) => { const k = T.ctx(s); return Math.min(1, (mem.at(k) + 0.5 * sh.at(k)) / 1.5); };
      o[5] = c.v / VMAX; o[6] = clamp(loc.d / T.w, -1.5, 1.5) / 1.5; o[7] = clamp(herr / 1.5, -1, 1); o[8] = clamp(c.yaw / 1.5, -1, 1);
      o[9] = clamp(T.curv(loc.s + 25) * 40, -1, 1); o[10] = clamp(T.curv(loc.s + 60) * 40, -1, 1); o[11] = clamp(T.curv(loc.s + 110) * 40, -1, 1);
      o[12] = nb.aD; o[13] = nb.aL; o[14] = nb.bD; o[15] = scar(loc.s + 50); o[16] = scar(loc.s + 100); o[17] = c.steer;
      return o;
    }
    neighbours() {
      const cs = this.cars;
      for (const c of cs) c.nb = { aD: 1, aL: 0, bD: 1, near: [] };
      this.touch = [];
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        const a = cs[i], b = cs[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > 6400 || a.state === 'recover' || b.state === 'recover') continue;
        a.nb.near.push(b); b.nb.near.push(a);
        this.rel(a, b, dx, dy); this.rel(b, a, -dx, -dy);
        if (d2 < 17.6) this.touch.push([a, b]);
      }
    }
    rel(a, b, dx, dy) {
      const fwd = dx * Math.cos(a.h) + dy * Math.sin(a.h), lat = -dx * Math.sin(a.h) + dy * Math.cos(a.h);
      if (Math.abs(lat) > 12) return;
      if (fwd > 0 && fwd / 60 < a.nb.aD) { a.nb.aD = Math.min(1, fwd / 60); a.nb.aL = clamp(lat / 12, -1, 1); }
      else if (fwd < 0 && -fwd / 60 < a.nb.bD) a.nb.bD = Math.min(1, -fwd / 60);
    }
    physics(c, a) {
      const T = this.track, onRoad = Math.abs(c.loc.d) <= T.w, v = c.v;
      c.steer += clamp(a[0] - c.steer, -4 * DT, 4 * DT);          // steering rack has a rate limit: no instant lock-to-lock
      const maxSteer = 0.6 / (1 + (v / 18) ** 2), delta = c.steer * maxSteer;
      let yaw = (v * Math.tan(delta)) / WB;
      const grip = onRoad ? GRIP : 9, dem = v * Math.abs(yaw);
      c.over = 0;
      if (dem > grip * 1.05) { c.over = dem - grip; yaw = (Math.sign(yaw) * grip) / Math.max(v, 1); c.v -= c.over * 0.35 * DT; }
      const thr = a[1];
      let acc = thr > 0 ? 14 * thr * (1 - v / VMAX) : 32 * thr;
      acc -= 0.0015 * v * v * 0.2 + (onRoad ? 0 : 4 + 0.05 * v);
      c.v = Math.max(0, c.v + acc * DT);
      c.yaw = yaw;
      c.h += yaw * DT; c.x += Math.cos(c.h) * c.v * DT; c.y += Math.sin(c.h) * c.v * DT;
    }
    // Hindsight fix: steer back toward the centre (side) and lift, but only blame the throttle at steps
    // that were about as fast as the car was when it erred (not while it was still pulling away).
    fix(c, side, steerAmt, liftAmt) {
      const vE = Math.max(c.v / VMAX, 0.05);
      return (a, k, x) => {
        // steering is only to blame where the car was already placed / pointing toward the edge it left by
        const toward = clamp(side * (0.7 * x[6] + 0.6 * x[7]), 0, 1), rel = 0.15 + 0.85 * toward, f = Math.min(1, x[5] / vE) ** 2 * k;
        return [a[0] - side * steerAmt * k * rel, a[1] - liftAmt * f];
      };
    }
    flag(c, kind, sev, blame, correct) {
      const w = this.curr ? this.curr.weight(kind) : 1;
      const pen = c.mind.flag({ kind, severity: Math.min(1.5, sev * w), blame, correct, ctx: this.track.ctx(c.loc.s) });
      c.mistakes[kind] = (c.mistakes[kind] || 0) + 1; c.sev += pen; c.pen += pen * 2; c.ctxMist = true;
    }
    judge(c) {
      const T = this.track, loc = c.loc, d = loc.d, ad = Math.abs(d), herr = wrap(c.h - loc.th), mind = c.mind;
      let ds = loc.s - c.prevS; if (ds < -T.length / 2) ds += T.length; else if (ds > T.length / 2) ds -= T.length;
      c.prevS = loc.s; c.ds = ds; c.dist += ds;
      let r = 3 * ds / (VMAX * DT) - 0.08 * Math.min(1, (ad / T.w) ** 2) - 0.03 * Math.min(1, Math.abs(herr));   // progress, minus a smooth cost for drifting / pointing off-line
      const lapsNow = Math.max(0, Math.floor(c.dist / T.length));
      if (lapsNow > c.laps) { const lt = this.t - c.lapT0; c.lapT0 = this.t; c.laps = lapsNow; if (lt < c.bestLap) c.bestLap = lt; }
      const ctx = T.ctx(loc.s);
      // a clean pass heals the car's own scar and the shared danger map too, or it saturates on hard tracks
      if (ctx !== c.ctxPrev) { if (c.ctxPrev >= 0 && !c.ctxMist) { mind.mem.clean(c.ctxPrev); this.shared.heal(c.ctxPrev, 0.97); } c.ctxPrev = ctx; c.ctxMist = false; }
      if (!c.finished && c.dist >= this.target) { c.finished = true; c.finishT = this.t; }

      c.slowT = c.v < 1.5 ? c.slowT + DT : 0;
      if (c.slowT > 4) {                                                     // not moving: lesson is "you should have accelerated"
        this.flag(c, 'stall', 0.3, [c.off ? -c.off.side : 0, 1]);
        c.slowT = 0; c.off = null; c.state = 'recover'; c.recT = 1; c.crashS = loc.s + 25; c.v = 0;
        mind.reward(r - c.pen); c.pen = 0; mind.resetTrace(); return;
      }
      if (ad > T.w + RUNOFF || (Math.abs(herr) > 1.7 && c.v > 4)) {            // crash / spin: hard penalty + timed recovery
        const side = Math.sign(d) || 1, spin = ad <= T.w + RUNOFF;
        this.flag(c, spin ? 'spin' : 'crash', 1, null, this.fix(c, spin ? Math.sign(herr) : side, 0.4, 1));
        c.off = null; c.state = 'recover'; c.recT = RECOVER; c.crashS = loc.s; c.v = 0;
        mind.reward(r - c.pen); c.pen = 0; mind.resetTrace(); return;
      }
      if (ad > T.w) { if (!c.off) c.off = { ex: 0, side: 0, v: c.v }; c.off.ex = Math.max(c.off.ex, ad - T.w); c.off.side = Math.sign(d); r -= 0.04; }
      else if (c.off) { this.flag(c, 'offtrack', 0.2 + 0.5 * Math.min(1, c.off.ex / 12) + 0.3 * (c.off.v / VMAX), null, this.fix(c, c.off.side, 0.4, 0.6)); c.off = null; }
      if (c.over > 0.5) { c.scrubT += DT; c.scrubV += c.over; }
      else c.scrubT = Math.max(0, c.scrubT - DT * 0.5);
      if (c.scrubT > 0.4) {
        // too much steer at speed: the hindsight fix is to ease the wheel and lift
        const vE = Math.max(c.v / VMAX, 0.05);
        this.flag(c, 'overspeed', clamp(0.2 + (c.scrubV / c.scrubT / 12) * 0.8, 0.2, 1), null, (a, k, x) => { const f = Math.min(1, x[5] / vE) ** 2 * k; return [a[0] * (1 - 0.8 * Math.min(1, f)), a[1] - 1.2 * f]; });
        c.scrubT = 0; c.scrubV = 0;
      }
      mind.reward(r - c.pen); c.pen = 0;
    }
    release(c) {
      const T = this.track, s = c.crashS - 25, p = T.at(s);
      c.x = p.x; c.y = p.y; c.h = p.th; c.v = 0; c.yaw = 0; c.steer = 0; c.state = 'run';
      T.locate(c.x, c.y, -1, 0, c.loc); c.prevS = c.loc.s; c.dist -= 25; c.over = 0; c.scrubT = 0;
    }
    collide() {
      for (const [a, b] of this.touch) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, push = (4.2 - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const ca = a.v * Math.cos(a.h - Math.atan2(dy, dx)), cb = b.v * Math.cos(b.h - Math.atan2(dy, dx)); // closing speed along contact line
        const rear = ca - cb > 0 ? a : b, front = rear === a ? b : a;
        if (Math.abs(ca - cb) > 3 && !(rear.hitT > this.t)) {
          const side = Math.sign(-(front.x - rear.x) * Math.sin(rear.h) + (front.y - rear.y) * Math.cos(rear.h)) || 1;
          this.flag(rear, 'contact', 0.3, null, this.fix(rear, side, 0.4, 0.6)); rear.hitT = this.t + 1.5;
          rear.v *= 0.85; front.v *= 1.03;
        }
      }
    }
    step() {
      if (this.over) return;
      this.t += DT; this.n++;
      if (this.t < LIGHTS) return;
      const T = this.track, cs = this.cars;
      this.neighbours();
      for (const c of cs) {
        if (c.state === 'recover') { c.recT -= DT; if (c.recT <= 0) this.release(c); continue; }
        const x = this.obs(c), a = c.mind.act(x);
        c.lastX = x; c.lastA = a;
        this.physics(c, a);
        T.locate(c.x, c.y, c.loc.i, 30, c.loc);
        this.judge(c);
      }
      this.collide();
      if (this.onEpoch && this.t - this.epochT >= this.epochLen) { this.epochT = this.t; this.onEpoch(this); }   // continuous evolution: independent of laps
      // learn: watch better rivals (nearby, or the front-runners on the timing screen), then train
      const top = this.n % 15 === 0 ? this.order().slice(0, 3) : this.top3 || (this.top3 = this.order().slice(0, 3));
      this.top3 = top;
      for (const c of cs) {
        if (c.state === 'recover') continue;
        let r = null;
        if (c.nb && c.nb.near.length && this.rng() < 0.08) r = c.nb.near[(this.rng() * c.nb.near.length) | 0];
        else if (this.rng() < 0.02) r = top[(this.rng() * top.length) | 0];
        // only watch drivers who are clearly better (top 5 by recent epoch fitness, 5+ places ahead of me, and genuinely quick: >250 m clean per epoch), and copy their clean choice
        if (r && r !== c && r.mind.out && r.mind.rank <= 4 && r.mind.rank < c.mind.rank - 4 && r.mind.epochFit > 250) c.mind.observe(r.lastX, r.mind.out, 1);
        if ((this.n + c.num) % 3 === 0) c.mind.learn();
      }
      this.checkEnd();
    }
    checkEnd() {
      if (this.endEarly) return this.finish();
      const lead = this.leader;
      if (lead.dist > this.stall.best + 40) { this.stall.best = lead.dist; this.stall.t = this.t; }
      if (this.endless) return;
      if (lead.finished && (this.t - lead.finishT > 20 || this.cars.every((c) => c.finished))) this.finish();
      else if (this.t - this.stall.t > 60 || this.t > 240 + this.laps * 140) this.finish();
    }
    finish() { this.over = true; }
    summary() {
      const ord = this.order(), L = this.track.length, mistakes = {};
      let km = 0;
      ord.forEach((c, i) => { c.pos = i + 1; km += Math.max(0, c.dist) / 1000; for (const k in c.mistakes) mistakes[k] = (mistakes[k] || 0) + c.mistakes[k]; });
      return { order: ord, km, mistakes, laps: this.laps, time: this.t, fit: ord.reduce((m, c) => (m[c.id] = (c.dist - 60 * c.sev) / (L * this.laps), m), {}) };
    }
  }
  A.RAYS = RAYS; A.RAY_LEN = RAY_LEN; A.OBS = 18; A.ACT = 2; A.DT = DT; A.VMAX = VMAX;
  A.Car = Car; A.Race = Race;
})();
