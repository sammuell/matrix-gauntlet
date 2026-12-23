---
description: "Tasks for templated explanations"
---

# Tasks: Templated Explanations

**Input**: design documents in `specs/010-templated-explanations/`

**Tests**: required (constitution I, test-first). A test task is done when its tests fail for the expected reason;
the implementation task after it makes them pass. Commit after each implementation task or group, with the tests
green (`pnpm test` in the package touched).

**Paths**: from the repository root. `G` = `tools/gauntlet`, `W` = `apps/web`.

## Format: `[ID] [P?] [Story] Description`

`[P]`: different files and no unfinished prerequisite.

## Phase 1: Setup

- [X] T001 Check that the changes in `apps/web/svelte.config.js`, `apps/web/tsconfig.json` and `apps/web/test/svelteConfig.test.ts` that are not part of this feature are committed or set aside; if they are still there, ask the maintainer before going on
- [X] T002 [P] Update the glossary in `CLAUDE.md`: add "template" (a fixed sentence for one kind of fact, filled from the solution block); redefine "explanation" (feedback and logic after an answer, on the website made from the solution block by templates) and "daily set" (the 4 puzzles of one day, drawn automatically); remove "scheduled set" and "automatic set"

## Phase 2: Foundational (solution block, version 1)

**Purpose**: the facts every template needs. Blocks all user stories.

- [X] T003 Write failing tests in `G/test/solutionBlock.test.ts` against `contracts/solution-block.md`, using `generate()` over several seeds and arrangements: `data-model.md` fields `Solution block.version` (1), `arrangement`, `regions`, `division`, `layers[].figure`, `layers[].layout`, `layers[].sectors`, `hidden.visibleLines` as `{ scope, number }`, and no `layers[].description`
- [X] T004 Write a failing test in `G/test/scene.test.ts`: `drawSolvedScene` also returns one figure per layer (region, shape, size grade, dots; shape and size null when they differ between fields or options), and every seed keeps the scene it had (research 4)
- [X] T005 Return the figures from `drawSolvedScene` in `G/src/generator/scene.ts` without drawing a random number, and pass them through `Generated` in `G/src/generator/generate.ts`
- [X] T006 Change `G/src/generator/solution.ts` to `data-model.md` "Solution block (changed)": export `SOLUTION_BLOCK_VERSION`, add the new fields (figures from `Generated`), remove `describe`; update the callers `G/src/pool/poolRecord.ts` and `G/src/generateCommand.ts`
- [X] T007 Export `SOLUTION_BLOCK_VERSION` and the `SolutionBlock` types from `G/src/index.ts`
- [X] T008 [P] Update `.claude/skills/matrix-gauntlet/SKILL.md`: the explanation reads `rule` instead of `description`, and `visibleLines` entries are `{ scope, number }`
- [X] T009 Write a failing test in `W/test/maintain/importPool.test.ts`: a record whose `solution.version` is missing or not 1 is refused and nothing of the file is stored
- [X] T010 Refuse such records in `W/src/lib/server/maintain/importPool.ts`; update the valid record in the same test file
- [X] T011 Run `pnpm build` in `G` and commit the rebuilt `.claude/skills/matrix-gauntlet/gauntlet.mjs`

**Checkpoint**: export writes version 1 blocks; the skill and the import work with them.

## Phase 3: User Story 1 - Every daily puzzle explains itself (P1) 🎯 MVP

**Goal**: "Show explanation" on every daily feedback gives the templated text.

**Independent test**: answer the puzzles of a day without a scheduled set; each offers an explanation stating its rules.

Sentences follow `contracts/explanation-text.md`: whole sentences with `{placeholders}`, typed tables, no rule id,
feature name or value code in the text.

