# Tasks: Visible Fillings

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[quickstart.md](quickstart.md)

**Tests**: required (constitution, test-first). Each test task must fail before its implementation task starts.

**Paths**: under `tools/gauntlet/` unless they start with `.claude/`, `specs/` or `CLAUDE.md`. Each phase ends with
`pnpm test` passing and its own commit, if the user asked for commits.

## Phase 1: Setup

None: no new project, dependency or tooling.

## Phase 2: Foundational (blocks US2 and US3)

- [X] T001 Move `clashesWithRotation` with its comment from `src/generator/blueprint.ts` into a new module `src/generator/clashes.ts` and import it there again (pure move; `pnpm test` is the safety net)

## Phase 3: User Story 1 - Filled halves show (P1) 🎯 MVP

**Goal**: a divided shape shows exactly its number of filled pieces.

**Independent test**: every number of pieces and of filled pieces gives a picture of its own.

- [X] T002 [US1] Add a failing test to `test/render/sectors.test.ts`: for 2 to 8 pieces, every start and both fill directions, the polygon of each piece contains the point at the middle of its angle, 1.15 radii from the circumcenter (the reach of a rotated triangle); adapt the existing tests that read a piece as three points (`cornersOf`) to the four points of `data-model.md` ("Piece of a divided shape")
- [X] T003 [US1] In `src/render/sectors.ts`, give every piece the middle point (center, start, middle, end), and say at `PIECE_REACH` why the outer edge stays outside the outline
- [X] T004 [US1] Rewrite the golden drawings with `node scripts/writeGolden.ts` and check with `git diff --stat test/golden` that only drawings of divided shapes changed
- [X] T005 [US1] Run `pnpm preview` and check by eye that divided shapes with 2 to 8 pieces, plain, wavy and zigzag, show their filled pieces up to the outline; if halves or thirds lack a case, add it in `scripts/previewCases.ts`

## Phase 4: User Story 2 - A spiral never has a filling (P1)

**Goal**: no spiral carries a fill, filled sectors or a start piece.

**Independent test**: no generated figure drawn as a spiral has a filling.

- [X] T006 [US2] Add failing tests in `test/clashes.test.ts` for `hidesFilling(a, b)`: true in both orders for `spiral` with `fill`, `sectors` and `sectorStart`; false for `spiral` with `strokeWidth`, `count` and `position` (`data-model.md`, "Carriers that never share a figure")
- [X] T007 [US2] Add `hidesFilling` for the spiral pairs to `src/generator/clashes.ts`, and use it in `fitsArrangement` of `src/generator/blueprint.ts` for the bundle, next to `clashesWithRotation`

## Phase 5: User Story 3 - A fill rule always shows (P1)

**Goal**: no fill rule sits on a shape with filled sectors.

**Independent test**: no generated shape has both a fill rule and filled sectors.

- [X] T008 [US3] Add failing tests in `test/clashes.test.ts`: `hidesFilling` is true in both orders for `fill` with `sectors` and `sectorStart`, and false for `fill` with `strokeWidth` and `size`
- [X] T009 [US3] Add the `fill` pairs to `hidesFilling` in `src/generator/clashes.ts` (`data-model.md`, "Carriers that never share a figure"), with the pairs as a table rather than a chain of conditions

## Phase 6: Polish

- [X] T010 Extend `test/explanation/sampleCases.test.ts` with a failing test: the sample cases include a shape divided into halves and a spiral beside a filled figure
- [X] T011 In `scripts/explanationCases.ts`, replace or add cases until that test and the coverage of families and arrangements pass; Level IV, seed 4 now draws another puzzle
- [X] T012 [P] Document the pairs that never share a figure in `docs/drawing.md` ("Sector fill" and "Spiral") and at "Feature bundle" in `docs/rules.md`, and the four points of a piece where the drawing is described
- [X] T013 [P] Add "filling" (the fill of a shape, its filled sectors and its start piece) to the glossary in `CLAUDE.md`
- [X] T014 Run `pnpm build` (rebuilds `.claude/skills/matrix-gauntlet/gauntlet.mjs`), then `pnpm gate`: every level gives a puzzle for all of its gate seeds
- [X] T015 With a temporary script that is not committed, check 200 seeds per level: no spiral with a filling, and no bundle with a pair of `data-model.md` (SC-001)
- [ ] T016 Maintainer: run `pnpm preview:explanations` and confirm on `explanations.html` at phone width that filled halves can be read (`quickstart.md`, step 5)
- [ ] T017 Maintainer: export again and load a fresh database (`quickstart.md`, step 6)

## Dependencies

- US1 is independent of the others: renderer only.
- T001 → US2 → US3 (US3 extends the predicate of US2).
- Polish follows all three stories; T014 follows T001–T013, and T015–T017 follow T014.

## Parallel Opportunities

- US1 (T002–T005) can run beside US2 and US3.
- T012 and T013 touch different files.

## Implementation Strategy

US1 first: it repairs every puzzle with halves on its own. US2 and US3 are small and follow. One `pnpm build` and one
export at the end cover all three.
