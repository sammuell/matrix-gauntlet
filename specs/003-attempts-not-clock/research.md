# Research: Attempts, Not the Clock

Measurements on the reference machine, 2026-12-20, all 380 gate seeds (levels I–VI seeds 1–50, levels
VII–X seeds 1–20), generator run with the time limit lifted (`timeLimitMs: 1e9`), five to ten levels in
parallel processes. Scratch instrumentation only; no source change.

## R1. Where the time goes

**Finding**: Without the clock, all 380 gate seeds succeed. 13 take longer than 5 s, 6 longer than 10 s
(slowest: level X seed 4, 21.7 s; level IX seed 12, 18.2 s).

| Level | Seeds | Succeed | Slowest | Mean |
|---|---|---|---|---|
| I–V | 50 each | all | 0.4 s | < 0.1 s |
| VI | 50 | 50 | 1.4 s | 0.1 s |
| VII | 20 | 20 | 3.9 s | 0.5 s |
| VIII | 20 | 20 | 11.0 s | 0.9 s |
| IX | 20 | 20 | 18.2 s | 1.3 s |
| X | 20 | 20 | 21.7 s | 6.4 s |

Time per stage on the slow seeds:

| Seed | Blueprints | Value draws | Option draws | Checks | Option draws' time | Total |
|---|---|---|---|---|---|---|
| X/3 | 1 | 1 | 1 | 29 ms | 12.9 s | 13.0 s |
| VIII/18 | 1 | 1 | 1 | 29 ms | 9.1 s | 9.2 s |
| X/9 | 2 | 12 | 17 | 10.2 s | 0.2 s | 10.4 s |
| X/4 | 38 | 350 | 311 | 7.3 s | 6.7 s | 14.3 s |

Blueprint and value draws take under 0.2 s in every case.

**Decision**: Attempt counts alone cannot bound the time. A single option draw (the search for plausible
wrong values) or a single run of the checks can take 10 s or more. The budget must count the work inside
a draw.

**Alternatives considered**:
- *Attempt counts only, as the roadmap words it*: deterministic for seeds that pass today, but the six
  seeds over 10 s would still end at the clock, so their outcome would still depend on the machine.
  Rejected by the user (clarification 2026-12-20).
- *An overall option-attempt count*: X/3 and VIII/18 use one option attempt each and still take 9–13 s.
  Rejected.
- *Lower `MAX_ASSIGNMENTS`*: bounds one search, not the number of searches (X/4 runs 62,689). It also
  changes which drafts can be verified. Rejected.

## R2. A deterministic measure of work

**Finding**: The solver's assignments, counted in its two loops, predict the run time. A line assignment
(`completionsOf`, the inner loop over two free fields) is cheap. A matrix assignment (`solveMatrix`,
filling the matrix and testing the rule) is expensive. Least squares over all 380 seeds, no intercept:

- 88 ns per line assignment, 2,324 ns per matrix assignment: a ratio of about 26.
- On the 38 seeds over 0.5 s, actual time / predicted time: min 0.50, median 1.05, max 3.23.
- The seeds predicted over 5 s are exactly the 13 seeds that took over 5 s.

Unweighted assignments do not work: rates range from 0.27 to 11.8 million assignments per second.

**Decision**: Work = line assignments × 1 + matrix assignments × 26. Both weights are named constants
next to the solver, with the measurement as the reason. The solver counts actual iterations, not the
`cases` it computes up front, because `firstOnly` searches stop early.

**Alternatives considered**:
- *Count searches*: one matrix search runs from a few assignments up to 2 million (`MAX_ASSIGNMENTS`).
  Rejected.
- *Count check runs plus option draws*: misses the 12.9 s inside one option draw. Rejected.

## R3. Where the work is counted and how it ends a run

**Decision**: Add a `WorkMeter`, one per run of `generate`, holding the work budget and the cutoff
deadline. The solver charges it from both loops. A matrix search charges in chunks, so one search
(up to 2 million assignments, about 4.6 s) cannot run far past the budget. When work exceeds the budget,
the meter throws `WorkBudgetExceeded`. When the clock is past the deadline, it throws `CutoffReached`.
`generate` catches both and turns them into a `GenerateFailure` with that cause.

The meter reaches the solver through `SolveOptions` (a new optional `meter`) and through
`CheckContext`. `createContext` takes the meter, and `withOptions` and `withScene` keep it, so every
check and every option draw (`plausibleWrongValues`, `pickWrong`) charges the same meter. With no meter
(`verify`, `try`, tests), the solver charges an unlimited meter, so those commands behave as today.

