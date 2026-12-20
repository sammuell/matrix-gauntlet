---

description: "Task list for Generator Performance"
---

# Tasks: Generator Performance

**Input**: Design documents from `specs/004-generator-performance/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/interfaces.md, quickstart.md

**Tests**: Required. The constitution (principle I) makes every change test-first: each implementation task has a
test task before it that must fail first. Pure refactors (T030, T031) rely on the existing tests and the fingerprint.

**Organization**: one phase per user story, in priority order. Each finding is its own commit; run `pnpm test` in
`tools/gauntlet` before every commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Paths are relative to the repository root; tool code lives in `tools/gauntlet/`

---

## Phase 1: Setup (Baseline)

**Purpose**: Record what every later step is compared against.

- [X] T001 Record the baseline fingerprint: run `node scripts/fingerprint.ts` in `tools/gauntlet` and save stdout to `specs/004-generator-performance/fingerprint-before.txt` (quickstart.md, "Before starting")
- [X] T002 Record the baseline gate: run `pnpm gate` in `tools/gauntlet`, and write its running time and the successful seeds per level (levels VII–X from seeds 1–20) into a "Baseline" section at the end of `specs/004-generator-performance/research.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Make the declarations of the checks true before anything is cached (research R3, FR-002). Blocks US1
and US4.

- [X] T003 Search `tools/gauntlet/docs/`, `.claude/skills/matrix-gauntlet/` and `tools/gauntlet/test/` for the `everyCase` messages "leads to" and "(option"; list the places that quote them in the commit message of T006 (contracts/interfaces.md, "CLI")
- [X] T004 [P] Write failing tests in `tools/gauntlet/test/checks-b.test.ts`: a puzzle whose table of another arrangement leads to an option gets that error from `tableCounterRule`, not from `everyCase`; the intended arrangement's open case is still an `everyCase` error, with no "(option" in its message
- [X] T005 [P] Update the failing expectation in `tools/gauntlet/test/checks-a.test.ts` "what each check depends on": the matrix list keeps the same six names, and the options count is `CHECKS.length - 8` with one check more (contracts/interfaces.md, "Checks")
- [X] T006 Split `tools/gauntlet/src/checks/everyCase.ts`: keep missing cases, the intended open case without option letters, and side canceling; move the other-arrangement finding into the new `tools/gauntlet/src/checks/tableCounterRule.ts` (`dependsOn: 'options'`); compute `questionValues` per arrangement once through `context.shared` under data-model.md `DraftMemo.everyCase:questionValues:<feature>:<arrangement>`; add `tableCounterRule` to `CHECKS` after `everyCase` and to `CheckName` in `tools/gauntlet/src/checks/types.ts`
- [X] T007 Run the fingerprint as in T001 into `fingerprint-after.txt` and compare it with the baseline; list every seed whose line changed in the T006 commit message, and update the quoting places found in T003

**Checkpoint**: Every check's `dependsOn` is true, so caching can begin.

---

## Phase 3: User Story 1 - More hard seeds give a puzzle (Priority: P1) 🎯 MVP

**Goal**: Matrix checks are computed once per draft (research R2, FR-001), so the work budget reaches far more
seeds. This closes roadmap item 1.

**Independent Test**: Level X seeds 1–20 give at least 17 puzzles. Every seed that succeeded at T001 has the same
fingerprint line.

- [X] T008 [US1] Write a failing test in `tools/gauntlet/test/checks-a.test.ts`: over one draft context and three `withOptions` contexts, a matrix check's `run` is called once (count it with a wrapped check), while an options check runs on every context
- [X] T009 [US1] Write a failing test in `tools/gauntlet/test/checks-a.test.ts`: a `SearchTooLargeError` thrown by a matrix check becomes the same error finding on a later option context without running the check again
- [X] T010 [US1] In `runChecksIn` in `tools/gauntlet/src/checks/index.ts`, cache the findings of every check with `dependsOn: 'matrix'` through `context.shared` under data-model.md `DraftMemo.check:<name>`. Never cache `WorkBudgetExceeded` or `CutoffReached`: they still propagate.
- [X] T011 [US1] Check SC-001 and SC-002: run the level X command from quickstart.md, "P1" (expect at least 17/20), and compare the fingerprint with T001 (succeeded seeds identical); record both in the commit message
- [X] T012 [US1] Remove item 1 from "Generator code health" in `ROADMAP.md`, and add `specs/004-generator-performance` to the closing note under the list

