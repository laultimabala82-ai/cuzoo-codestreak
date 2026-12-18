// Apex engine: Mind = one learning agent. Game-agnostic.
// Learns online, continuously, from two sources (no episode / lap boundary needed):
//   1. lessons - hindsight-corrected versions of its own mistakes (see memory.js)   <- the workhorse
//   2. teach   - (obs, action) pairs observed from rivals who are clearly better, at a small weight
// (Measured: self-imitation of "good" steps and heavy imitation both made trained drivers worse, so neither is here.)
// Usage per tick: a = mind.act(obs); ...world step...; mind.reward(r); optionally mind.flag(...)/observe(...);
//                 mind.learn() every few ticks; mind.endEpisode() between races.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  class Mind {
    constructor(o) {
      this.id = o.id;
      this.rng = A.rng(o.seed || 1);
      this.inputs = o.inputs; this.outputs = o.outputs;
      this.hidden = o.hidden || [24, 16];
      this.net = new A.MLP([o.inputs, ...this.hidden, o.outputs], this.rng);
      this.mem = new A.MistakeMemory({ rng: this.rng, shared: o.shared });
      this.teach = [];
      this.cfg = Object.assign({ lr: 0.0003, batch: 12, sigma0: 0.3, noiseMin: 0.05, mix: { l: 0.85, t: 0.15 }, teachCap: 1500 }, o.cfg);
      this.noise = new Float64Array(o.outputs);
      this.competence = 0; this.rank = 10;
      this.score = 0;              // EMA of per-step reward: used by rivals to decide who is worth watching
      this.loss = 0;
      this.stats = { mistakes: {}, lessons: 0 };
    }
    get sigma() { return clamp(this.cfg.sigma0 * (1 - 0.75 * this.competence), this.cfg.noiseMin, this.cfg.sigma0); }

    act(x) {
      const out = this.net.forward(x), a = new Array(this.outputs), s = this.sigma;
      for (let j = 0; j < this.outputs; j++) {        // temporally-correlated (OU) exploration noise
        this.noise[j] = this.noise[j] * 0.9 + this.rng.gauss() * s * 0.44;
        a[j] = clamp(out[j] + this.noise[j], -1, 1);
      }
      this.out = Array.from(out);          // the policy's own (noise-free) choice: what rivals should copy
      this.cur = { x, a, r: 0 };
      this.mem.record(x, a);
      return a;
    }
    reward(r) { this.score += 0.005 * (r - this.score); }   // EMA of per-step reward: a cheap read on how well this mind is doing
    flag(m) {
      const sev = this.mem.flag(m);
      this.stats.mistakes[m.kind] = (this.stats.mistakes[m.kind] || 0) + 1;
      this.stats.lessons++;
      return sev;
    }
    observe(x, a, adv) { this.push(this.teach, { x, y: a, w: adv }, this.cfg.teachCap); }
    push(buf, e, cap) { if (buf.length < cap) buf.push(e); else buf[(this.rng() * cap) | 0] = e; }
    // After a crash / teleport: forget the in-flight window so unrelated history is not credited or blamed.
    resetTrace() { this.cur = null; this.mem.clearTrace(); this.noise.fill(0); }

    learn(n) {
      const B = n || this.cfg.batch, batch = [];
      const pools = [[this.mem.lessons.length ? 'l' : null, this.cfg.mix.l], [this.teach.length ? 't' : null, this.cfg.mix.t]].filter((p) => p[0] && p[1] > 0);
      if (!pools.length) return 0;
      const tot = pools.reduce((s, p) => s + p[1], 0);
      for (let k = 0; k < B; k++) {
        let r = this.rng() * tot, kind = pools[0][0];
        for (const p of pools) { if ((r -= p[1]) <= 0) { kind = p[0]; break; } }
        if (kind === 'l') { const s = this.mem.sample(1)[0]; batch.push({ x: s.x, y: s.y, w: Math.min(2, s.w) }); }
        else batch.push(this.teach[(this.rng() * this.teach.length) | 0]);
      }
      return (this.loss = this.net.train(batch, this.cfg.lr));
    }
    // Fitness-gated learning: online updates only stick if the mind then performs well.
    commit() { this.safe = Float64Array.from(this.net.p); }
    revert() { if (this.safe) { this.net.p.set(this.safe); this.net.resetOpt(); } }
    endEpisode() { this.mem.endEpisode(); this.stats = { mistakes: {}, lessons: this.stats.lessons }; }

    toJSON() { return { id: this.id, net: this.net.toJSON(), mem: this.mem.toJSON(), score: this.score }; }
    loadJSON(j) {
      if (!j || !j.net || j.net.p.length !== this.net.p.length) return;
      this.net.p.set(j.net.p); this.net.resetOpt(); this.mem.loadJSON(j.mem);
      this.score = j.score || 0;
    }
  }
  A.Mind = Mind;
})();