**Rationale**: One home for the budget and the cutoff (constitution II, G5). The clock is read only
inside the meter, and only stops a run that has passed the deadline, so it changes no outcome before
the cutoff (FR-002, FR-003). Passing the meter explicitly keeps the solver free of module-level state.
A module-level "current meter" was rejected: it is hidden state, and `generateCommand` runs `generate`
twice after a wrong answer.

**Note**: `checks/index.ts` turns `SearchTooLargeError` into an error finding, and `tryDrawOptions`
turns it into a `search` stage failure. The two new errors are separate classes, so neither catch
swallows them, and a run ends at once. A test pins this down.

## R4. Calibrating the budget

**Decision**: The work budget is 5 s of work on the reference machine (half the 10 s cutoff, SC-003).
From R2, that is about 57 million units at 88 ns per unit. Measurements under parallel load overstate
the time, so the implementation recalibrates in a quiet single-process run. It prints work used and
milliseconds per seed (FR-010), and takes the budget as the work of 5 s at the median rate. The rule
and the date go in the constant's comment.

With the budget set at "predicted over 5 s fails", the 13 slow seeds of R1 fail on work:

| Level | Succeed today, bar | Succeed with a 5 s budget |
|---|---|---|
| VII | 17 | 20 |
| VIII | 17 | 19 |
| IX | 13 | 19 |
| X | 7 | 9 |

These counts come from the fit, not a run; the implementation confirms them. A failing seed may still
end in another blueprint first, which only raises the count. Gate bars are then raised to the counts
measured with the final budget. A deterministic gate has no noise to leave room for (FR-006, SC-002).

## R5. Failure cause

**Decision**: `GenerateFailure` gets `endedBy: 'attempts' | 'work' | 'cutoff'` and `workUsed`. Not `cause`, which `Error` already has with another meaning. `Generated`
gets `workUsed`. The message names the cause instead of the time limit, e.g. "No puzzle for level 10:
work budget used up (57,000,000 units)". `generateCommand` prints that line instead of
`(limit 10000 ms)`.

None of these terms is in the glossary. Constitution III requires an entry before the name. Entries go
in `CLAUDE.md` under "Options and verification": **work** (weighted solver assignments of one run,
equal on every machine), **work budget** (the most work one run of `generate` may use) and **cutoff**
(the time limit that stops a run on a machine far slower than the reference; a safety net, not part of
a seed's outcome).

## R6. Tests that depend on the clock

| Test | Today | Change |
|---|---|---|
| `generate.test.ts` "a failed generation" | level X seed 4, `timeLimitMs: 500` | A small `workBudget` in the request, `endedBy` `work`; a second case with `timeLimitMs: 0`, `endedBy` `cutoff`, which is reached on every machine because the deadline has passed at the first charge |
| `gate.ts` | `timeLimitMs: 5000` | Default request; bars from R4 |
| `generator.test.ts` "draws a blueprint of every level within a small fraction of the time limit" | `Date.now()` < 2000 ms | Blueprint draws do not run the solver (R1: under 0.2 s), so the meter cannot measure them. Removed; it guarded speed, not correctness, and SC-004 rules it out. A slow blueprint draw would show in the gate's run time |
| `scripts/fingerprint.ts` | `TIME_LIMIT_MS = 60_000`, so attempt counts end every run | Default request; prints work used to stderr. The fingerprints of the slow seeds change once (they now fail on work); recorded in the commit that adds the budget |

`GenerateRequest` gains `workBudget?: number` for tests (FR-007) and keeps `timeLimitMs?`. No clock
injection is needed: `timeLimitMs: 0` forces the cutoff deterministically.

## R7. Commit order

1. Glossary entries (work, work budget, cutoff).
2. `WorkMeter` with unit tests (charge, budget, deadline), not yet used.
3. Solver charges a meter from `SolveOptions`; unlimited by default. Tests: work counted per kind,
   `firstOnly` counts fewer.
4. `CheckContext` carries the meter; `generate` creates it. The failure gets `endedBy`. The three
   `timeLeft()` loop conditions go. Red test first: `endedBy` is `work` with a small budget.
5. Calibrate the budget (R4) and update the gate bars and the fingerprint.
6. `generateCommand` prints `endedBy`; the clock-dependent blueprint test goes; ROADMAP item 7 is marked
   done.
