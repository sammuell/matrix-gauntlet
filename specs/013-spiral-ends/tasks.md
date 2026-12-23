# Tasks: Spiral Ends

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md) (R1–R11), [data-model.md](data-model.md), [contracts/definition-and-pins.md](contracts/definition-and-pins.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution: test-first). In every phase, write the test tasks first and see them fail (red), then implement (green), then refactor.

**Paths**: relative to `tools/gauntlet/` unless they start with `apps/`, `.claude/`, `specs/` or are `CLAUDE.md`, `ROADMAP.md`.

**Running tests**: `pnpm test` in `tools/gauntlet`.

## Phase 1: Setup

- [X] T001 Add the glossary row **two-ended spiral** to the "Layers and features" table in `CLAUDE.md`, with the wording of data-model.md "Glossary"

## Phase 2: Foundational

**Purpose**: the names `end` and `outerStroke`, needed by both stories. No puzzle looks different after this phase. `DEFINITION_FORMAT` stays 1 (research.md R10).

- [X] T002 Add the types without behavior: data-model.md `LayerBlueprint.end`, set to `'inner'` for spiral layers and null otherwise in `layerOf` of `src/generator/blueprint.ts`; optional data-model.md `Element.outerStroke` with its comment and the widened comment of data-model.md `Element.strokes` in `src/scene.ts`

**Checkpoint**: `pnpm test` green, every seed draws the same picture as before.

## Phase 3: User Story 1 – Change at the outer end (P1) 🎯 MVP

**Goal**: A pinned outer-end spiral rule gives a verified, drawn and explained puzzle; spiral ends have the weights of FR-015.

**Independent test**: `generate --level 2 --seed 1 --layer "progression(across=1,down=1)/matrix@spiral:outer"`: every field and option shows the same inner end, exactly one option is correct, the explanation names the outer end.

### Drawing the piece

- [X] T003 [P] [US1] Write failing tests in `test/render/field.test.ts`: an element with `outerStroke: 3, strokes: 4` draws the points of strokes 3 to 6 of the full spiral, at the same coordinates as in the full one, for solid, wavy and dashed lines; without `outerStroke` the output is unchanged; `outerStroke < 1` or `outerStroke - 1 + strokes` above the maximum throws
- [X] T004 [P] [US1] Write a failing test in `test/legibilityCheck.test.ts`: `outerStroke - 1 + strokes` above `spiralMaxStrokes` is a legibility error
- [X] T005 [US1] Implement `Element.outerStroke` (data-model.md): `spiralOf` and `checkSpiral` in `src/render/shapes.ts` take the first stroke (keep functions at three parameters or fewer), `src/render/field.ts` passes it on
- [X] T006 [US1] Count the innermost stroke, not the number of strokes, in `spiralProblem` of `src/checks/legibility.ts`

### Pins, ranges and the scene

- [X] T007 [US1] Write failing tests in `test/generator.test.ts`: `parsePins` accepts `@spiral`, `@spiral:inner`, `@spiral:outer` (contract "Pins") and rejects `:outer` on another carrier; the blueprint layer has `end`; values of the changing end come from `1 .. maxStrokes` (data-model.md "Blueprint layer")
- [X] T008 [US1] Implement the pin option in `src/generator/pins.ts`: `PinnedLayer` in `src/generator/blueprint.ts` carries the end; update the `--layer` help in `src/generateCommand.ts`
- [X] T009 [US1] Write failing tests in `test/scene.test.ts` for a pinned outer-end puzzle: all pictures share the innermost stroke; some field or option shows stroke 1 (`outerStroke` absent); `strokes` of a field equals `N - value + 1`; an inner-end seed gives the same scene as before this task; in a nesting the inner figure fits the hole of the innermost stroke shown anywhere
- [X] T010 [US1] Implement the index shift of research.md R2 in `src/generator/scene.ts`: smallest outer value over all nine solved fields and all options; fixed outer end 1, fixed inner end `maxStrokes`; `mostStrokes` becomes the shifted innermost index used by `spiralTypeFor` and `innerBox` (`src/generator/fieldGeometry.ts`)

### Verifier

- [X] T011 [US1] Write failing tests in `test/model.test.ts` and `test/checks-a.test.ts`: `loadPuzzle` reads `"end": "outer"` and rejects other values; an outer-end puzzle has the view `spiral.strokes` = `N - outer + 1`; a counter-rule on that view that leads to a wrong option is a `uniqueSolution` error; a correct outer-end puzzle has no `shortcut` or `uniqueSolution` error from the view
- [X] T012 [US1] Add `Feature.end` (data-model.md "Puzzle feature") to `src/model.ts` and set it in `drawFeatures` of `src/generator/draft.ts`
- [X] T013 [US1] Add the one-feature count view (data-model.md "Stroke-count view", research.md R9: attribute `spiral`, no extra description length) to `src/derived.ts`

