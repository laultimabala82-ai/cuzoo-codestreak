// Apex engine: population-level improvement. Game-agnostic.
//  - Evolution: between episodes, the weakest minds are replaced by mutated crossovers of the strongest
//    (Lamarckian: they inherit learned weights and the parents' best lessons). Mutation strength adapts.
//  - Curriculum: turns race results into a competence score that drives exploration, race length and how
//    hard each *kind* of mistake is punished (kinds that keep recurring get a heavier penalty).
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  class Evolution {
    constructor(o = {}) {
      this.replace = o.replace || 6;
      this.sigma = o.sigma || 0.08;
      this.rng = o.rng || A.rng(7);
      this.best = -Infinity; this.stale = 0;
      this.hall = [];                      // best genomes ever seen: {p, fit}
    }
    // o.adapt (default true): adapt sigma / update the hall of fame. Pass false for frequent mid-race calls.
    // Minds flagged `fresh` (replaced last call, not yet judged) are never replaced again.
    evolve(minds, fitness, o = {}) {
      const order = minds.map((_, i) => i).sort((a, b) => fitness[b] - fitness[a]);
      const top = minds[order[0]], bestFit = fitness[order[0]];
      if (o.adapt !== false) {
        if (bestFit > this.best + 1e-3) { this.best = bestFit; this.stale = 0; this.sigma = Math.max(0.01, this.sigma * 0.9); }
        else if (++this.stale >= 3) { this.sigma = Math.min(0.3, this.sigma * 1.25); this.stale = 0; }   // stuck: widen the search
        this.hall.push({ p: Float64Array.from(top.net.p), fit: bestFit });
        this.hall.sort((a, b) => b.fit - a.fit); this.hall.length = Math.min(this.hall.length, 5);
      }
      const half = Math.max(2, order.length >> 1), r = this.rng;
      const pick = () => minds[order[(r() * half) | 0]];
      const losers = order.filter((i) => !minds[i].fresh).slice(-(o.replace || this.replace));
      minds.forEach((m) => (m.fresh = false));
      for (const i of losers) {
        minds[i].fresh = true;
        const m = minds[i], pa = pick(), pb = pick();
        let child = A.MLP.crossover(pa.net, pb.net, r);
        if (this.hall.length && r() < 0.1) child.p.set(this.hall[(r() * this.hall.length) | 0].p);
        child.mutate(this.sigma, 0.15, r);
        m.net.p.set(child.p); m.net.resetOpt(); m.commit();
        m.mem.inherit(pa.mem, 0.4);
        m.score = pa.score; m.resetTrace();
      }
      return { sigma: this.sigma, best: this.best, leader: top.id };
    }
    toJSON() { return { sigma: this.sigma, best: this.best, hall: this.hall.map((h) => ({ p: Array.from(h.p), fit: h.fit })) }; }
    loadJSON(j) { if (!j) return; this.sigma = j.sigma; this.best = j.best; this.hall = (j.hall || []).map((h) => ({ p: Float64Array.from(h.p), fit: h.fit })); }
  }

  class Curriculum {
    constructor() { this.competence = 0; this.share = {}; this.races = 0; this.history = []; }
    // summary: {km, mistakes:{kind:n}, meanLapsDone}
    update(s) {
      const total = Object.values(s.mistakes).reduce((a, b) => a + b, 0);
      const mpk = total / Math.max(s.km, 0.1);
      const target = 1 / (1 + mpk / 3);                    // 0 mistakes/km -> 1, 3/km -> .5, 12/km -> .2
      this.competence += 0.35 * (target - this.competence);
      for (const k of Object.keys({ ...this.share, ...s.mistakes })) {
        const f = total ? (s.mistakes[k] || 0) / total : 0;
        this.share[k] = (this.share[k] || 0) * 0.6 + f * 0.4;
      }
      this.races++;
      this.history.push({ mpk, competence: this.competence });
      return { mpk, competence: this.competence };
    }
    weight(kind) { return 0.8 + 1.2 * (this.share[kind] || 0); }
    // Race distance grows with competence: no fixed lap count, no point racing 6 laps of pure chaos.
    laps() { return Math.max(1, Math.round(1 + 5 * Math.pow(this.competence, 1.3))); }
    toJSON() { return { competence: this.competence, share: this.share, races: this.races, history: this.history.slice(-200) }; }
    loadJSON(j) { if (j) Object.assign(this, { competence: j.competence, share: j.share, races: j.races, history: j.history || [] }); }
  }
  A.Evolution = Evolution;
  A.Curriculum = Curriculum;
})();
