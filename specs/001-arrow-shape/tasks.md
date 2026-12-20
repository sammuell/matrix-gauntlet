---

description: "Task list for the arrow shapes"
---

# Tasks: Arrow Shapes

**Input**: Design documents from `specs/001-arrow-shape/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli.md, quickstart.md

**Tests**: Required. The constitution (principle I) makes test-first mandatory: every test task
comes before its implementation task and MUST fail first. Pure renames rely on the existing tests.
No distribution tests: list content is checked, random picks are trusted.

**Organization**: Tasks are grouped by user story. All paths are relative to the repository
root; code lives in `tools/gauntlet/`. Run `pnpm test` in `tools/gauntlet` before every commit;
each plan step is its own commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup

**Purpose**: Branch and baseline

- [X] T001 Create branch `001-arrow-shape` from `main` and confirm `pnpm test` passes in tools/gauntlet as baseline

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Names, the explicit directional list, drawing by name, the two outlines and their
legibility limits. Every story needs these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Step 1: rename (research R11)

- [X] T002 Rename `ORIENTED_SHAPES` → `DIRECTIONAL_SHAPES` and `OUTER_ORIENTED_SHAPES` → `OUTER_DIRECTIONAL_SHAPES` and reword the comment at line 516 ("directional ones") in tools/gauntlet/src/generator/scene.ts; pure rename, existing tests as safety net
- [X] T003 [P] Reword the `rotation` comment of `NoiseKind` to "directional shapes" in tools/gauntlet/src/generator/pools.ts
- [X] T004 [P] Replace "counts as a rotatable shape" with "is a directional shape" in tools/gauntlet/docs/drawing.md (number of corners bullet)

### Step 2: explicit directional list, nesting (R1, R2)

- [X] T005 Write failing tests in tools/gauntlet/test/generator.test.ts: `DIRECTIONAL_SHAPES` equals teardrop and triangle (arrow and dart join in T030); a puzzle pinned to a rotation layer never draws pentagon or heptagon as any figure; a nesting with rotation noise draws its outer figure from `OUTER_SHAPES` with rotation 0 in every field and option (data-model.md Lists.DIRECTIONAL_SHAPES, Lists.OUTER_SHAPES)
- [X] T006 Export `DIRECTIONAL_SHAPES` as an explicit list in tools/gauntlet/src/generator/pools.ts per data-model.md Lists.DIRECTIONAL_SHAPES; remove `distinctRotations` and its test once unused
- [X] T007 In tools/gauntlet/src/generator/scene.ts: base shapes of a rotating puzzle = `BASE_SHAPES` filtered by `DIRECTIONAL_SHAPES`; `outerShapesOf` returns `OUTER_SHAPES` always; remove `OUTER_DIRECTIONAL_SHAPES`; `applyNoise` skips rotation noise on the figure with region `outer`
- [X] T008 Check in tools/gauntlet/src/generator/blueprint.ts that a rotation layer never targets the outer figure (`OUTER_FIXED`); add a failing test in tools/gauntlet/test/generator.test.ts first if it can

### Step 4: draw by name (R3)

- [X] T009 Change `ShapeType` to the union of shape names (`CORNER_SHAPES` names) and switch `segmentsFor`, `geometry`, `outline` on the name in tools/gauntlet/src/render/shapes.ts; polygons take their corners from `CORNER_SHAPES`; pure refactor, existing outline tests stay green
- [X] T010 Replace `cornersOf` with a name check that still throws `Unknown shape …` in tools/gauntlet/src/render/field.ts; update tools/gauntlet/test/render/shapeCases.ts and tools/gauntlet/test/render/shapes.test.ts to names

### Step 5: outlines (R4)

- [X] T011 Write failing tests in tools/gauntlet/test/render/shapes.test.ts for `arrow` and `dart`: closed path; tip at (0, −r) at rotation 0; every sampled point within r of the center; 8 rotations of 45° give 8 different outlines; every line style and stroke width draws (data-model.md Arrow.outline, Dart.outline)
- [X] T012 Add `'arrow'` and `'dart'` to `ShapeType` and their segments with named proportion constants next to `TEARDROP_*` in tools/gauntlet/src/render/shapes.ts, per data-model.md Arrow.outline and Dart.outline (starting values in research.md R4)
- [X] T013 [P] Add arrow and dart cases in all 8 directions, every size grade, fill, line style and stroke width, next to triangle and teardrop, in tools/gauntlet/scripts/previewCases.ts; keep tools/gauntlet/test/render/previewCases.test.ts green

### Step 6: legibility (R5)

- [X] T014 Write failing tests in tools/gauntlet/test/legibility.test.ts, one per limit: `minimumRadius` of arrow ≥ `MIN_ARROW_RADIUS` and of dart ≥ `MIN_DART_RADIUS`; `maxSectorPieces` 0 for arrow and dart; `outerShapeAllowed` false for both (data-model.md Shapes.Sector fill, Shapes.Outer shape)
- [X] T015 Add `MIN_ARROW_RADIUS` (12) and `MIN_DART_RADIUS` (10) to `minimumRadius` and arrow, dart to `maxSectorPieces` (0) in tools/gauntlet/src/legibility.ts
- [X] T016 Write a failing test in tools/gauntlet/test/sectorDivision.test.ts: a divided figure whose type may change never draws arrow or dart (data-model.md Lists.sector shapes)
- [X] T017 Filter arrow and dart out of the shapes of a divided figure in tools/gauntlet/src/generator/blueprint.ts (`withSectorDivision`, via `maxSectorPieces`)
- [X] T018 Run `pnpm preview`, check arrow and dart in light and dark mode at the minimum radius; tune `MIN_ARROW_RADIUS`, `MIN_DART_RADIUS` and the proportion constants; record the reasons in tools/gauntlet/docs/drawing.md ("Dimensions")

**Checkpoint**: arrow and dart draw and are guarded; the generator does not draw them yet

---

## Phase 3: User Story 1 - Rotation puzzles with an arrow (Priority: P1) 🎯 MVP

**Goal**: a rotation rule can turn an arrow or a dart; a turning triangle costs 0.5 difficulty.

**Independent Test**: `generate --layer "progression(step=1)/row@rotation"` over a few seeds
gives a turning arrow or dart; exactly one option points the correct way; `verify` exits 0.

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T019 [P] [US1] Failing tests in tools/gauntlet/test/model.test.ts: a feature reads optional `shapes`; an unknown name is a read error at `features[i].shapes` (data-model.md Puzzle definition.shapes)
- [X] T020 [P] [US1] Failing tests in tools/gauntlet/test/difficulty.test.ts: part `triangle direction` is 0.5 once when any rotation feature lists `triangle`, 0 for teardrop, arrow, dart and without `shapes` (data-model.md Difficulty part.triangle direction)
- [X] T021 [P] [US1] Failing test in tools/gauntlet/test/generate.test.ts: a generated puzzle with a rotation layer writes `shapes` on that feature, matching the scene's turning figures
- [X] T022 [P] [US1] Failing test in tools/gauntlet/test/generator.test.ts: `DIRECTIONAL_SHAPES` is exactly teardrop, arrow, dart, triangle and ⊆ `BASE_SHAPES` (data-model.md Lists.DIRECTIONAL_SHAPES, Lists.BASE_SHAPES); by list content, no counting of draws

### Implementation for User Story 1

- [X] T023 [US1] Read and validate `shapes` in tools/gauntlet/src/model.ts per data-model.md Puzzle definition.shapes
- [X] T024 [US1] Add `TRIANGLE_DIRECTION_DIFFICULTY = 0.5` and the part `triangle direction` to `puzzleDifficulty` in tools/gauntlet/src/difficulty.ts per data-model.md Difficulty part.triangle direction
- [X] T025 [US1] Write `shapes` on rotation features (layer and noise) in tools/gauntlet/src/generator/draft.ts from the shapes the scene turns (tools/gauntlet/src/generator/scene.ts)
- [X] T026 [US1] Add the `triangle direction` row to the matrix output in tools/gauntlet/src/inspect/ and paste `node scripts/printMatrix.ts` into tools/gauntlet/README.md; keep tools/gauntlet/test/inspect.test.ts green
- [X] T027 [US1] Document `shapes` in "Puzzle format" and `arrow`, `dart` in the scene `type` list of tools/gauntlet/README.md per specs/001-arrow-shape/contracts/cli.md
- [X] T028 [US1] Add a fixture with a turning arrow in tools/gauntlet/test/fixtures/valid/rotation-arrow.json and one with rotation noise on arrows next to a mirroring place-set rule in tools/gauntlet/test/fixtures/invalid/rotation-noise-arrow-mirror.json (research.md R8)
- [X] T029 [US1] Add arrow and dart to `BASE_SHAPES` in tools/gauntlet/src/generator/pools.ts (data-model.md Lists.BASE_SHAPES)
- [X] T030 [US1] Add arrow and dart to `DIRECTIONAL_SHAPES` in tools/gauntlet/src/generator/pools.ts (data-model.md Lists.DIRECTIONAL_SHAPES); T022 turns green
- [X] T031 [US1] Add the direction wording line (rotation value 0 up, 1 up-right, … clockwise in 45°) for directional shapes to .claude/skills/matrix-gauntlet/SKILL.md (research.md R10)

**Checkpoint**: rotation puzzles turn arrows and darts; triangle rotations cost 0.5

---

## Phase 4: User Story 2 - Arrows as values of the type feature (Priority: P2)

**Goal**: type layers, type noise, base figures and overlaid looks can show arrow and dart, mixed
with every other base shape.

**Independent Test**: `generate --layer "distributeThree/row@type"` over a few seeds shows an
arrow and a dart among the types; `verify` exits 0; the preview shows them with fills and styles.

### Tests for User Story 2 ⚠️

- [X] T032 [P] [US2] Failing tests in tools/gauntlet/test/generator.test.ts: the type carrier's kind lists arrow and dart; type noise values include them; no pair of base shapes is excluded from a type layer because of them (FR-004a)
- [X] T033 [P] [US2] Failing test in tools/gauntlet/test/legibilityCheck.test.ts: a scene with an arrow or dart below its minimum radius fails the `legibility` check

### Implementation for User Story 2

- [X] T034 [US2] Make T032 and T033 pass in tools/gauntlet/src/generator/carriers.ts and tools/gauntlet/src/checks/legibility.ts (expected to pass from T015 and T029; fix any gap there)
- [X] T035 [US2] Add a type-layer preview case with arrow, dart, triangle and teardrop in tools/gauntlet/scripts/previewCases.ts and check it by eye (SC-002)
- [X] T036 [US2] Add a fixture with a type layer of arrow, dart and triangle in tools/gauntlet/test/fixtures/valid/type-arrow-dart.json

**Checkpoint**: arrow and dart appear as types; US1 still works

---

## Phase 5: User Story 3 - Rotation noise on arrows (Priority: P3)

**Goal**: arrows and darts point in random directions as noise; never next to a rotation or
mirroring rule.

**Independent Test**: generated puzzles with rotation noise draw arrows or darts with random
directions; `verify` exits 0; a mirroring rule beside them is rejected.

### Tests for User Story 3 ⚠️

- [X] T037 [P] [US3] Failing test in tools/gauntlet/test/generator.test.ts: with rotation noise per shape or per field, the base shapes are `DIRECTIONAL_SHAPES` and the noise feature writes `shapes`
- [X] T038 [P] [US3] Failing test in tools/gauntlet/test/checks-b.test.ts: rotation noise on arrows next to a turning or mirroring rule is an error (uses the T028 fixture)

### Implementation for User Story 3

- [X] T039 [US3] Make T037 and T038 pass in tools/gauntlet/src/generator/scene.ts and tools/gauntlet/src/checks/noise.ts (expected from T007, T025; fix any gap there)
- [X] T040 [US3] Add a rotation-noise preview case with arrows and darts in tools/gauntlet/scripts/previewCases.ts

**Checkpoint**: all three stories work independently

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T041 Rewrite golden puzzles with `node scripts/writeGolden.ts` in tools/gauntlet; review the diff: only seed draws, removed turning outer figures and `triangle direction` parts change (research.md R9)
- [X] T042 Run `pnpm gate` in tools/gauntlet; no level's share of passing seeds drops (SC-003)
- [X] T043 [P] Update rotation and noise wording for directional shapes in tools/gauntlet/docs/rules.md (Rotation and mirroring; Noise)
- [X] T044 [P] Remove the shapes line for arrow in ROADMAP.md, keep the cross as open
- [X] T045 Run `pnpm build` in tools/gauntlet to recompile .claude/skills/matrix-gauntlet/gauntlet.mjs
- [X] T046 Walk through specs/001-arrow-shape/quickstart.md end to end

## Phase 7: Black when small (FR-007a, amendment 2026-12-20)

- [X] T047 By-eye render of solid black arrow and dart at 6, 7, 8, 10, 12 px, 8 directions, thin and medium; lower limit 7 px for both (research.md R5 amendment)
- [X] T048 Red tests in tools/gauntlet/test/legibility.test.ts: black arrow and dart at 7 px; white and gray keep the fill limits; thick and dashed limits stay
- [X] T049 Red tests in tools/gauntlet/test/scene.test.ts: a small arrow or dart is drawn black, never below its minimum; a fill rule keeps its fills
- [X] T050 `minimumRadius()` reads the fill (`SMALL_SHAPE_FILL`) in tools/gauntlet/src/legibility.ts; `drawScene()` redraws figures that black alone makes legible, not under a fill or symbols rule, never overlaid, in tools/gauntlet/src/generator/scene.ts
- [X] T051 [P] Black limit row and "Black when small" in tools/gauntlet/docs/drawing.md; black cases in tools/gauntlet/scripts/previewShapes.ts
- [X] T052 Run `pnpm test`, `pnpm gate`, `pnpm build` in tools/gauntlet

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story. Inside: step 1 (T002–T004) →
  step 2 (T005–T008) → step 4 (T009–T010) → step 5 (T011–T013) → step 6 (T014–T018)
- **US1 (Phase 3)**: after Foundational; owns the pool changes (T029, T030), so US2 and US3
  build on it
- **US2 (Phase 4)**, **US3 (Phase 5)**: after US1; independent of each other
- **Polish (Phase 6)**: after all stories

### Within Each Story

- Tests first, failing; then implementation; commit per plan step with `pnpm test` green

### Parallel Opportunities

- T003, T004 beside T002 (different files)
- T013 beside T014–T017
- US1 tests T019–T022 together (different test files)
- US2 (T032–T036) and US3 (T037–T040) in parallel after US1
- T043, T044 in parallel in Polish

## Parallel Example: User Story 1

```text
Task: "T019 Failing tests for `shapes` in tools/gauntlet/test/model.test.ts"
Task: "T020 Failing tests for `triangle direction` in tools/gauntlet/test/difficulty.test.ts"
Task: "T021 Failing test for written `shapes` in tools/gauntlet/test/generate.test.ts"
Task: "T022 Failing test for DIRECTIONAL_SHAPES content in tools/gauntlet/test/generator.test.ts"
```

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 and 2: arrow and dart draw, are legible, the directional list is explicit
2. Phase 3: rotation turns them; triangle cost
3. **Stop and validate**: quickstart sections 1–4

### Incremental Delivery

1. Foundation → US1 (MVP) → US2 → US3 → Polish
2. Each story adds value without breaking the previous one; golden files are rewritten once,
   at the end

## Phase 8: Convergence

- [X] T053 Add verifier tests in tools/gauntlet/test/legibilityCheck.test.ts and a valid fixture tools/gauntlet/test/fixtures/valid/small-black-arrow.json: a black arrow and dart at 7–11 px pass the `legibility` check, the same white or gray ones fail per FR-007a (partial)
- [X] T054 Add a size-grade row to the directional shapes gallery in tools/gauntlet/scripts/previewShapes.ts: each directional shape at size grades 1–4 on whole field, 2×2 and 3×3 places, small arrow and dart in black per FR-011 / SC-002 (partial)
- [X] T055 Record the black minimum (`SMALL_SHAPE_FILL`, 7 px) next to `MIN_ARROW_RADIUS` and `MIN_DART_RADIUS` in specs/001-arrow-shape/data-model.md per plan: step 7a (partial)
- [X] T056 Add a black-when-small check to specs/001-arrow-shape/quickstart.md: generate a puzzle with an arrow below 12 px (e.g. VI/7) and confirm it is black and verifies per FR-007a (partial)
