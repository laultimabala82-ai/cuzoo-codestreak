# Apex Career

20 AI cars (10 teams) start with random brains and learn to race over a season of 30+ rounds (set the length in the UI; endless seasons keep the brains). Open `index.html` in a browser; no build, no dependencies. Brains autosave to `localStorage` after every race ("Copy brains" copies them to the clipboard).

Headless check of the learning curve: `node test/headless.js 14 1` (races, seed). Measured on seed 1: mistakes/km 494 -> ~0.2, race length 1 -> 5 laps (adaptive), average distance per car 32 m -> ~17 km within 14 races.

## Watching it
- **Map** is the poster view; **Follow leader** (or tap any car, or a row in the Live table) zooms in smoothly. Wheel, pinch or the +/- buttons zoom (keys: M map, L leader, +/-). Close-up shows car sprites with steering wheels and brake lights, kerbs, tyre marks, dust, the followed car's five sensor rays (toggle "sensors"), a minimap and a driver card with its steering/throttle.
- **Track picker** forces the next races onto one circuit. **Apex Gauntlet** is the hand-built stress test: 6 km, 16 direction changes, tightest corner 27 m radius, a chicane on the straight. It is round 3 of the default calendar.
- Honest status of the Gauntlet: a trained field laps it, slowly (fastest laps about 6-9 min vs ~2-4 min on the easy circuits) with many off-track/stall events; repeated races on it did not reliably improve in my A/B (3 seeds), so it is a genuine open problem, not a solved one.

## How the cars learn (all four run at once, nothing is tied to laps)
1. **Mistake memory (main learner).** The game reports `{kind, severity, blame | correct(a, shift, obs), ctx}` (crash, spin, off-track, overspeed/late braking, contact, stall). The engine rewrites the car's preceding 1.5 s of its own actions into corrected targets ("lessons"), keeps them prioritised (priority decays unless the mistake recurs), escalates the penalty when the same mistake repeats at the same spot, heals the scar when the spot is passed cleanly, and replays them. Scars form a danger map the cars also *see* as an input; rivals' mistakes add to a shared map (drawn in red).
2. **Watching rivals.** A car copies the clean choice of a rival only if that rival is top-5 by recent fitness, 5+ places better, and genuinely quick.
3. **Continuous evolution.** Every ~15 sim-seconds (not per lap, not per race) the weakest 4 cars take a mutated crossover of the strongest, inheriting their best lessons. Mutation strength adapts, a hall of fame re-injects old champions. At race end a slower evolution step runs too.
4. **Fitness-gated learning.** Online learning only "sticks" for cars at/above the median in the last window; others revert to their last proven brain.

Adaptive curriculum: race length = f(field competence), kinds of mistakes that recur are penalised harder, exploration noise falls as competence rises. Races end on leader finish + cooldown, stall detection, "Finish race", or never (Endless).

## What I measured (so you don't have to repeat it)
Self-imitation of "good" steps and heavy imitation of rivals both made trained drivers *worse* and were removed / gated; gradient learning at lr 0.003 wrecked evolved nets (0.0003 works); corrections must be state-aware (blame the throttle only at steps as fast as the car was when it erred); the grass must be escapable.

## Reusing the engine in another project
`engine/` has no DOM and no game code (plain scripts on `globalThis.Apex`; also loads in Node):
```js
const mind = new Apex.Mind({ id: 0, inputs: 18, outputs: 2, seed: 1, shared: new Apex.Scars() });
const a = mind.act(obs);                 // action in [-1,1]^outputs (with exploration noise)
mind.reward(r);                          // optional score signal
mind.flag({ kind: 'crash', severity: 1, ctx: segmentId, blame: [-1, -1] });   // or correct: (a, shift, obs) => a'
mind.learn();                            // call every few ticks
mind.endEpisode();                       // between races/episodes
new Apex.Evolution().evolve(minds, fitness, { replace: 4, adapt: false });    // any time, any cadence
const curriculum = new Apex.Curriculum(); // update({km, mistakes}) -> competence, laps(), weight(kind)
```
Game side lives in `game/` (`track.js` splines, `sim.js` physics/sensors/mistake detection, `season.js` points/evolution wiring, `ui.js` poster renderer).

## Tuning knobs (and what the benchmark showed)

`new Season({ epochLen, replace, gate })` sets the evolution cadence (sim-seconds, default 15), how many cars are replaced per epoch (4) and the learning-gate quantile (0.5).
A 3-seed Gauntlet benchmark (6 warm-up races, then 3 Gauntlet races; progress measured in m/s, so lap count does not matter) found **per-seed variance larger than any knob**: seed 1 reached ~14 m/s, seeds 2 and 3 ~5 m/s with the same settings. `epochLen=30` was worse on seed 1 (~6.5 m/s). No variant was adopted; defaults are unchanged. Treat any single-seed gain as noise.

## Known limits
Tracks 3+ are procedural stand-ins; the Nürburgring and Spa outlines are hand-traced approximations of your posters and scaled down (4.6 km / 3.9 km). Collision handling is simple push-apart. Learning curve verified headless on seed 1 only; browser run verified for rendering, not to the end of a season.
