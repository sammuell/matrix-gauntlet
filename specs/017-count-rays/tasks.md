# Tasks: Countable Rays

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/commands.md](contracts/commands.md), [quickstart.md](quickstart.md)

**Tests**: required (Constitution I). Each test task comes first and must fail before its implementation. No tallies of random picks.

Paths are relative to `tools/gauntlet/` unless they start with `specs/` or name `CLAUDE.md`.

## Phase 1: Setup

- [X] T001 Create branch `017-count-rays` from `main`, or a worktree for it; leave changes to `apps/web/README.md` out of its commits
- [X] T002 [P] Add "ray count" and "start ray" to the glossary in `CLAUDE.md`, and extend "carrier" and "fill order" to cover rays

## Phase 2: Foundational

- [X] T003 [P] Write failing tests for the ray fill orders (start ray 0–7, both directions, rays shown for 0 to 8) in `test/rayPlaces.test.ts`, and that the puzzle definition accepts a ray fill order as `placement` in `test/model.test.ts`
- [X] T004 Implement ray fill orders per `data-model.md` `LayerBlueprint.placement` in `src/rayPlaces.ts`, and accept them in `src/model.ts` (depends on T003)
- [X] T005 [P] Write failing tests that "stroke figure" means a `places` layer on a stroke layout, not any layer on it, in `test/strokeFigures.test.ts`
- [X] T006 Add that predicate to `src/strokeFigures.ts` and use it in `src/generator/blueprint.ts`, `src/generator/room.ts` and `src/generator/pins.ts`; `src/generator/scene.ts` keeps its stroke-layout tests, since drawing and figure facts of rays are those of strokes; existing tests stay green (depends on T005)

**Checkpoint**: nothing drawn differently yet.

## Phase 3: User Story 1 - Rays grow and shrink around the center (P1, MVP)

**Goal**: a number of rays in a fill order, alone or beside another layer.

**Independent Test**: the progression commands of `quickstart.md`, solved by eye, one option fits.

- [X] T007 [P] [US1] Write failing tests that `count` on `rays` has the values 0 to 8 and keeps 1–9 and 1–4 on the grids, in `test/generator.test.ts`
- [X] T008 [US1] Add the layout `rays` to the carrier `count` per `data-model.md` `count.values` and `LayerBlueprint.layout` in `src/generator/carriers.ts` (depends on T007)
- [X] T009 [P] [US1] Write failing scene tests (adjacent rays from one start ray, same in all fields and options; 0 shows the center dot alone; never dots; solid and medium) in `test/scene.test.ts`, and that the solution block reports a ray count layer as layout `rays` with shape `stroke`, not a drawn shape, in `test/solutionBlock.test.ts`
- [X] T010 [US1] Draw ray counts in `src/generator/scene.ts` and `src/generator/strokeElements.ts`, and draw their fill order in `src/generator/blueprint.ts` (depends on T004, T008, T009)
- [X] T011 [P] [US1] Write failing tests for the pins `@count:rays` and `--fill-order rays<n><direction>` and their rejections per `contracts/commands.md` in `test/generate.test.ts`
- [X] T012 [US1] Implement those pins in `src/generator/pins.ts` and the pin fields of `src/generator/blueprint.ts` (depends on T011)
- [X] T013 [US1] Write a failing test that a ray count puzzle alone passes all checks with 4 options and none of the set-operation limits, and that one with a hidden field passes too, in `test/generate.test.ts`, and make both pass in `src/generator/draft.ts` (depends on T010, T012)
- [X] T014 [P] [US1] Write failing tests that rays are never offered on a figure that carries another feature of a shape, and that a puzzle whose only figure is rays draws no shape, size, rotation or line style noise, in `test/generator.test.ts`
- [X] T015 [US1] Pick what a count layer counts uniformly from its shapes and rays in `src/generator/blueprint.ts`, and keep shape noise off ray figures (depends on T010, T014)
- [X] T016 [P] [US1] Write the unit test for `MIN_RAY_LENGTH` in `test/legibility.test.ts`
- [X] T017 [US1] Add `MIN_RAY_LENGTH` to `src/legibility.ts`, shorten rays to their region in `src/generator/strokeElements.ts`, and do not offer rays below it in `src/generator/room.ts` and `src/generator/blueprint.ts` (depends on T015, T016)
- [X] T018 [US1] Write a failing test that two layers with a ray count generate and verify, three layers and an inner figure reject a ray pin, in `test/generate.test.ts`, and make it pass (depends on T017)

**Checkpoint**: MVP. Ray counts generate alone and beside another layer.

## Phase 4: User Story 2 - The other count rules on rays (P2)

**Goal**: every rule a count of dots takes.

**Independent Test**: one puzzle per family passes all checks.

- [X] T019 [US2] Write failing tests with one pinned ray puzzle per family of `count` (constant, Latin, Distribute Three, the progressions, the arithmetic ones with offsets) in `test/generate.test.ts`
- [X] T020 [US2] Fix what those tests show, above all around the value 0, in `src/generator/values.ts` and `src/generator/draft.ts` (depends on T019)

