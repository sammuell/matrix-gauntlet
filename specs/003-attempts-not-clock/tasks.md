---
description: "Tasks for Attempts, Not the Clock (roadmap item 7)"
---

# Tasks: Attempts, Not the Clock

**Input**: Design documents from `specs/003-attempts-not-clock/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/interfaces.md, quickstart.md

**Tests**: Required. Constitution I (test-first, non-negotiable): every behavior task follows a red test
task. Run `pnpm test` in `tools/gauntlet` before every commit; each task, or each red/green pair, is one
commit.

**Organization**: Tasks are grouped by user story. Paths are relative to the repository root;
`tools/gauntlet/` is the project.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 from spec.md

---

## Phase 1: Setup

**Purpose**: Baseline and vocabulary before any code

- [X] T001 Record today's fingerprint: run `node scripts/fingerprint.ts` in `tools/gauntlet` and save stdout to `$env:TEMP\fingerprint-before.txt` (quickstart.md §0); not committed
- [X] T002 [P] Add glossary entries **work** (weighted solver assignments of one run, equal on every machine), **work budget** (the most work one run of `generate` may use) and **cutoff** (the time limit that stops a run on a machine far slower than the reference; a safety net, not part of a seed's outcome) under "Options and verification" in `CLAUDE.md`, and add *work* vs. *difficulty* vs. *description length* to "Easily confused" (research.md R5; constitution III)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The meter and its path to the solver; no change to any draw yet (no meter is limited)

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Red: tests in new `tools/gauntlet/test/workMeter.test.ts`: `used` sums charges; `charge` throws `WorkBudgetExceeded` once `used` exceeds the budget; it throws `CutoffReached` once `now()` ≥ deadline; past both, the budget wins; `UNLIMITED` never throws but still counts (data-model.md WorkMeter.used, WorkMeter.charge, Errors)
- [X] T004 Green: create `tools/gauntlet/src/workMeter.ts` with `WorkMeter`, `meterFor({ budget, deadline, now = Date.now })`, `UNLIMITED`, `WorkBudgetExceeded`, `CutoffReached`, and the constants `LINE_ASSIGNMENT_WORK = 1` and `MATRIX_ASSIGNMENT_WORK = 26`, each with a why-comment citing the measurement (88 ns and 2,324 ns per assignment, 2026-12-20; research.md R2). Make T003 pass. `WORK_BUDGET` waits for T013
- [X] T005 Red: tests in `tools/gauntlet/test/solve.test.ts`. A line search through `solveRule` with a fresh `meterFor` (huge budget) charges 1 per assignment actually tried. A matrix search charges 26 per assignment. `firstOnly: true` charges less than the full search on the same puzzle. Without `meter`, results are unchanged (data-model.md SolveOptions.meter)
- [X] T006 Green: add `meter?: WorkMeter` to `SolveOptions` in `tools/gauntlet/src/solve.ts`. Thread it into `completionsOf` and `solveMatrix`. Count iterations in local integers and charge once per search for lines. For matrix searches, charge every `MATRIX_CHARGE_CHUNK` assignments (named constant, why-comment: so a 2M-assignment search stops within ms of the budget or deadline) plus the remainder. Default `UNLIMITED`. Make T005 pass. The functions take at most three arguments, so group parameters into an object where needed (constitution II F1)
- [X] T007 Red: test in `tools/gauntlet/test/checks-a.test.ts` (or the file that covers `createContext`): a context created with a metered `meterFor` charges it when its checks run, and `withOptions` and `withScene` keep the same meter. A context created without a meter uses `UNLIMITED` (data-model.md CheckContext.meter)
- [X] T008 Green: add `meter` to `CheckContext` and a third parameter `meter = UNLIMITED` to `createContext` in `tools/gauntlet/src/checks/context.ts`; pass it in `contextOver`, `withOptions`, `withScene` and to `candidates(...)` in `candidatesOf`. Pass `{ meter: context.meter }` (merged with existing options) to `solveRule` in `tools/gauntlet/src/checks/distractors.ts`, `tools/gauntlet/src/checks/intendedRule.ts` and `tools/gauntlet/src/checks/realWork.ts`. Make T007 pass. `tryCommand.ts` stays unmetered
- [X] T009 Red then green: test in `tools/gauntlet/test/checks-b.test.ts` (or the file that covers `runChecksIn`): a `WorkBudgetExceeded` thrown inside a check propagates out of `runChecksIn` and does not become a finding. It should pass already, since `tools/gauntlet/src/checks/index.ts` catches only `SearchTooLargeError`; the test pins that down (research.md R3 note)

**Checkpoint**: The meter counts work everywhere and limits nothing. `pnpm test` is green, and `node scripts/fingerprint.ts` stdout matches `fingerprint-before.txt` exactly

---

## Phase 3: User Story 1 - A seed gives the same outcome on every machine (Priority: P1) 🎯 MVP

**Goal**: Only attempt counts and the work budget end a run before the cutoff (FR-001, FR-002, FR-005,
FR-006, FR-008, FR-009, FR-010)

**Independent Test**: Run the fingerprint quiet and under load; the outputs are identical (quickstart.md
§2). The gate gives the same counts every run (§4)

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T010 [US1] Red: tests in `tools/gauntlet/test/generate.test.ts`. `generate({ level: 10, seed: 4, workBudget: 1000 })` throws `GenerateFailure` with `endedBy === 'work'` and `workUsed > 1000`. A level I success returns `workUsed > 0`. The same request twice gives equal `workUsed` and an equal puzzle. A failure whose loops ran out reports `endedBy === 'attempts'`; find a pin or tiny-domain request that exhausts the attempts cheaply, and pin it with a why-comment (data-model.md GenerateRequest.workBudget, Generated.workUsed, GenerateFailure.endedBy, GenerateFailure.workUsed)

### Implementation for User Story 1

- [X] T011 [US1] Green: in `tools/gauntlet/src/generator/generate.ts`:
  - Add `ENDINGS` and `EndedBy`, `workBudget?` on `GenerateRequest`, `workUsed` on `Generated`, and `endedBy` and `workUsed` on `GenerateFailure`.
  - Create one `meterFor({ budget: request.workBudget ?? Infinity, deadline: Date.now() + timeLimit })` per run (`Infinity` until T013 sets `WORK_BUDGET`) and pass it to `createContext`.
  - Remove `timeLeft` and the three `&& timeLeft()` loop conditions.
  - Wrap the loops: `WorkBudgetExceeded` → failure `endedBy: 'work'`, `CutoffReached` → `endedBy: 'cutoff'`, loops ran out → `'attempts'`.
  - Rewrite the message to name the ending (contracts/interfaces.md), and update the module doc comment (line 3) to say attempts and work set the budget and the time limit is a cutoff.

  Until T013, attempts and cutoff alone bound the run. Make T010 pass. Do not name it `cause` (research.md R5)
- [X] T012 [US1] Check `drawFeatures`/`drawOptions` in `tools/gauntlet/src/generator/draft.ts` and the blueprint trial draw (`fitsPieces`, `withSpiralStrokes` in `tools/gauntlet/src/generator/blueprint.ts`) for solver calls outside a `CheckContext`. They get the run's meter through the context they already receive. If any builds its own context or calls `solveRule` directly, pass the meter through (constitution II: no module state). Add a test only if a path changes
- [X] T013 [US1] Calibrate: write `tools/gauntlet/scripts/workRate.ts`, which runs all gate seeds (levels I–VI seeds 1–50, VII–X seeds 1–20) with `workBudget: Infinity` and prints level, seed, ms and `workUsed` per seed plus the median ms per million units. Run it single-process on a quiet machine. Set `WORK_BUDGET` in `tools/gauntlet/src/workMeter.ts` to the work of 5 s at that median rate, rounded (research.md R4). The why-comment gives the rule, the measured rate and the date. Replace `Infinity` in `generate.ts` with `WORK_BUDGET`. Keep the script: FR-010 recalibration
- [X] T014 [US1] Update `tools/gauntlet/test/gate.ts`: drop `TIME_LIMIT_MS` and `timeLimitMs` (default request), and update the doc comment and test names (no "within 5000 ms"). Run `pnpm gate` three times. Set the `REQUIRED` bars to the measured counts; they must be ≥ today's 17/17/13/7 (FR-006, SC-002). Each time, record that the slowest seed stays ≤ 5 s (SC-003). If a bar would drop, stop and report instead
- [X] T015 [US1] Update `tools/gauntlet/scripts/fingerprint.ts`: drop `TIME_LIMIT_MS` and the "time limit is generous" comment, print `workUsed` with the duration to stderr, and hash `endedBy` and the failure counts instead of `error.message`. Run it and diff against `fingerprint-before.txt`. Only seeds that now end by `work` may differ; list them in the commit message (plan.md re-check note)

**Checkpoint**: The generator's outcome depends only on the request before the cutoff. Quickstart §2 and §4
pass

---

## Phase 4: User Story 2 - The player never waits longer than today (Priority: P2)

**Goal**: The 10 s cutoff still stops every run, mid-draw too, and the report says so (FR-003, FR-004)

**Independent Test**: `timeLimitMs: 0` ends a run with `endedBy: 'cutoff'` on every machine; the CLI
prints the ending line

### Tests for User Story 2

- [X] T016 [P] [US2] Red/green: test in `tools/gauntlet/test/generate.test.ts`: `generate({ level: 1, seed: 1, timeLimitMs: 0 })` throws `GenerateFailure` with `endedBy === 'cutoff'`. The deadline has passed at the first charge, so the result does not depend on machine speed (research.md R6). Passes once T011 is in; if it does not, fix `meterFor`'s comparison (≥ deadline)
- [X] T017 [P] [US2] Red: test in `tools/gauntlet/test/output.test.ts`: `failureReport(failure)`, a new pure function exported from `tools/gauntlet/src/generateCommand.ts`, given the `endedBy: 'work'` failure from T010's request, returns lines with `ended by: work (` and no `limit 10000 ms` (contracts/interfaces.md CLI). The CLI has no budget flag, so the test calls the function, not the command

### Implementation for User Story 2

- [X] T018 [US2] Green: in `tools/gauntlet/src/generateCommand.ts`, add `failureReport` and print through it: the message, `seed`, `ended by: <endedBy> (<workUsed> of <budget> units)`, `most frequent failure` and `blueprint`. Remove the `TIME_LIMIT_MS` import if it is unused (G9). Make T017 pass. Confirm the after-wrong-answer retry (line ~124) gets a fresh meter through its second `generate` call

**Checkpoint**: US1 and US2 both hold; quickstart §5 shows the new output

---

## Phase 5: User Story 3 - Failures can be reproduced without the clock (Priority: P3)

**Goal**: No test depends on machine speed except cutoff tests that force time to pass (FR-007, SC-004)

**Independent Test**: `pnpm test` passes with the same results under heavy parallel load

- [X] T019 [US3] In `tools/gauntlet/test/generate.test.ts`, "a failed generation": replace `timeLimitMs: 500` with a small `workBudget`. Update the doc comment ("Level X seed 4 needs seconds…"). The three existing assertions stay
- [X] T020 [P] [US3] In `tools/gauntlet/test/generator.test.ts`, remove "draws a blueprint of every level within a small fraction of the time limit". It measures `Date.now()`, and blueprint draws run no solver for the meter to count (research.md R6). Keep "draws the same blueprint twice"
- [X] T021 [US3] Search `tools/gauntlet/test` and `tools/gauntlet/scripts` for `Date.now`, `performance.now` and `timeLimitMs`; any left must only feed stderr timing or a cutoff test. Fix the rest

**Checkpoint**: All stories done; `pnpm test` passes the same in a quiet run and a loaded run

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T022 [P] Mark item 7 done in `ROADMAP.md` ("Generator code health"), noting it was done in `specs/003-attempts-not-clock` with a work budget, not attempt counts alone. In item 12, note that room geometry is not solver work, so the budget does not cover it. Keep numbering per the existing convention (see the closing paragraph of that section)
- [X] T023 [P] Scan for leftovers: `TIME_LIMIT_MS` users and comments saying "within the time limit" in `tools/gauntlet/src` and `.claude/skills/matrix-gauntlet/SKILL.md`; reword to cutoff/work where the meaning changed (glossary terms from T002)
- [X] T024 Run `pnpm build` in `tools/gauntlet` (typecheck, tests, compile, smoke) and commit the rebuilt `.claude/skills/matrix-gauntlet/gauntlet.mjs`
- [X] T025 Run the validation §1–§5 of `specs/003-attempts-not-clock/quickstart.md` and record the gate counts and slowest seed in the final commit message

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. T001 must precede any source change.
- **Foundational (Phase 2)**: after T001. Strict order T003 → T004 → T005 → T006 → T007 → T008 → T009.
- **US1 (Phase 3)**: after Phase 2. T010 → T011 → T012 → T013 → T014, T015.
- **US2 (Phase 4)**: after T011 (needs `endedBy`). Independent of T013–T015.
- **US3 (Phase 5)**: T019 after T011 (needs `workBudget`). T020 can run any time.
- **Polish**: after all stories. T024 after every code task.

### User Story Dependencies

- **US1**: foundational only.
- **US2**: shares `generate.ts` with US1 (T011); testable without calibration.
- **US3**: uses `workBudget` from US1; otherwise independent.

### Within Each User Story

- The red test is committed or seen failing before its green change.
- Calibration (T013) comes before the bars (T014) and the fingerprint diff (T015).

### Parallel Opportunities

- T002 alongside T001–T003 (different file).
- T016 and T017 (different tests) once T011 is in.
- T020 at any time; T022 and T023 together.
- Little else: most tasks touch `generate.ts`, `solve.ts` or `context.ts` in sequence.

---

## Parallel Example: User Story 2

```text
Task: "T016 cutoff test with timeLimitMs: 0 in tools/gauntlet/test/generate.test.ts"
Task: "T017 failureReport test in tools/gauntlet/test/output.test.ts"
```


---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2: the meter counts, limits nothing, and the fingerprint is identical.
2. Phase 3: the clock leaves the loops and the budget is calibrated, so the gate is deterministic.
3. **STOP and VALIDATE**: quickstart §2 and §4.

### Incremental Delivery

1. US1: deterministic outcomes (MVP).
2. US2: cutoff reported and CLI output.
3. US3: clock-free tests.
4. Polish: roadmap, docs, `pnpm build`.

---

## Notes

- Each red/green pair is one commit; `pnpm test` before every commit (constitution, quality gates).
- No distribution tests (memory: testing scope); the gate is the one seed-count test and stays so.
- Golden files are not rewritten; the puzzle definition `format` is unchanged.
- Stop and ask if calibration would lower any gate bar.

---

## Phase 7: Convergence

- [X] T026 Add why-comments to `OPTION_ATTEMPTS`, `VALUE_ATTEMPTS` and `BLUEPRINT_ATTEMPTS` in `tools/gauntlet/src/generator/generate.ts`, saying why each count has its value now that attempts and work, not the clock, end a run, per FR-008 (partial)
- [X] T027 Update §3 of `specs/003-attempts-not-clock/quickstart.md` to the calibration rule `scripts/workRate.ts` implements (the work of the cheapest seed slower than 5 s, rounded down to a million) instead of "5 s at the median rate", which T013 named, per plan: calibration decision (contradicts)
- [X] T028 Remove the `export` of `TIME_LIMIT_MS` in `tools/gauntlet/src/generator/generate.ts`, which nothing outside the module uses since `generateCommand.ts` stopped printing the limit, per Constitution II (unrequested)
