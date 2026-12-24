# Tasks: Stroke Figures

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/definition-and-commands.md), [quickstart.md](./quickstart.md)

**Tests**: required. The constitution is test-first: write each test task first and see it fail before the implementation tasks below it.

**Paths**: `src/`, `test/` and `scripts/` are under `tools/gauntlet/`; all other paths start at the repository root. Run `pnpm test` in `tools/gauntlet` before every commit; each phase ends in a commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel with the other [P] tasks next to it (different files)
- **[US1]–[US3]**: the user story in spec.md

## Phase 1: Setup

- [X] T001 Run `pnpm install` and `pnpm build` in `tools/gauntlet` and note the test count and duration as the baseline for SC-005

## Phase 2: Foundational (lines exist and can be drawn)

**Goal**: the three stroke layouts load, verify and render. Blocks every story.

### Tests

- [X] T002 [P] Test in `test/strokeLayouts.test.ts`: place counts, `data-model.md` `Stroke layout.segments` (order as in its table), symmetries derived from segments (`diagonalBox`: rotate180 and the two mirrors only), no two segments of a layout overlapping along a stretch, `segments` null on every other layout, and `data-model.md` `Stroke layout.points`, `Stroke layout.spread` and `Stroke layout.regions`
- [X] T003 [P] Test in `test/model.test.ts`: a `placeset` feature loads on each stroke layout, a `symbols` feature on one is rejected
- [X] T004 [P] Test in `test/render/field.test.ts`: an element of type `stroke` with `data-model.md` `Scene element.ends` renders as one black line between its ends
- [X] T005 [P] Test in `test/legibility.test.ts`: one test per new limit (stroke width, smallest distance between stroke ends and parallel strokes, box size per layout)
- [X] T006 [P] Test in `test/scene.test.ts`: a place set on a stroke layout gives one `stroke` element per set place at the same `ends` in every field and option; rays also show the center dot, also when the value is empty (FR-002, FR-003, FR-004)

### Implementation

- [X] T007 Add `rays`, `squareBlock`, `diagonalBox`, `STROKE_LAYOUT_NAMES` and `Layout.segments` to `src/layouts.ts` (`data-model.md` `Stroke layout.segments`, `data-model.md` `Stroke layout.points`, `data-model.md` `Stroke layout.regions`, `data-model.md` `Stroke layout.spread`), deriving symmetries from a place's one point or two ends; keep the stroke layouts out of `PLACE_LAYOUT_NAMES`; fix whatever iterates `LAYOUT_NAMES` and now fails
- [X] T008 Reject `symbols` on a stroke layout in `src/model.ts`; `DEFINITION_FORMAT` stays as it is (contracts, "Puzzle definition")
- [X] T009 Add the stroke limits to `src/legibility.ts` and the stroke case to `isLegibleSize`
- [X] T010 Add `data-model.md` `Scene element.ends` to `Element` in `src/scene.ts` and draw `stroke` elements in `src/render/field.ts`
- [X] T011 Produce the stroke elements and the rays center dot in `src/generator/scene.ts`, in fields, options and solved fields
- [X] T012 Add a stroke page to `scripts/preview.ts` showing every stroke of each layout alone and all together, at field and option size
- [X] T013 (author) Check the stroke page of `scripts/preview.ts` by eye: every stroke readable as shown or absent (FR-005); adjust the limits from T009 until it passes

**Checkpoint**: the drawing is accepted. Nothing is generated yet.

## Phase 3: User Story 1 - Set operations on rays (P1) 🎯 MVP

**Goal**: a playable ray puzzle with OR, AND, XOR or erasure.

**Independent test**: `generate` pinned to rays solves by eye with exactly one correct option.

### Tests

- [X] T014 [P] [US1] Test in `test/generator.test.ts`: on a stroke layout the candidates are exactly OR, AND, XOR and both erasures, by row and column, without post-processing; no other carrier or family uses a stroke layout (FR-006, research §2)
- [X] T015 [P] [US1] Test in `test/generate.test.ts`: a set operation drawn on a stroke layout gives one layer, solid lines and no noise, also on a level that otherwise draws two layers; and it is never a second layer beside another one; a set operation that is not the level's novelty never gets a stroke layout (research §3); it offers the options of `data-model.md` "Options of a set operation on strokes", which pass `options`, `distractors`, `noCenter` and `noMajority`, while every other one-layer puzzle still has 4 (FR-010)
- [X] T016 [US1] Test in `test/generate.test.ts`: the `--layer "setOperation(op=xor)/row@places:rays"` pin works; each rejection of the contract's "Pins" section that concerns one layer names the pin
- [X] T017 [P] [US1] Test in `test/explanation/ruleSentences.test.ts`: the sentence of each operation on rays says "line"/"lines", never "place" or a place number; the label is "Lines" (FR-014)
- [X] T018 [US1] Test in `test/generate.test.ts`: 20 seeds per operator on rays all give a puzzle, none ended by work budget or cutoff (SC-002, SC-004)

