# Implementation Plan: Generator Performance

**Branch**: `004-generator-performance` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-generator-performance/spec.md`

## Summary

Level X gives a puzzle for only 10 of 20 gate seeds, because repeated work uses up the work budget. The plan
saves work first, then time, then spends the time saved:

1. **P1:** `everyCase` is split so that its declaration is true (R3). Then the findings of matrix checks are
   cached once per draft (R2). Measured: level X reaches 17 of 20.
2. **P2:** the solver works without allocations (R4), solves line rules place by place (R5), tries renamed
   unseen values once (R6), and searches only the line of the "?" for distractors (R7). Same results, much
   less time. Measured for R4 alone: half the wall time.
3. **P3:** a limit per search (R8), then a fresh calibration of the work weights and budget by kind (R9), then
   higher gate bars.
4. **P4:** matrix checks run before options are drawn, and checks stop at the first blocking error, cheapest
   first (R10).
5. **P5:** room geometry is memoized per blueprint attempt (R11).

P1, P2 and P5 keep every successful seed's puzzle (fingerprint). P3 and P4 change draws and are judged by the
gate. Details: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.8, strict, `exactOptionalPropertyTypes`; Node 24 runs `.ts` directly

**Primary Dependencies**: none at runtime; dev: esbuild, typescript, `@types/node`

**Storage**: N/A (puzzle definition format unchanged)

**Testing**: `node --test` (`pnpm test`), `pnpm build`, `pnpm gate`; `node scripts/fingerprint.ts` before and after
each step that keeps every draw; `node scripts/workRate.ts` for calibration

**Target Platform**: Node CLI `.claude/skills/matrix-gauntlet/gauntlet.mjs`

**Project Type**: CLI tool (generator, verifier, renderer) inside a Claude skill

**Performance Goals**: level X ≥ 17 / 20 after P1 (SC-001); level X total time ≤ 31 s after P2 (SC-003); every
successful gate seed ≤ 5 s after P3 (SC-004); `pnpm gate` faster than today (SC-005)

**Constraints**: solver results unchanged (FR-003); work deterministic (FR-008); `verify` and `try` run every check
(FR-013); no distribution tests; no golden rewrite

**Scale/Scope**: `src/solve.ts`, `src/workMeter.ts`, `src/rules/types.ts`, `src/rules/sets.ts`,
`src/rules/symbols.ts`, `src/checks/index.ts`, `src/checks/context.ts`, `src/checks/everyCase.ts`, new
`src/checks/tableCounterRule.ts`, `src/checks/distractors.ts`, `src/generator/generate.ts`,
`src/generator/blueprint.ts`, `src/generator/room.ts`; tests `solve.test.ts`, `checks-a.test.ts`,
`checks-b.test.ts`, `workMeter.test.ts`, `generate.test.ts`, `generator.test.ts`, `gate.ts`;
`scripts/workRate.ts`; `ROADMAP.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-First | Each step starts red: a cached matrix check runs once across option attempts (call count); the `everyCase` split pins which check reports what; the solver equivalence tests compare the new searches with the brute force exhaustively on small layouts; the limit per search throws; the meter charges by kind; `firstBlockingFindings` stops at the first error; the geometry memo computes once per attempt. Pure refactors (R12) rely on existing tests and the fingerprint. No distribution test | Pass |
| II. Clean Code | One cache for matrix checks in `runChecksIn`, not six (G5); place-wise form is data on the rule, the search a function (catalog vs. behavior); `questionLineValues` and `firstBlockingFindings` are their own functions, not flags (F3); new and changed functions take at most three arguments, grouped into `LineForm`, `QuestionLine` and `SolveOptions` (F1); `MAX_SEARCH_SHARE` replaces `MAX_ASSIGNMENTS`, which goes (G9); weights stay in their one home `workMeter.ts` (G25) | Pass |
| III. Glossary | New names use glossary terms: *place*, *field*, *counter-rule*, *draft*, *work*. "Draft" and "place-wise" are not glossary entries yet: "draft" is used in code and specs already; *place-wise form* gets a glossary entry in the commit that adds it | Pass, with one glossary entry |
| IV. Program generates, verifier guards | What the verifier accepts does not change: same solver results, same checks (one split into two with the same findings). `gauntlet.mjs` only via `pnpm build` | Pass |
| V. Fair, legible puzzles | Every check still runs on the accepted puzzle; unique solution and shortcut unchanged | Pass |
| VI. Levels are an indication | Budget, share and generator check order are the same for every level | Pass |
| Technical constraint: determinism | Work stays deterministic; cached findings and memoized geometry are pure functions of the draft and attempt | Pass |
| Quality gates | `pnpm test` per commit; fingerprint before and after P1, P2 and P5 steps; `pnpm gate` after P3 and P4; one commit per finding | Pass |