- [X] T012 [P] [US1] Write failing tests in `G/test/explanation/words.test.ts` and `G/test/explanation/fill.test.ts`: every carrier of `CARRIERS`, every shape and fill has a phrase; the eight directions for rotation and position values; filling a template fails on a placeholder without a value
- [X] T013 [US1] Implement `G/src/explanation/words.ts` and `G/src/explanation/fill.ts`
- [X] T014 [US1] Write failing tests in `G/test/explanation/layerName.test.ts` for each row of the table in research 4: single, bundle, separate (both region directions), nesting, overlay, overlay whose shapes a rule changes, a second layer of the same carrier; no two layers of a puzzle get the same name (FR-004)
- [X] T015 [US1] Implement `G/src/explanation/layerName.ts`
- [X] T016 [US1] Write failing tests in `G/test/explanation/ruleSentences.test.ts` for constant, latin, distributeThree, allDifferent, progression (including a free start and both directions), variableStep, stepByLine and sequence, by row, by column and over the matrix, with the values of the line with the "?" (FR-005)
- [X] T017 [US1] Implement these families in `G/src/explanation/ruleSentences.ts`, typed by `Family` (keys of `FAMILIES` in `G/src/rules/axes.ts`, plus `setOperation`)
- [X] T018 [US1] Add failing tests to `G/test/explanation/ruleSentences.test.ts` for linear, absoluteDifference, constantSum, sideSum and sideDifference (both orders, each division)
- [X] T019 [US1] Implement these families in `G/src/explanation/ruleSentences.ts`
- [X] T020 [US1] Add failing tests to `G/test/explanation/ruleSentences.test.ts` for setOperation (each operation of `SET_OPERATIONS`, with and without post-processing), inversion, symmetryStep, symbolSum and symbolDifference (with `swap`); places and symbols are not listed
- [X] T021 [US1] Implement these families in `G/src/explanation/ruleSentences.ts`, with tables typed by `SetOperationName` and `SymmetryName`; a missing family or operation must fail `pnpm typecheck` (FR-007)
- [X] T022 [US1] Write failing tests in `G/test/explanation/explanation.test.ts` for `explanationOf`: one "- " line per layer, a noise line per noise kind of `G/src/generator/pools.ts`, the hidden field line (left out when no line shows the rule), "Difficulty N" with one decimal for fractions, same block same text
- [X] T023 [US1] Implement `explanationOf` in `G/src/explanation/explanation.ts` and export it from `G/src/index.ts`; `G/src/main.ts` must not import it (research 1), checked by a test in `G/test/explanation/explanation.test.ts`
- [X] T024 [US1] Write `G/test/explanation/coverage.test.ts`: a fixed set of seeds on every level gives texts with no rule id, feature name, `undefined`, `{` or `}`; add the same check over 100 seeds per level to `G/test/gate.ts` (SC-002); fix what it finds
- [X] T025 [US1] Write failing tests in `W/test/logging.test.ts`, `W/test/daily/play.test.ts` and `W/test/pageData.test.ts`: every feedback has the explanation part, the text is made from the stored solution block, scheduled and automatic sets alike, nothing before the rating step is done, the view is logged once, page data holds neither text nor solution block; put a valid version 1 block in a shared fixture `W/test/solutionFixture.ts`
- [X] T026 [US1] Implement `W/src/lib/server/explanation.ts` (stored puzzle to text) and use it in `W/src/lib/server/logging.ts`; remove `explanationOf` from `W/src/lib/server/daily/play.ts` and `UNEXPLAINED_PARTS` from `W/src/lib/server/pageData.ts`
- [X] T027 [US1] In `W`, run `pnpm test`, `pnpm check` and `pnpm build`, then unfold an explanation in the browser preview at phone width

**Checkpoint**: MVP. Daily puzzles explain themselves; the old texts are no longer read.

## Phase 4: User Story 2 - Explanations in the run (P2)

**Goal**: run feedback offers the same explanation.

**Independent test**: play a run with a correct answer, a wrong answer and a timeout; each feedback offers it.

