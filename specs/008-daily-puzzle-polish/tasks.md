# Tasks: Daily Puzzle Polish

**Input**: Design documents from `specs/008-daily-puzzle-polish/`: [plan.md](./plan.md), [spec.md](./spec.md),
[research.md](./research.md), [data-model.md](./data-model.md), [contracts/daily-page.md](./contracts/daily-page.md),
[quickstart.md](./quickstart.md)

**Tests**: test-first (constitution I). Markup and CSS have no unit test and are checked by eye.

**Commits**: one per user story. Before each, `pnpm test` in `apps/web` and in `tools/gauntlet`, and `pnpm check` in
`apps/web`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no open dependency)
- **[Story]**: US1–US5 as in spec.md

There is no setup or foundational phase: no new dependency, nothing stored changes, and no story needs another's
code.

## Phase 1: User Story 1 - Buttons close to the options (Priority: P1) MVP

**Goal**: Submit and Next sit directly after the content and stick to the bottom only while the page scrolls.

**Independent Test**: An unanswered puzzle and its feedback in a tall and in a short window (quickstart, by eye 1,
3 and 5).

- [X] T001 [US1] Write the failing test `apps/web/test/stickyBar.test.ts` for `isStuck` of `$lib/stuck.ts`: given the
      sentinel's observer entry (`isIntersecting`, `boundingClientRect.top`), stuck only when it is out of view below
      the screen; not when in view, not when above the screen (research 2)
- [X] T002 [US1] Add `isStuck` in `apps/web/src/lib/stuck.ts` so T001 passes
- [X] T003 [US1] Create `apps/web/src/lib/components/StickyBar.svelte` (research 1–3): a `.sticky-bar` with
      `position: sticky; bottom: 0` that renders its children, followed by a 1 px sentinel watched by an
      `IntersectionObserver` that calls `isStuck`. Padding (with the safe-area inset), white background and a
      transparent top border always; stuck colors the border `--surface-2`. Negative side margins of
      `--page-padding`; the `.button` inside fills the column. No gap below the content beyond the page's normal
      spacing (SC-002)
- [X] T004 [US1] In `apps/web/src/lib/components/Options.svelte`, put Submit in `StickyBar` and remove the
      `.submit-bar` markup and styles
- [X] T005 [P] [US1] In `apps/web/src/lib/components/Feedback.svelte`, put the Next link in `StickyBar` in place of
      its `<p>`
- [X] T006 [P] [US1] In `apps/web/src/app.css`, replace `--submit-bar-height` with `--sticky-bar-height`, remove
      `body:has(.submit-bar)` and its padding, and add `scroll-padding-bottom` of that height for
      `html:has(.sticky-bar)` (research 3)
- [X] T007 [US1] Check in the browser at 360 px and 430 px, tall and short windows: quickstart by eye 1, 3 and 5

**Checkpoint**: Both buttons behave as in [contracts/daily-page.md](./contracts/daily-page.md). Commit.

## Phase 2: User Story 2 - Markings that do not move the letter (Priority: P2)

**Goal**: No radio symbol; ✓ and ✗ as a badge on the card's top right corner.

**Independent Test**: Select options one after another, then submit; no letter moves (quickstart, by eye 2 and 5).

- [X] T008 [US2] Add the glossary term "badge" (the round ✓ or ✗ on the top right corner of a marked option) to the
      Website table in `CLAUDE.md`
- [X] T009 [US2] In `apps/web/src/lib/components/Options.svelte`, remove the radio symbol, the `ICONS` import and
      fix the comments that mention the symbol; in `apps/web/src/lib/icons.ts`, remove `selected` and its import
- [X] T010 [P] [US2] In `apps/web/src/lib/components/MarkedOptions.svelte`, move ✓ and ✗ out of `.letter` into an
      `aria-hidden` badge as in research 4: 22 px circle in `--solution` or `--wrong`, white icon and ring,
      absolutely placed on the top right corner, overhanging the border edge by `--gap`
- [X] T011 [US2] Check in the browser at 360 px and 430 px: quickstart by eye 2 and 5; the badge is not cut off and
      covers neither letter nor picture

**Checkpoint**: Letters stay centered in every state. Commit.

## Phase 3: User Story 3 - Rating explanation below the buttons (Priority: P3)

**Goal**: "Your rating helps us better estimate the difficulty of each puzzle." below the grades and Skip.

**Independent Test**: Submit an answer and look at the rating step (quickstart, by eye 4).

