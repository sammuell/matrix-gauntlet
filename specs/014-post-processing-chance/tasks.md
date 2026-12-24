# Tasks: Post-Processing and Offset Draws, Erasure Rename

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/rule-names.md](./contracts/rule-names.md), [quickstart.md](./quickstart.md)

**Tests**: required (constitution I, test-first). No distribution tests; shares are measured once.

**Paths** are relative to the repository root. Run `pnpm` commands in `tools/gauntlet`; `pnpm test` passes before every commit.

## Phase 1: Setup

- [X] T001 Create branch `014-post-processing-chance` from `main`, keeping the uncommitted files
- [X] T002 In the glossary of `CLAUDE.md`, add entries for "erasure" (the set operation so far called "difference"; FR-010) and "offset" (FR-009), and replace "difference" among the set operations by "erasure"
- [X] T003 Run `pnpm test` in `tools/gauntlet`, then commit the doc fixes in `tools/gauntlet/docs/rules.md` and `tools/gauntlet/docs/options.md` together with `CLAUDE.md` and `specs/014-post-processing-chance/`
- [X] T004 Write a one-off script in the scratch folder (not in the repository) that draws 20,000 blueprints per level V to X with `drawBlueprint` from `tools/gauntlet/src/generator/blueprint.ts` and prints: share of puzzles with a set operation, share with a post-processed set operation, and share of offset 0 among `linear` and `absoluteDifference` layers whose values `drawLayerValues` can draw; save today's output as the baseline

## Phase 2: Foundational

None: the three stories share no prerequisite.

## Phase 3: User Story 1 - Fewer post-processed rules (P1) 🎯 MVP

**Goal**: post-processing is drawn with a chance of 25% (FR-001 to FR-005).

**Independent test**: with a fixed random source, each outcome of the chance gives the matching kind of rule.

- [X] T005 [US1] Write failing tests in `tools/gauntlet/test/variants.test.ts` with a fake `Random`: both kinds fit and `chance` true gives a post-processed rule, false a plain one; `chance` is asked with the post-processing value in `data-model.md` "Variants of one family and carrier"; with one kind only, `chance` is not asked; rules without `post` are drawn as by `pick`
- [X] T006 [US1] Create `tools/gauntlet/src/generator/variants.ts`: draws one candidate among those of one family and carrier, splitting by `post`; `POST_PROCESSED_CHANCE` is a named constant there (`data-model.md`, post-processing)
- [X] T007 [US1] Write a failing test in `tools/gauntlet/test/variants.test.ts` for the wiring: call `drawBlueprint` on level VIII over a range of seeds with a `Random` that answers `chance(POST_PROCESSED_CHANCE)` with false and delegates everything else to `randomFrom`; no layer of type `nor` or `xnor` is post-processed, and at least one such layer occurs
- [X] T008 [US1] Use it for the last pick of `drawLayer` in `tools/gauntlet/src/generator/blueprint.ts`
- [X] T009 [US1] Run `pnpm test`; where a test in `tools/gauntlet/test/` relied on a specific seed's draw, pick another seed or pin the rule, without weakening the assertion
- [X] T010 [US1] Run `pnpm build` and commit, including `.claude/skills/matrix-gauntlet/gauntlet.mjs`

## Phase 4: User Story 2 - Fewer offsets in arithmetic (P2)

**Goal**: offset 0 with a chance of 50%, and only the four two-field forms are drawn (FR-008, FR-014).

**Independent test**: with a fixed random source, each outcome gives offset 0 or another offset; no candidate has another form.

