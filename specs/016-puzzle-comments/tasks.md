---
description: "Tasks for puzzle comments"
---

# Tasks: Puzzle Comments

**Input**: Design documents in `specs/016-puzzle-comments/`: [spec.md](./spec.md), [plan.md](./plan.md),
[research.md](./research.md), [data-model.md](./data-model.md),
[contracts/pages-and-actions.md](./contracts/pages-and-actions.md) (below: "the contract"),
[quickstart.md](./quickstart.md)

**Tests**: required (`CLAUDE.md`, constitution I). Each test task is written first and fails before the task that makes
it pass; both go into the same commit. Markup and layout are checked by eye. Before every commit
`pnpm --filter matrix-gauntlet-web test` and `check` pass, and `pnpm test` in `tools/gauntlet`.

**Paths**: relative to `apps/web/` unless they start with `specs/`, `CLAUDE.md` or `ROADMAP.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: touches other files than its neighbors and needs none of their results
- **[Story]**: the user story of `spec.md` the task belongs to

## Phase 1: Setup

- [X] T001 Run `pnpm install` at the root of the worktree (it has no `node_modules` yet) and check that `pnpm --filter matrix-gauntlet-web test` passes before any change. Copy `.env` from the main checkout (Git ignores it). Create the empty database `mg_test` on the local MySQL and set `TEST_DATABASE_URL` to it; never to `matrix`, which holds the imported puzzles, because the suite empties its database
- [X] T002 Commit the glossary entry "comment" in `CLAUDE.md` together with `specs/016-puzzle-comments/`. The branch stands on `main` as of 2026-12-26 (`d99f7a2`); if `main` has moved on, rebase right after this commit, before any code

---

## Phase 2: Foundational (blocks US1, US2 and US4)

**Purpose**: the store keeps comments (data-model.md, research 1–5).

- [X] T003 Extend `test/store/storeContract.ts`: `commentOf` is undefined at first; `writeComment` stores a text with line breaks, emoji and markup unchanged; a second write replaces the text; `removeComment` deletes, also when there is none; a daily and a run attempt of the same puzzle keep separate comments; 1,000 characters fit
- [X] T004 [P] Add `comments` to the tables in `test/store/schema.test.ts` and, before `attempts`, to `TABLES` in `test/store/drizzleStore.test.ts`. In `test/store/schema.test.ts` also check that every `CREATE TABLE` in `drizzle/*.sql` ends with the character set and collation of research 4
- [X] T005 Write `test/store/commentError.test.ts`: the error made from a `DrizzleQueryError` whose parameters and cause hold a comment keeps the database's error code but has the text nowhere, checked with `util.inspect` (FR-015, research 5). In `test/store/drizzleStore.test.ts` add the same check for the store itself: `writeComment` for an attempt that does not exist fails on the foreign key, and `util.inspect` of the error does not show the text
- [X] T006 Add `NewComment` (`attemptId`, `text`, `at`) and `writeComment`, `removeComment`, `commentOf` to `Store` in `src/lib/server/store/store.ts`
- [X] T007 Implement them in `src/lib/server/store/memoryStore.ts` until T003 passes in memory
- [X] T008 Create `src/lib/comment.ts` with `COMMENT_MAX_LENGTH`, and add the table `comments` to `src/lib/server/store/schema.ts` with the constraints of data-model.md `comments.attempt_id`, `comments.text`, `comments.written_at` and `comments.changed_at`; the column length uses the constant
- [X] T009 Generate the first setup anew (research 4): remove `drizzle/0000_initial.sql` and `drizzle/meta/`, run `npx drizzle-kit generate --name initial`, and end every `CREATE TABLE` with `DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci` by hand, with a comment in `src/lib/server/store/schema.ts` saying so. Compare with the old file: only `comments` and the character set are new. Then recreate `mg_test`, which T001 set up with the old file
- [X] T010 Create `src/lib/server/store/commentError.ts` until T005 passes, and implement the three methods in `src/lib/server/store/drizzleStore.ts`: one insert-or-update that leaves `written_at` alone (data-model.md `comments.written_at`, `comments.changed_at`), failures through `commentError`; run the contract with `TEST_DATABASE_URL` set

**Checkpoint**: the store contract passes in memory and on MariaDB; nothing on the site has changed.

---

## Phase 3: User Story 3 - Know what happens to a comment (Priority: P2)

**Goal**: the privacy page names comments. It comes before US1 because the page must be true from the first comment on.

**Independent Test**: open `/privacy` and find comments under what is logged, why and how long.

- [ ] T011 [US3] Extend `test/privacy.test.ts`: comments with their times are listed; the purpose names unclear or faulty puzzles and improving the site; the retention covers comments; the text says that a comment holds whatever the player writes; "nothing that identifies you" is gone (FR-016)
- [ ] T012 [US3] Change `src/lib/server/privacyText.ts` to the wording of the contract, "Privacy page"

**Checkpoint**: the privacy page is ready. Do not deploy it without US1: it would name something that does not exist yet.

---

## Phase 4: User Story 5 - Finish a daily set across its change (Priority: P1)

**Goal**: the player keeps feedback and result of the set they started, and goes to the new set by their own tap.

**Independent Test**: play up to the rating step of puzzle 4, let the set change, rate: feedback, explanation, result, then "Today's puzzles".

- [ ] T013 [P] [US5] Extend `test/requests.test.ts`: `requestedDay` reads `day` from the address, undefined if absent or not a date. Write `test/dailyAddress.test.ts`: the address of a set's day, with and without a puzzle number (contract, "Addresses of the daily puzzles")
- [ ] T014 [P] [US5] Extend `test/daily/play.test.ts` for `playOn`: the previous day's set, finished or not, when that day is named; the current play when no day is named, for an older or future day, and for a previous day the player did not play; naming the previous day draws no set and writes nothing (FR-023, FR-025)
- [ ] T015 [US5] Implement `requestedDay` in `src/lib/server/requests.ts`, `src/lib/dailyAddress.ts`, and `playOn` in `src/lib/server/daily/play.ts`, splitting the function that reads the previous day's play out of `unfinishedPlayOfYesterday`
- [ ] T016 [US5] Extend `test/pageData.test.ts`: puzzle, rating and feedback hold the set's day; the puzzle number is ignored when the address names another day than the play's; the previous day's result has no line and no time for the next set; showing it serves no puzzle. Write `test/daily/dailyRoute.test.ts` for where the daily page leads: after an answer, a rating or a skip to the feedback of that puzzle, after "next" to the play without a puzzle, each with the day of the play; `/daily` without a day redirects to the day's address only when it would show the result (FR-024, FR-027). Add the walk of SC-007 there, following these addresses
- [ ] T017 [US5] Implement that in `src/lib/server/pageData.ts` and new `src/lib/server/daily/dailyRoute.ts`
- [ ] T018 [US5] In `src/routes/daily/+page.server.ts` use `playOn` with the day of the address in `load` and in every action, and take every redirect from `dailyRoute.ts`; the route decides nothing itself
- [ ] T019 [US5] Carry the day in the form addresses of `src/lib/components/Options.svelte`, `RatingStep.svelte` and `Explanation.svelte` (optional: the run has none) and in the main link of `Feedback.svelte`; show the button "Today's puzzles" in `Result.svelte` when there is no line for the next set (FR-026). Turn preloading off on every link to `/daily`: there, in `Feedback.svelte`, on the start page's daily card in `src/routes/+page.svelte` and on "Back to the puzzles" in `src/routes/daily/+page.svelte` (FR-025, research 12)
- [ ] T020 [US5] Recreate the local `matrix` first: make a new `pool/export.jsonl` with the current generator as in `README.md`, "Puzzles for the run" (the old one is removed, and the puzzles in the database come from an older generator); check that it holds every level I–X; only then get the maintainer's go-ahead for the drop, `maintain migrate` and `maintain import`. Check in the browser pane at 360 px: quickstart "By eye" 14, 17 and 18 without its comment parts, and one daily set and one run without a change of the set

**Checkpoint**: works without comments and can be deployed on its own.

---

## Phase 5: User Story 1 - Comment with the solution in view (Priority: P1) 🎯 MVP

**Goal**: write, change and remove a comment on the feedback page, daily and run.

**Independent Test**: answer a puzzle, skip the rating, write a comment, save it; the database holds it for that attempt.

### Server

- [ ] T021 [P] [US1] Write `test/comments.test.ts`, reading the form: CRLF becomes LF before counting; a text of the limit passes and one more is refused (data-model.md `comments.text`); a missing `comment` field, or `comment` equal to `shown`, means unchanged; white space only means empty
- [ ] T022 [US1] In `test/comments.test.ts`, saving with `MemoryStore`, for a daily play and for a run: a changed text is stored; an empty one removes the comment; an unchanged one writes nothing, also when a newer comment was stored meanwhile; refused without a trace while the rating step is open, for a puzzle that is not the player's, and for an expired run (FR-011); with the play that `playOn` gives after the daily set changed, a comment on the finished set of the previous day is stored, and one on an older set is refused (research 10). For "next", the outcome says whether to go on: yes when stored, unchanged or no longer accepted; no when over the limit (FR-022)
- [ ] T023 [US1] Move the rule who sees a puzzle's feedback out of `logExplanationView` and `logRunExplanationView` in `src/lib/server/logging.ts` into new `src/lib/server/feedbackAccess.ts`, one function per mode, used by both (research 10); the existing tests stay green. A module of its own, because `comments.ts` needs it and `logging.ts` will need `comments.ts`
- [ ] T024 [US1] Implement `src/lib/server/comments.ts` until T021 and T022 pass
- [ ] T025 [P] [US1] Extend `test/pageData.test.ts` and `test/run/runPage.test.ts`: the feedback holds the stored comment, or undefined; the daily parts are in the order of the contract; the rating state gains nothing and holds no comment (SC-005)
- [ ] T026 [US1] Add `comment` to the feedback in `src/lib/server/pageData.ts` (with the part `comment`) and `src/lib/server/run/runPage.ts`
- [ ] T027 [US1] Extend `test/replies.test.ts` for the refused comment; add its notice to `NOTICES` in `src/lib/server/pageParts.ts` and the reply to `src/lib/server/replies.ts`
- [ ] T028 [US1] Add the actions `comment` and `next` to `src/routes/daily/+page.server.ts`, and `comment` to `src/routes/run/+page.server.ts`, whose `next` now saves the comment first and serves no puzzle when the comment is over the limit (contract, "Actions"); whether `next` goes on is the outcome of `comments.ts`, and where the daily one leads comes from `dailyRoute.ts`; `comment` returns the stored text

### Browser

- [ ] T029 [P] [US1] Write `test/keepOnFailure.test.ts`: on an error the page is not updated and the fixed message is reported; on a refusal it is not updated and the notice of the server is reported; on a redirect it is updated; on a success only the given follow-up runs, with the result; a new attempt clears the message; sending ends in every case (research 9)
- [ ] T030 [US1] Implement `src/lib/keepOnFailure.ts`
- [ ] T031 [US1] Add the wording of the contract to `src/lib/comment.ts`, and create `src/lib/components/CommentBox.svelte`: label, text box with placeholder and `maxlength` (FR-004, FR-020)
- [ ] T032 [US1] Create `src/lib/components/Comment.svelte`: the form for `?/comment` with `puzzle`, `comment`, `shown`; the stored comment as plain text with its line breaks, long words and addresses wrapped (FR-017); the fold as `<details>`, open in place of the stored text (research 8); "Save comment"; a live region for the confirmation; the failure message, scrolled into view. The address keeps `?puzzle=n` and, for the daily puzzles, the day, as in `Explanation.svelte`. After saving it shows the text the action returned, without reloading the page data (research 9)
- [ ] T033 [US1] Use it in `src/lib/components/Feedback.svelte` for the part `comment`, keyed by puzzle, and turn the main button into a button of that form with `formaction="?/next"`, which replaces the link (research 6)
- [ ] T034 [US1] The same in `src/lib/components/RunFeedback.svelte`, for "Next puzzle" and "See result"; the form around "Next puzzle" goes away
- [ ] T035 [US1] Check in the browser pane at 360 px: quickstart "By eye" 2, 3, 5, 7, 9 (feedback part), 10–12, 14, 19, and 6 for the feedback

**Checkpoint**: US1 works in both modes. Together with US3 this can be deployed.

---

## Phase 6: User Story 2 - Comment while rating (Priority: P2)

**Goal**: a grade or Skip sends the comment along; the feedback shows it.

**Independent Test**: write a comment on the rating step, tap 4; the database holds both, and the feedback shows the text.

- [ ] T036 [P] [US2] Extend `test/logging.test.ts`: rate and skip store the comment with the same time as the rating step (research 2); a blank one stores nothing; one over the limit refuses and leaves the step open, with no rating; a second rating or skip changes neither rating nor comment
- [ ] T037 [P] [US2] Extend `test/run/runPlay.test.ts`: `closeRunRating` stores the comment with a grade and with Skip, also after a timeout, and refuses one over the limit
- [ ] T038 [US2] Let `rateAttempt` and `skipAttempt` in `src/lib/server/logging.ts` take the comment, check it before closing the step and store it only when they closed it (research 11); pass it through `rate` and `skipRating`, and through `closeRunRating` in `src/lib/server/run/runPlay.ts`
- [ ] T039 [US2] Read `comment` in the actions `rate` and `skip` of `src/routes/daily/+page.server.ts` and `src/routes/run/+page.server.ts`
- [ ] T040 [US2] In `src/lib/components/RatingStep.svelte` add the fold "Leave a comment" with `CommentBox` and the note of the contract below the purpose line, inside the form (FR-007, FR-021); send with `keepOnFailure` and show its message
- [ ] T041 [US2] Check in the browser pane at 360 px: quickstart "By eye" 1, 4, 6 for the rating step, 9 for a timed-out puzzle, 15

**Checkpoint**: both inputs work and show the same comment.

---

## Phase 7: User Story 4 - Read the comments in the database (Priority: P3)

**Goal**: the maintainer finds each comment with its context.

**Independent Test**: with comments on a daily and a run puzzle, one query lists both with level, option, correctness and rating.

- [ ] T042 [US4] Add a section "Read the comments" to `README.md` with the query of data-model.md and how to delete one comment
- [ ] T043 [US4] Run that query on the local database after T035 and T041: one row per comment, word for word; `before_solution` and `changed` are correct (quickstart, "In the database")

---

## Phase 8: Polish

- [ ] T044 [P] Search `src/` for what nothing uses anymore (the daily `next` link, moved helpers) and remove it
- [ ] T045 [P] Add puzzle comments to the slices in `ROADMAP.md`, with what is still open
- [ ] T046 Go through the rest of `specs/016-puzzle-comments/quickstart.md` at 360 px and 430 px, with item 13
- [ ] T047 Maintainer: check on a real phone with the keyboard open (quickstart "By eye" 8 and 16), then deploy as `README.md` says, "Set up the database": an empty database, build, `migrate`, import

---

## Dependencies & Execution Order

```text
Phase 1 ─▶ Phase 2 ─────────▶ Phase 5 (US1) ─▶ Phase 6 (US2) ─▶ Phase 7 (US4) ─▶ Phase 8
        ├▶ Phase 3 (US3) ─┤
        └▶ Phase 4 (US5) ─┘
```

- **US3** needs only the setup, and must be deployed with US1 or US2, not after.
- **US5** needs only the setup; its check by eye (T020) also the new first setup (T009).
- **US1** needs the store and US5: `playOn` (T015), `dailyAddress` (T015) and the day in the forms (T019).
- **US2** needs from US1 the module `comments.ts` (T024), `keepOnFailure.ts` (T030) and `CommentBox.svelte` (T031), and
  the feedback to show the comment.
- **US4** needs comments to read, so it is checked last; T042 can be written any time after phase 2.
- Within a story: test, then implementation, then components, then the check by eye.

## Parallel Opportunities

- Phase 2: T003 and T004 touch different test files; T005 follows T004 in `drizzleStore.test.ts`.
- Phases 3 and 4 can run beside phase 2.
- US5: T013 and T014.
- US1: T021, T025 and T029 are tests in different files; T029 and T030 need nothing from the server part.
- US2: T036 and T037.

```text
# US1, tests first, side by side:
T021 test/comments.test.ts
T025 test/pageData.test.ts, test/run/runPage.test.ts
T029 test/keepOnFailure.test.ts
```

## Implementation Strategy

1. **MVP**: phases 1 to 5 (setup, store, US3, US5, US1). Players can comment on the feedback page. Stop and check.
2. Add US2, then US4 and the polish.
3. One commit per pair of test and implementation, or per step of the plan where a pair does not stand alone.