- [X] T028 [US2] Write failing tests in `W/test/store/storeContract.ts`: an explanation view without a daily set (`data-model.md` `Explanation view.dailySetId` null) is stored once per player and puzzle and counts for no set
- [X] T029 [US2] Make `dailySetId` nullable in `W/src/lib/server/store/schema.ts`, `store.ts`, `drizzleStore.ts` and `memoryStore.ts`
- [X] T030 [US2] Write failing tests in `W/test/logging.test.ts` and `W/test/run/runPage.test.ts`: the view is allowed after an answer or a timeout with the rating step done, also on the last puzzle of a finished run; refused for an open puzzle, an open rating step or a puzzle of another run; nothing is stored on refusal (`contracts/web-and-commands.md`)
- [X] T031 [US2] Add run view logging to `W/src/lib/server/logging.ts`, using `W/src/lib/server/explanation.ts`
- [X] T032 [US2] Add the `explain` action to `W/src/routes/run/+page.server.ts`, pass the result through `W/src/routes/run/+page.svelte`, and show `Explanation.svelte` in `W/src/lib/components/RunFeedback.svelte` below the options; make the action address in `W/src/lib/components/Explanation.svelte` work on both pages and update the comment in `RunFeedback.svelte`
- [X] T033 [US2] Check `W/src/routes/run/+page.svelte` in the browser preview: the three feedbacks, with and without scripts, and that no countdown runs while the explanation is open

## Phase 5: User Story 3 - Nothing to prepare (P2)

**Goal**: scheduling and the hand-written texts are gone.

**Independent test**: do nothing before a new day; its puzzles are served with explanations.

