# Implementation Plan: Attempts, Not the Clock

**Branch**: `003-attempts-not-clock` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-attempts-not-clock/spec.md`

## Summary

Roadmap item 7. The generator stops checking the clock in its three attempt loops. Measurement showed that
attempt counts cannot bound the time: one option draw or one check run can take 10 s or more on level
VIII–X (research R1). So a deterministic work budget is added. The solver counts its assignments,
weighted 1 for a line assignment and 26 for a matrix assignment, which tracks time within about ±30%
on slow seeds (R2), on a `WorkMeter` created once per run. The meter also holds the 10 s cutoff, the one
place the clock is still read. It ends a run with `endedBy` `work` or `cutoff`; used-up loops end it
with `attempts`. The budget is calibrated to 5 s on the reference machine. The gate becomes
deterministic, and its bars rise to the measured counts. Details: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.8, strict, `exactOptionalPropertyTypes`; Node 24 runs `.ts` directly

**Primary Dependencies**: none at runtime; dev: esbuild, typescript, `@types/node`

**Storage**: N/A (puzzle definition format unchanged)

**Testing**: `node --test` (`pnpm test`), `pnpm build`, `pnpm gate`; `node scripts/fingerprint.ts` before/after

**Target Platform**: Node CLI `.claude/skills/matrix-gauntlet/gauntlet.mjs`

**Project Type**: CLI tool (generator, verifier, renderer) inside a Claude skill

**Performance Goals**: slowest gate seed ≤ 5 s on the reference machine (SC-003); counting costs less than
5% of run time (one integer add per assignment, a clock read per charge)

**Constraints**: outcome per request identical on every machine before the cutoff (FR-002); seeds that
finish today well within the limit keep their puzzle (fingerprint unchanged for them); `verify` and `try`
unchanged; no distribution tests

**Scale/Scope**: new `src/workMeter.ts`; `src/solve.ts`; `src/checks/context.ts` and the three checks
that call `solveRule` (`distractors.ts`, `intendedRule.ts`, `realWork.ts`); `src/generator/generate.ts`;
`src/generateCommand.ts`; tests `generate.test.ts`, `gate.ts`, `generator.test.ts`, new
`workMeter.test.ts`, `solve.test.ts`; `scripts/fingerprint.ts`; `CLAUDE.md` glossary; `ROADMAP.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-First | Red tests first: meter throws past budget and past deadline; solver charges per kind; `firstOnly` charges less; `endedBy` `work` with a small budget; `endedBy` `cutoff` with `timeLimitMs: 0`; a work error is not turned into a finding. No distribution test: the gate stays the one seed-count test it is | Pass |
| II. Clean Code | One home for budget and cutoff (`WorkMeter`); the weights and budget are named constants with the measurement as reason (G25); meter passed explicitly, no module state; the `timeLeft` closure and a clock test removed (G9); `endedBy` instead of a flag | Pass |
| III. Glossary | New terms **work**, **work budget**, **cutoff** get entries in `CLAUDE.md` in the first commit; no clash with *level*, *step* or *grade* | Pass, with three glossary entries |
| IV. Program generates, verifier guards | No change to rules, checks or what a check judges; a run ended by work fails as a run ended by time does today. `gauntlet.mjs` only via `pnpm build` | Pass |
| V. Fair, legible puzzles | Checks unchanged; only fewer slow seeds succeed | Pass |
| VI. Levels are an indication | Budget is one value for every level, no level hard-wired | Pass |
| Technical constraint: determinism | Strengthened: same seed, same outcome on every machine before the cutoff | Pass (advances it) |
| Quality gates | `pnpm test` per commit; `pnpm gate` after calibration; fingerprint compared before/after; no golden rewrite | Pass |

Re-check after Phase 1: unchanged. Two points noted, not violations:
- The fingerprints of the seeds that now fail on work change once, in the commit that sets the budget.
  The commit message records it.
- Weights and budget come from a measurement on one machine. The constant's comment gives the rule and
  the date, so they can be recalibrated (FR-010 reports work used).

## Project Structure

### Documentation (this feature)

```text
specs/003-attempts-not-clock/
├── plan.md              # This file
├── research.md          # Measurements R1–R2, decisions R3–R7
├── data-model.md        # WorkMeter, request, results
├── quickstart.md        # Validation: determinism, cutoff, gate, fingerprint
├── contracts/
│   └── interfaces.md    # CLI output and changed TS interfaces
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
CLAUDE.md                          # glossary: work, work budget, cutoff
ROADMAP.md                         # item 7 marked done
tools/gauntlet/
├── scripts/
│   └── fingerprint.ts             # default request; work used to stderr
├── src/
│   ├── workMeter.ts               # new: WorkMeter, unlimited meter, the two errors, weights
│   ├── solve.ts                   # charges SolveOptions.meter from both loops
│   ├── checks/
│   │   ├── context.ts             # createContext takes the meter; with* keep it
│   │   ├── distractors.ts         # pass context.meter to solveRule
│   │   ├── intendedRule.ts        # pass context.meter to solveRule
│   │   └── realWork.ts            # pass context.meter to solveRule
│   ├── generator/
│   │   └── generate.ts            # meter per run; loops without clock; endedBy; workUsed
│   └── generateCommand.ts         # prints endedBy instead of the limit
└── test/
    ├── workMeter.test.ts          # new
    ├── solve.test.ts              # charging per kind
    ├── generate.test.ts           # failure via budget and via timeLimitMs: 0
    ├── generator.test.ts          # clock-based blueprint test removed
    └── gate.ts                    # default request; raised bars
```

**Structure Decision**: Single existing project `tools/gauntlet`. `workMeter.ts` sits next to `solve.ts`,
not in `generator/`, because the solver charges it and the solver must not import from the generator.

## Complexity Tracking

No violations to justify.
