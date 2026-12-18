# Apex Career: design

**Intent.** A top-down 2D racing game (dark map-poster look: Nürburgring, Spa) where 20 AI cars start with random brains and get better over a long season, by watching rivals, punishing and correcting their own mistakes, and evolving between races. The AI is a reusable engine, not game code.

**Goals.** Season > 20 races (default 30, endless seasons). Mistake memory (crashes, off-track, late braking, contact, spins). No fixed lap count driving learning. Engine usable in other projects.
**Non-goals.** Real-car physics, multiplayer, 3D. **Anti-goal.** Learning that only works for one track or one lap count.

**Approaches considered.**
1. Pure neuroevolution: simple, but throws away within-race information and ignores mistakes.
2. Pure imitation of leaders: needs a competent teacher; none exists at race 1.
3. (Picked) Hybrid: online learner per car (self-imitation of good steps + hindsight-corrected mistake lessons + imitation of better rivals) plus evolution between races (Lamarckian: learned weights and top lessons are inherited), adaptive curriculum.

**Engine API (`engine/`, namespace `Apex`, plain scripts, works in browser and Node).**
`MLP` (forward, Adam train, clone/mutate/crossover) · `MistakeMemory` + `Scars` · `Mind` (`act`, `reward`, `flag`, `observe`, `learn`, `endEpisode`, `toJSON`) · `Evolution.evolve(minds, fitness)` · `Curriculum` (competence, adaptive race length, escalating penalty weights per mistake kind).
A mistake is `{kind, severity, blame:[per-output direction], ctx}`; the engine turns it into corrected targets for the preceding window of the car's own actions.

**Game (`game/`).** Spline tracks (2 hand-shaped + seeded procedural), car physics with grip limit (overspeed scrubs), 5 rays + lookahead curvature + rival + scar inputs, recovery instead of retirement, F1 points + constructors, fastest-lap point, localStorage save.

**No fixed laps.** Learning is per tick and never reset at lap/race boundaries; crashes cost a timed recovery, not retirement. Race length = f(field competence), ends on leader finish + cooldown, stall detection, or user "finish"; Endless mode never auto-ends.
