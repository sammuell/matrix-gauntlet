---
description: "Tasks for the gauntlet run (slice 3 of the website MVP)"
---

# Tasks: Gauntlet Run

**Input**: Design documents in `specs/009-gauntlet-run/`: [spec.md](./spec.md), [plan.md](./plan.md),
[research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/),
[quickstart.md](./quickstart.md)

**Tests**: required (`CLAUDE.md`, constitution I). Each test task is written first and fails before the task that
makes it pass; a test task and its implementation go into the same commit. Pure moves rely on the existing tests.
`pnpm --filter matrix-gauntlet-web test` passes before every commit.

**Paths**: relative to `apps/web/` unless they start with `specs/`, `CLAUDE.md`, `ROADMAP.md` or `pool/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: touches other files than its neighbors and needs none of their results
- **[Story]**: the user story of `spec.md` the task belongs to

## Phase 1: Setup

- [X] T001 Add to the glossary in `CLAUDE.md` (table "Website"): start page, run attempt, time limit, timeout, active pool, pool renewal (the site "renews" the pool; "rotation" keeps its puzzle meaning)

---

## Phase 2: Foundational (blocks all stories)

### Shared code, moved without changing behavior (research 9)

- [X] T002 [P] Move `ShownOption`, `MarkedOption`, `shownOption`, `markedOption`, `romanOf` and the two matrix alt texts from `src/lib/server/pageData.ts` to new `src/lib/server/pageParts.ts`; `pageData.ts` and the components import them from there
- [X] T003 [P] Move the marks and `formatDuration` from `src/lib/server/daily/shareText.ts` to new `src/lib/server/shareMarks.ts` (a function from `boolean[]` to the row of squares); adjust imports and `test/daily/shareText.test.ts`
- [X] T004 [P] Move the share button and its clipboard fallback from `src/lib/components/Result.svelte` to new `src/lib/components/ShareButton.svelte` (prop: the text) and use it in `Result.svelte`
- [X] T005 [P] Give `src/lib/components/RatingStep.svelte` and `MarkedOptions.svelte` props that do not name `DailyPage`: the rating step takes `{ puzzleId, heading, scale, purpose }`, where `heading` is the line above the question; update `src/routes/+page.svelte`

### Daily puzzles move to `/daily` (research 1, contracts/pages-and-actions.md)

- [X] T006 Move `src/routes/+page.svelte` and `+page.server.ts` to `src/routes/daily/`; redirects go to `/daily?puzzle=n`; "Next puzzle" (`Feedback.svelte`) and "Back to the puzzles" link to `/daily`
- [X] T007 Add `src/routes/+page.svelte` as a placeholder start page with two links, `/daily` and `/run`; in `src/hooks.server.ts` replace `PLAYED_PATH` by the set of played paths `/`, `/daily`, `/run`

### Store and migration (data-model.md)

- [X] T008 Extend `test/store/storeContract.ts` with the run rules of a new `RunStore`: `startRun` (none while one is in progress), `latestRun`, `serveInRun` (one attempt per position and per puzzle in a run; a second call for a taken position returns it), `runAttempts` ordered by position, `answer` and `finishRatingStep` on run attempts, `timeOut` (only while unanswered), `touchRun`, `endRun` (frees the player for a new run), `seenPuzzles` (latest served time per puzzle over daily and run attempts), `dailyPuzzleIdsFrom(day)`, `insertRenewal` (refused for a taken month and ordinal), `activePool` (puzzles of the latest renewal with level and novelty), `renewalCountOf(month)`, `everActivePuzzleIds`, `runsStartedBetween`; change the rating case: a later rating replaces the first (research 8)
- [X] T009 [P] Update `test/store/schema.test.ts` with the tables `runs`, `pool_renewals`, `pool_puzzles`, and add them to `TABLES` in `test/store/drizzleStore.test.ts`
- [X] T010 Add `src/lib/server/store/runStore.ts` (interface `RunStore`, types `Run`, `RunOutcome`, `RunAttempt`, `PoolPuzzle`, `Renewal`; attempts gain `timedOut`) and let `Store` in `store.ts` extend it; fields as in data-model.md `runs.active_player_id`, `runs.outcome`, `attempts.run_position`, `pool_renewals.ordinal`
- [X] T011 Implement `RunStore` and the rating replacement in `src/lib/server/store/memoryStore.ts` until T008 passes for memory; `attemptsOfSet` and the daily methods return only daily attempts
- [X] T012 Add to `src/lib/server/store/schema.ts` the tables and keys of data-model.md (`runs.*`, `pool_renewals.month`/`ordinal` unique together, `pool_puzzles` primary key, `attempts.run_id` reference, `attempts.run_position`, unique `(run_id, puzzle_id)` and `(run_id, run_position)`) and generate `drizzle/0002_*.sql` with `npx drizzle-kit generate`; read the SQL before committing
- [X] T013 Implement `RunStore` and the rating upsert in `src/lib/server/store/drizzleStore.ts` (split the run methods into `drizzleRunStore.ts` if the file passes ~250 lines); with a local database run `TEST_DATABASE_URL=… pnpm test`

### Run rules

- [X] T014 [P] Write `test/run/runRules.test.ts`: lives and level from a list of attempts (data-model.md "Derived from a run's attempts"), missed puzzle, outcome after an answer (`won` on level X correct, `failed` on the third miss), total solve time
- [X] T015 Implement `src/lib/server/run/runRules.ts` with the constants of data-model.md "Rules in code" (`LIVES`, `TIME_LIMITS_SECONDS`, `ANSWER_ALLOWANCE_SECONDS`, `RUN_EXPIRY_HOURS`, `POOL_SIZE`) and those pure functions

**Checkpoint**: daily puzzles work at `/daily`; the store keeps runs; all tests pass.

---

## Phase 3: User Story 1 - Play a run from level I to its end (P1) 🎯 MVP

**Goal**: an untimed run from level I to won or failed, drawn from the whole stock.

**Independent Test**: play one run with all answers correct and one with 3 wrong answers on `/run`.

- [X] T016 [P] [US1] Write `test/run/drawRunPuzzle.test.ts` for research 6 steps 1 (puzzles of the run), 2 and 4: after a miss only another novelty (`kind` and `name`), the same novelty when nothing else is left; random index injected
- [X] T017 [US1] Implement `src/lib/server/run/drawRunPuzzle.ts`, a pure function over `{ candidates, inRun, missedNovelty }` and a `RandomIndex`
- [X] T018 [US1] Write `test/run/runPlay.test.ts` with `MemoryStore`: `start` serves puzzle 1 of level I; a second `start` changes nothing; `answer` counts once and only for the open puzzle; correct goes up a level, wrong keeps it; `next` only after the rating step and only once; won and failed end the run; loading serves nothing; no run starts when a level has no puzzle
- [X] T019 [US1] Implement `src/lib/server/run/runPlay.ts` (`currentRun`, `startRun`, `answerRun`, `nextPuzzle`; refusals as in `daily/play.ts`); candidates for now are all puzzles of the level (T040 switches to the active pool)
- [X] T020 [US1] In `src/lib/server/logging.ts` let closing the rating step work on one answered attempt, so daily and run share it (test in `test/logging.test.ts` first): `rate` and `skipRating` keep their daily behavior
- [X] T021 [US1] Write `test/run/runPage.test.ts` for the states start, puzzle, rating, feedback, result, unavailable and blocked of contracts/pages-and-actions.md: page data before the answer holds nothing private, the rating state nothing about the answer and no lives; headlines; lives with text alternative; no explanation part; "Next puzzle" or "See result"
- [X] T022 [US1] Implement `src/lib/server/run/runPage.ts` (view order: open rating step, then the requested feedback, then puzzle, last feedback, or result of an ended run)
- [X] T023 [P] [US1] Add `src/lib/components/Lives.svelte` (♥ and ♡ with "n of 3 lives left")
- [X] T024 [US1] Add `src/lib/components/RunPuzzle.svelte` (number, level, `Lives`, hatching, `Matrix`, `Options`), `RunFeedback.svelte` (headline, solved matrix, `MarkedOptions`, lives, a form button to `?/next` in `StickyBar`, or a link "See result") and `RunResult.svelte` (outcome sentence, "New run")
- [X] T025 [US1] Add `src/routes/run/+page.server.ts` and `+page.svelte` with the actions `start`, `answer`, `rate`, `skip`, `next` and their redirects (contracts/pages-and-actions.md)
- [X] T026 [US1] Check by eye at 360 px on the dev server (quickstart 1, 3, 6); `pnpm --filter matrix-gauntlet-web check`

**Checkpoint**: a full run is playable.

---

## Phase 4: User Story 2 - A time limit per puzzle (P1)

**Goal**: countdown, timeouts, expiry and ending a run early.

**Independent Test**: quickstart 2, 4, 5, 7 and 8.

- [X] T027 [US2] Extend `test/run/runRules.test.ts` and `runRules.ts`: deadline of an attempt, `isLate` (limit plus allowance), `hasTimedOut` (limit), `isExpired` (24 h after `last_action_at`)
- [X] T028 [US2] Extend `test/run/runPlay.test.ts`: every load and action settles first (research 3); late answer becomes a timeout; `timeOutRun` accepted from the limit, refused before; timeout costs a life and opens the rating step; third life lost by timeout fails the run; after 24 h idle the run is expired, also when a last life would be lost; `answer`, `rate`, `skip`, `next` move `last_action_at`; `endRun` closes an open puzzle as a timeout and ends as `expired`
- [X] T029 [US2] Implement `settle`, `timeOutRun` and `endRun` in `src/lib/server/run/runPlay.ts`; a timeout is written as in data-model.md "Changed: attempts"
- [X] T030 [P] [US2] Write `test/countdown.test.ts` and `src/lib/countdown.ts`: remaining milliseconds from the start value and the elapsed monotonic time, never below 0, as `m:ss`
- [X] T031 [US2] Extend `test/run/runPage.test.ts` and `runPage.ts`: remaining milliseconds on the puzzle state, "Time is up. The solution is X.", only the solution marked after a timeout, start state for an expired run
- [X] T032 [US2] Add `src/lib/components/Countdown.svelte` (`role="timer"`; counts with `performance.now()`; at zero disables Submit and posts `?/timeout` once, research 4) to `RunPuzzle.svelte`; without scripts it shows the time left at load
- [X] T033 [P] [US2] Add `src/lib/components/EndRun.svelte` (`<details>` "End run" with the button "Yes, end run") to the puzzle, rating and in-progress feedback states
- [X] T034 [US2] Add the actions `timeout` and `end` to `src/routes/run/+page.server.ts`; check quickstart 2, 4, 5, 7, 8 by eye

**Checkpoint**: the run is timed; reload and reopening gain nothing (SC-006).

---

## Phase 5: User Story 3 - Choose between daily puzzles and run (P2)

**Goal**: the start page shows both and the player's state in each.

**Independent Test**: quickstart 1, then with a daily set and a run in progress and finished.

- [X] T035 [US3] Write `test/startPage.test.ts`: daily "new", "n/4 done", today's result, yesterday's unfinished set, without creating a set; run "new" or level and lives; expired and finished runs show as new
- [X] T036 [US3] Implement `src/lib/server/startPage.ts` (read-only for the daily set; it settles the run)
- [X] T037 [US3] Replace the placeholder `src/routes/+page.svelte` with two cards and add `+page.server.ts`; lines as in contracts/pages-and-actions.md "Texts"; link to `/` from `Result.svelte` and `RunResult.svelte`

**Checkpoint**: the site's address leads to both ways to play.

---

## Phase 6: User Story 4 - A pool that stays fresh and does not repeat (P2)

**Goal**: active pool of 30 per level, monthly renewal, unseen puzzles first, no daily spoilers.

**Independent Test**: renew, play several runs, renew in a new month (`CLOCK_OVERRIDE`).

- [X] T038 [US4] Write `test/run/activePool.test.ts`: 30 per level or all of a smaller level, never-active first; automatic renewal once per Swiss month, not while a level has no puzzle; a concurrent renewal is read, not repeated; manual renewal takes the next ordinal and then no automatic one follows that month
- [X] T039 [US4] Implement `src/lib/server/run/activePool.ts` (research 7)
- [X] T040 [US4] Extend `test/run/drawRunPuzzle.test.ts` and `runPlay.test.ts`: drop puzzles of today's and later daily sets (FR-025), prefer never served, else the one served longest ago; novelty comes before unseen; the draw creates today's set first (research 6); only active puzzles are drawn
- [X] T041 [US4] Implement those steps in `drawRunPuzzle.ts` and switch `runPlay.ts` to the active pool; "unavailable" when the pool cannot be filled
- [X] T042 [US4] Write `test/maintain/renewPool.test.ts` and extend `test/maintain/command.test.ts`, then implement `renew-pool` in `src/lib/server/maintain/renewPool.ts`, `command.ts` and `scripts/maintain.ts` (contracts/maintainer-commands.md)

**Checkpoint**: repeat rules hold (SC-004).

---

## Phase 7: User Story 5 - Result, sharing and a new run (P3)

**Goal**: the full result and its share text.

**Independent Test**: finish a won and a failed run and share both.

- [X] T043 [P] [US5] Write `test/run/runShareText.test.ts` and `src/lib/server/run/runShareText.ts` (contracts/pages-and-actions.md "Share text"; date = day the run ended in Swiss time; marks from `shareMarks.ts`)
- [X] T044 [US5] Extend `test/run/runPage.test.ts` and `runPage.ts`: outcome sentence ("1 life"), level reached in Roman numerals, lives left, total solve time, marks, share text
- [X] T045 [US5] Complete `src/lib/components/RunResult.svelte` with time, marks, `ShareButton` and the copyable text

---

## Phase 8: User Story 6 - Logged and stated (P3)

**Goal**: counts of runs, privacy page up to date.

**Independent Test**: play a won, a failed and an ended run; `maintain stats`; read `/privacy`.

- [X] T046 [US6] Extend `test/maintain/stats.test.ts` and `src/lib/server/maintain/stats.ts` with the columns `runs`, `runners`, `won`, `failed`, `expired` (contracts/maintainer-commands.md; idle runs without outcome count as expired)
- [X] T047 [P] [US6] Extend `test/privacy.test.ts` and `src/lib/server/privacyText.ts`: a run's start, end and outcome, the run puzzles, answers and timeouts; the cookie text covers the run's progress

---

## Phase 9: Polish

- [X] T048 [P] Update `apps/web/README.md` (pages, `renew-pool`, export and import of every level I–X before the run works)
- [X] T049 [P] Mark slice 3 in `ROADMAP.md` as built, with what stays open (deploy, legibility on a phone, export of VIII–X on the hosting)
- [X] T050 Export levels VIII–X to `pool/export-levels-8-10.jsonl` with the committed `gauntlet.mjs` and import it locally (quickstart "Prerequisites"); note the run time and any level that stopped short
- [X] T051 Run all of [quickstart.md](./quickstart.md), check every run state at 360 px and 430 px, then `pnpm test` in `tools/gauntlet`, `pnpm --filter matrix-gauntlet-web test` and `check`, and `npm run build` at the root

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1.
- US2 needs US1. US3 needs US1 (its run card) and reads expiry from US2. US4 needs US1. US5 needs US1; its total time is
  right for timeouts once US2 is in. US6 needs US1 and US2 (ended and expired runs).
- US3, US4, US5 and US6 do not need each other, except that US3 and US5 both edit `RunResult.svelte`.
- T050 and T051 need every story.

## Parallel Opportunities

- Phase 2: T002–T005; T014 beside the store tasks.
- US1: T016 beside T023. US2: T030 and T033. US5: T043. US6: T047. Polish: T048, T049.
- US4 (`activePool.ts`, `drawRunPuzzle.ts`, maintain) and US5 (result, share text) can be built side by side.

## Implementation Strategy

1. **First demo**: Phases 1–3, an untimed run over the whole stock.
2. **Playable as specified**: add US2.
3. **Launchable**: US3 to US6, then polish. The public launch follows slice 3 complete, so nothing ships in between.

---

## Phase 10: Convergence

- [X] T052 CRITICAL Give the shared server logic one home each: the rating scale (`lib/server/pageData.ts`, `run/runPage.ts`), the check that a number is an option of a puzzle (`daily/play.ts`, `run/runPlay.ts`), reading `?puzzle=n` (`routes/daily/+page.server.ts`, `routes/run/+page.server.ts`) and the milliseconds per second (`daily/play.ts`, `run/runRules.ts`, `lib/countdown.ts`) per Constitution II (contradicts)
- [X] T053 CRITICAL Share the list of marks between `lib/components/Result.svelte` and `RunResult.svelte`, and the colors of correct and wrong between `Feedback.svelte`, `RunFeedback.svelte` and both results per Constitution II (contradicts)
- [X] T054 Make the rating step look the same whether or not the answer ended the run: always offer "End run" there (drop `canEnd`), and let `end` on an already decided run close the open rating step so the page moves on; test first in `test/run/runPage.test.ts` and `runPlay.test.ts` per contracts/pages-and-actions.md `/run` rating state and US1/AC2 (contradicts)
- [X] T055 Correct the statements that every page works without scripts (`contracts/pages-and-actions.md`, `plan.md`) to name the exception of Submit (`specs/007-answer-flow/research.md` 2), or build a fallback if the maintainer wants one per plan: constraints (contradicts)
- [X] T056 Let `startRun` serve puzzle 1 into a run in progress that has no puzzle, so a failed first serving does not block the player for 24 hours; test first in `test/run/runPlay.test.ts` per US1/AC1 (partial)
- [X] T057 Record in `contracts/pages-and-actions.md` (`/`) that a run whose last answer is unrated shows the state before that answer, also when the answer ended the run per contracts/pages-and-actions.md `/` (contradicts)

---

## Phase 11: Feedback from the manual test

- [X] T059 Show the run result as one row per level instead of one line per puzzle: "Level V" with one mark per try in order (✓ correct, ✗ wrong, "time up" for a timeout), each with a text alternative; share text unchanged (FR-020). Test first in `test/run/runPage.test.ts`, then `lib/server/run/runPage.ts` and `lib/components/RunResult.svelte`; record the rows in `contracts/pages-and-actions.md` (`/run` result). Do together with T053
- [X] T060 Take the share text's address from the request (`url.origin`) and drop `SITE_ORIGIN`: `lib/server/config.ts`, `routes/daily/+page.server.ts`, `routes/run/+page.server.ts`, `.env.example`, `README.md`; test first in `test/config.test.ts`. `ORIGIN` stays for the built server on localhost or behind a proxy

---

## Phase 12: Convergence

- [X] T061 CRITICAL Give one home to what the server still writes twice: the solution letter and marked options of a feedback (`lib/server/pageData.ts`, `run/runPage.ts`), the run's one-line description (`startPage.ts`, `routes/run/+page.svelte`), the test for an open rating step (`run/runPage.ts`, `run/runPlay.ts`, `startPage.ts`) and the lives as shown (`run/runPage.ts`, `startPage.ts`) per Constitution II (contradicts)
- [X] T062 CRITICAL Share the block that disables a form while it is sent between `lib/components/Options.svelte`, `RatingStep.svelte` and `RunFeedback.svelte` per Constitution II (contradicts)

---

## Phase 13: Rating scale above the buttons

- [X] T063 In `apps/web/src/lib/components/RatingStep.svelte` (daily puzzles and run), drop "(1 easy, 5 hard)" from the heading and put "easy" directly above button 1 and "hard" above button 5, with "Skip" on its own row below the grades. Screen readers hear "1, easy" and "5, hard". Fits at 360 px. Test first where the change is testable; update the rating row in `specs/007-answer-flow/contracts/web-routes.md`

---

## Phase 14: Convergence

- [X] T064 CRITICAL Give one home (`lib/server/pageParts.ts`) to what `lib/server/pageData.ts` and `run/runPage.ts` both write: the unanswered puzzle as shown (id, matrix, alt text, options, hatching sentence), fetching it or failing, and the sentence "Wrong. The solution is X." per Constitution II (contradicts)
- [X] T065 CRITICAL Share the "cookies blocked" and "refused" replies of `routes/daily/+page.server.ts` and `routes/run/+page.server.ts` per Constitution II (contradicts)
- [X] T066 Use `isRatingOpen` for the open rating step in `lib/server/daily/play.ts`, and stop exporting `markedOption` and `SOLVED_MATRIX_ALT` from `lib/server/pageParts.ts` per Constitution II (partial)
