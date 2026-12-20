# Tasks: Generator Code Health, Low-Hanging Fruit

**Input**: Design documents from `specs/002-generator-code-health/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/interfaces.md](./contracts/interfaces.md), [quickstart.md](./quickstart.md)

**Tests**: Required. The constitution (principle I) asks for a failing `node --test` test before every behavior
change; pure moves and comment edits rely on the existing tests plus the fingerprint (research R1).

**Paths**: relative to `tools/gauntlet/` unless they start with `specs/`, `CLAUDE.md` or `ROADMAP.md`.

**Every commit**: `pnpm test` passes, and `node scripts/fingerprint.ts` matches the baseline
([quickstart.md](./quickstart.md) §2). One commit per roadmap item (per sub-item for item 4).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US4 from [spec.md](./spec.md)

---

## Phase 1: Setup

**Purpose**: a branch and the proof that output stays the same.

- [X] T001 Create and switch to branch `002-generator-code-health` from `main`
- [X] T002 Write `scripts/fingerprint.ts` per research R1: for levels 1–10 and seeds 0–9 call `generate({ level, seed, timeLimitMs: 60_000 })` from `src/generator/generate.ts`; print `level seed sha256` of `JSON.stringify({ blueprint, puzzle, scene })` on success, or of `{ failure: error.message, failures }` for a `GenerateFailure`, where `failures` is the counts per key sorted by key (written so that after T013 it sums `stageFailures` and `checkFailures` per key, giving the old merged shape)
- [X] T003 Run `node scripts/fingerprint.ts` on the unchanged code and save the output as `%TEMP%\fingerprint-before.txt`; run it a second time and confirm both outputs are equal (the script is deterministic)
- [X] T004 Commit `scripts/fingerprint.ts` ("Add a fingerprint of generate output for refactorings")

**Checkpoint**: baseline captured; every later commit is diffed against it.

---

## Phase 2: Foundational

No blocking work beyond Phase 1: each story touches its own item. US1 and US2 both edit
`src/generator/generate.ts`, so they run one after the other.

---

## Phase 3: User Story 1 - Renaming a check cannot silently break the retry logic (P1) 🎯 MVP

**Goal**: every check declares `dependsOn`; the generator derives the matrix-dependent checks from it (roadmap
item 1, typing half; FR-002, FR-003).

**Independent test**: `OPTION_INDEPENDENT` is gone; a test lists the matrix-dependent checks; a check without
`dependsOn` fails `pnpm typecheck`; fingerprint unchanged.

### Tests for User Story 1 (red first)

- [X] T005 [US1] Add a test in `test/checks-a.test.ts`: the names of the checks in `CHECKS` (`src/checks/index.ts`) whose `dependsOn` is `'matrix'` equal `intendedRule`, `realWork`, `hiddenFields`, `questionPosition`, `history`, `everyCase`; those with `'scene'` equal `legibility`, `decomposition`; every other check has `'options'` (data-model.md `Check.dependsOn`). Run `pnpm test`: it fails

### Implementation for User Story 1

- [X] T006 [US1] Add `type CheckDependency = 'matrix' | 'options' | 'scene'` and the required field `dependsOn` to `Check` in `src/checks/types.ts`, with the doc comment from contracts/interfaces.md (data-model.md `Check.dependsOn`)
- [X] T007 [US1] Set `dependsOn` on each of the 17 checks in `src/checks/` (`bounds.ts`, `legibility.ts`, `intendedRule.ts`, `uniqueSolution.ts`, `options.ts`, `decomposition.ts`, `everyRuleNeeded.ts`, `noMajority.ts`, `noCenter.ts`, `questionPosition.ts`, `hiddenFields.ts`, `realWork.ts`, `noise.ts`, `history.ts`, `distractors.ts`, `shortcut.ts`, `everyCase.ts`) per data-model.md `Check.dependsOn`; in `everyCase.ts` add a why-comment that it reads the options but a table entry the full lines leave open stays open whatever the options show (research R2)
- [X] T008 [US1] Export `MATRIX_DEPENDENT: ReadonlySet<CheckName>` derived from `CHECKS` in `src/checks/index.ts`; in `src/generator/generate.ts` replace `OPTION_INDEPENDENT` and its `includes` with `MATRIX_DEPENDENT.has(error.check)`, and delete the constant
- [X] T009 [US1] Run `pnpm typecheck` and `pnpm test` (T005 green); diff fingerprint against baseline; commit ("Let each check declare what it depends on")

**Checkpoint**: US1 done; retry flow identical.

---

## Phase 4: User Story 2 - Failure reasons cannot mix stage names and check names (P2)

**Goal**: typed, separate stage and check failure counts (roadmap item 16, FR-004).

**Independent test**: a failing generation reports `stageFailures` and `checkFailures` apart; the `options` stage
and the `options` check no longer share a key; the CLI line "most frequent failure" prints what it printed before.

### Tests for User Story 2 (red first)

- [X] T010 [US2] Add to `CLAUDE.md` glossary ("Options and verification" table) the entry **stage**: "one of blueprint, values, options and search: the part of a draft the generator draws again after a failure" (constitution III, before the name enters code)
- [X] T011 [US2] Add a test in `test/generate.test.ts`: `generate` with `timeLimitMs: 1` (or a level X seed known to fail, from `test/gate.ts` bars) throws a `GenerateFailure` whose `stageFailures` keys are all in `STAGES` and whose `checkFailures` keys are all in `CHECK_NAMES`, and whose `mostFrequentFailure` is the top key of the two maps summed per key. Run `pnpm test`: it fails

### Implementation for User Story 2

- [X] T012 [US2] In `src/generator/generate.ts` add `export const STAGES = ['values', 'options', 'search'] as const` and `type Stage`; count stage failures in a `Map<Stage, number>` and check failures in a `Map<CheckName, number>`, including in `tryDrawOptions` (data-model.md `Failure report.stageFailures`, `Failure report.checkFailures`)
- [X] T013 [US2] Change `GenerateFailure` in `src/generator/generate.ts`: replace `failures` by `stageFailures` and `checkFailures`, and `mostFrequentCheck` by `mostFrequentFailure: Stage | CheckName | null`, taken from both maps summed per key so the CLI output stays the same (data-model.md `Failure report.mostFrequentFailure`; contracts/interfaces.md)
- [X] T014 [US2] Update the caller in `src/generateCommand.ts` (line printing "most frequent failure") to `mostFrequentFailure`; update `scripts/fingerprint.ts` to sum the two maps per key as T002 describes
- [X] T015 [US2] Run `pnpm typecheck` and `pnpm test` (T011 green); diff fingerprint; commit ("Keep stage and check failures apart")

**Checkpoint**: US2 done; same fingerprint, typed keys.

---

## Phase 5: User Story 3 - Room geometry and level gating are found where expected (P2)

**Goal**: level gating as one table with named values (roadmap item 6; FR-006, FR-007), then room math and field
geometry out of `scene.ts` (roadmap item 4; FR-005).

**Independent test**: `levelDraw(3).sameDirection` true, other levels false; `sceneSeedOf(7) === 8`; no comparison
of a level with a literal number outside `src/generator/levels.ts`; `blueprint.ts` and `draft.ts` import no room
function from `scene.ts`; fingerprint unchanged.

### Tests for User Story 3 (red first)

- [X] T016 [P] [US3] Create `test/levels.test.ts`: `levelDraw(level).sameDirection` is true for level 3 and false for 1, 2, 4–10 (data-model.md `Level entry.sameDirection`). Run: fails
- [X] T017 [P] [US3] Add a test in `test/random.test.ts`: `sceneSeedOf(7) === 8` and `sceneSeedOf(0) === 1`. Run: fails

### Implementation for User Story 3: level table (item 6)

- [X] T018 [US3] In `src/generator/levels.ts` replace `FIELD_WEIGHTS`, `layersAt`, the `if` chains of `lineStylesAt`, `ruleLevelsNamedAt` and `levelDraw` by `const LEVELS: Readonly<Record<Level, LevelEntry>>` with one row per level (data-model.md `Level entry.layers`, `Level entry.fieldWeights`, `Level entry.lineStyles`, `Level entry.hidden`, `Level entry.hiddenPlacement`, `Level entry.noise`, `Level entry.noiseExcludesHidden`, `Level entry.ruleLevelsNamed`, `Level entry.sameDirection`); line style lists as named constants in their order of availability, defined once; `fieldWeight`, `lineStylesAt`, `ruleLevelsNamedAt`, `levelDraw` read the row; add `sameDirection` to `LevelDraw`
- [X] T019 [US3] In `src/generator/blueprint.ts` change `fitsDirection` to take the `LevelDraw` (or its `sameDirection`) instead of `level`, and drop `level === 3`; keep its doc comment saying why (layers of level III run in the same direction)
- [X] T020 [P] [US3] Add `sceneSeedOf(seed)` to `src/generator/random.ts` beside `randomFrom`, with the why-comment now in `generate` (its own stream, so drawing a scene leaves the draws of values and options as they were); use it in `src/generator/generate.ts` (data-model.md "Named values")
- [X] T021 [P] [US3] In `src/generator/draft.ts` `wideLayerOf` replace `random.chance(0.5)` by `EQUAL_DIFFICULTY_TIE_CHANCE`, a named constant with a why-comment (a tie picks either layer fairly)
- [X] T022 [US3] Run `pnpm test` (T016, T017 green); check `rg "level (===|>=|<=|<|>) \d" src` finds nothing outside `src/generator/levels.ts`; diff fingerprint; commit ("Read level gating from one table")

### Implementation for User Story 3: field geometry and room (item 4)

- [X] T023 [US3] Add to `CLAUDE.md` glossary ("Matrix and fields" table) the entry **room**: "the space a layer's figure has in a field at its smallest, which sets its base grade, smallest radius and spiral strokes"
- [X] T024 [US3] Move the field geometry from `src/generator/scene.ts` to new `src/generator/fieldGeometry.ts`: `Box`, `boxOf`, `boxAround`, `innerBox`, `boxPoint`, `pointIn`, `placesIn`, `placesInField`, `radiusOf`, `regionsOf`, `figureIndex`, `isBand`, `px` and the constants only they use (data-model.md "Field geometry"); `scene.ts` imports them; update `test/scene.test.ts` imports of `radiusOf`. Pure move: `pnpm test`, fingerprint, commit ("Move field geometry out of the scene")
- [X] T025 [US3] Move the room from `src/generator/scene.ts` to new `src/generator/room.ts`: `Room`, `figureMates`, `regionOfLayer`, `smallestGrade`, `sizeVaries`, `legibleBaseGrade`, `placesOfFigure`, `smallestBoxOf`, `smallestSpiralHole`, `spiralRadius`, `spiralStrokesAt`, `smallestRadius` (data-model.md "Room"); update imports in `src/generator/blueprint.ts`, `src/generator/draft.ts`, `src/generator/scene.ts` and `test/scene.test.ts` (`legibleBaseGrade`). Pure move: `pnpm test`, fingerprint, commit ("Move room geometry into its own module")

**Checkpoint**: US3 done; `scene.ts` holds drawing only.

---

## Phase 6: User Story 4 - Comments and small code tell the rule, not the backlog (P3)

**Goal**: small cleanups (roadmap item 10, FR-009) and backlog IDs out of comments (item 17, FR-008).

**Independent test**: `definedOnly` has its own tests; no repeated optional spread, no `nominalName`, no mid-file
import in `blueprint.ts`; a repository test finds no backlog ID in `src` or `test`; fingerprint unchanged.

### Tests for User Story 4 (red first)

- [X] T026 [P] [US4] Create `test/optional.test.ts`: `definedOnly({ a: 1, b: undefined, c: null, d: 0, e: '' })` deep-equals `{ a: 1, c: null, d: 0, e: '' }` and has no key `b`. Run: fails
- [X] T027 [P] [US4] Add a test in `test/repository.test.ts`: no file under `src/` or `test/` (`.ts`) matches `\b(SF\d+|GF\d+|D-\d{2}|R\d+|O\d+)\b` in a comment line; the test file itself builds the pattern so it does not match itself. Run: fails (about 47 matches)

### Implementation for User Story 4: small cleanups (item 10)

- [X] T028 [US4] Create `src/optional.ts` with `definedOnly` typed as in contracts/interfaces.md so `exactOptionalPropertyTypes` accepts the result (data-model.md "Named values")
- [X] T029 [US4] Replace every `...(x === undefined ? {} : { x })` spread with `definedOnly` in `src/generator/generate.ts`, `src/generateCommand.ts`, `src/generator/pins.ts` and `src/model.ts`; leave `symbolFill` in `src/generator/scene.ts` (computed value, research R6)
- [X] T030 [P] [US4] In `src/generator/blueprint.ts` move the imports after `interface LayerRoom` up to the import block, and delete the outdated first doc comment above `clashesWithRotation`
- [X] T031 [P] [US4] In `src/generator/scene.ts` delete `nominalName`; `applyValue` calls `formatValue` directly
- [X] T032 [US4] Run `pnpm typecheck` and `pnpm test` (T026 green); fingerprint; commit ("Remove small leftovers in the generator")

### Implementation for User Story 4: backlog IDs (item 17)

- [X] T033 [US4] Remove every backlog ID T027 finds in `src/` (e.g. `src/checks/decomposition.ts`, `src/difficulty.ts`, `src/generator/blueprint.ts`, `src/generator/room.ts`, `src/generator/scene.ts`) and `test/`; where the ID was the only reference to a rule, write the rule in words; leave identifiers that only look like an ID (checked by eye)
- [X] T034 [US4] Run `pnpm test` (T027 green); fingerprint; commit ("Keep backlog IDs out of comments")

**Checkpoint**: all four stories done.

---

## Phase 7: Polish & Cross-Cutting

- [X] T035 Update `ROADMAP.md` "Generator code health": remove items 4, 6, 10, 16, 17; reduce item 1 to its open half (run matrix-dependent checks once per draft of values); renumber and keep the scoring note (FR-011, SC-006)
- [X] T036 Run `pnpm build` in `tools/gauntlet` (type check, tests, compile, smoke) and commit the rebuilt `.claude/skills/matrix-gauntlet/gauntlet.mjs` if it changed
- [X] T037 Run `pnpm gate` (about 2 minutes) and the quickstart spot checks ([quickstart.md](./quickstart.md) §4); compare `pnpm test` run time with `main` (SC-002, within 10%)
- [X] T038 Mark the checklist and tasks done; commit ("Mark generator code health items done")

---

## Dependencies & Execution Order

- **Phase 1** (T001–T004) blocks everything: the baseline must come from unchanged code.
- **US1 → US2**: both edit `src/generator/generate.ts`; US1 first (P1).
- **US3**: after US2 (T020 edits `generate.ts`). Item 6 before item 4; T024 before T025 (room needs field geometry).
- **US4**: after US3, so T033 removes IDs from the moved code in `room.ts`, and T029 edits `generate.ts` last.
- **Polish**: after all stories.

Stories are independent in behavior and each is a complete increment, but they share files, so they run in
priority order rather than in parallel.

## Parallel Opportunities

- T016 and T017 (different test files); T020 and T021 (different source files).
- T026 and T027 (different test files); T030 and T031 (different source files).

```text
# US3 tests together
T016 test/levels.test.ts  |  T017 test/random.test.ts
# US4 cleanups together
T030 src/generator/blueprint.ts  |  T031 src/generator/scene.ts
```

## Implementation Strategy

- **MVP**: Phase 1 + US1 (T001–T009). Removes the only silent-failure risk; stop and check here if time is short.
- **Incremental**: then US2, US3, US4, each ending in a green test run, an equal fingerprint and its own commit.
- **Stop rule**: if a fingerprint differs, the commit changed a draw. Find why before going on; never update the
  baseline to make it pass.

---

## Phase 8: Convergence

- [X] T039 CRITICAL: Give `GenerateFailure` in `tools/gauntlet/src/generator/generate.ts` one exported way to read stage and check failures summed per key, and use it in `mostFrequent`, in `failureCounts` of `tools/gauntlet/scripts/fingerprint.ts` and in the "most frequent failure" test of `tools/gauntlet/test/generate.test.ts`, so the summing lives in one function per Constitution II (contradicts)
- [X] T041 Name the rule level of a plain by-row or by-column direction in `tools/gauntlet/src/generator/groups.ts` (`contribution.level === 1`) as a constant, so no level is compared with a literal number outside `levels.ts` per SC-005 (partial)
- [X] T042 Remove the backlog IDs C-12b and FR-007a from comments in `tools/gauntlet/scripts/previewCases.ts` and `tools/gauntlet/scripts/previewShapes.ts`, keeping the rule in words, and extend the repository test in `tools/gauntlet/test/repository.test.ts` to scan `scripts/` too, per FR-008 and SC-003 (partial)
- [X] T043 Review `mapDefined` in `tools/gauntlet/src/optional.ts`, added for the parsed pins in `pins.ts` but named in neither data-model.md "Named values" nor contracts/interfaces.md; keep it and record it in the feature docs, or inline it (unrequested)

---

## Phase 9: Convergence

- [X] T044 Reconcile the spec edge case "a check that reads both the matrix and the options counts as reading the options" with `everyCase`, which reads the options but declares `dependsOn: 'matrix'` in `tools/gauntlet/src/checks/everyCase.ts` (research R2, needed for FR-001): reword the edge case in `specs/002-generator-code-health/spec.md` to "what can change the outcome" via `/speckit-clarify`, keeping the code as it is, per spec Edge Cases and FR-002 (contradicts)
- [X] T045 Align the glossary entry "stage" in `CLAUDE.md` ("one of blueprint, values, options and search: the part of a draft the generator draws again after a failure") with `STAGES` in `tools/gauntlet/src/generator/generate.ts`, where search is a failed verification, not a part drawn again, and blueprint is not a stage that is counted, per Constitution III (partial)