### Implementation

- [X] T019 [US1] Create `src/strokeFigures.ts` with the predicate for a stroke layout and the allowed set operations; use it in `src/generator/carriers.ts` and `src/generator/candidates.ts` so `places` offers the `data-model.md` `Feature.rules` of a set operation on strokes
- [X] T020 [US1] In `src/generator/blueprint.ts` draw a stroke layout only for a set operation that is the level's novelty (or pinned), as the single layer (one small, named branch, since the layer logic is to be refactored), with solid lines, no noise, and no stroke layer in `separate`, `overlay`, `bundle` or `nesting`; draw its 8 options in `src/generator/draft.ts`, expect 8 in `src/checks/options.ts` and accept the combinations in `src/checks/distractors.ts` (research §6)
- [X] T021 [US1] Check the stroke pins in `src/generator/pins.ts`
- [X] T022 [US1] Add the words for `stroke` to `src/explanation/words.ts` and make sure `src/explanation/layerName.ts` and `src/explanation/setSentences.ts` use them; tell the skill in `.claude/skills/matrix-gauntlet/SKILL.md` to say "lines" without place numbers (FR-014, FR-015), keeping `test/skill.test.ts` green
- [X] T023 [US1] Run T018 with a hidden field pinned; if a search is refused as too large (research §2), add a place-wise form for constant on place sets in `src/rules/sets.ts` or `src/rules/basic.ts`, with its test in `test/solve.test.ts`
- [X] T024 [US1] Add ray puzzles to `scripts/preview.ts` (each operator, rows and columns)
- [X] T025 [US1] (author) Solve 10 ray puzzles by eye on the page from `scripts/preview.ts` (SC-003)

**Checkpoint**: ray puzzles appear in normal runs and can be shipped alone.

## Phase 4: User Story 2 - Square block and diagonal box (P2)

**Goal**: the same operations on the two box layouts.

**Independent test**: puzzles pinned to each box layout solve by eye.

### Tests

- [X] T026 [P] [US2] Test in `test/generate.test.ts`: 20 seeds per operator on `squareBlock` and `diagonalBox` all give a puzzle within the work budget, no two options or fields drawing the same strokes (SC-002, SC-004)
- [X] T027 [P] [US2] Test in `test/generator.test.ts`: every layout that offers an operation offers it as the same number of candidates, so the uniform pick gives each the same chance (FR-013)
- [X] T028 [P] [US2] Add the first two example puzzles as fixtures in `test/fixtures/valid/`, each with 8 options that keep the solutions at F and B (SC-001); matrices and solutions are in [examples.md](./examples.md); the other 7 options follow `data-model.md` "Options of a set operation on strokes"

### Implementation

- [X] T029 [US2] Fix whatever T026–T028 show, in `src/strokeFigures.ts`, `src/layouts.ts` or `src/legibility.ts`
- [X] T030 [US2] Add box puzzles to `scripts/preview.ts`
- [X] T031 [US2] (author) Solve 10 puzzles per box layout by eye on the page from `scripts/preview.ts` (SC-003); decide whether fields of the square block are readable enough

**Checkpoint**: all set operations work on all three layouts.

## Phase 5: User Story 3 - Two overlaid layers (P3)

**Goal**: the three combinations, verified on what the player sees, drawn, explained.

**Independent test**: pinned overlays on each layout pass `verify`, and their two small matrices add up to every field.

### Verifier first

- [X] T032 [P] [US3] Test in `test/strokeFigures.test.ts`: the `data-model.md` `Figure catalog.sizes` per layout: empty, single strokes, pairs that touch, cross or mirror each other, three connected strokes; on rays only mirror-symmetric figures (FR-008, research §5)
- [X] T033 [P] [US3] Test in `test/strokeFigures.test.ts`: the overlay predicate holds for the three combinations of `data-model.md` `Stroke overlay.rules` and for nothing else (two Latin squares of one orientation and two constant layers of one direction included)
- [X] T034 [P] [US3] Test in `test/strokeReadings.test.ts`: a matrix with one reading passes; a matrix with two readings that give different `data-model.md` `Reading.solutionUnion` fails; two readings with the same union pass (FR-011)
- [X] T035 [P] [US3] Test in `test/checks-b.test.ts`: for a stroke overlay the alternative rules run on the `data-model.md` `Views.union` view and fail a fixture where a rule on the union leads to another option; `shortcut` also fails a fixture where any toolkit rule on the union alone leads to the solution, also one harder than the layers' own rules (two constant layers), and reports nothing on single layers, nor do per-layer alternatives; another value of the matrix is a typical distractor (FR-009, research §4, §6)