### Weights and explanation

- [X] T014 [P] [US1] Write failing tests in `test/ruleSpecs.test.ts` and `test/difficulty.test.ts`: spiral progression weighs 2 (±1), 3 (±1 free start), 3 (±2), 4 (±2 free start) per data-model.md "Rule contributions"; levels and rule types unchanged; progressions on other carriers unchanged
- [X] T015 [US1] Let a carrier replace the difficulty of an axis value, as data, in `src/rules/axes.ts` and `src/rules/index.ts` (research.md R8); update the file comment about overrides; rewrite `test/golden/ruleSets.json` with `node scripts/writeGolden.ts` if it changes, and check the diff holds only spiral weights; where the weights change what a fixed seed draws, fix the tests and `scripts/previewCases.ts` and regenerate the affected golden puzzles in the same task
- [X] T016 [P] [US1] Write failing tests in `test/solutionBlock.test.ts`, `test/explanation/ruleSentences.test.ts` and `test/explanation/layerName.test.ts`: layer facts carry `LayerFacts.end` (data-model.md); label "Inner end" or "Outer end"; a positive index step on the outer end reads "loses", a negative one "gains", the inner end the other way round, also for both directions and free start; solution line and missed option values of an outer end are stroke counts; a block without `end` reads as before
- [X] T017 [US1] Add data-model.md `LayerFacts.end` to the layer facts and convert outer-end values to counts in `src/generator/solution.ts`; `SOLUTION_BLOCK_VERSION` stays 1
- [X] T018 [US1] Add the end labels and the gains/loses templates in `src/explanation/words.ts`, `src/explanation/layerName.ts` and `src/explanation/ruleSentences.ts` (contract "Solution block")

### Preview and acceptance

- [X] T019 [US1] Add a section to `scripts/previewShapes.ts`, wired in `scripts/preview.ts`: outer-end spirals for every spiral shape, line style and region size, including two outer ends one turn apart
- [X] T020 [US1] **Maintainer**: run `pnpm preview` and 10 pinned seeds each of outer ±1, free start and ±2 (quickstart.md §2 and §3), also at phone width; record shapes, styles or sizes that fail in `specs/013-spiral-ends/research.md`. If any fail, exclude them test-first in `src/legibility.ts` before Phase 5

**Checkpoint**: outer-end spirals work by pin; no new variant is drawn without one.

## Phase 4: User Story 2 – Both ends change at once (P2)

**Goal**: Two pinned ends give a puzzle with two features on one spiral.

**Independent test**: the two-pin command of quickstart.md §2: the options combine correct and wrong values of each end, one option is correct, both ends are explained.

**Depends on**: Phase 3.

### Shared figure

- [X] T021 [US2] Write failing tests in a new `test/spiralEnds.test.ts`: which layer is the second end of a spiral; number of figures; figure slot of each layer in every arrangement (research.md R7)
- [X] T022 [US2] Implement these helpers in the new module `src/generator/spiralEnds.ts`
- [X] T023 [US2] Write failing tests in `test/generator.test.ts`: two `spiral` pins with different ends are accepted, the inner end first whatever the order; two with the same end fail with the message of the contract; two ends alone are arrangement `single`; with a second layer, `separate` with two figures; both ends take `1 .. maxStrokes`; the outer value never exceeds the inner value in a field, over many seeds; a pair of rules that cannot fit the shape is drawn again and the kind stays two ends; at most 3 features
- [X] T024 [US2] Let `checkPins` in `src/generator/pins.ts` accept two spiral pins with different ends
- [X] T025 [US2] In `src/generator/blueprint.ts` count figures, not layers (arrangement and count of pinned layers, `drawRemaining`, `spiralKeepsFullSize`), order the inner end first; in `src/generator/draft.ts` (`drawFeatures`) draw the values of both ends again together until they do not cross, with the named limit and the predicate in `src/generator/spiralEnds.ts`; let the trial draw of `withSpiralStrokes` use the same draw and redraw the pair (research.md R3, R4)
- [X] T026 [US2] Use the figure slot in `src/generator/room.ts` (`figureMates`, `regionOfLayer`, `smallestBoxOf`, `roomKey` including `end`) and `src/generator/scene.ts` (`pictureOf`, `haloed`, `regionsInBlack`, `layerBox`)

### Scene, verifier, difficulty