**Checkpoint**: The MVP is done. More hard seeds succeed, and no succeeding puzzle has changed.

---

## Phase 4: User Story 2 - The same work takes less time (Priority: P2)

**Goal**: The solver finds exactly what it finds today, faster (research R4–R7, R12; FR-003 to FR-007).

**Independent Test**: The solver's equivalence tests pass. Every seed that succeeded at T001 has the same
fingerprint line. Level X seeds 1–20 take at most half the baseline time.

### R4: the matrix search without allocations

- [X] T013 [US2] Write failing tests in `tools/gauntlet/test/solve.test.ts`: (a) `solveMatrix` with `firstOnly` charges the same work as before, so the stop point is unchanged (pin the current numbers for one symbolic and one non-symbolic rule); (b) a rule whose `holds` records the matrices it sees gets matrices with the correct values in the old order, the last unknown field stepping fastest
- [X] T014 [US2] Replace `assignments` and `fill` in `tools/gauntlet/src/solve.ts` with an odometer over the indices of the unknown fields. It writes each change into one copy of the view's matrix, in the same order. Remove the generator function, which nothing uses anymore (G9).
- [X] T015 [US2] Compare the fingerprint with T001 (succeeded seeds identical; work identical for every seed) and record the level X time of quickstart.md "P2" step 2 in the commit message

### R5: line rules place by place

- [X] T016 [US2] Add the glossary entry "place-wise form" to `CLAUDE.md`: a line rule that holds group by group, each group being one place of each field (constitution III)
- [X] T017 [P] [US2] Write failing tests in `tools/gauntlet/test/rules.test.ts`: for every set rule, symbol rule and transform step on every layout, (a) each column of data-model.md `PlaceWise.groups` is a permutation of the places; (b) on `corners4`, `edges4` and `grid2x2`, `holds(a, b, c)` equals "data-model.md `PlaceWise.holdsAt` is true for every group" for all values; (c) the domain of every set and symbol kind is the full product of digits, data-model.md `PlaceWise.base` to the power `PlaceWise.places`
- [X] T018 [US2] Add `PlaceWise` and `placeWise: PlaceWise | null` to `LineRule` in `tools/gauntlet/src/rules/types.ts`, per data-model.md `PlaceWise.base`, `PlaceWise.places`, `PlaceWise.groups` and `PlaceWise.holdsAt`. Replace the separate `holds` and `third` parameters of `lineRule` and `inEveryScope` with one `LineForm` object (`holds`, optional `third`, optional `placeWise`; contracts/interfaces.md), so neither takes more than three arguments (constitution II, F1). Update every caller in `tools/gauntlet/src/rules/` in the same commit; existing tests and the fingerprint guard the change.
- [X] T019 [US2] Give set operations (group `(s, s, target(s))`) and transform steps (group `(s, target(s), target(target(s)))`) their place-wise form in `tools/gauntlet/src/rules/sets.ts`, per data-model.md `PlaceWise.groups`
- [X] T020 [US2] Give symbol operations their place-wise form in `tools/gauntlet/src/rules/symbols.ts`, per data-model.md `PlaceWise.groups` and `PlaceWise.base` (3)
- [X] T021 [US2] Write failing tests in `tools/gauntlet/test/solve.test.ts`. On `corners4`, `edges4` and `grid2x2`, and for every set and symbol rule, the place-wise line search returns the same solutions for the "?" as the brute-force search, and the same "fits or not", over every line with one or two unknown fields, including the "?" in fields 1 and 2. The test keeps the brute force as a test helper. Also: a symbol rule on `grid3x3` with fields 1 and 2 unknown no longer throws `SearchTooLargeError`.
- [X] T022 [US2] In `completionsOf` in `tools/gauntlet/src/solve.ts`, solve a rule with `placeWise` group by group: at most `base²` cases per group, the "?" values as the product of each group's allowed digits, and no completion when a group is empty. Charge `line` work per case tried. Rules without the form keep today's search.
- [X] T023 [US2] Compare the fingerprint with T001: succeeded seeds identical. Seeds that failed may change; list them in the commit message.

