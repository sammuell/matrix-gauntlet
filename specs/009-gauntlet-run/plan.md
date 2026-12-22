# Implementation Plan: Gauntlet Run

**Branch**: `009-gauntlet-run` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

The website gets the gauntlet run: levels I–X, 3 lives, a time limit per puzzle, drawn from an active pool that is
renewed monthly, with a start page in front of the daily puzzles and the run. The run is server-side state derived
from its attempts; timeouts and expiry are settled when the run is next read; clocks start only on form posts
([research.md](./research.md)). The generator and the skill stay unchanged.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24

**Primary Dependencies**: SvelteKit 2 with adapter-node, Svelte 5, Drizzle ORM, mysql2; no new dependency

**Storage**: MariaDB; one migration (`runs`, `pool_renewals`, `pool_puzzles`, run keys on `attempts`)

**Testing**: `node --test` in `apps/web` with the in-memory store; the store contract also against MariaDB;
`svelte-check`

**Target Platform**: Infomaniak Node.js hosting; phones from 360 px wide

**Project Type**: web application in a pnpm workspace

**Performance Goals**: a puzzle and each feedback within 1 second on a typical mobile connection (SC-002)

**Constraints**: no scheduled jobs; the server's clock decides; pages work without scripts, except "Submit" (`specs/007-answer-flow` research 2)

**Scale/Scope**: small MVP audience; a stock of 100 puzzles per level, 300 active

## Constitution Check

| Principle | How the plan meets it |
|---|---|
| I. Test-first | Every module below gets its `node --test` file first; rules of the run, the draw and the pool are pure functions; components are checked by eye and stay thin, with their decisions in tested page data |
| II. Clean code | Run rules in one module; shared page code moves out of daily modules before the run uses it; objects instead of long argument lists |
| III. Glossary | `CLAUDE.md` gets start page, time limit, timeout, pool renewal and active pool before they are used; "rotation" keeps its puzzle meaning |
| IV. Program generates | No generator change; the run shows stored pictures |
| V. Fair puzzles | Nothing before an answer or timeout holds the solution; the introduction is number, level, lives, countdown and the hatching sentence |
| VI. Levels are an indication | Time limits and pool size sit in one table; the draw picks by level in one function, so another picking rule can replace it |

No violations, before and after Phase 1. The countdown is new on a puzzle page; it is part of the introduction the
spec fixes (FR-005) and hints nothing.

## Project Structure

### Documentation (this feature)

```text
specs/009-gauntlet-run/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/pages-and-actions.md  contracts/maintainer-commands.md
└── tasks.md          # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/src/
├── hooks.server.ts                 # sessions for /, /daily, /run
├── routes/
│   ├── +page.*                     # start page (the daily page moves away)
│   ├── daily/+page.*               # daily puzzles
│   └── run/+page.*                 # run, its actions
└── lib/
    ├── countdown.ts                # new: remaining time, m:ss
    ├── components/                 # new: RunPuzzle, Countdown, Lives, RunFeedback, RunResult, EndRun, ShareButton
    └── server/
        ├── pageParts.ts            # moved: option marking, Roman numerals
        ├── shareMarks.ts           # moved: marks and durations of share texts
        ├── startPage.ts            # new
        ├── run/
        │   ├── runRules.ts         # constants; lives, level, missed novelty, deadline
        │   ├── runPlay.ts          # settle, start, answer, timeout, next, end
        │   ├── drawRunPuzzle.ts    # pure draw (research 6)
        │   ├── activePool.ts       # renewal (research 7)
        │   ├── runPage.ts          # page data per state
        │   └── runShareText.ts
        ├── maintain/               # renewPool.ts new; command, stats, report extended
        └── store/                  # runStore.ts new; schema, both stores extended
apps/web/drizzle/0002_*.sql
apps/web/test/                      # run/, startPage, countdown, store contract
```

**Structure Decision**: the run lives beside `daily/` under `lib/server/run/`, with what both use one level up.

## Order of Work

1. Glossary; pure moves (research 9), with `ShareButton` taken out of `Result`.
2. Daily page to `/daily`, placeholder start page.
3. Store and migration: runs, run attempts, seen puzzles, pool tables; rating upsert.
4. Run rules, draw, active pool.
5. Run play and page for US1 (untimed), then the time limit (US2).
6. Start page (US3), renewal command and repeat rules check (US4), result and sharing (US5), stats and privacy (US6).
7. README, roadmap, export of levels VIII–X, check by eye.

## Complexity Tracking

No violations to justify.