- [X] T034 [US3] Change the tests first: `W/test/maintain/command.test.ts` (`schedule` and `explanations` are unknown), `W/test/maintain/stats.test.ts` (no `set` column), `W/test/daily/todaysSet.test.ts` (the day's set or a drawn one), `W/test/store/storeContract.ts` (sets without kind, ready time or texts)
- [X] T035 [US3] Remove `W/src/lib/server/maintain/schedule.ts`, `loadExplanations.ts`, `explanationFile.ts`, their tests, and both commands from `command.ts` and `W/scripts/maintain.ts` with `DAILY_FOLDER`
- [X] T036 [US3] Simplify `W/src/lib/server/daily/todaysSet.ts` and `maintain/stats.ts`
- [X] T037 [US3] Apply `data-model.md` "Database" and "Store interface" to `W/src/lib/server/store/schema.ts`, `store.ts`, `drizzleStore.ts` and `memoryStore.ts`: `Daily set` has no kind, `readyAt` or explanation; remove `makeAutomatic`, `setExplanation`, `markReady`, `dailySetById`
- [X] T038 [US3] Delete `W/drizzle/*.sql` and `W/drizzle/meta/`, then run `pnpm exec drizzle-kit generate --name initial` in `W`; check that `W/test/store/drizzleStore.test.ts` passes against an empty database when `TEST_DATABASE_URL` is set (research 9)
- [X] T039 [P] [US3] Remove the `daily/` entries from `.gitignore`; delete local `daily/` folders only after asking the maintainer
- [X] T040 [P] [US3] Search `W/src`, `W/test` and `W/README.md` for "schedul", "automatic set" and "explanation file" and remove what is left

## Phase 6: User Story 4 - Reviewing the sentences (P3)

**Goal**: one sample page with every rule family and arrangement.

**Independent test**: open the page; each family and arrangement appears with a solved matrix and its text.

- [X] T041 [US4] Write a failing test in `G/test/explanation/sampleCases.test.ts`: the chosen samples hold every `Family` and every `Arrangement`
- [X] T042 [US4] Implement `G/scripts/explanationCases.ts` (pick seeds) and `G/scripts/previewExplanations.ts` (page with solved matrix and text, as `G/scripts/preview.ts` does), writing to a gitignored file
- [X] T043 [US4] Ask the maintainer to review the page (SC-004); apply the wording changes in `G/src/explanation/` with their tests. No big export before this is done

## Phase 7: Polish

- [X] T044 [P] Update `ROADMAP.md`: run and daily puzzles have templated explanations; no offline texts; paid tier no longer lists templated explanations
- [X] T045 [P] Update `W/README.md`: initial setup instead of migrations (deploy and restore steps, the `0001_rating_step` note), dropping the tables including `__drizzle_migrations`, the commands of `contracts/web-and-commands.md`
- [X] T046 Run `pnpm build` and `pnpm gate` in `G`, and `pnpm test`, `pnpm check`, `pnpm build` in `W`
- [X] T047 Ask the maintainer to drop the local tables, then run `quickstart.md` "End to end"

## Dependencies

```text
Phase 1 -> Phase 2 -> US1 -> US2
                          -> US3
                          -> US4
                                   all -> Polish
```

- US2 and US3 both change the store and its tests: do US2 first. T038 regenerates the initial setup once, after both
  schema changes; until then the Drizzle store test against a real database is expected to fail.
- US4 needs only US1.

## Parallel Opportunities

- T002 with T001; T008 with T009.
- US1: T012 with the solution-block commit done; the web tasks T025–T026 need only `explanationOf`'s signature.
- US3: T039 and T040.
- US4 (`G`) can run beside US2 and US3 (`W`).
- Polish: T044 and T045.

The sentence tasks T016–T021 share one file and run one after another.

## Implementation Strategy

1. MVP: phases 1 to 3. Daily puzzles get templated explanations; nothing else has to change for that.
2. Add the run (US2), then remove the old writing side (US3).
3. Review the sentences (US4) before the big export, then polish.

## Phase 8: Convergence

- [X] T048 CRITICAL: rename the arrangement entry's code from "layout" (a glossary term for the places a layer uses) to "arrangement": `tools/gauntlet/src/explanation/layoutSentence.ts` to `arrangementSentence.ts` with `layoutSentence`, `LAYOUT_TEMPLATES` and the test name in `tools/gauntlet/test/explanation/explanation.test.ts` per Constitution III (contradicts)
- [X] T049 Say in `tools/gauntlet/src/explanation/ruleSentences.ts` that a whole-matrix rule runs over the matrix, in the rule sentence and its values, test first per spec Edge Cases "a rule that holds only over the whole matrix" (partial)
- [X] T050 Reword the sentences on places for players and refer to the solved matrix where values are not listed, test first, in `tools/gauntlet/src/explanation/`: no "places" in user-facing text (name the shape, else "shape" or "position"; label "Triangles:" instead of "Triangles, places:"; set operations, inversion and symbol sentences included); a layer with places, symbols or first filled sector says the solved matrix shows them; add to the `CLAUDE.md` glossary that explanations do not say "place" per FR-005, spec Edge Cases and Constitution III (partial)
  - Name each set operation in bold, then say what it does: "In each **row**, field 3 is the **XOR** of fields 1 and 2: it has a triangle wherever exactly one of them has one."
  - AND: only where both have one. OR: wherever at least one has one. XOR: wherever exactly one has one. NOR: only where neither has one. NAND: everywhere except where both have one. XNOR: wherever they agree (both have one, or neither has).
  - difference: "it has field 1's triangles, minus those that field 2 also has"; the other direction swaps fields 1 and 2.
  - NOT: "field 3 is **NOT** field 1: it has a triangle wherever field 1 has none." implication (1 → 2): "field 3 is the **implication** from field 1 to field 2: it has a triangle everywhere except where field 1 has one and field 2 doesn't."
  - copy, empty, full get no operation name: "field 3 repeats field 1", "field 3 is empty", "field 3 has a triangle in every position".
  - A step after the operation stays a second sentence. Add NAND and implication to the `CLAUDE.md` glossary.
- [X] T051 Replace the English names of `difficulty.parts` in the solution block by identifiers, or record in `contracts/solution-block.md` that they count as identifiers; decide before the big export per FR-014 (partial)
- [X] T052 Name the line with the "?" by its place ("top row", "middle column") where the solution block allows it, or drop that rule from `contracts/explanation-text.md` "Words" per plan: explanation-text contract (partial)
- [X] T053 Make the diagonals in the hidden field entry recognizable to a player instead of "diagonal 2", test first per US1/AC4 (partial)
- [X] T054 Bring `spec.md` (FR-003, Assumptions), `data-model.md` (Explanation) and `quickstart.md` up to date with the requested arrangement entry, bold key words and "Difficulty: N"; a `/speckit-specify` or manual edit, not `/speckit-implement`'s code work per FR-003 (contradicts)
- [X] T055 Remove the test "knows every layout" and its duplicate import from `tools/gauntlet/test/explanation/ruleSentences.test.ts`, which checks nothing per Constitution II (unrequested)
