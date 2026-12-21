# Tasks: Deliberate Answer and Rating Step

**Input**: Design documents from `specs/007-answer-flow/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/web-routes.md, quickstart.md

**Tests**: Required. Constitution I and `CLAUDE.md` demand test-first: every server change starts with a failing
`node --test` test. Markup and layout have no unit test; they are checked by eye (quickstart).

**Organization**: One phase per user story, in spec priority order. Each phase ends in one commit (constitution,
quality gates); run `pnpm test` in `apps/web` and `tools/gauntlet` before each commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story the task belongs to (US1, US2, US3)

## Path Conventions

All code lives in `apps/web/`; tests in `apps/web/test/`; the glossary in `CLAUDE.md`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Name the new concepts before they appear in code (constitution III).

- [X] T001 Add glossary entries "rating step" (the page state after an answer and before the feedback, where the player rates or skips) and "selected option" (the option chosen but not yet submitted) to the Website table in `CLAUDE.md`, plus an "Easily confused" line: *selected option* (before Submit) vs. *answer* (what was submitted)

**Checkpoint**: Commit "Name the rating step and the selected option".

---

## Phase 2: Foundational (Blocking Prerequisites)

None. US1 and US3 change only components; US2 brings its own store change. The stories share no unfinished
prerequisite.

---

## Phase 3: User Story 1 - Choose an option before submitting (Priority: P1) 🎯 MVP

**Goal**: A tap only selects an option; `Submit`, fixed to the bottom of the screen, sends the answer.

**Independent Test**: Tap A, then C, then Submit; the recorded answer is C and nothing was recorded before Submit
(quickstart steps 1–3 and 10).

### Tests for User Story 1

- [X] T002 [US1] In `apps/web/test/pageData.test.ts`, add a failing test that the puzzle state carries `submitLabel: 'Submit'`; in `apps/web/test/daily/play.test.ts`, pin that `submitAnswer` refuses a missing option (`NaN`) and records nothing, the case a form sent without a selection produces (research 2; already refused, so this test guards it)

### Implementation for User Story 1

- [X] T003 [US1] Export `SUBMIT_LABEL = 'Submit'` from `apps/web/src/lib/server/pageData.ts` and pass it as `submitLabel` in the puzzle state (T002 green)
- [X] T004 [US1] Add Phosphor's `radio-button` (fill) icon to `apps/web/src/lib/icons.ts` (research 3)
- [X] T005 [US1] Rebuild `apps/web/src/lib/components/Options.svelte` as a `<fieldset>` of visually hidden radio inputs `name="option"`, each inside a `<label>` card, bound to a `selected` state; the form gets an `id`; the selected card shows a 3 px frame in the primary text color and the radio icon before its letter; focus shows the site's focus ring on the card (research 1, 3; FR-002–FR-004)
- [X] T006 [US1] In `apps/web/src/lib/components/Options.svelte`, add the `Submit` bar: a button with `form="<form id>"`, `position: fixed; bottom: 0`, content width, padded by `env(safe-area-inset-bottom)`, disabled until an option is selected and while sending; at least 44 × 44 px (research 2; FR-005, FR-007)
- [X] T007 [US1] In `apps/web/src/app.css` (the layout's global stylesheet), define the bar height as one CSS custom property `--submit-bar-height` and give `body:has(.submit-bar)` bottom padding of that height, so only the puzzle state gets it, so the bar hides no option, notice or the privacy link when scrolled to the end (FR-007)
- [X] T008 [US1] Run `pnpm --dir apps/web check` and quickstart steps 1–3 and 10 at 360 px and 430 px; fix what fails

**Checkpoint**: Commit "Select an option, then submit (US1)". US1 works on its own: the old feedback with its rating still follows.

---

## Phase 4: User Story 2 - Rate the difficulty before seeing the solution (Priority: P1)

**Goal**: After Submit, a rating step with the purpose line, grades 1–5 and Skip; the feedback, without rating,
follows.

**Independent Test**: Submit; the rating step shows nothing about the answer; tap 4; the feedback appears and the
log holds rating 4 (quickstart steps 4–9).

### Tests for User Story 2

- [X] T009 [P] [US2] In `apps/web/test/store/storeContract.ts`, add failing contract tests: `finishRatingStep` writes `Attempt.ratingStepDoneAt` only for an answered attempt and only once, returning true then false (data-model.md, `attempts.rating_step_done_at`); `rate` keeps the first rating and ignores a later one (data-model.md, `ratings`), replacing the test "replaces a rating"
- [X] T010 [P] [US2] In `apps/web/test/daily/play.test.ts`, add failing tests for `viewOf` precedence (data-model.md, "Derived view"): the rating view for the answered attempt with an open step, whatever position is requested; feedback only once the step is done; the result only when the fourth step is done; `explanationOf` undefined while the step is open; `resultOf` time still ends at the last `answeredAt` (FR-014)
- [X] T011 [P] [US2] In `apps/web/test/logging.test.ts`, replace the `submitRating` tests with failing tests for `rate` and `skipRating`: both close the step; `rate` stores the grade, `skipRating` none; both refuse an unanswered puzzle; `rate` refuses a value outside `RATING_RANGE`; a second rate or skip after the step is done changes nothing and reports it as done; `logExplanationView` refuses while the step is open
- [X] T012 [P] [US2] In `apps/web/test/pageData.test.ts`, add failing tests: the rating state holds number, level, question, `RATING_PURPOSE`, the scale and nothing else — no headline, solved matrix, solution letter, marked option or correctness (FR-009, SC-003); `FEEDBACK_PARTS` no longer contains `rating` and the feedback state has no `rating` or `ratingScale`

### Implementation for User Story 2

- [X] T013 [US2] Add `ratingStepDoneAt` to `attempts` in `apps/web/src/lib/server/store/schema.ts` (data-model.md, `attempts.rating_step_done_at`) and generate `apps/web/drizzle/0001_rating_step.sql` with `drizzle-kit generate`; append the backfill `UPDATE attempts SET rating_step_done_at = answered_at WHERE answered_at IS NOT NULL` (research 7)
- [X] T014 [US2] In `apps/web/src/lib/server/store/store.ts`, add `ratingStepDoneAt: Date | null` to `Attempt`, add `finishRatingStep(attemptId, at): Promise<boolean>`, and change the doc of `rate` to "stored once, never replaced" (data-model.md, "Store interface")
- [X] T015 [P] [US2] Implement `finishRatingStep` and the once-only `rate` in `apps/web/src/lib/server/store/memoryStore.ts`
- [X] T016 [P] [US2] Implement `finishRatingStep` as `UPDATE … WHERE id = ? AND answered_at IS NOT NULL AND rating_step_done_at IS NULL` and `rate` as insert-ignore in `apps/web/src/lib/server/store/drizzleStore.ts`; map the new column in attempt rows (research 5, 6). T009 green, also with `TEST_DATABASE_URL`
- [X] T017 [US2] In `apps/web/src/lib/server/daily/play.ts`, add `{ kind: 'rating', position }` to `View`, a named predicate for the open rating step, the precedence of `viewOf`, and the step check in `explanationOf` (T010 green)
- [X] T018 [US2] In `apps/web/src/lib/server/logging.ts`, replace `submitRating` with `rate` and `skipRating`, each closing the step through `finishRatingStep` and `rate` writing the grade only when the step was closed by it; outcomes `done` or `refused` (T011 green; research 8)
- [X] T019 [US2] In `apps/web/src/lib/server/pageData.ts`, add `RATING_PURPOSE` (research 10) and the `rating` state of `DailyPage` (number, total, level, puzzle id, question, purpose, scale); drop `rating` from `FEEDBACK_PARTS` and the feedback state (T012 green)
- [X] T020 [US2] In `apps/web/src/routes/+page.server.ts`, make `?/rate` call `rate` and add `?/skip` calling `skipRating`; both `303` to `/?puzzle=<n>` on `done`, `fail(400, refused)` otherwise (contracts/web-routes.md)
- [X] T021 [US2] Create `apps/web/src/lib/components/RatingStep.svelte`: introduction, "How hard was it?" with "(1 easy, 5 hard)", the purpose line, grade buttons 1–5 posting `?/rate` and a "Skip" button posting `?/skip`, equally easy to reach, each at least 44 × 44 px (FR-008, FR-015); render it for the `rating` state in `apps/web/src/routes/+page.svelte`
- [X] T022 [US2] Remove the rating part from `apps/web/src/lib/components/Feedback.svelte` and delete `apps/web/src/lib/components/Rating.svelte` (constitution II, no dead code)
- [X] T023 [US2] In `apps/web/src/lib/server/privacyText.ts`, change the logged item to "the ratings you give, asked before you see the solution", and update `apps/web/test/privacy.test.ts` first if it pins the text (contracts/web-routes.md)
- [X] T024 [US2] Run `pnpm --dir apps/web maintain migrate` twice against the local database and quickstart steps 4–9; fix what fails

**Checkpoint**: Commit "Ask the rating before the feedback (US2)".

---

## Phase 5: User Story 3 - Letter above each option (Priority: P2)

**Goal**: Every option shows its letter above its picture, before and after the answer.

**Independent Test**: At 360 px and 430 px, every option on the puzzle page and in the feedback has its letter above
its picture (quickstart steps 1 and 6).

### Implementation for User Story 3

- [X] T025 [P] [US3] In `apps/web/src/lib/components/Options.svelte`, move the letter (with the selection icon) before the picture in the markup (research 4; FR-001)
- [X] T026 [P] [US3] In `apps/web/src/lib/components/MarkedOptions.svelte`, move the letter with its ✓ or ✗ before the picture; the label stays below the picture (research 4; FR-001)
- [X] T027 [US3] Check by eye at 360 px and 430 px that the options still fit 3 and 4 per row and stay at least 44 × 44 px (slice 2 FR-033, FR-041); run `pnpm --dir apps/web check`

**Checkpoint**: Commit "Put the option letter above its picture (US3)".

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T028 (Done in a 360/430 px browser emulation, steps 1–7 and 10 by eye, 8–9 by unit tests; open: real Safari on iOS and Chrome on Android, and the Drizzle contract with `TEST_DATABASE_URL`) Run the whole quickstart (`specs/007-answer-flow/quickstart.md`), including `maintain stats` (SC-004), at 360 px and 430 px in Safari on iOS and Chrome on Android
- [X] T029 Search `apps/web` for leftovers of the old flow (`submitRating`, `ratingScale` in feedback, "a later tap replaces") and remove them; run `pnpm test` in `apps/web` and `tools/gauntlet`
- [X] T030 Note the deploy order (backup, `maintain migrate`, then the new version) and the date ratings moved before the solution in `apps/web/README.md`, for the difficulty analysis (spec Assumptions)
- [X] T031 Mark all tasks done in `specs/007-answer-flow/tasks.md`

**Checkpoint**: Commit "Check the answer flow end to end".

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: first; T001 before any code uses the new terms.
- **Foundational (Phase 2)**: empty.
- **US1 (Phase 3)**, **US2 (Phase 4)**, **US3 (Phase 5)**: each after Setup; in priority order when done by one
  person.
- **Polish (Phase 6)**: after all stories.

### User Story Dependencies

- **US1**: none. Touches `Options.svelte`, `+layout.svelte`, `+page.svelte`, `pageData.ts`, `play.ts`.
- **US2**: none in behavior, but shares `pageData.ts`, `play.ts` and `+page.svelte` with US1: run after US1, not
  beside it.
- **US3**: shares `Options.svelte` with US1: run after US1. Independent of US2.

### Within Each User Story

- Tests first and failing, then the store, then server logic, then routes, then components, then the check by eye.
- In US2: T013 → T014 → T015/T016 → T017 → T018 → T019 → T020 → T021–T023 → T024.

### Parallel Opportunities

- US2 tests T009–T012: four different test files.
- US2 stores T015 and T016: two different files after T014.
- US3 T025 and T026: two different components.
- US3 can run beside US2 once US1 is done (different files).

---

## Parallel Example: User Story 2

```text
# Write the failing tests together:
T009 storeContract.ts   T010 play.test.ts   T011 logging.test.ts   T012 pageData.test.ts

# After T014, both stores together:
T015 memoryStore.ts     T016 drizzleStore.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: glossary.
2. Phase 3: select then submit. Stop and check quickstart steps 1–3 and 10; this alone ends accidental answers, the
   one change that protects a player's result.

### Incremental Delivery

1. Setup → US1 → deploy if wanted (no migration).
2. US2 → deploy with backup and `maintain migrate` first (slice 2 FR-038).
3. US3 → deploy.
4. Polish.

### Parallel Team Strategy

With two people: one takes US1 then US2; the other takes US3 after US1 lands, then the polish checks.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- Each phase is one commit; `pnpm test` in `apps/web` and `tools/gauntlet` before each.
- Layout is checked by eye, never by distribution or snapshot tests (constitution I).

---

## Phase 7: Convergence

- [X] T032 CRITICAL: Move the duplicated disabled-button style (`opacity: 0.45` in `apps/web/src/lib/components/Options.svelte` and `apps/web/src/lib/components/RatingStep.svelte`) into one `.button:disabled` rule in `apps/web/src/app.css`, and drop the unused `skip` class from the Skip button in `RatingStep.svelte` per Constitution II (contradicts)