- [X] T036 [US3] Add the figure catalog (`data-model.md` `Figure catalog.sizes`), the overlay predicate (`data-model.md` `Stroke overlay.rules`) and the draw of a layer's figures (size uniform from 0 to 3, then a figure, three different) to `src/strokeFigures.ts`
- [X] T037 [US3] Add the union view (`data-model.md` `Views.union`) and its count views to `src/derived.ts`
- [X] T038 [US3] Create `src/checks/strokeReadings.ts` (`data-model.md` `Reading.solutionUnion`), charging its assignments to the work meter, and register it in `src/checks/index.ts` and `src/checks/types.ts`
- [X] T039 [US3] Apply the overlay rules of research §4 and §6 in `src/checks/uniqueSolution.ts`, `src/checks/shortcut.ts` and `src/checks/distractors.ts`
- [X] T040 [US3] Measure with `scripts/strokeRejections.ts` (throwaway, not committed) how many random draws (T036) pass the readings check and the shortcut check on the union, per combination and layout; if fewer than 1 in 10 pass anywhere, report to the author and get a decision before going on

### Generator

- [X] T041 [P] [US3] Test in `test/generate.test.ts`: the structure is offered only on the level named in T044 and drawn only when it is the novelty (or pinned), never for another novelty of that level or on a higher level; no hidden field, no noise, solid lines; three different catalog figures per layer; same-kind layers in different directions; 8 options with pairwise different unions and the solution once (FR-007, FR-010)
- [X] T042 [P] [US3] Test in `test/difficulty.test.ts`: a stroke overlay has the `data-model.md` `Difficulty.strokeOverlay` part, and its total is above that of the hardest puzzle of other kinds in the gate; 0 for every other puzzle (FR-016)
- [X] T043 [US3] Test in `test/generate.test.ts`: the two-layer pins of the contract work, each two-layer rejection names the pin, and 20 seeds per combination and layout all give a puzzle within the work budget (SC-002, SC-004)