- [X] T027 [US2] Write failing tests in `test/scene.test.ts`: a pinned two-ended puzzle draws one spiral element per figure with `strokes = inner - outer + 1`, at least 1, the same stroke at the same place in all pictures, stroke 1 shown somewhere
- [X] T028 [US2] Combine the two end values into one figure in `applyValue` and `elementsOf` of `src/generator/scene.ts`, with the shift of T010 and no separate path for one end
- [X] T029 [US2] Write failing tests in `test/checks-a.test.ts` and `test/checks-b.test.ts`: view `spiral.strokes` = `inner - outer + 1` with both sources; `uniqueSolution` reports a rule on it only when it leads to a wrong option; a two-ended puzzle sliding with a constant count passes; `options` and `everyRuleNeeded` hold per end; no option crosses the ends; a puzzle file with crossing ends is an error
- [X] T030 [US2] Add the two-feature view to `src/derived.ts`, expose combined views in `src/checks/context.ts` and run them in `src/checks/uniqueSolution.ts`; keep crossing wrong values out of `pickWrong` in `src/generator/draft.ts`; report crossing ends in `src/checks/legibility.ts`
- [X] T031 [P] [US2] Write a failing test in `test/difficulty.test.ts`: two spiral ends count the heavier in full and the lighter at half (3, 4, 4.5, 6); a single end in full
- [X] T032 [US2] Implement the half weight in `src/difficulty.ts`

### Explanation, preview, acceptance

- [X] T033 [US2] Write failing tests in `test/explanation/explanation.test.ts` and `test/explanation/ruleSentences.test.ts`: both ends explained with direction and step; values sentence "The solved matrix shows the ends."; the arrangement sentence counts figures (no "three figures" for two ends and one other layer); two ends alone have no arrangement sentence
- [X] T034 [US2] Implement this in `src/explanation/arrangementSentence.ts` and `src/explanation/ruleSentences.ts`
- [X] T035 [US2] Add a two-ended section to `scripts/previewShapes.ts` and `scripts/preview.ts`: every spiral shape, line style and region size, shrinking, growing and sliding
- [X] T036 [US2] **Maintainer**: run `pnpm preview` and 10 pinned seeds each of the easier and the harder variant (quickstart.md §2 and §3), also at phone width; record and exclude failures as in T020

**Checkpoint**: both stories work by pin. **Phase 5 starts only after T020 and T036 are accepted (FR-011).**

## Phase 5: Enter the draw (FR-013, FR-014)

- [X] T037 Write failing tests in `test/spiralEnds.test.ts` with a fixed random: kinds `inner` and `outer` below level IV, also `both` from IV; every end's rule comes from all spiral rules of the level, so ±1 and ±2 are both reachable for a layer without the novelty; the novelty's group stays on one end; two ends never diagonal, and row with column or ±2 only on the harder variant's level (R5); the direction constraint of levels III and IV holds; where three layers exist, one that is neither an end nor the novelty is dropped (R6)
- [X] T038 Implement the end draw of research.md R4–R6 and R11 in `src/generator/spiralEnds.ts`, the level gates as data in `src/generator/levels.ts`
- [X] T039 Call it after the layers are drawn in `build` of `src/generator/blueprint.ts`; add a test in `test/generate.test.ts` that drawn puzzles of all three kinds verify and that a puzzle never has more than 3 features
- [X] T040 Add to `test/gate.ts` a case per new variant (outer ±1, outer free start, outer ±2, two ends easier, two ends harder): every gate seed of its level gives a verified puzzle with a readable explanation when pinned (SC-001)
- [X] T041 Run `pnpm gate`; no seed may end by the cutoff (SC-004). If two ends break the work budget, restrict their layouts (plan.md "Risks"), do not raise the budget
- [X] T042 Delete the golden puzzle definitions in `test/golden/puzzles/` whose seed now draws differently, run `node scripts/writeGolden.ts`, review the SVG diff; fix preview cases in `scripts/previewCases.ts` that `test/render/previewCases.test.ts` reports as no longer showing their change

## Phase 6: Polish

- [X] T043 [P] Update `docs/rules.md` ("Build-up and break-down": ends, variants) and `docs/drawing.md` ("Spiral": strokes are shifted so the outermost shown is stroke 1; size noise and size rules still excluded); name no level (`test/docs.test.ts`)
- [X] T044 [P] Count over a few thousand blueprints per level with a throwaway script in the scratchpad: spiral share not above today's, kinds roughly equal (quickstart.md §4); note the figures in `specs/013-spiral-ends/research.md`
- [X] T045 Remove code nothing uses anymore (old comments that strokes are counted from the outer end only) in `src/`
- [X] T046 Run `pnpm build` (rebuilds `.claude/skills/matrix-gauntlet/gauntlet.mjs`) and `pnpm test` in `apps/web`; walk through quickstart.md
- [X] T047 Remove the two "Spiral with two ends" rows from "Families the generator does not draw yet" in `ROADMAP.md`; the rotation item under "Spirals" stays

