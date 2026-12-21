# Implementation Plan: Web Skeleton and Daily Puzzles

**Branch**: `006-web-daily-puzzles` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Slice 2 of "Website MVP". A SvelteKit app in `apps/web` (adapter-node) joins the pnpm workspace beside
`tools/gauntlet`, runs as an Infomaniak Node.js site and stores everything in the hosting's MariaDB through Drizzle.
The pages are server-rendered with form actions, so a puzzle and its answer work without client JavaScript; the
answer is checked on the server, and pages read a puzzle only through one public view of it (research 14).

The maintainer works only through one command-line tool, `apps/web/scripts/maintain.ts`, run over SSH on the
hosting, because the database of a web hosting cannot be reached from outside (research 2). It has five commands:
`migrate`, `import`, `schedule`, `explanations` and `stats`.

Each step is its own commit, in this order:

1. Hello world: `apps/web` skeleton, the workspace entry, a `/health` endpoint, the documented deploy (US1).
2. Solved matrix in `tools/gauntlet`: the scene also draws the "?" and hidden fields' pictures, `renderSolvedMatrix`
   draws them marked, and the pool record gets `solvedMatrixSvg` (FR-034, research 15; the contract in
   `specs/005-puzzle-pool-export/contracts/pool-record.md` gains the field); then a fresh export.
3. Schema and migrations, the store with an in-memory twin for tests, `maintain migrate`.
4. `maintain import`: export file into the stock, all or nothing, idempotent (US3).
5. Session cookie and anonymous player, visit days (FR-013).
6. Daily sets: `maintain schedule`, `maintain explanations`, the automatic set (US3, FR-030).
7. The daily page: puzzle, answer, solved matrix, marked options, explanation, result, share text; self-hosted Inter
   and Phosphor icons (US2, FR-035, FR-036).
8. Logging details: explanation views, the rating (US4); `maintain stats` (FR-025).
9. Privacy page and footer link (US5).
10. Legibility by eye at 360 px and 430 px width, light mode only (US6); glossary entries; `ROADMAP.md` marks slice 2 done.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24 (runs `.ts` directly for tests and the maintainer tool)