Re-check after Phase 1: unchanged. Points noted, not violations:
- The `everyCase` split changes one message: the intended arrangement's open case no longer names options. The
  option is named by `tableCounterRule` when one shows the value.
- Failure counts after P4 count the first blocking check per draft; the report reads the same, the numbers shrink.
- The fingerprints of seeds that ended on work change in P1, P2 and P3; seeds that succeed keep theirs until P3.

## Project Structure

### Documentation (this feature)

```text
specs/004-generator-performance/
├── plan.md              # This file
├── research.md          # R1 measurements; R2–R12 decisions
├── data-model.md        # Draft memo, place-wise form, meter by kind, search limit, geometry memo
├── quickstart.md        # Validation per step: fingerprint, gate, timings
├── contracts/
│   └── interfaces.md    # Changed TS interfaces, check list, CLI output
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
CLAUDE.md                          # glossary: place-wise form
ROADMAP.md                         # items 1 and 11 done; gate bars of VII–X updated
tools/gauntlet/
├── scripts/
│   └── workRate.ts                # fits weights by kind, then the budget
├── src/
│   ├── workMeter.ts               # charge by kind; MAX_SEARCH_SHARE; new weights and budget
│   ├── solve.ts                   # odometer; place-wise search; canonical fresh values; questionLineValues; limit per search
│   ├── rules/
│   │   ├── types.ts               # optional place-wise form on LineRule
│   │   ├── sets.ts                # place-wise form for operations and transform steps
│   │   └── symbols.ts             # place-wise form for symbol operations
│   ├── checks/
│   │   ├── index.ts               # cache of matrix findings; GENERATOR_ORDER; firstBlockingFindings
│   │   ├── everyCase.ts           # matrix part only; questionValues shared per draft
│   │   ├── tableCounterRule.ts    # new: another arrangement's table leads to an option
│   │   └── distractors.ts         # explainValues uses questionLineValues
│   └── generator/
│       ├── generate.ts            # matrix checks before options; firstBlockingFindings
│       ├── blueprint.ts           # geometry memo on Attempt
│       └── room.ts                # geometry keyed by what it reads
└── test/
    ├── solve.test.ts              # equivalence with brute force; in-place reuse; limit per search
    ├── checks-a.test.ts           # dependsOn lists; matrix findings computed once per draft
    ├── checks-b.test.ts           # everyCase / tableCounterRule split
    ├── workMeter.test.ts          # charge by kind
    ├── generate.test.ts           # no options for a doomed draft; stop at first blocking error
    ├── generator.test.ts          # geometry computed once per attempt
    └── gate.ts                    # raised bars
```

**Structure Decision**: Single existing project `tools/gauntlet`. The place-wise form lives on the rule (data),
its search in `solve.ts` (behavior). The draft memo already exists in `checks/context.ts`; no new module for
caching.

## Order of work

Each line is one commit or more, each red-green-refactor, `pnpm test` green:

1. R3 `everyCase` split (fingerprint compared, changed seeds listed in the message)
2. R2 matrix findings once per draft (fingerprint: successful seeds identical) → closes roadmap item 1
3. R4 odometer (fingerprint identical, work identical)
4. R5 place-wise form: types, sets, symbols, solver (fingerprint: successful seeds identical)
5. R6 canonical fresh values (same)
6. R7 `questionLineValues` (same)
7. R12 small costs, only those still above 2 % in a new profile
8. R9 meter by kind, then R8 limit per search, then calibration and new gate bars (gate)
9. R10 matrix checks before options, then `firstBlockingFindings` (gate)
10. R11 geometry memo (fingerprint identical; gate time recorded) → closes roadmap item 11

R11 is independent and may move anywhere in the order.

## Complexity Tracking

No violations to justify.