**Checkpoint**: SC-001 holds.

## Phase 5: User Story 4 - Rays rotate around the center (P2)

**Goal**: a rule on the start ray, alone or with a number rule.

**Independent Test**: the ray rotation command of `quickstart.md`, solved by eye.

- [X] T021 [P] [US4] Write failing tests for the rule entries of `rayStart` (as `sectorStart`, no step of 4) in `test/ruleSpecs.test.ts`
- [X] T022 [US4] Add the carrier per `data-model.md` `rayStart.kind`, `rayStart.attribute`, `rayStart.families`, `rayStart.layout` and `rayStart.ruleEntries` in `src/generator/carriers.ts` and its entries in `src/rules/axes.ts` (depends on T021)
- [X] T023 [P] [US4] Write failing tests that rotation-only layers show one constant number of 1 to 7 rays, and that a figure with a `rayStart` rule never shows 0 or 8 in any field or option, in `test/generate.test.ts`
- [X] T024 [US4] Draw the constant count per `data-model.md` `LayerBlueprint.rays` in `src/generator/blueprint.ts`, narrow the count range in `src/generator/draft.ts`, and rotate the rays in `src/generator/scene.ts` (depends on T022, T023)
- [X] T025 [US4] Write a failing test that a number rule and a ray rotation share one figure (8 options) and that `rayStart` shares with nothing else, in `test/generate.test.ts`, and make it pass in `src/generator/blueprint.ts` and `src/generator/pins.ts` (depends on T024)

**Checkpoint**: ray rotation works alone and with a count.

## Phase 6: User Story 3 - Random rays as noise (P3)

**Goal**: rays at random places, only their number carries the rule.

**Independent Test**: no rule on which rays are shown fits; options differ in a rule value.

- [X] T026 [P] [US3] Write failing tests for the scatter orders of the 8 rays in `test/rayPlaces.test.ts`
- [X] T027 [US3] Add them to `src/rayPlaces.ts`, as many as `SCATTERS` of `src/countPlaces.ts` (depends on T026)
- [X] T028 [US3] Write failing tests that `countPlaces` noise scatters rays in fields and options, never beside a `rayStart` rule, that no constant, Latin, Distribute Three or progression fits which rays are shown in any row or column, and that two options never differ only in ray places, in `test/generate.test.ts`
- [X] T029 [US3] Implement the noise for rays in `src/generator/scene.ts` and `src/generator/blueprint.ts` (depends on T027, T028)

**Checkpoint**: all stories work.

## Phase 7: Polish

- [X] T030 [P] Write failing tests for the words and sentences of ray counts and ray rotation (no place numbers) in `test/explanation/`, and add them in `src/explanation/words.ts`, `src/explanation/layerName.ts` and `src/explanation/ruleSentences.ts`
- [X] T031 [P] Describe ray counts, ray rotation and `MIN_RAY_LENGTH` in `docs/rules.md`, `docs/drawing.md` and `docs/verification.md`, and add `rayStart` to the carriers of `explain` in `README.md`
- [X] T032 [P] Add ray cases (alone, beside a layer, rotating, both, random) to `scripts/previewCases.ts`, with their tests in `test/render/previewCases.test.ts`
- [X] T033 Update tests and golden files that depend on seeds, then run `pnpm build` and `pnpm gate`; in `apps/web` run `pnpm test` and `pnpm check` (SC-003, SC-004)
- [X] T034 Author checks on `pnpm preview` that the rays of every field and option can be counted and the rotation read, small rays included (SC-002)

## Dependencies

- Phases 1 and 2 first. US1 before all other stories.
- US2, US4 and US3 are independent of each other after US1.
- Phase 7 last.

## Parallel Examples

- US1: T007, T009, T011, T016 (different test files or separate tests) can be written first.
- US4: T021 and T023.
- Polish: T030, T031, T032.

## Implementation Strategy

MVP is phases 1–3: number of rays in a fill order. Then the other rules, ray rotation, noise; each ends at a checkpoint that can be tried with a pin.

## Phase 8: Convergence

- [X] T035 [P] Say in `tools/gauntlet/docs/verification.md` that the legibility check covers counted rays: their ends stand at least 12 px apart, so rays are at least `MIN_RAY_LENGTH` long, per T031 (partial)
- [X] T036 [P] Make the noise test in `tools/gauntlet/test/rayCounts.test.ts` check which rays are shown in rows and columns, not the noise values, per FR-004 / T028 (partial)
- [X] T037 [P] Add `allDifferent/matrix` to the count rules tested on rays in `tools/gauntlet/test/rayCounts.test.ts`, per SC-001 / FR-002 (partial)
- [X] T038 Count the shapes beside rays in `tools/gauntlet/src/generator/blueprint.ts` (`withRays`) as the puzzle may draw them: rotation noise on another figure leaves only the directional shapes, per FR-011 (partial) — not built: FR-011 reworded instead (author decision)
- [X] T039 [P] Use `isStrokeFigure` for the stroke overlay test in `pinnedArrangement` of `tools/gauntlet/src/generator/blueprint.ts`, per T006 (partial)