**Primary Dependencies**: SvelteKit 2 with Svelte 5 and `@sveltejs/adapter-node`; Vite (SvelteKit's build);
`drizzle-orm` with the `mysql2` driver; `drizzle-kit` (dev, generates SQL migrations); the workspace package
`matrix-gauntlet-tools` (only `DEFINITION_FORMAT`, `POOL_RECORD_KEYS` and the `PoolRecord` type); `@fontsource/inter` (Inter font
files, bundled and served by the site) and `@phosphor-icons/core` (icon SVGs, inlined at build). No UI library, no
CSS framework.

**Storage**: MariaDB of the Infomaniak web hosting; local MariaDB for development and the store's integration tests

**Testing**: `node --test` for every server module (pure logic against an in-memory store); one integration suite
for the Drizzle store, run when `TEST_DATABASE_URL` is set; `svelte-check` for the pages; the page itself checked by
the quickstart by eye

**Target Platform**: Infomaniak Node.js site (Node 24, `PORT` from the environment, HTTPS by the hosting); phones
first, current mobile browsers

**Project Type**: web app (server-rendered) + maintainer CLI in one package of the workspace

**Performance Goals**: SC-002, each puzzle and each answer's feedback within 1 s on a mobile connection; one page
carries one matrix and up to 8 option SVGs (a few tens of KB)

**Constraints**: no secret in the repository or a page (FR-002); nothing private before the answer (FR-006, FR-015);
one cookie, technical, no consent (FR-028); no admin page (FR-031); the hosting's database is reachable only from
the hosting itself

**Scale/Scope**: MVP test group up to a few hundred players a day; stock of a few hundred puzzles per level; 4
puzzles a day

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-first | Every server module starts with a failing `node --test` test: day of Zurich, set drawing, play progress, answer check, result and share text, import validation, session token, stats. Route files stay thin and call these modules. No distribution test of the random draw: the random source is injected. | Pass |
| II. Clean code | Domain logic in pure functions under `src/lib/server/`; the store is one interface with a Drizzle and an in-memory implementation; limits (`DAILY_LEVELS`, cookie lifetime, rating range) are named constants in one home each. One command per maintainer job; no flag arguments. | Pass |
| III. Glossary | New terms used in prose and user text: *daily puzzle*, *daily set*, *scheduled set*, *automatic set*, *daily play*, *player*, *session*, *attempt*, *rating*, *explanation view*. Entries go into `CLAUDE.md` before code or page text uses them (first task of step 4). | Pass (task) |
| IV. Program generates, verifier guards | The web app never generates or draws a puzzle: it serves the SVGs `export` rendered from scene and question. The solved matrix is drawn by `tools/gauntlet` too (`renderSolvedMatrix`), apart from `renderPuzzle`, which still reads only scene and question; it depends on the answer by design and is served only after it. Explanations are drafted from the solution block by the skill's agent and reviewed by hand. `gauntlet.mjs` is rebuilt by `pnpm build` after the solved-matrix step, never edited by hand. | Pass |
| V. Fair, legible | Answer, blueprint, solution block and solved matrix sit in the `puzzles` table, but page data before an answer is built only from the public view `publicPuzzle`, and a test checks it (research 14); the introduction is only number in the set and level. Legibility checked by eye on the real page (US6). | Pass |
| VI. Levels are an indication | The daily levels are one table `DAILY_LEVELS`; picking reads the level column, nothing else is gated by level. | Pass |
| Technical constraints | Runtime dependencies are added, but only in `apps/web`; the rule "dependencies stay dev-only" is about `tools/gauntlet` and its bundle, which stays dependency-free. The import refuses an unknown `format`. | Pass (see Complexity Tracking) |
| Workflow | `pnpm test` in `tools/gauntlet` and in `apps/web` before every commit; one commit per step. | Pass |

**Re-check after Phase 1 design**: still passes. Pages read puzzles only through one public view, and a test
checks that no page data before an answer holds the answer or the solution (V); the routes contract lists every response and none holds a private column before the answer (V, FR-015);
the maintainer contract runs only on the server and logs no secret (FR-002).

## Project Structure

### Documentation (this feature)

```text
specs/006-web-daily-puzzles/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── web-routes.md          # pages, form actions, health, the cookie
│   ├── maintainer-commands.md # maintain migrate | import | schedule | explanations | stats
│   └── explanation-file.md    # what schedule writes and explanations reads
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
pnpm-workspace.yaml                # + apps/web
.gitignore                         # + apps/web/build, .env, daily/ (schedule output and explanations)
apps/web/
├── package.json                   # name "matrix-gauntlet-web"; depends on matrix-gauntlet-tools (workspace:*)
├── svelte.config.js               # adapter-node
├── vite.config.ts
├── drizzle.config.ts
├── drizzle/                       # generated SQL migrations, committed
├── scripts/
│   └── maintain.ts                # the maintainer CLI: parses the command, calls src/lib/server/maintain/*
├── src/
│   ├── app.html
│   ├── app.css                    # light only: --text-primary, --surface-1, --border-strong; color-scheme: light
│   ├── hooks.server.ts            # session cookie → player, visit day; thin
│   ├── lib/
│   │   ├── components/            # Matrix.svelte, Options.svelte, Feedback.svelte, Result.svelte, Rating.svelte
│   │   └── server/
│   │       ├── config.ts          # environment: DATABASE_URL, PUBLIC_ORIGIN, CONTACT, CLOCK_OVERRIDE (dev only)
│   │       ├── clock.ts           # now(), zurichDay(instant), nextDayStart(day)
│   │       ├── store/
│   │       │   ├── store.ts       # the Store interface the logic uses
│   │       │   ├── schema.ts      # Drizzle tables
│   │       │   ├── drizzleStore.ts
│   │       │   └── memoryStore.ts # twin for tests
│   │       ├── session.ts         # token, hash, cookie options, resolve or create player
│   │       ├── daily/
│   │       │   ├── dailyLevels.ts # DAILY_LEVELS = [1, 3, 5, 7]
│   │       │   ├── drawSet.ts     # pick per level: never daily, else any; injected random
│   │       │   ├── todaysSet.ts   # scheduled and ready, else automatic (created once per day)
│   │       │   ├── play.ts        # progress, serve, answer, result
│   │       │   └── shareText.ts
│   │       ├── logging.ts         # explanation view, rating
│   │       └── maintain/          # importPool.ts, schedule.ts, loadExplanations.ts, stats.ts, migrate.ts
│   └── routes/
│       ├── +layout.svelte         # footer link to /privacy
│       ├── +page.server.ts        # load: today's set and the player's state; actions: answer, explain, rate
│       ├── +page.svelte
│       ├── privacy/+page.svelte
│       └── health/+server.ts      # { ok, database }
└── test/                          # node --test, mirrors src/lib/server
    └── store/drizzleStore.test.ts # integration; runs when TEST_DATABASE_URL is set
```

**Structure Decision**: the web app is one package `apps/web` in the existing workspace. Server logic sits in plain
TS modules under `src/lib/server/` that import each other by relative paths with `.ts` extensions, so `node --test`
runs them without Vite; route files only translate between HTTP and these modules. The maintainer CLI is a script
of the same package so it shares the store and the schema.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Runtime dependencies (SvelteKit, Drizzle, mysql2) | A web server with sessions, forms and a database; decided in `ROADMAP.md` ("Stack and hosting") | Node's `http` alone needs a hand-made router, form parsing and HTML escaping; the constitution's dev-only rule protects the skill's bundle, which this slice does not touch |
| Svelte markup and CSS without a failing `node --test` test first | Every decision the page shows (state, marking and label per option, headline, order of the feedback, notices, share text) is made in `pageData.ts` and `shareText.ts`, which are tested first; the components only draw what they get | Rendering components in `node --test` needs the Svelte compiler as a loader; markup and styles are checked by `svelte-check` and by eye on the real page, as the constitution already does for legibility |
| Integration tests skipped without `TEST_DATABASE_URL` | The Drizzle store must be checked against real MariaDB SQL | An in-memory SQL engine of another dialect would test other SQL; the logic itself is fully tested against the in-memory twin |