### R6: unseen values tried once

- [X] T024 [US2] Write failing tests in `tools/gauntlet/test/solve.test.ts`: (a) for every symbolic matrix rule (`latin`, `distributeThree`, `allDifferent`) and the unknown-field sets used by `realWork` (six fields off one fully visible line) on sample matrices, the solutions equal those of the full search; (b) when the "?" takes an unseen value, every unseen value of the pool is a solution; (c) six unknown fields with three known values try at most 10,481 assignments
- [X] T025 [US2] In `solveMatrix` in `tools/gauntlet/src/solve.ts`, step unseen values in canonical order for symbolic rules: an unseen value appears only after every earlier one has. When the "?" holds an unseen value, add every unseen value of the pool.

### R7: distractor explanations on the line of the "?"

- [X] T026 [P] [US2] Write a failing test in `tools/gauntlet/test/solve.test.ts`: `questionLineValues({ puzzle, view, rule }, { meter })` returns, for the "?" line of the rule, the same values as `solveRule` with every field off that line unknown, and charges no more work
- [X] T027 [US2] Add `QuestionLine` and `questionLineValues(question, options)` to `tools/gauntlet/src/solve.ts` (contracts/interfaces.md), and use it in `explainValues` in `tools/gauntlet/src/checks/distractors.ts` instead of `solveRule` with `unknown`
- [X] T028 [US2] Compare the fingerprint with T001 (succeeded seeds identical), and record the level X time from quickstart.md, "P2" (target: at most half the baseline, SC-003)

### R12: small costs

- [X] T029 [US2] Profile level X seeds 3, 4 and 17 (quickstart.md, "P2" step 3), and list in `specs/004-generator-performance/research.md` R12 which of `sameSet`, `range` and `everyCase` `completions` is still above 2 %
- [X] T030 [P] [US2] If above 2 %: compare sets in `sameSet` in `tools/gauntlet/src/rules/basic.ts` without sorting or string joins, and keep the domain per kind in a table in `tools/gauntlet/src/features.ts`. Pure refactor; the existing tests and the fingerprint are the guard.
- [X] T031 [P] [US2] If above 2 %: reuse one table copy per case in `completions` in `tools/gauntlet/src/checks/everyCase.ts`. Pure refactor; the existing tests and the fingerprint are the guard.

**Checkpoint**: The solver is faster with the same results. Seed outcomes have changed only for seeds that failed
before.

---

## Phase 5: User Story 3 - The work budget matches the faster solver (Priority: P3)

**Goal**: Work is charged by kind, one search is limited to a share of the budget, and weights and budget are
calibrated on the new solver. The gate bars rise (research R8, R9; FR-009 to FR-011).

**Independent Test**: The calibration prints weights and a budget. With them every gate bar is met, every
successful seed ends within 5 s, and levels VII–X reach more seeds than after US1.

