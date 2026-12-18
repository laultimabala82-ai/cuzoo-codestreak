---
name: learn-from-mistakes
description: Use when starting or continuing a long, multi-session or advanced project where the user keeps correcting the same kind of error, repeating "no, not like that", or re-explaining what is right and wrong; also when a run fails, a check regresses, or a past fix comes back.
---

# Learn From Mistakes

## Overview

Every mistake is training data, but only if it is **recorded with its cause, turned into a concrete correction, and checked next time**. A rule the user has to repeat was never learned.

This is the loop that made 20 racing AIs go from 494 mistakes/km to ~0.2 with no human telling them what was right (`games/apex-career`). It transfers to any project: the *agent's own checks* say what is wrong, not the user.

**Core principle:** do not store "don't do X". Store *where it happened, why, and what to do instead*, then verify the fix before trusting it.

## Setup (once per project)

Create `.learning/ledger.md` in the project root (commit it). If it exists, **read it before starting any work**.

Each entry:

```
## L-007 · wrong-timezone-in-report   (status: active)
- Where/ctx:   src/report/dates.ts, any date shown to users
- Mistake:     formatted UTC as local time          (severity 2, seen 3x)
- Cause:       assumed server tz == user tz
- Correction:  always pass user.tz to formatDate(); never call toLocale*() bare
- Check:       `npm test -- dates` must pass; grep -n "toLocale" src returns nothing
- Last clean:  4 tasks ago · Source: failing test, not user opinion
```

Required fields: **ctx, cause, correction, check**. An entry with no runnable/observable check is a guess, not a lesson.

## The loop

1. **Detect** (the project says it's wrong, not your confidence): failing test, type error, lint, crash, diff against a spec, user rejection. Run the cheapest objective check after every meaningful step.
2. **Record** a ledger entry immediately, before fixing. Find the cause, not the symptom. Rewrite the *decision that led to it* (the preceding steps), not only the last line.
3. **Correct in context.** Scope the fix to the state in which it applies (same module, same input shape, same speed/size/phase). A correction that fires everywhere teaches the wrong thing.
4. **Verify, then keep.** Run the entry's check. The lesson becomes `active` only if the check passes **and nothing else regressed**. If it made things worse, revert and mark the entry `rejected` with why.
5. **Escalate repeats.** Same ctx again: bump severity, put the entry at the top of the ledger, and fix the *root* (add a test, a lint rule, a helper that makes the mistake impossible) instead of re-writing the note.
6. **Heal on clean passes.** Touch the ctx and the check passes: increment "clean". After ~5 clean passes, demote to `healed`. Delete or archive `healed` entries unused for a long time so the ledger stays short.

## Rules that were measured, not assumed

| Do | Don't |
|----|-------|
| Learn only from objective failures and verified wins | Reinforce your own unverified "successes" (self-imitation made the AIs worse) |
| Copy a method only from a source that is clearly better *and* verified (passing tests, shipped, measured) | Imitate whatever looks confident or popular (blind imitation hurt) |
| Make small corrections gated by a check (low learning rate) | Rewrite large areas after one failure (a big step wrecked a working system) |
| Keep an escape hatch: a stuck state must be recoverable | Let a mistake penalty trap you (grass that can't be escaped → cars stalled) |
| Scale difficulty to competence: start small, widen as checks go clean | Throw the hardest case at an untrained run |
| Re-measure with a metric that doesn't change when the task size does (per-km, not per-lap) | Judge progress by a number that moves with unrelated settings |

## Working without being told what's right

- **Define "right" before you start**: write 3–5 objective checks (tests, invariants, budgets, a spec checklist) in the ledger header. If the user gives a preference once, convert it to a check immediately so they never repeat it.
- **Ask only when the check can't be written.** One question, then record the answer as an entry.
- **Open every session** by reading the ledger, then running every `active` check once. A red check is a regression: fix it before new work.
- **Close every session** by adding entries for each mistake, one line of "what I'd do differently", and pruning healed ones.

## Red flags — stop

- "I'll remember not to" → write the entry now.
- "The user will tell me if it's wrong" → that is the cost this skill removes; build the check.
- "It passed once, so it's learned" → needs clean passes over time before `healed`.
- A fix with no check, or a check you edited to make it pass.
- Ledger growing without ever healing: entries are too vague; add ctx and a check.

## Reusable engine

For a code project that needs this loop inside software (agents, bots, simulations), reuse `games/apex-career/engine/` (`MistakeMemory`, `Mind`, `Evolution`, `Curriculum`, no DOM, no game code). Its README documents the API and the measured findings.
