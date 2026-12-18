// Apex engine: memory of mistakes. Game-agnostic.
//  - Scars: per-context danger map (a "context" is any integer the game chooses, e.g. a track segment).
//  - MistakeMemory: rolling trace of (obs, action); when the game flags a mistake, the trace window
//    is rewritten into corrected targets ("lessons") that are retained, prioritised and replayed.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  class Scars {
    constructor() { this.m = new Map(); }
    add(ctx, v) { this.m.set(ctx, Math.min(3, (this.m.get(ctx) || 0) + v)); }
    at(ctx) { return this.m.get(ctx) || 0; }
    heal(ctx, f) {
      const e = this.m.get(ctx);
      if (e === undefined) return;
      const n = e * f;
      if (n < 0.03) this.m.delete(ctx); else this.m.set(ctx, n);
    }
    decay(f) { for (const [k, v] of this.m) this.heal(k, f); }
    toJSON() { return [...this.m]; }
    static fromJSON(j) { const s = new Scars(); for (const [k, v] of j || []) s.m.set(k, v); return s; }
  }

  class MistakeMemory {
    constructor(o = {}) {
      this.window = o.window || 45;          // steps of own history rewritten per mistake
      this.cap = o.cap || 3000;              // retained lessons
      this.halfLife = o.halfLife || 40;      // episodes until an unrefreshed lesson halves in priority
      this.rng = o.rng || Math.random;
      this.shared = o.shared || null;        // optional team-wide Scars
      this.scars = new Scars();
      this.trace = [];                       // [{x, a}] newest last
      this.lessons = [];                     // {x, y, w, born}
      this.rep = new Map();                  // "kind:ctx" -> repeat count (habituation / escalation)
      this.age = 0;
    }
    record(x, a) { this.trace.push({ x, a }); if (this.trace.length > this.window) this.trace.shift(); }
    clearTrace() { this.trace.length = 0; }
    priority(l) { return l.w * Math.pow(0.5, (this.age - l.born) / this.halfLife); }

    // m = {kind, severity, blame:[dir per output] | correct(a, shift, obs), ctx, tau?}. Returns the escalated severity (the penalty).
    flag(m) {
      const key = m.kind + ':' + m.ctx, n = this.rep.get(key) || 0;
      this.rep.set(key, n + 1);
      const sev = m.severity * (1 + 0.4 * Math.min(n, 5));   // same mistake in the same place hurts more
      const tau = m.tau || 12, T = this.trace;
      for (let k = 0; k < T.length; k++) {
        const e = T[T.length - 1 - k], fall = Math.exp(-k / tau);
        if (fall < 0.08) break;
        const shift = Math.min(1.2, 0.5 + sev) * fall;
        // blame: fixed direction per output; correct(a, shift, obs): a custom, state-aware hindsight rewrite of the action taken
        const y = (m.correct ? m.correct(e.a, shift, e.x) : e.a.map((v, j) => v + (m.blame[j] || 0) * shift)).map((v) => clamp(v, -1, 1));
        this.store({ x: e.x, y, w: (0.3 + sev) * fall + 0.05, born: this.age });
      }
      this.scars.add(m.ctx, sev * 0.5);
      if (this.shared) this.shared.add(m.ctx, sev * 0.3);
      return sev;
    }
    store(l) {
      const L = this.lessons;
      if (L.length < this.cap) { L.push(l); return; }
      let wi = -1, wp = Infinity;                          // replace the weakest of 6 random picks
      for (let k = 0; k < 6; k++) { const i = (this.rng() * L.length) | 0, p = this.priority(L[i]); if (p < wp) { wp = p; wi = i; } }
      L[wi] = l;
    }
    // Driving through a context without a mistake heals its scar.
    clean(ctx) { this.scars.heal(ctx, 0.85); const k = [...this.rep.keys()]; for (const key of k) if (key.endsWith(':' + ctx)) { const n = this.rep.get(key) - 1; n > 0 ? this.rep.set(key, n) : this.rep.delete(key); } }
    sample(n) {
      const out = [], L = this.lessons;
      if (!L.length) return out;
      for (let k = 0; k < n; k++) {                        // 2-way tournament on priority
        const a = L[(this.rng() * L.length) | 0], b = L[(this.rng() * L.length) | 0];
        out.push(this.priority(a) >= this.priority(b) ? a : b);
      }
      return out;
    }
    endEpisode() { this.age++; this.scars.decay(0.97); }
    inherit(from, frac) {
      const top = [...from.lessons].sort((a, b) => from.priority(b) - from.priority(a)).slice(0, Math.floor(from.lessons.length * frac));
      this.lessons = top.map((l) => ({ ...l, born: this.age }));
    }
    toJSON(max = 150) {
      const top = [...this.lessons].sort((a, b) => this.priority(b) - this.priority(a)).slice(0, max);
      return { scars: this.scars.toJSON(), age: this.age, lessons: top.map((l) => ({ x: Array.from(l.x), y: l.y, w: l.w, born: l.born })) };
    }
    loadJSON(j) {
      if (!j) return;
      this.scars = Scars.fromJSON(j.scars); this.age = j.age || 0;
      this.lessons = (j.lessons || []).map((l) => ({ x: Float64Array.from(l.x), y: l.y, w: l.w, born: l.born }));
    }
  }
  A.Scars = Scars;
  A.MistakeMemory = MistakeMemory;
})();