- [X] T032 [US3] Write failing tests in `tools/gauntlet/test/workMeter.test.ts`: `charge('line', n)` and `charge('matrix', n)` add `n` times their weight to `used`; data-model.md `WorkMeter.assignments` counts the unweighted assignments per kind; the budget and the cutoff throw as before
- [X] T033 [US3] In `tools/gauntlet/src/workMeter.ts`: add `WorkKind` and `WORK_WEIGHTS` (data-model.md `WorkMeter.charge`), replacing `LINE_ASSIGNMENT_WORK` and `MATRIX_ASSIGNMENT_WORK`; add `assignments` to the meter and to `UNLIMITED`, per data-model.md `WorkMeter.assignments`. Update every `charge` call in `tools/gauntlet/src/solve.ts`. The fingerprint must stay identical, since the weights are unchanged.
- [X] T034 [US3] Write failing tests in `tools/gauntlet/test/generate.test.ts`: `Generated.assignments` and `GenerateFailure.assignments` report the counts per kind (contracts/interfaces.md)
- [X] T035 [US3] Add `assignments` to `Generated` and `GenerateFailure` in `tools/gauntlet/src/generator/generate.ts`, read from the meter
- [X] T036 [US3] Write failing tests in `tools/gauntlet/test/solve.test.ts`: a line search and a matrix search whose worst case times their weight exceeds data-model.md `SearchLimit` (`MAX_SEARCH_SHARE × WORK_BUDGET`) throw `SearchTooLargeError` before trying any assignment, and a search just under it runs
- [X] T037 [US3] Add `MAX_SEARCH_SHARE` to `tools/gauntlet/src/workMeter.ts` (data-model.md `WorkMeter`, constants), and check it up front as data-model.md `SearchLimit` describes, in `completionsOf`, the place-wise search and `solveMatrix` in `tools/gauntlet/src/solve.ts`, replacing `MAX_ASSIGNMENTS`. Remove `MAX_ASSIGNMENTS`, and `MAX_COMPLETIONS` in `everyCase.ts` if the same limit fits there.
- [X] T038 [US3] Change `tools/gauntlet/scripts/workRate.ts` to print line and matrix assignments per seed, fit both weights by least squares with no intercept, apply them, and then print the budget by today's rule (research R9; contracts/interfaces.md, "Scripts")
- [X] T039 [US3] Run `node scripts/workRate.ts` on a quiet machine. Set `WORK_WEIGHTS` and `WORK_BUDGET` in `tools/gauntlet/src/workMeter.ts` with the measurement and date in their comments. Tune `MAX_SEARCH_SHARE` so that no gate seed that succeeded after T028 fails.
- [X] T040 [US3] Run `pnpm gate` and `workRate.ts`, and check SC-004: every successful seed ends within 5 s. Raise `REQUIRED` for levels VII–X in `tools/gauntlet/test/gate.ts` to the new counts; no bar may drop.
- [X] T041 [US3] Update the "Raise the gate of levels VII–X" entry in `ROADMAP.md` with the new bars and the remaining causes. Also replace "one step can overrun the deadline" (now the work budget and the search limit).

**Checkpoint**: The time saved is turned into puzzles, and the gate pins the new level.

---

## Phase 6: User Story 4 - Doomed drafts end early (Priority: P4)

**Goal**: Matrix checks run before options are drawn, and the generator stops at the first blocking error, cheapest
checks first (research R10, FR-012 to FR-014).

**Independent Test**: The gate meets every bar in less time than after US3. `verify` still lists every check.