## Dependencies

- Setup → Foundational → US1 → US2 → Enter the draw → Polish.
- US2 needs US1's `outerStroke`, pins, shift and explanation labels.
- T020 and T036 are manual and block Phase 5.
- Within a phase, tasks run in ID order unless marked [P].

## Parallel opportunities

- US1: T003 and T004 (renderer and legibility tests), then T014 (weights) and T016 (explanation tests) beside the scene work, as they touch other files.
- US2: T031 beside T029.
- Polish: T043 and T044.

## Implementation strategy

**MVP**: Phases 1–3. Outer-end spirals are playable by pin and already judged by eye; stop there if a moving outer end cannot be read.

**Then**: Phase 4 (two ends by pin), then Phase 5, which is the only step that changes what players can get. Commit after each logical group when asked to, with `pnpm test` green, and with `pnpm build` before committing a changed `gauntlet.mjs`.

## Phase 7: Convergence

- [X] T048 CRITICAL Replace the corner counts written out in `outerEndScene` of `scripts/previewShapes.ts` with `cornersOf` of `src/render/shapes.ts` per Constitution II (contradicts)
- [X] T049 Add a failing-first test in `test/generate.test.ts` that drawn puzzles with a line style rule on the spiral, with and without a stroke width rule, verify and show one spiral shape in every field and option, and add such a case to `test/gate.ts` per FR-016 (partial)
- [X] T050 After T025 and T026, make a line style or stroke width rule work beside both ends of a two-ended spiral, at most 3 features: apply `lineStyleSpoilsCount` and `spiralStylesOfRule` to the shared figure and test it in `test/generator.test.ts` per FR-016 and spec: Assumptions on two-ended spirals (missing)
- [X] T051 Record in `specs/013-spiral-ends/research.md` the two decisions the plan does not hold: no spiral with fewer strokes than one turn (`spiralMaxStrokes`), and the limits of a line style rule on a spiral per FR-004, FR-016 (unrequested)
- [X] T052 Keep options A and B of `outerEndScene` in `scripts/previewShapes.ts` one turn apart, or leave the case out where the spiral has only one turn per T019 (partial)

## Phase 8: Convergence

- [X] T053 CRITICAL Remove the distribution test "keeps the three kinds about as frequent" from `test/generator.test.ts`, or replace it with a test that does not count random picks (for instance that the ends are drawn only for an accepted blueprint), and keep the counted shares in research.md per Constitution I and plan: research.md R4 (contradicts)
- [X] T054 CRITICAL Remove the impossible branch in `makeRoom` of `src/generator/spiralEnds.ts` (three drawn layers always leave one to drop) per Constitution II (contradicts)
- [X] T055 CRITICAL Give the strokes between two ends one function, used by `betweenView` in `src/derived.ts` and `tooFewStrokes` in `src/legibility.ts` per Constitution II (contradicts) — not done: the maintainer accepts the two copies (2026-12-23)
- [X] T056 CRITICAL Group the arguments of `complete` in `src/generator/blueprint.ts` to at most three per Constitution II (contradicts)

## Phase 9: Convergence

- [X] T057 CRITICAL Give the limit of 3 layers one home, used by `src/generator/blueprint.ts`, `src/generator/pins.ts` and `src/generator/spiralEnds.ts`, per Constitution II (contradicts)
- [X] T058 CRITICAL Keep the five pinned spiral variants in one module, used by `scripts/previewSpirals.ts` and `test/gate.ts`, per Constitution II (contradicts)

## Phase 10: Convergence

- [X] T059 Correct the note of the spiral case section in `tools/gauntlet/scripts/previewCases.ts`, which says the scene gives a spiral only its number of strokes, per Constitution II (contradicts)
- [X] T060 Move the comment on the spiral gap in `tools/gauntlet/src/legibility.ts` back from `SPIRAL_MIN_STROKES_BETWEEN_ENDS` to `SPIRAL_GAP`, per Constitution II (contradicts)
- [X] T061 Move the `shapes.ts` import in `tools/gauntlet/scripts/previewShapes.ts` up to the other imports, so the comment on `SHAPES` sits on it again, per Constitution II (contradicts)

## Phase 11: Convergence

- [X] T062 Remove spirals with two ends from the parts reported as unsupported under "Limits" in `tools/gauntlet/README.md` per FR-008 (contradicts)
- [X] T063 Document the `end` field of a spiral feature, its stroke indices and two-ended spirals under "Puzzle format" in `tools/gauntlet/README.md`, which describes a spiral with one end only, per contracts: definition and pins (partial)
