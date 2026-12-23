# Tasks: Shapes Turn About Their Circumcircle

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [quickstart.md](./quickstart.md)

**Tests**: required, test-first (constitution I). Each test task fails before its implementation task.

Paths are relative to `tools/gauntlet/` unless they start with `specs/`, `.claude/` or `CLAUDE.md`.
Goldens are rewritten with `node scripts/writeGolden.ts`, only after the drawing change of the step is wanted.
Each step ends with `pnpm test` green and its own commit.

## Phase 1: Setup

- [ ] T001 Create branch `012-circumcircle-shapes` from the current branch, commit `specs/012-circumcircle-shapes/`, and run `pnpm test` as the baseline
- [ ] T002 Record the baseline of `pnpm gate` (failures per level) for the comparison in T026 (SC-004)

## Phase 2: User Story 1 - Turned shapes stay in place (P1) 🎯 MVP

**Goal**: every shape and spiral is drawn and turned about its circumcircle center.

**Independent test**: all shapes in all 8 rotations stay within one circle around `center`.

This phase comes first: both other stories build on it.

- [ ] T003 [US1] In `test/render/shapes.test.ts`, replace the test "is centered by its extent" by: every shape and every rotation step keeps all points within its radius of `center`, and plain polygons have all corners on that circle
- [ ] T004 [US1] In `test/render/sectors.test.ts`, require that pieces and dividing lines start at `shape.center`, set `OUTLINE_REACH` to 1, and drop `circumcenter`
- [ ] T005 [US1] In `src/render/shapes.ts`, remove `centeringShift`, the `shift` of the geometry cache and `circumcenter()`; outlines and spirals are built around the circumcircle center (research 1)
- [ ] T006 [US1] In `src/render/sectors.ts`, use `shape.center` and correct the comment of `PIECE_REACH`
- [ ] T007 [US1] Drop the circumcenter hashes in `test/render/shapeCases.ts`, rewrite the goldens, run `pnpm test`, commit
- [ ] T008 [US1] In `test/render/spiral.test.ts`, add: the gap between turns holds for an irregular triangle (tip 50°), and strokes 1 and 2 lie on the outline, for every polygon
- [ ] T009 [US1] In `src/render/shapes.ts`, build the spiral from the side lines of its polygon (data-model.md, "Spiral"), with corners from the same function as the outline; rewrite the goldens, commit

## Phase 3: User Story 2 - The direction of a triangle can be read (P1)

**Goal**: the triangle is isosceles with a 50° tip; its divisions into 3 and 6 meet corners and side middles.

**Independent test**: 8 rotation steps give 8 tellable pictures; sector lines of 3 and 6 pieces end on corners or side middles.

- [ ] T010 [US2] In `test/render/shapes.test.ts`, add: triangle corners lie at 0°, 130° and 230° (data-model.md, "Outline geometry"), and the triangle looks different in all 8 rotation steps
- [ ] T011 [US2] In `test/render/sectors.test.ts`, add the triangle boundaries for 3 and 6 pieces (data-model.md, "Sector boundaries"), equal angles for 2, 4, 5, 7 and 8, and that filled pieces and lines follow these boundaries in both directions and when turned
- [ ] T012 [US2] In `src/render/shapes.ts`, define the triangle by one named tip angle constant and derive its corners from it, for outline and spiral
- [ ] T013 [US2] In `src/render/sectors.ts`, give the boundary angles of a division from one function and draw pieces and lines from them (research 4)
- [ ] T014 [US2] Rewrite the goldens, run `pnpm test`, commit

## Phase 4: User Story 3 - The dart stands apart from the triangle (P2)

**Goal**: the dart's notch lies 0.3 r below the center.

**Independent test**: mixed darts and triangles at smallest size are named correctly.

- [ ] T015 [US3] In `test/render/shapes.test.ts`, add: the dart's corners are those of data-model.md, "Outline geometry"
- [ ] T016 [US3] In `src/render/shapes.ts`, set `DART_NOTCH` to 0.3; rewrite the goldens, run `pnpm test`, commit

## Phase 5: Polish & Cross-Cutting

- [ ] T017 In `scripts/previewShapes.ts`, add a case with darts and triangles mixed at minimum size in white, gray and black
- [ ] T018 [P] In `scripts/previewCases.ts`, add the triangle divided into 2–8 at radius 20 and triangle spirals in every line style with 7 strokes; correct notes that no longer hold
- [ ] T019 Run `pnpm preview` and check by eye with the user everything listed in `specs/012-circumcircle-shapes/quickstart.md` (SC-002, SC-003, FR-009)
- [ ] T020 Only for limits that fail T019: failing test in `test/legibility.test.ts`, then raise the limit in `src/legibility.ts`; correct the triangle width in the `MIN_RADIUS` comment in any case
- [ ] T021 [P] Correct the comments that say a triangle does not point one way, in `src/difficulty.ts` and `src/generator/pools.ts` (the surcharge stays 0.5)
- [ ] T022 [P] Update `docs/drawing.md` (placement, triangle, dart, sector boundaries, spiral construction) and `docs/rules.md` where they describe these
- [ ] T023 [P] Update `.claude/skills/matrix-gauntlet/references/drawing.md` and, if it describes these forms, `.claude/skills/matrix-gauntlet/SKILL.md`
- [ ] T024 [P] Update the glossary entry "directional shape" in `CLAUDE.md`
- [ ] T025 Run `pnpm build` to rebuild `.claude/skills/matrix-gauntlet/gauntlet.mjs`
- [ ] T026 Run `pnpm gate`, compare with T002 (SC-004), commit

After the merge, by hand: wipe the website stock, export, import and renew the pool (quickstart.md).

## Dependencies

T001, T002 → US1 (T003–T009) → US2 (T010–T014) → US3 (T015–T016) → T017–T020 → T021–T026.
US3 needs only US1. The stories share `src/render/shapes.ts`, so they run one after another.

## Parallel

T021–T024 touch different files and can run together; T018 can run beside T017.

## Implementation Strategy

MVP is US1: nothing wobbles anymore. US2 and US3 each add a visible change on top and can be judged on their own.