- [X] T042 [US4] Write failing tests in `tools/gauntlet/test/checks-a.test.ts`: (a) data-model.md `GeneratorOrder` (`GENERATOR_ORDER`) contains every check of `CHECKS` exactly once; (b) `firstBlockingFindings` stops after the first check with an error or unsupported finding and does not run later checks (count runs); (c) `runMatrixChecks` runs only the matrix checks and stores them under data-model.md `DraftMemo.check:<name>`
- [X] T043 [US4] Add `GENERATOR_ORDER`, `firstBlockingFindings` and `runMatrixChecks` to `tools/gauntlet/src/checks/index.ts` (contracts/interfaces.md), with `GENERATOR_ORDER` per data-model.md `GeneratorOrder`. The order is cheap checks first (research R10). `runChecksIn` keeps the verification order and runs every check.
- [X] T044 [US4] Write failing tests in `tools/gauntlet/test/generate.test.ts`: (a) a pinned request whose matrix fails a matrix check draws no options for that draft (spy on `drawOptions` through a pin that forces the failure, or count `options` stage failures staying at zero); (b) a failed run's failure counts list only the first blocking check per draft
- [X] T045 [US4] In `drawUntilVerified` in `tools/gauntlet/src/generator/generate.ts`, run `runMatrixChecks` on the draft before the option loop. A blocking error counts the check and redraws values, as a matrix-dependent failure does today. In the option loop, use `firstBlockingFindings`. On success, take the findings from `runChecksIn`; the matrix findings come from the cache.
- [X] T046 [US4] Write a test in `tools/gauntlet/test/output.test.ts` (or the existing `verify` test) that `verify` on a corpus puzzle still runs every check and gives the same verdict as before (FR-013, SC-007). It should pass already; keep it as a guard.
- [X] T047 [US4] Run `pnpm gate`: no bar drops and the running time is below T040's. Record both in the commit message. Raise any bar that went up.
- [X] T048 [US4] Update the failure output notes in `tools/gauntlet/docs/verification.md` (if it describes failure counts): the counts include only the first blocking check of each draft

**Checkpoint**: Doomed drafts are cheap, and the report still names what failed.

---

## Phase 7: User Story 5 - Room geometry is computed once per attempt (Priority: P5)

**Goal**: Base grade and smallest radius are memoized per blueprint attempt (research R11, FR-016, FR-017). This
closes roadmap item 11.

**Independent Test**: The fingerprint is identical for every seed. A test shows one computation per room and layer
per attempt.

- [X] T049 [P] [US5] Run `pnpm gate` and note its running time as the "before" of FR-017. Skip this if nothing changed since T047, and reuse that time.
- [X] T050 [US5] Write failing tests in `tools/gauntlet/test/generator.test.ts`: (a) within one blueprint attempt, the base grade and smallest radius of a layer in one room are computed once, however often `fittingRegions` and `withBaseGrades` ask; (b) rooms that differ in any part of data-model.md `GeometryMemo.roomKey` get separate entries; (c) a new attempt starts with an empty memo
- [X] T051 [US5] Add the geometry memo to `Attempt` in `tools/gauntlet/src/generator/blueprint.ts`, keyed as in data-model.md `GeometryMemo.baseGrade` and `GeometryMemo.smallestRadius`, with the key built from data-model.md `GeometryMemo.roomKey`. Route `baseGradeOf` and the `smallestRadius` calls through it. Add a `roomKey(room)` helper in `tools/gauntlet/src/generator/room.ts`.
- [X] T052 [US5] Compare the fingerprint with the one before this phase (identical for every seed). Run `pnpm gate` and record its time before and after in the commit message.
- [X] T053 [US5] Remove item 11 from "Generator code health" in `ROADMAP.md`, and note the measured effect on the gate's running time in the closing note