- [X] T012 [US3] In `apps/web/test/pageData.test.ts`, expect the new wording of `RATING_PURPOSE` (red)
- [X] T013 [US3] Change `RATING_PURPOSE` in `apps/web/src/lib/server/pageData.ts` (green)
- [X] T014 [US3] In `apps/web/src/lib/components/RatingStep.svelte`, move the purpose line below `.choices`
- [X] T015 [US3] Check in the browser: quickstart by eye 4

**Checkpoint**: Commit.

## Phase 4: User Story 4 - Nothing where there is no explanation (Priority: P3)

**Goal**: The feedback of an automatic set shows no explanation and no text about it.

**Independent Test**: Answer a puzzle of an automatic set (quickstart, by eye 6).

- [X] T016 [US4] In `apps/web/test/pageData.test.ts`, expect the feedback `parts` of an automatic set to be
      `['headline', 'solvedMatrix', 'options', 'next']`, those of a scheduled set to include `'explanation'`, and no
      `explanation` field in either (red); drop the `NO_EXPLANATION` import
- [X] T017 [US4] In `apps/web/src/lib/server/pageData.ts`, build `parts` by the set's kind, type it as a list of
      parts, and remove `NO_EXPLANATION` and the `explanation` field (research 5; data-model.md) (green)
- [X] T018 [US4] In `apps/web/src/lib/components/Feedback.svelte`, render `Explanation` for the `explanation` part
      with no "none" branch
- [X] T019 [US4] Check in the browser: quickstart by eye 6

**Checkpoint**: Commit.

## Phase 5: User Story 5 - Next puzzles in the player's own time (Priority: P3)

**Goal**: The result gives the time of the next puzzles on the player's own clock.

**Independent Test**: Finish a set with the device in different time zones (quickstart, by eye 7).

- [X] T020 [US5] In `apps/web/test/clock.test.ts`, expect `nextZurichMidnight(instant)` to give the next midnight in
      Zurich: in winter, in summer, just before and exactly at midnight, and on the days the clocks change (red)
- [X] T021 [US5] Add `nextZurichMidnight` in `apps/web/src/lib/server/clock.ts` (green)
- [X] T022 [US5] In `apps/web/test/pageData.test.ts`, expect `nextSetAt` on the result, the ISO string of the next
      Zurich midnight after `now` (red); set it in `apps/web/src/lib/server/pageData.ts` (data-model.md) (green)
- [X] T023 [US5] Write the failing test `apps/web/test/nextSetLine.test.ts`, then add `nextSetLine(instant, device)`
      in `apps/web/src/lib/nextSetLine.ts`, giving "New puzzles at <time>.": hour and minute, where `device` holds
      locale and time zone and is left out in the browser. Cover Zurich, New York and a half-hour zone (SC-005)
- [X] T024 [US5] In `apps/web/src/lib/components/Result.svelte`, show `page.nextSetLine` until mounted, then
      `nextSetLine` of `page.nextSetAt` (research 6)
- [X] T025 [US5] Check in the browser: quickstart by eye 7

**Checkpoint**: Commit.

## Phase 6: Polish

- [X] T026 Run the whole of [quickstart.md](./quickstart.md), and confirm no dead code is left
      (`submit-bar`, `NO_EXPLANATION`, `ICONS.selected`)

## Dependencies and Execution Order

- The stories are independent in behavior and can ship in any order; the order above is by priority.
- They share files, so do not work on them at the same time: `Options.svelte` (US1, US2), `Feedback.svelte`
  (US1, US4), `pageData.ts` and `pageData.test.ts` (US3, US4, US5).
- Within a story: the red test before the change; T002 → T003 → T004, T005, T006.

## Parallel Opportunities

- US1: T005 and T006 after T003.
- US2: T010 beside T008 and T009.
- US3, US4 and US5: none, each is a chain.

## Implementation Strategy

US1 is the MVP: it touches every puzzle played. Then US2 to US5, each checked and committed on its own.

## Phase 7: Convergence

- [X] T027 [US1] In `apps/web/src/lib/components/StickyBar.svelte`, keep the page's normal spacing above the button
      when the content before it has no bottom margin: on a scheduled set's feedback, the Next link touches the
      "Show explanation" button or the unfolded explanation per US1/AC4, SC-002 (partial)
- [X] T028 Run the quickstart steps not yet checked: by eye 1 and 5 on a scheduled set (unfold the explanation until
      the page scrolls) and Submit at 430 px in a tall and a short window; by eye 7 with another time zone and with
      scripts off per T007, T025, T026 (partial)
