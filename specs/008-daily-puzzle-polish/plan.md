# Implementation Plan: Daily Puzzle Polish

**Branch**: `008-daily-puzzle-polish` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Six changes to the daily page in `apps/web`; no change to `tools/gauntlet`, the database or the routes.

Each step is its own commit, in this order:

1. Page data: the new rating line; an automatic set's feedback has no `explanation` part, and `NO_EXPLANATION` goes
   (research 5). `RatingStep.svelte` puts the line below the buttons (US3, US4).
2. Markings: glossary entry "badge"; the selected option loses its radio symbol; ✓ and ✗ move from the letter to a
   badge on the card's top right corner (research 4) (US2).
3. Buttons: one `StickyBar.svelte` for Submit and Next, `position: sticky`, with a line only while stuck
   (research 1–3) (US1).
4. Next set time: the result's page data carries the instant of the next Zurich midnight; the browser writes it in
   its own time (research 6) (US5).
5. Check by eye at 360 px and 430 px, tall and short windows (quickstart).

## Technical Context

**Language/Version**: TypeScript (strict), Node 24; Svelte 5 components

**Primary Dependencies**: unchanged (SvelteKit 2, `@phosphor-icons/core`); no new dependency

**Storage**: N/A, nothing stored changes

**Testing**: `node --test` in `apps/web` for page data, the next midnight, the next-set line and the stuck predicate; `svelte-check` for components; layout
by eye

**Target Platform**: as slice 2: current Safari on iOS and Chrome on Android, 360–430 px; desktop browsers

**Project Type**: server-rendered web app

**Performance Goals**: none new

**Constraints**: nothing private before the rating step is done (unchanged); no sideways scrolling at 360 px

**Scale/Scope**: one new component, two small modules, five changed components

## Constitution Check

| Principle | Status | How |
|---|---|---|
| I. Test-first | Pass | Red tests first: next Zurich midnight (`clock.test.ts`), next-set line (`nextSetLine.test.ts`), rating line, feedback parts of an automatic set (`pageData.test.ts`), stuck predicate (`stickyBar.test.ts`). Markup and CSS are checked by eye, as allowed for legibility. |
| II. Clean code | Pass | One bar component for both buttons (G5). `NO_EXPLANATION`, the radio icon, the `explanation` field and `.submit-bar` are removed where they are replaced (G9). |
| III. Glossary | Pass after step 2 | "badge" gets an entry before it is used in code. |
| IV. Program generates | N/A | No generator change. |
| V. Fair, legible puzzles | Pass | No hint added; option pictures keep their size; the badge covers no picture. |
| VI. Levels are an indication | Pass | Nothing gates by level. |
| Quality gates | Pass | `pnpm test` in `apps/web` and `tools/gauntlet` before each commit. |

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/008-daily-puzzle-polish/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── daily-page.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── src/
│   ├── app.css                       # room for the stuck bar when focusing; body padding goes
│   └── lib/
│       ├── stuck.ts                  # new: is the bar stuck?
│       ├── nextSetLine.ts            # new: the line in the device's time
│       ├── icons.ts                  # radio icon removed
│       ├── components/
│       │   ├── StickyBar.svelte      # new
│       │   ├── Options.svelte        # no radio symbol, Submit in StickyBar
│       │   ├── MarkedOptions.svelte  # badge
│       │   ├── Feedback.svelte       # Next in StickyBar, no "none" explanation
│       │   ├── RatingStep.svelte     # line below the buttons
│       │   └── Result.svelte         # next-set line in local time
│       └── server/
│           ├── clock.ts              # next Zurich midnight
│           └── pageData.ts           # wording, parts, next-set instant
└── test/
    ├── clock.test.ts
    ├── nextSetLine.test.ts       # new
    ├── pageData.test.ts
    └── stickyBar.test.ts             # new
CLAUDE.md                             # glossary: badge
```

**Structure Decision**: Everything stays in `apps/web`.

## Complexity Tracking

No violations.
