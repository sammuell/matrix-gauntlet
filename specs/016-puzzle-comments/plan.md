# Implementation Plan: Puzzle Comments

**Branch**: `016-puzzle-comments` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Players can write one optional comment per attempt, on the rating step and on the feedback page, in the daily puzzles
and the run. The daily puzzles also handle the change of the set properly (US5). All changes are in `apps/web`; `tools/gauntlet` stays as it is.

- A new table `comments`, keyed by the attempt (research 1), with first and last time of writing (research 2).
- The rating step asks how much thinking the puzzle took. A tap selects a grade; one main button, "See solution", sends
  grade and comment, either of them optional (US6, research 13 and 14). Skip and its action go away.
- On both pages the comment is folded behind a link that goes away while the box is open (research 8).
- On the feedback page one form holds the comment; "Save comment" and the main button both send it (research 6), and
  only a changed text is stored (research 7).
- The address of a daily page names the day of its set, so feedback, result and comment of a finished set stay reachable
  after the set changed (research 12).
- A failed send keeps the page and the text (research 9). The text never reaches the server log (research 5).

Each step is its own commit, tests first, in this order:

1. Glossary entry "comment" and this spec (constitution III).
2. Store: table in the first setup, every table utf8mb4, three store methods in both stores, contract tests, error without the text.
3. Privacy page (US3), before anything can store a comment.
4. The daily set changes: the day in the address, the play of that day, the result of the previous day's set (US5). Useful
   without comments, so it can be deployed on its own.
5. Server logic for the feedback page: limits and normalizing, who may comment, `?/comment` and `?/next` for both modes,
   `comment` in the page data (US1).
6. Feedback page: comment component, main button in the form, the helper for failed sends (US1).
7. Rating step: comment stored with rate and skip, box in the form, the same helper (US2).
8. README: the maintainer's query (US4). Roadmap, if it lists the slice.
9. Check by eye (quickstart).

Steps 1 to 9 are built. The layout was then found confusing, so these follow, before the deploy:

10. Glossary: "rating", "rating step". The rating step: one action with an optional grade, the new question, grades to
    select, "See solution" (US6, US2).
11. Feedback page: comment set apart, "Edit" and "Cancel", no confirmation for nothing, a failed explanation keeps the
    page (US1).
12. Check by eye again; then the maintainer's check on a phone and the deploy.

Asked for and built after step 12, before the phone check:

13. The tip on the run's start page (FR-034), the menu in place of the footer (FR-033), "End run" as a link that shares the
    comment's fold (FR-035). Text and layout only, so checked by eye, without new tests.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24; Svelte 5 components

**Primary Dependencies**: unchanged: SvelteKit 2 (adapter-node), Drizzle with `mysql2`, `drizzle-kit` for the
migration. No new dependency.

**Storage**: MariaDB; one new table in the first setup, all tables utf8mb4

**Testing**: `node --test` for server logic, page data, helper and the store contract (in memory always, on MariaDB with
`TEST_DATABASE_URL`); `svelte-check` for components; layout by eye

**Target Platform**: Infomaniak Node.js site; current Safari on iOS and Chrome on Android, from 360 px

**Project Type**: server-rendered web app with form actions

**Performance Goals**: one more read by primary key per feedback page; otherwise none. The layout adds no request.

**Constraints**: nothing about the answer on the rating step; the text stays out of the log; nothing is
deployed yet, so no second migration and nothing to carry over

**Scale/Scope**: at most one comment of 1,000 characters per attempt; one table, one new action in the run and two in
the daily puzzles, one action (`skip`) less in both, two new components (four with the menu and the shared fold). The layout changes no table.

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Test-first | Pass | Each server change starts with a red test; where a page leads is decided in tested functions, not in the routes. Markup and layout are checked by eye. |
| II. Clean code | Pass | The limit and the wording live in one module. Who may comment is one function per mode, shared with the explanation instead of copied. Rate and skip become one function with an optional grade. The daily link that the button replaces, the `skip` action and the purpose line are removed. |
| III. Glossary | Pass | "comment" is in `CLAUDE.md`. "Feedback" keeps its meaning. "rating" and "rating step" change with the question, before the code (T051). |
| IV. Program generates | N/A | No generator change. |
| V. Fair, legible puzzles | Pass | The rating step has fixed wording, "See solution" included, and holds nothing stored, so it gives no hint. |
| VI. Levels are an indication | Pass | Nothing depends on the level. |
| Quality gates | Pass | `pnpm test` in `apps/web` and `tools/gauntlet` before each commit; each step its own commit. |

## Project Structure

### Documentation (this feature)

```text
specs/016-puzzle-comments/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/pages-and-actions.md
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── README.md                             # the maintainer's query
├── drizzle/0000_initial.sql, meta/       # generated anew: with comments, all tables utf8mb4
├── src/
│   ├── lib/
│   │   ├── comment.ts                    # new: limit, wording, confirmation; for server and browser
│   │   ├── keepOnFailure.ts              # new: a failed send keeps the page
│   │   ├── dailyAddress.ts               # new: the address of a daily page, with the day of its set
│   │   ├── components/
│   │   │   ├── CommentBox.svelte         # new: label, text box; both pages
│   │   │   ├── CommentFold.svelte        # new: the box in a fold; both pages
│   │   │   ├── Fold.svelte               # new: content behind a link, and where the focus goes; comment and "End run"
│   │   │   ├── Menu.svelte               # new: start page and privacy page, on every page
│   │   │   ├── EndRun.svelte             # "End run" as a link, with "Cancel"
│   │   │   ├── Comment.svelte            # new: stored text, fold, form, Save; feedback page
│   │   │   ├── RatingStep.svelte         # the question, grades to select, box, "See solution", failure message
│   │   │   ├── Feedback.svelte           # part 'comment', main button in the form
│   │   │   ├── RunFeedback.svelte        # the same
│   │   │   ├── Options.svelte, Explanation.svelte   # the day in the form's address
│   │   │   └── Result.svelte             # "Today's puzzles"
│   │   └── server/
│   │       ├── comments.ts               # new: read the form, save, may comment
│   │       ├── feedbackAccess.ts         # new: who sees a puzzle's feedback, moved from logging.ts
│   │       ├── logging.ts                # closing the rating step stores grade and comment, each optional
│   │       ├── daily/play.ts             # playOn: the play of the day the address names
│   │       ├── daily/dailyRoute.ts       # new: where the daily page leads after each action
│   │       ├── requests.ts               # the day of the address, an optional number field
│   │       ├── pageData.ts, run/runPage.ts   # comment in the feedback; the day and the previous day's result
│   │       ├── run/runPlay.ts            # closeRunRating passes the comment on
│   │       ├── pageParts.ts, replies.ts  # notices for a refused comment and a refused rating step; no purpose line; the tip on the run's start page
│   │       ├── privacyText.ts
│   │       └── store/                    # schema, interface, both stores
│   └── routes/
│       ├── {daily,run}/+page.server.ts   # ?/comment, ?/next, ?/rate; no ?/skip
│       ├── run/+page.svelte              # the tip
│       └── +layout.svelte                # the menu; no footer
└── test/                                 # comments, dailyAddress, keepOnFailure, daily/dailyRoute, store/commentError (new); daily/play, requests, logging, pageData, privacy,
                                          # run/runPage, run/runPlay, store/* (extended)
CLAUDE.md                                 # glossary: comment, rating, rating step, menu
```

**Structure Decision**: Everything stays in `apps/web` and its layout. Comments get a server module of their own, since
`logging.ts` already covers ratings and explanation views.

## Complexity Tracking

No violations.