**Checkpoint**: Every story is done.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T054 Run `pnpm build` in `tools/gauntlet` (type check, tests, compile, smoke) and commit the rebuilt `.claude/skills/matrix-gauntlet/gauntlet.mjs`
- [X] T055 [P] Search `tools/gauntlet/docs/` and `tools/gauntlet/README.md` for `MAX_ASSIGNMENTS`, `LINE_ASSIGNMENT_WORK`, `MATRIX_ASSIGNMENT_WORK`, "once per option attempt" and the old weights; update them to `MAX_SEARCH_SHARE`, `WORK_WEIGHTS` and the new values
- [X] T056 [P] Check the glossary in `CLAUDE.md`: is "draft" used as a term in code, specs and now in tests? If so, add an entry (a draw of field values for one blueprint, shared by its option attempts)
- [X] T057 Run every validation in `specs/004-generator-performance/quickstart.md`. Delete `fingerprint-before.txt` and `fingerprint-after.txt`, and record the final numbers (level X seeds, level X time, gate time) at the end of `specs/004-generator-performance/research.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. Run it before any code change.
- **Foundational (Phase 2)**: after Setup. Blocks US1 (caching needs true declarations) and US4.
- **US1 (Phase 3)**: after Foundational.
- **US2 (Phase 4)**: after Setup; independent of US1 in code. Its fingerprint comparisons assume US1 is in, so
  run it after US1.
- **US3 (Phase 5)**: after US1 and US2 (calibrates the solver as it ends up).
- **US4 (Phase 6)**: after US1 (uses the cache) and best after US3 (its gate bars are the reference).
- **US5 (Phase 7)**: independent of all other stories, touching only `blueprint.ts` and `room.ts`. It may run at
  any point after Setup.
- **Polish (Phase 8)**: after every story.

### Within Each Story

- Tests are written and fail before the code that makes them pass (constitution I).
- R4 → R5 → R6 → R7 → R12 within US2, each with its own fingerprint check.
- In US3: meter by kind (T032–T035) → search limit (T036–T037) → calibration (T038–T041).

### Parallel Opportunities

- T004 and T005: different test files.
- T017 (rule tests) can be written while T016 (glossary) is done; T026 can be written beside the R5/R6 work.
- T030 and T031: different files.
- US5 (T049–T053) can run alongside any other story: it touches only `blueprint.ts`, `room.ts` and
  `generator.test.ts`.
- Only one writer at a time on `src/solve.ts` and `src/checks/index.ts`.

---

## Parallel Example: User Story 2

```text
Task: "T017 Rule tests for PlaceWise.groups and PlaceWise.holdsAt in tools/gauntlet/test/rules.test.ts"
Task: "T026 Failing test for questionLineValues in tools/gauntlet/test/solve.test.ts"   (after T021 lands in the same file)
```

## Parallel Example: alongside User Story 1

```text
Task: "T050 Geometry memo tests in tools/gauntlet/test/generator.test.ts"
Task: "T008 Matrix-check cache test in tools/gauntlet/test/checks-a.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: baseline fingerprint and gate.
2. Phase 2: the `everyCase` split.
3. Phase 3: matrix checks once per draft.
4. **Stop and validate**: level X reaches at least 17 of 20 seeds, and succeeded seeds are unchanged.
5. Rebuild `gauntlet.mjs` (T054) if the MVP ships alone.

### Incremental Delivery

1. Setup + Foundational + US1 → more puzzles (MVP)
2. US2 → same puzzles, half the time
3. US3 → time saved spent on more seeds, higher gate bars
4. US4 → fewer wasted drafts, faster gate
5. US5 → room geometry memoized, roadmap item 11 closed

---

## Notes

- Commit after each finding. Each commit message states the fingerprint result or the gate result it was checked
  with.
- A puzzle that fools the verifier during this work becomes a fixture before its fix (constitution I).

## Phase 9: Convergence

- [ ] T058 CRITICAL: Add glossary entries in `CLAUDE.md` for "search limit" (the most work one search may use, `MAX_SEARCH_SHARE` of the work budget, checked against its worst case before it starts) and "generator order" (the order in which the generator runs the checks and stops at the first that blocks; `verify` runs them all), since both now have names in code (`SEARCH_LIMIT`, `GENERATOR_ORDER`), per Constitution (a new concept gets a glossary entry before it gets a name in code) (missing)
- [ ] T059 Group the arguments of the solver functions this feature added or changed, so each takes at most three: `lineCompletions`, `completionsOf` and `placeWiseCompletions` in `tools/gauntlet/src/solve.ts` take 4 (e.g. one open-line object holding `line` and `question`), and `completions` in `tools/gauntlet/src/checks/tables.ts` takes 5 (e.g. one table-search object holding `feature`, `line`, `table` and `arrangement`). Keep every draw: `pnpm test` and an unchanged fingerprint, per Constitution F1 (contradicts)
