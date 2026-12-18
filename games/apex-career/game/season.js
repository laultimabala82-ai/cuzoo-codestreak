// Season: 20 cars (10 teams x 2), F1 points, evolution + curriculum between races, save/load. No DOM.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});
  const TEAMS = [['Aurora GP', '#ff5a4d'], ['Vortex Racing', '#4da6ff'], ['Helix Motorsport', '#7dff6b'], ['Kestrel Works', '#ffd84d'], ['Nimbus Racing', '#c58bff'], ['Solstice Auto', '#ff9a3d'], ['Ember Dynamics', '#ff4d9d'], ['Orca Speed', '#4dffe1'], ['Zenith Racing', '#d0d0d0'], ['Talon GP', '#9dff4d']];
  const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  const SAVE_KEY = 'apex-career-v1';

  class Season {
    constructor(o = {}) {
      // epochLen/replace/gate: evolution cadence, pressure and learning-gate strictness
      this.rounds = o.rounds || 30; this.epochLen = o.epochLen || 15; this.replacePerEpoch = o.replace || 4; this.gateQ = o.gate == null ? 0.5 : o.gate; this.seed = o.seed || 1; this.storage = o.storage || null;
      this.shared = new A.Scars();
      this.curriculum = new A.Curriculum();
      this.evolution = new A.Evolution({ rng: A.rng(this.seed + 11) });
      this.cars = [];
      for (let i = 0; i < 20; i++) {
        const team = { name: TEAMS[i >> 1][0], color: TEAMS[i >> 1][1], idx: i >> 1 };
        const mind = new A.Mind({ id: i, seed: this.seed * 1000 + i, inputs: A.OBS, outputs: A.ACT, shared: this.shared, cfg: o.cfg });
        this.cars.push(new A.Car(i, i + 1, team, mind));
      }
      this.seasonNo = 1; this.round = 0; this.totalRaces = 0; this.history = []; this.lastOrder = null;
      this.resetStandings();
      this.endless = false; this.pick = '';   // pick: force the next races onto one track ('' = calendar)
    }
    resetStandings() { this.pts = new Array(20).fill(0); this.teamPts = new Array(10).fill(0); this.wins = new Array(20).fill(0); }
    nextRace() {
      const track = A.makeTrack(this.round, this.seed + (this.pick === 'gp' ? this.totalRaces : 0), this.pick || undefined);
      const grid = this.lastOrder ? this.lastOrder.map((id) => this.cars[id]) : this.cars;
      this.race = new A.Race({ track, cars: this.cars, grid, laps: this.curriculum.laps(), curriculum: this.curriculum, shared: this.shared, endless: this.endless, seed: this.seed + this.totalRaces, onEpoch: (r) => this.epoch(r), epochLen: this.epochLen });
      return this.race;
    }
    // Every ~15 sim-seconds, whatever the lap count: judge each car on that window's clean progress and let the
    // weakest few take a mutated crossover of the strongest (they only get replaced again after being judged).
    epoch(r) {
      const fit = this.cars.map((c) => (c.dist - c.e0) - 60 * (c.sev - c.s0));
      const minds = this.cars.map((c) => c.mind), med = [...fit].sort((a, b) => a - b)[Math.min(fit.length - 1, Math.floor(fit.length * this.gateQ))], wasFresh = minds.map((m) => m.fresh);
      this.evolution.evolve(minds, fit, { replace: this.replacePerEpoch, adapt: false });
      // fitness-gated learning: what online learning changed is kept only by cars that performed at/above the median
      minds.forEach((m, i) => { if (m.fresh && !wasFresh[i]) return; fit[i] >= med ? m.commit() : m.revert(); });
      [...fit.keys()].sort((a, b) => fit[b] - fit[a]).forEach((i, k) => (minds[i].rank = k));   // who is worth watching
      minds.forEach((m, i) => (m.epochFit = fit[i]));
      for (const c of this.cars) { c.e0 = c.dist; c.s0 = c.sev; }
    }
    // Call when race.over: scores, evolves, adapts, saves. Returns the result record.
    finishRace() {
      const r = this.race, s = r.summary(), ord = s.order;
      let fl = null;
      ord.forEach((c) => { if (c.bestLap < Infinity && (!fl || c.bestLap < fl.bestLap)) fl = c; });
      ord.forEach((c, i) => {
        let p = POINTS[i] || 0;
        if (c === fl && i < 10) p += 1;
        this.pts[c.id] += p; this.teamPts[c.team.idx] += p;
        if (i === 0) this.wins[c.id]++;
      });
      const cur = this.curriculum.update({ km: s.km, mistakes: s.mistakes });
      const evo = this.evolution.evolve(this.cars.map((c) => c.mind), this.cars.map((c) => s.fit[c.id]));
      for (const c of this.cars) { c.mind.competence = this.curriculum.competence; c.mind.endEpisode(); }
      this.shared.decay(0.98);
      this.lastOrder = ord.map((c) => c.id);
      const rec = { season: this.seasonNo, round: this.round + 1, track: r.track.name, laps: r.laps, winner: ord[0].num, mpk: cur.mpk, competence: cur.competence, sigma: evo.sigma, fastest: fl ? fl.bestLap : null, km: s.km, time: s.time };
      this.history.push(rec); this.totalRaces++;
      if (++this.round >= this.rounds) { this.champion = this.standings()[0]; this.seasonNo++; this.round = 0; this.resetStandings(); }
      this.save();
      return rec;
    }
    standings() { return this.cars.map((c) => ({ car: c, pts: this.pts[c.id], wins: this.wins[c.id] })).sort((a, b) => b.pts - a.pts || b.wins - a.wins); }
    constructors() { return TEAMS.map((t, i) => ({ name: t[0], color: t[1], pts: this.teamPts[i] })).sort((a, b) => b.pts - a.pts); }
    save() {
      if (!this.storage) return;
      try {
        this.storage.setItem(SAVE_KEY, JSON.stringify({ rounds: this.rounds, seed: this.seed, seasonNo: this.seasonNo, round: this.round, totalRaces: this.totalRaces, pts: this.pts, teamPts: this.teamPts, wins: this.wins, history: this.history.slice(-300), lastOrder: this.lastOrder, shared: this.shared.toJSON(), curriculum: this.curriculum.toJSON(), evolution: this.evolution.toJSON(), minds: this.cars.map((c) => c.mind.toJSON()) }));
      } catch (e) { /* storage full or blocked: the season still runs, it just will not persist */ }
    }
    load() {
      if (!this.storage) return false;
      let j; try { j = JSON.parse(this.storage.getItem(SAVE_KEY)); } catch (e) { return false; }
      if (!j || !j.minds) return false;
      Object.assign(this, { rounds: j.rounds, seed: j.seed, seasonNo: j.seasonNo, round: j.round, totalRaces: j.totalRaces, pts: j.pts, teamPts: j.teamPts, wins: j.wins, history: j.history || [], lastOrder: j.lastOrder });
      this.shared = A.Scars.fromJSON(j.shared); this.curriculum.loadJSON(j.curriculum); this.evolution.loadJSON(j.evolution);
      this.cars.forEach((c, i) => { c.mind.mem.shared = this.shared; c.mind.loadJSON(j.minds[i]); c.mind.competence = this.curriculum.competence; });
      return true;
    }
    wipe() { try { if (this.storage) this.storage.removeItem(SAVE_KEY); } catch (e) { /* blocked: nothing saved anyway */ } }
  }
  A.Season = Season;
})();