- [X] T044 [US3] Add the structure and the `data-model.md` `Arrangement.strokeOverlay` to `src/generator/structures.ts`, offered on level 9 only (the author's choice; the number lives in the code from here on); its arrangement is drawn only as the novelty or when pinned, so keep it out of the unlocked arrangements that `pickArrangement` in `src/generator/blueprint.ts` picks from
- [X] T045 [US3] Create `src/generator/strokeOverlay.ts`: layout, combination and directions picked uniformly; each layer's figures from the draw of T036; wrong figures from the layer's other two and catalog figures one stroke away
- [X] T046 [US3] Call it from `src/generator/blueprint.ts` and `src/generator/draft.ts`, and check the two-layer pins in `src/generator/pins.ts`
- [X] T047 [US3] Draw each stroke of the union once in `src/generator/scene.ts`
- [X] T048 [P] [US3] Add the difficulty part (`data-model.md` `Difficulty.strokeOverlay`) to `src/difficulty.ts`

### Explanation, skill and website

- [X] T049 [P] [US3] Test in `test/solutionBlock.test.ts` and `test/explanation/explanation.test.ts`: overlay layers carry `data-model.md` `LayerFacts.matrix`; the explanation says each field is the sum of both layers, names no figure or place number, and blocks without the field read as before
- [X] T050 [P] [US3] Test in `test/render/layerMatrices.test.ts` and `test/output.test.ts`: one small matrix per layer with its figures and solution; nothing for other blocks; `gauntlet.mjs layers` as in the contract
- [X] T051 [P] [US3] Test in `apps/web/test/logging.test.ts`: unfolding the explanation returns the layer matrices with the text, and no page data before that holds them (FR-014)

- [X] T052 [US3] Store the layer values (`data-model.md` `LayerFacts.matrix`) in `src/generator/solution.ts`
- [X] T053 [US3] Write the overlay sentences in `src/explanation/arrangementSentence.ts`, `src/explanation/explanation.ts` and `src/explanation/words.ts`, without value lists
- [X] T054 [US3] Create `src/render/layerMatrices.ts`, export `layerMatricesOf` from `src/index.ts`, and add the `layers` command to `src/gauntlet.ts`
- [X] T055 [US3] Tell the skill in `.claude/skills/matrix-gauntlet/SKILL.md` to list no values of the layers of a stroke overlay (FR-014) and, after the answer only and before generating the next puzzle, to show the output of `layers`; keep `test/skill.test.ts` green
- [X] T056 [US3] Return the matrices with the explanation in `apps/web/src/lib/server/logging.ts` and `apps/web/src/lib/server/explanation.ts`, pass them through `+page.server.ts` and `+page.svelte` in `apps/web/src/routes/daily/` and `apps/web/src/routes/run/`, and through `Feedback.svelte` and `RunFeedback.svelte` to `Explanation.svelte` in `apps/web/src/lib/components/`, which shows them
- [X] T057 [US3] Add overlay puzzles and their layer matrices to `scripts/preview.ts`
- [X] T058 [US3] (author) Solve 10 overlays per layout by eye on the page from `scripts/preview.ts`; decide whether overlays on rays stay (spec, Edge Cases)

**Checkpoint**: all three stories work.

## Phase 6: Polish

- [X] T059 [P] Describe the layouts and limits in `tools/gauntlet/docs/drawing.md`, the rules and the overlay in `tools/gauntlet/docs/rules.md` (tables that a test keeps in step are regenerated)
- [X] T060 [P] Describe the options in `tools/gauntlet/docs/options.md` and the readings check in `tools/gauntlet/docs/verification.md`
- [X] T061 Run `pnpm build` and `pnpm gate` in `tools/gauntlet`, rewrite golden files only for wanted changes, and run the web app's tests
- [X] T062 Run every section of [quickstart.md](./quickstart.md)

## Dependencies

```text
Setup → Foundational → US1 → US2
                        US1 → US3 (verifier → generator → explanation)
US2, US3 → Polish
```

- US2 builds on US1's candidates and single-layer draw.
- US3 needs US1's `strokeFigures.ts` and drawing, not US2; its tests on box layouts use the Foundational layouts.
- T040 is a gate: the overlay generator is not built on a combination that cannot pass.

## Parallel opportunities

- Foundational tests T002–T006
- US1 tests T014, T015 and T017 (T016 and T018 share `test/generate.test.ts` with T015: write them in one go)
- US2 tests T026–T028
- US3: T032–T035; T041 and T042; T049–T051
- T059 and T060

## Implementation strategy

1. Phases 1 to 3 give the MVP: ray puzzles with set operations.
2. Phase 4 adds two layouts at little cost.
3. Phase 5 is the larger part and carries the risk; T040 shows early whether it works.

Stop at any checkpoint: what is there is complete and shippable.

## Phase 7: Convergence

- [X] T063 CRITICAL: remove the frequency test "gives each novelty of a level its share of the seeds" from `test/generate.test.ts`; the test that a redrawn blueprint keeps the seed's novelty stays per Constitution I (contradicts)
- [X] T064 CRITICAL: bring `strokeValues` (`src/generator/strokeOptions.ts`), `strokeElements` (`src/generator/strokeElements.ts`), `secondFigures` and `addSums` (`src/checks/strokeReadings.ts`), `derivedView` and `viewWithKind` (`src/derived.ts`) down to at most three arguments by grouping related values per Constitution II (contradicts)
- [X] T065 CRITICAL: replace the boolean `DrawRequest.anyNovelty` (`src/generator/blueprint.ts`, `src/generator/generate.ts`) with something that is no flag argument per Constitution II (contradicts)
- [X] T066 CRITICAL: `strokesTellApart` in `src/legibility.ts` is used only by `test/legibility.test.ts`: let production code use it or move it into the test, keeping one unit test for `MIN_STROKE_SPACING` per Constitution II (contradicts)
- [X] T067 Rewrite FR-006 and the clarification "Do set operation puzzles limit how many strokes a field shows?" in `spec.md` to the author's later limits (6 strokes, square block 7, at most 2 empty fields) per FR-006 (contradicts)
- [ ] T068 Make a set operation on strokes with a pinned hidden field generate reliably (AND on `squareBlock`: 1 of 8 seeds, up to 7.9 s), or get the author's decision to reject that pin and record it in `spec.md` and the contract per SC-004 (partial)
- [X] T069 Record in `spec.md` and `plan.md` the author's decision that the novelty is drawn once per seed on every level, with its two fallbacks (`src/generator/blueprint.ts`, `src/generator/generate.ts`) per SC-005 (unrequested)
- [X] T070 Add `rays`, `squareBlock` and `diagonalBox` to the glossary entry "layout" in `CLAUDE.md` per Constitution III (partial)
- [X] T071 Add the `strokes` difficulty part, the changed `strokeOverlay` weights and the stroke limits of a set operation to `data-model.md` per plan: data model (partial)
