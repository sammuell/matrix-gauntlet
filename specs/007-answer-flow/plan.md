# Implementation Plan: Deliberate Answer and Rating Step

**Branch**: `007-answer-flow` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Three changes to the daily page of slice 2 in `apps/web`, no change to `tools/gauntlet`:

- The options of an unanswered puzzle become native radio inputs of the answer form, styled as the option cards they
  are now; a tap selects, and a `Submit` button in a bar fixed to the bottom of the screen sends the form
  (research 1, 2). Letter above the picture in both option components (research 4).
- A new page state, the **rating step**, sits between the answer and the feedback. The attempt gains one column,
  `rating_step_done_at`, written once by the first rating or skip (data model). `viewOf` shows the rating step for an
  answered puzzle whose step is not done; the solved matrix, the solution, correct or wrong and the explanation stay
  behind it (FR-009).
- The rating leaves the feedback. `?/rate` and a new `?/skip` close the step and redirect to the feedback.

Each step is its own commit, in this order:

1. Glossary: "rating step" and "selected option" in `CLAUDE.md` (constitution III).
2. Select then submit: radio options, fixed `Submit` bar, room below the page so the bar hides nothing (US1).
3. Store: `rating_step_done_at` on attempts, migration `0001` with its backfill, `finishRatingStep` in the store
   interface, both stores and the contract tests; a rating is stored once (data model).
4. Server logic: `View` gains `rating`; `viewOf`, `explanationOf` and the logging module follow the rating step;
   `pageData` gets the rating state, the feedback loses its rating part (US2).
5. Route actions `?/rate` and `?/skip` redirect to the feedback; `RatingStep.svelte` replaces `Rating.svelte`;
   `Feedback.svelte` drops the rating; privacy text says when the rating is asked (US2).
6. Letter above the picture in `Options.svelte` and `MarkedOptions.svelte` (US3).
7. Legibility and flow by eye at 360 px and 430 px (quickstart); `specs/007-answer-flow/tasks.md` marked done.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24; Svelte 5 components

**Primary Dependencies**: unchanged from slice 2: SvelteKit 2 (adapter-node), Drizzle with `mysql2`, `drizzle-kit`
(generates migration `0001`), `@phosphor-icons/core` for the selected option's symbol. No new dependency.

**Storage**: MariaDB; one new nullable column on `attempts`, filled for answered attempts by the migration

**Testing**: `node --test` in `apps/web` for play, logging, pageData and the store contract (in-memory always, Drizzle
when `TEST_DATABASE_URL` is set); `svelte-check` for components; layout and flow by eye (constitution I, quickstart)

**Target Platform**: as slice 2: Infomaniak Node.js site; current Safari on iOS and Chrome on Android, 360–430 px

**Project Type**: server-rendered web app with form actions (slice 2)

**Performance Goals**: SC-005: submit, rate, feedback each within 1 s; one more page load per puzzle than before

**Constraints**: nothing about the answer before the rating step is done (FR-009, SC-003); first answer and first
rating or skip final; a deploy with a migration follows slice 2's FR-038 (backup, migrate, then serve)

**Scale/Scope**: 4 puzzles a day per player; one column, two actions, one new component

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Test-first | Pass | Every server change starts with a red test: store contract (`finishRatingStep` first wins, rating stored once), `play.test.ts` (rating view, explanation withheld), `logging.test.ts` (rate, skip, refused), `pageData.test.ts` (rating state holds nothing private, feedback has no rating part, purpose line). Markup and layout (letter order, radios, fixed bar) have no unit test: checked by eye, as constitution I allows for legibility. |
| II. Clean code | Pass | Rate and skip are two functions and two actions, not one with a flag (F3). Purpose line, Submit label and bar height are named constants in their one home. `Rating.svelte` and `submitRating` are removed in the change that replaces them (G9). |
| III. Glossary | Pass after step 1 | "rating step" and "selected option" get entries before they appear in code or user-facing text; American English. |
| IV. Program generates | N/A | No generator change; the pool records are used as they are. |
| V. Fair, legible puzzles | Pass | No hint is added: the purpose line is fixed and says nothing about the puzzle; the solution block, the solved matrix and correct or wrong stay behind the rating step (stronger than before). Options keep their size limits (FR-033, FR-041 of slice 2). |
| VI. Levels are an indication | Pass | Nothing names or gates by level; ratings feed the difficulty analysis, which stays separate from level. |
| Quality gates | Pass | `pnpm test` in `apps/web` and `tools/gauntlet` before each commit; each step its own commit. |

## Project Structure

### Documentation (this feature)

```text
specs/007-answer-flow/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── web-routes.md    # Phase 1: changes to slice 2's routes contract
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
apps/web/
├── drizzle/
│   └── 0001_rating_step.sql          # new: column + backfill
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── Options.svelte        # radios, letter above, fixed Submit bar
│   │   │   ├── MarkedOptions.svelte  # letter above
│   │   │   ├── RatingStep.svelte     # new: question, purpose line, 1–5, Skip
│   │   │   ├── Rating.svelte         # removed
│   │   │   └── Feedback.svelte       # no rating part
│   │   └── server/
│   │       ├── daily/play.ts         # View 'rating', viewOf, explanationOf
│   │       ├── logging.ts            # rate / skipRating close the step
│   │       ├── pageData.ts           # rating state, FEEDBACK_PARTS
│   │       ├── privacyText.ts        # when the rating is asked
│   │       └── store/                # schema, store, memoryStore, drizzleStore
│   └── routes/
│       ├── +layout.svelte            # room for the fixed bar
│       ├── +page.server.ts           # ?/rate, ?/skip redirect
│       └── +page.svelte              # rating state
└── test/
    ├── daily/play.test.ts
    ├── logging.test.ts
    ├── pageData.test.ts
    └── store/storeContract.ts
CLAUDE.md                             # glossary: rating step, selected option
```

**Structure Decision**: Everything stays in `apps/web` and its existing modules; the only new files are one
component and one migration.

## Complexity Tracking

No violations.