- [X] T011 [US2] Add failing tests to `tools/gauntlet/test/variants.test.ts`: both kinds fit and `chance` true gives offset 0, false another offset (`data-model.md`, offset); with one kind only, `chance` is not asked; `constantSum` is drawn as before
- [X] T012 [US2] Add a failing test to `tools/gauntlet/test/variants.test.ts`: every `linear` rule in `candidatesAt(9, …)` has one of the coefficient pairs in `data-model.md` "Arithmetic forms the generator draws", and `rulesFor` for a count still holds the other pairs
- [X] T013 [US2] Add the offset split and `ZERO_OFFSET_CHANCE` to `tools/gauntlet/src/generator/variants.ts`
- [X] T014 [US2] Filter the `linear` forms in `tools/gauntlet/src/generator/candidates.ts` (research.md 2); leave the catalog, the verifier and `--layer` as they are
- [X] T015 [US2] Run `pnpm test`, treating seed-dependent tests as in T009; run `pnpm build` and commit

## Phase 5: User Story 3 - "Erasure" instead of "difference" (P3)

**Goal**: the set operation is called erasure everywhere; arithmetic keeps "difference" (FR-010 to FR-013). A pure rename: existing tests are the safety net. Never replace by blanket search: `symbolDifference` and `sideDifference` keep `order=firstMinusSecond` and `order=secondMinusFirst` (research.md 3).

**Independent test**: `--layer` accepts the new names only, explanations say "erasure", golden pictures are unchanged.

- [X] T016 [US3] Change the two explanation sentences in the expectations of `tools/gauntlet/test/explanation/ruleSentences.test.ts` to those in `contracts/rule-names.md`, and see them fail
- [X] T017 [US3] Rename the two operations and the group `xorDifference` in `tools/gauntlet/src/rules/sets.ts`, `tools/gauntlet/src/rules/axes.ts` and `tools/gauntlet/src/explanation/setSentences.ts`, with the new sentences (`contracts/rule-names.md`)
- [X] T018 [US3] Rename the set operation strings in `tools/gauntlet/test/` (`difficulty.test.ts`, `rules.test.ts`, `ruleSpecs.test.ts`, `explanation/ruleSentences.test.ts`), in `test/fixtures/scenes/`, in `test/golden/puzzles/level-07.json` and `level-08.json`, and rename `test/fixtures/invalid/difference-count-shortcut.json` and `test/fixtures/valid/difference-without-count-shortcut.json` to `erasure-…`, updating references to them
- [X] T019 [US3] Run `node scripts/writeGolden.ts` in `tools/gauntlet`; check with `git diff --stat test/golden` that no SVG changed
- [X] T020 [US3] Check in `tools/gauntlet/src/generator/state.ts` and `src/checks/history.ts` that a state file holding an old name is read without failing (research.md 4); if it fails, add a failing test first, then fix
- [X] T021 [US3] Replace "difference" by "erasure" for the set operation in `tools/gauntlet/docs/rules.md`, `options.md`, `verification.md` and `question.md`
- [X] T022 [US3] Update the operation names and the weight table in `tools/gauntlet/README.md` (print it with `node scripts/printMatrix.ts`)
- [X] T023 [US3] Run `pnpm build` and commit

## Phase 6: Polish

- [ ] T024 In `tools/gauntlet/docs/rules.md`, say that sums and differences may have an offset, list the four forms, and describe both draws without naming a level (FR-007, FR-009)
- [ ] T025 Run `pnpm gate` in `tools/gauntlet` (SC-005)
- [ ] T026 Run the script of T004 again and compare with SC-001 to SC-004 and SC-006; report the numbers; a value outside the tolerance in `spec.md` is reported to the user, not edited into the criteria
- [ ] T027 Run the checks in `specs/014-post-processing-chance/quickstart.md` except "Website", then `pnpm build`, and commit

## Dependencies and order

- T001 → T002 → T003 → T004, then the stories.
- US2 builds on the module US1 creates (T006 before T013).
- US3 is independent, but comes last so it does not collide with the draw changes in the same tests.
- Polish needs all three stories.

## Parallel opportunities

- Little: the stories are small and share tests. No tasks are marked for parallel work.

## Implementation strategy

MVP is US1: the change first asked for, shippable on its own. Then US2, then US3, one commit each.

The website steps (empty the database, import, `maintain renew-pool`) are yours and are not tasks here.
