---

description: "Task list for Web Skeleton and Daily Puzzles"
---

# Tasks: Web Skeleton and Daily Puzzles

**Input**: Design documents from `specs/006-web-daily-puzzles/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (web-routes.md, maintainer-commands.md,
explanation-file.md), quickstart.md

**Tests**: Required. The constitution (principle I) makes every change test-first: each implementation task has a
test task before it that must fail first. Pages, styles and deploy steps are checked by the quickstart and by eye.

**Organization**: one phase per user story. The phases follow the plan's step order, not only the priority order:
the hello-world deploy (US1) comes first because it proves the hosting, and the pool and daily sets (US3) come before
playing them (US2). Each phase ends in a commit; run `pnpm test` in `tools/gauntlet` and in `apps/web` before every
commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)
- Paths are relative to the repository root; the web app lives in `apps/web/`, the generator in `tools/gauntlet/`

---

## Phase 1: Setup

**Purpose**: Branch, the `apps/web` package in the workspace, and `node --test` running server modules.

- [X] T001 Create branch `006-web-daily-puzzles` from `main` and commit `specs/006-web-daily-puzzles/` and the changed `ROADMAP.md` as the first commit
- [X] T002 Scaffold `apps/web` as a minimal SvelteKit 2 app (Svelte 5, TypeScript strict, `@sveltejs/adapter-node`) with package name `matrix-gauntlet-web`, the dependency `matrix-gauntlet-tools` as `workspace:*`, and scripts `dev`, `build`, `check` (`svelte-check`) and `test` (`node --test "test/**/*.test.ts"`); add `apps/web` to `pnpm-workspace.yaml`; run `pnpm install` at the root
- [X] T003 [P] Add `apps/web/build/`, `apps/web/.svelte-kit/`, `apps/web/.env` and `/daily/` to `.gitignore`
- [X] T004 Set `allowImportingTsExtensions` and `noEmit` in `apps/web/tsconfig.json` so server modules import each other by relative `.ts` paths; write `apps/web/test/setup.test.ts` that imports a trivial module from `apps/web/src/lib/server/` and passes under `pnpm --filter matrix-gauntlet-web test` (plan, "Structure Decision")

---

## Phase 2: User Story 1 - The site is live on the hosting (Priority: P1) 🎯 MVP

**Goal**: A minimal page and `/health` run on the Infomaniak Node.js site, deployed by documented steps (research §2, §13).

**Independent Test**: deploy, open `https://<site>/health` on a phone (`database: reachable`), change the page text,
deploy again, see the new text (quickstart §2).

- [X] T005 [US1] Write failing tests in `apps/web/test/config.test.ts`: `readConfig(env)` returns `DATABASE_URL`, `SITE_ORIGIN`, `CONTACT` and an optional `CLOCK_OVERRIDE`; a missing variable throws an error naming the variable but never a value; `CLOCK_OVERRIDE` is refused when `NODE_ENV` is `production` (FR-002, research §6)
- [X] T006 [US1] Implement `apps/web/src/lib/server/config.ts`
- [X] T007 [US1] Write failing tests in `apps/web/test/health.test.ts`: `healthOf(ping)` returns `{ ok: true, database: "reachable" }` when the injected ping resolves, `"unreachable"` when it rejects or exceeds the named timeout, and no error text in either case (contracts/web-routes.md, "GET /health")
- [X] T008 [US1] Implement `apps/web/src/lib/server/health.ts`, the database connection pool from `DATABASE_URL` with a `SELECT 1` ping in `apps/web/src/lib/server/store/database.ts`, and the thin route `apps/web/src/routes/health/+server.ts`
- [X] T009 [P] [US1] Add a placeholder page `apps/web/src/routes/+page.svelte` ("Matrix Gauntlet") and `apps/web/src/app.html` with `lang="en"` and a viewport meta tag
- [X] T010 [US1] Write the deploy steps in `apps/web/README.md`: local build, `pnpm --filter matrix-gauntlet-web deploy --prod <folder>`, upload over SSH, `.env` on the server only, start command `node build/index.js`, Node 24, restart in the Manager (research §2)
- [ ] T011 [US1] Deploy to the Infomaniak Node.js site, run quickstart §2 (health on a phone, redeploy changed text, restart); record the outcome in `specs/006-web-daily-puzzles/research.md` §2 ("Risk": proven, or the roadmap's fallback applies); commit

**Checkpoint**: the hosting runs the app; if it does not, stop and switch to the fallback before going on.

---

## Phase 3: Foundational (Glossary, Solved Matrix, Clock, Store)

**Purpose**: What US2–US5 all need. ⚠️ No later story starts before this phase is done.

### Glossary

- [X] T012 Add glossary entries to `CLAUDE.md` for *daily puzzle*, *daily set*, *scheduled set*, *automatic set*, *daily play*, *player*, *session*, *attempt*, *rating*, *explanation view* and *solved matrix*, before code or page text uses them (constitution III); commit

### Solved matrix in the generator (research §15)

- [X] T013 Write failing tests in `tools/gauntlet/test/generator/solvedFields.test.ts`: for a seed with a hidden field (level VI, seed 0 of the gate seeds), `generate` returns `solvedFields` holding the pictures of the "?" field and the hidden field; the "?" picture equals `scene.options[answer]`; `scene` itself is unchanged, so existing golden files still pass
- [X] T014 Implement `solvedFields` in `tools/gauntlet/src/generator/scene.ts` and expose it on `Generated` in `tools/gauntlet/src/generator/generate.ts`, without drawing any extra random number (the scene of every seed stays the same)
- [X] T015 Write failing tests in `tools/gauntlet/test/render/solvedMatrix.test.ts`: `renderSolvedMatrix({ scene, question }, solvedFields)` draws no "?" mark, draws the "?" field's picture with a frame in the solution color, draws the hidden field's picture with a hatching band along the inside of its frame, uses ids that differ from those of `renderPuzzle`, and gives the same text for the same input (FR-034)
- [X] T016 Implement `tools/gauntlet/src/render/solvedMatrix.ts` with its frame and band widths as named constants and the solution color in `tools/gauntlet/src/render/colors.ts`; export `renderSolvedMatrix` from `tools/gauntlet/src/index.ts`; `renderPuzzle` stays unchanged (constitution IV)
- [X] T017 Write failing tests in `tools/gauntlet/test/pool/poolRecord.test.ts`: `poolRecordOf` returns `solvedMatrixSvg` equal to `renderSolvedMatrix` of the record's definition and solved fields; `POOL_RECORD_KEYS` lists it after `solution` and is exported from the library entry (a package test imports it by package name)
- [X] T018 Implement it in `tools/gauntlet/src/pool/poolRecord.ts` and export `POOL_RECORD_KEYS` from `tools/gauntlet/src/index.ts`; add the field to `specs/005-puzzle-pool-export/contracts/pool-record.md` (private); run `pnpm gate` (the scene's drawing changed, constitution workflow) and `pnpm build` in `tools/gauntlet`; commit with the rebuilt `gauntlet.mjs`
- [X] T019 Run a fresh export of levels I, III, V and VII (at least 100 puzzles each) into `pool/` with the rebuilt `gauntlet.mjs`; check its report

### Clock and store

- [X] T020 [P] Write failing tests in `apps/web/test/clock.test.ts`: `zurichDay(instant)` around midnight and both daylight-saving switches, `nextDayStart(day)`, and an injected override instant (research §6)
- [X] T021 [P] Implement `apps/web/src/lib/server/clock.ts`
- [X] T022 Write the Drizzle schema in `apps/web/src/lib/server/store/schema.ts` and `apps/web/drizzle.config.ts` with every table, column, key and uniqueness rule of data-model.md: `puzzles.level` (1–10), `puzzles.seed`, `puzzles.generator_version` (char 64) with their unique key and the index on `puzzles.level`; `puzzles.format`; `puzzles.definition`; `puzzles.novelty_kind` (`rule`, `structure` or null) and `puzzles.novelty_name`; `puzzles.difficulty`; `puzzles.field_class` (A–E); `puzzles.has_hidden_field`, `puzzles.has_noise`; `puzzles.matrix_svg`, `puzzles.option_svgs`, `puzzles.answer`, `puzzles.blueprint`, `puzzles.solution`, `puzzles.solved_matrix_svg`, `puzzles.imported_at`; `daily_sets.day` unique, `daily_sets.kind` enum, `daily_sets.ready_at` nullable; `daily_set_puzzles.position` 1–4, `daily_set_puzzles.puzzle_id` referencing `puzzles.id`, `daily_set_puzzles.explanation` nullable, keys (`set_id`, `position`) and (`set_id`, `puzzle_id`); `players.id`, `players.created_at`; `sessions.token_hash` primary key, `sessions.player_id` referencing `players.id`, `sessions.last_seen_at`; `visits` key (`visits.player_id`, `visits.day`); `attempts` unique (`attempts.player_id`, `attempts.daily_set_id`, `attempts.puzzle_id`), `attempts.answered_at`, `attempts.option`, `attempts.correct` nullable, `attempts.run_id` nullable, `attempts.timed_out`; `ratings` key (`ratings.player_id`, `ratings.puzzle_id`); `explanation_views` key (`explanation_views.player_id`, `explanation_views.puzzle_id`); first write `apps/web/test/store/schema.test.ts`, failing until the schema exists, asserting that no table has a column for an IP address, user agent or other identifier beyond the player id (FR-026); generate the first migration into `apps/web/drizzle/` with `drizzle-kit generate`
- [X] T023 Write the shared store contract suite `apps/web/test/store/storeContract.ts` (failing until a store exists), exercising the rules of data-model.md: a second puzzle with the same (`puzzles.level`, `puzzles.seed`, `puzzles.generator_version`) is skipped; a second set on one `daily_sets.day` fails; an attempt's `attempts.served_at` is written once and `attempts.answered_at` only while empty; `ratings.value` replaces; `explanation_views` is written once; `publicPuzzle` returns only `puzzles.id`, `puzzles.level`, `puzzles.matrix_svg` and `puzzles.option_svgs` (research §14)
- [X] T024 Implement the `Store` interface in `apps/web/src/lib/server/store/store.ts` and `apps/web/src/lib/server/store/memoryStore.ts`; run the contract suite against it in `apps/web/test/store/memoryStore.test.ts`
- [X] T025 Implement `apps/web/src/lib/server/store/drizzleStore.ts`; run the same contract suite in `apps/web/test/store/drizzleStore.test.ts` against MariaDB when `TEST_DATABASE_URL` is set, skipped otherwise (research §4)
- [X] T026 Write failing tests in `apps/web/test/maintain/cli.test.ts`: `maintain <command>` parses the five commands and their arguments of contracts/maintainer-commands.md, exits 1 with one line for an unknown command or a missing argument, and never prints `DATABASE_URL`
- [X] T027 Implement the dispatcher `apps/web/scripts/maintain.ts` and `migrate` in `apps/web/src/lib/server/maintain/migrate.ts` (Drizzle's migrator over `apps/web/drizzle/`, prints the migrations applied or "up to date"); run `maintain migrate` against the local database; commit

**Checkpoint**: solved matrix in the stock, schema in place, store tested on both implementations.

---

## Phase 4: User Story 3 - The maintainer fills the pool and schedules daily sets (Priority: P1)

**Goal**: `maintain import`, `schedule` and `explanations` fill the stock and plan the days; the site finds today's
set or draws an automatic one (contracts/maintainer-commands.md, contracts/explanation-file.md).

**Independent Test**: import an export twice (second run imports 0), schedule 7 days, load their explanations,
and see each day's set only on its day (quickstart §3).

- [X] T028 [US3] Write failing tests in `apps/web/test/maintain/importPool.test.ts`: every line is validated before anything is stored; an unknown `format`, a missing key of `POOL_RECORD_KEYS` (`solvedMatrixSvg` included) or an `answer` outside `optionSvgs` (data-model.md `puzzles.answer` as an index into `puzzles.option_svgs`) refuses the whole file, naming the line and the reason; a valid file stores each record once (data-model.md `puzzles.*`, validation rules); a second import stores nothing and reports all as skipped; the report counts per level (FR-003, FR-004, FR-005)
- [X] T029 [US3] Implement `apps/web/src/lib/server/maintain/importPool.ts` and the `import` command
- [X] T030 [P] [US3] Write failing tests in `apps/web/test/daily/drawSet.test.ts`: one puzzle per level of `DAILY_LEVELS`, ordered by `daily_set_puzzles.position`; only puzzles never in any set (future sets included); when none is left, any puzzle of that level and the fallback reported; the random source injected, no distribution test (FR-008)
- [X] T031 [P] [US3] Implement `apps/web/src/lib/server/daily/dailyLevels.ts` (`DAILY_LEVELS = [1, 3, 5, 7]`) and `apps/web/src/lib/server/daily/drawSet.ts`
- [X] T032 [US3] Write failing tests in `apps/web/test/maintain/schedule.test.ts`: `schedule --from --days` stores a `scheduled` set without explanations for each free day (`daily_sets.kind`, `daily_set_puzzles.puzzle_id` from `drawSet`, `daily_set_puzzles.explanation` null); days with a set stay unchanged and are listed; running it twice changes nothing; the explanation file holds every new set as contracts/explanation-file.md describes
- [X] T033 [US3] Implement `apps/web/src/lib/server/maintain/schedule.ts` and the `schedule` command writing `daily/schedule-<from>.json`
- [X] T034 [US3] Write failing tests in `apps/web/test/maintain/loadExplanations.test.ts`: a set with 4 non-empty explanations gets `daily_sets.ready_at`; a loaded text is replaced, also on or after the set's day; the file is refused for an unknown set or position, an automatic set, or a puzzle id that does not match; the report says ready, corrected or missing per day (FR-009, FR-039)
- [X] T035 [US3] Implement `apps/web/src/lib/server/maintain/loadExplanations.ts` and the `explanations` command
- [X] T036 [US3] Write failing tests in `apps/web/test/daily/todaysSet.test.ts`: a ready scheduled set is served on its day; a scheduled set without `daily_sets.ready_at` on its day becomes `automatic` with the same puzzles and is logged; a day without a set gets one automatic set drawn by `drawSet`, created once even when two requests race (the second insert on `daily_sets.day` fails and the set is read again); a set of a future day is never returned; explanations already loaded into a set that becomes automatic are kept in `daily_set_puzzles.explanation` but never shown; after its day a set's puzzles are still in the stock and can be drawn again by the fallback of FR-008 (FR-010, FR-011, FR-030)
- [X] T037 [US3] Implement `apps/web/src/lib/server/daily/todaysSet.ts`
- [X] T038 [US3] Run quickstart §3 against the local database with the export of T019; commit

**Checkpoint**: stock and daily sets exist; nothing is playable yet.

---

## Phase 5: User Story 2 - Play today's daily puzzles (Priority: P1)

**Goal**: The daily page: puzzle, answer, feedback with the solved matrix and marked options, the folded
explanation, the result and the share text (contracts/web-routes.md).

**Independent Test**: with one scheduled set, a fresh browser at 360 px plays all 4 puzzles and gets a result that
matches the answers and the server's time; the page source before an answer holds no solution (quickstart §4).

### Session and play logic

- [X] T039 [US2] Write failing tests in `apps/web/test/session.test.ts`: a new token is 32 random bytes in base64url; only its SHA-256 is stored (data-model.md `sessions.token_hash`), pointing to its player (`sessions.player_id`); an unknown token creates a new player; the cookie options match contracts/web-routes.md ("Cookie"); a visit stores one row per player and day (`visits.player_id`, `visits.day`) (FR-013, FR-028)
- [X] T040 [US2] Implement `apps/web/src/lib/server/session.ts` and the thin `apps/web/src/hooks.server.ts` (resolve or create the player, renew the cookie, record the visit)
- [X] T041 [US2] Write failing tests in `apps/web/test/daily/play.test.ts`: the player's state is puzzle, feedback or result; serving writes `attempts.served_at` once, so a reload keeps the time; an answer is accepted only for the player's current puzzle with an option in range (`attempts.option`), and the first is final (`attempts.answered_at`, `attempts.correct`, `attempts.timed_out` false); a second answer returns the first; a wrong answer goes on to the next puzzle; the result counts correct answers and takes the time from the first serve to the last answer; an unfinished play of yesterday's set continues, no other day is playable; an answer that arrives without a session (cookies blocked, research §5) stores nothing and yields the cookies notice of FR-040 (FR-014, FR-016, FR-018, FR-019, FR-032)
- [X] T042 [US2] Implement `apps/web/src/lib/server/daily/play.ts`
- [X] T043 [P] [US2] Write failing tests in `apps/web/test/daily/shareText.test.ts`: the four lines of FR-020 (green and red squares in puzzle order, the address from `SITE_ORIGIN`), time as `m:ss` or `h:mm:ss` past an hour (research §10)
- [X] T044 [P] [US2] Implement `apps/web/src/lib/server/daily/shareText.ts`
- [X] T045 [US2] Write failing tests in `apps/web/test/pageData.test.ts`: page data for every state before an answer holds no `puzzles.answer`, `puzzles.blueprint`, `puzzles.solution` or `puzzles.solved_matrix_svg` (SC-003); feedback data holds the solved matrix, the solution and the choice; puzzle 1 carries the how-it-works line and a puzzle with a hidden field the fixed hatching sentence (FR-037); refused answers and blocked cookies give the notices of FR-040; an automatic set gives "No explanation was written for this day."; the feedback data lists its parts in the order of FR-017 and gives each option its marking (solution, choice, other) and label ("Solution", "Your answer" or none) per research §16, and the headline text; the result data holds the share text, the fixed next-set line and the text to copy when sharing is unavailable. Every decision the page shows is made here, so the components only draw (plan, Complexity Tracking)
- [X] T046 [US2] Implement `apps/web/src/lib/server/pageData.ts` and `apps/web/src/routes/+page.server.ts` (`load`, actions `answer` and `explain`; `explain` returns the text, its logging follows in US4)

### Page

- [X] T047 [P] [US2] Write `apps/web/src/app.css`: light values only for `--text-primary`, `--surface-1`, `--border-strong`, `color-scheme: light`, Inter from `@fontsource/inter` (400, 600), styles for 360 px first, centered with a maximum width above phone width; check every text and background color pair against WCAG 2.2 AA contrast with a contrast checker and note the ratios in a comment (FR-029, FR-033, FR-036, FR-041, research §12, §17)
- [X] T048 [P] [US2] Write `apps/web/src/lib/icons.ts` inlining the Phosphor icons check, x and share from `@phosphor-icons/core` at build (FR-036)
- [X] T049 [US2] Write `apps/web/src/lib/components/Matrix.svelte` and `apps/web/src/lib/components/Options.svelte`, drawing only what the page data of T045 gives: SVGs unchanged, options at least 90 px wide and at most 4 per row, each a button of one form named "Option X", tap targets of at least 44 × 44 px, a text alternative for the matrix that names it without describing it (FR-033, FR-041)
- [X] T050 [US2] Write `apps/web/src/lib/components/Feedback.svelte`, drawing the parts in the order the page data gives (FR-017): headline, solved matrix, options marked by color, symbol and label with the others lighter (FR-035, research §16), the folded explanation, the button to the next puzzle or the result; correct and wrong also as text (FR-041)
- [X] T051 [US2] Write `apps/web/src/lib/components/Result.svelte` from the page data: count and time, the marks, the share button (Web Share, else clipboard, else the text ready to copy), "New puzzles at midnight, Swiss time." (FR-020, FR-021)
- [X] T052 [US2] Compose the states in `apps/web/src/routes/+page.svelte` with `use:enhance`; replace the placeholder of T009
- [X] T053 [US2] Run `pnpm --filter matrix-gauntlet-web check` and quickstart §4 up to the result at 360 px (with `CLOCK_OVERRIDE`); in the browser's network panel, every request goes to the site's own host (FR-036); commit

**Checkpoint**: the daily puzzles are playable end to end.

---

## Phase 6: User Story 4 - Every attempt and rating is logged (Priority: P2)

**Goal**: Explanation views, the optional rating and the maintainer's counts (FR-022 to FR-025).

**Independent Test**: play a set, rate two puzzles, unfold one explanation; `maintain stats` reports 1 visited,
started and finished, 2 ratings, 1 explanation opened (quickstart §4).

- [X] T054 [US4] Write failing tests in `apps/web/test/logging.test.ts`: unfolding an explanation is logged once per player and puzzle (`explanation_views.player_id`, `explanation_views.puzzle_id`) and only after the player answered it; a rating is accepted only after the answer and within `RATING_RANGE` (`ratings.value`), and a later tap replaces it; skipping stores nothing (FR-023, FR-024)
- [X] T055 [US4] Implement `apps/web/src/lib/server/logging.ts` with `RATING_RANGE`; log in the `explain` action and add the `rate` action in `apps/web/src/routes/+page.server.ts`; write `apps/web/src/lib/components/Rating.svelte` (5 buttons of at least 44 × 44 px) and place it after the explanation in `Feedback.svelte`; a reload shows the rating already given (FR-017)
- [X] T056 [P] [US4] Write failing tests in `apps/web/test/maintain/stats.test.ts`: per day the set's `daily_sets.kind`, visited, started (at least one answer of that day's set), finished (all 4), returned (visited that day and on an earlier day), ratings and explanations opened; players without an answer are not counted as started (FR-025, research §5)
- [X] T057 [US4] Implement `apps/web/src/lib/server/maintain/stats.ts` and the `stats` command
- [X] T058 [US4] Run the rest of quickstart §4 (rating, explanation, `stats`); commit

---

## Phase 7: User Story 5 - Players know what is stored (Priority: P2)

**Goal**: The privacy page and its link on every page (FR-027, FR-028).

**Independent Test**: the footer link leads to `/privacy`, which names the cookie and every logged item (quickstart §5).

- [X] T059 [US5] Write failing tests in `apps/web/test/privacy.test.ts`: the privacy text in `apps/web/src/lib/server/privacyText.ts` names the session cookie's name and lifetime from `session.ts`, each logged item (visit days, attempts, ratings, explanation views), the purposes, the retention (no fixed period), the hosting in Switzerland and the contact from configuration
- [X] T060 [US5] Implement `apps/web/src/lib/server/privacyText.ts`, `apps/web/src/routes/privacy/+page.svelte` and the footer link in `apps/web/src/routes/+layout.svelte`; commit

---

## Phase 8: User Story 6 - Puzzles are legible on a phone (Priority: P3)

**Goal**: Every daily puzzle readable and tappable without zooming at 360 px and 430 px (FR-029, FR-033, SC-007).

**Independent Test**: quickstart §6 on the hosting.

- [ ] T061 [US6] Deploy the app, import the stock, schedule one week and load its explanations on the hosting (quickstart §3 over SSH)
- [ ] T062 [US6] Run quickstart §6 on a phone and at 360 px and 430 px: every matrix, solved matrix and option legible (options at 90 px included, research §12), the hatching band and the green frame clear (research §15), a phone in dark mode still light, text contrast as noted in T047 (FR-041), no request to another host (FR-036), each puzzle and its feedback within 1 s on a mobile connection (SC-002); fix the layout in `apps/web/src/app.css` or the components and note any puzzle that stays illegible; commit

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T063 Add the deploy order of FR-038 to `apps/web/README.md`: database backup, upload into a new folder, `maintain migrate` there, switch and restart; the old folder stays served if `migrate` fails (research §2)
- [X] T064 Mark slice 2 done in "Website MVP" in `ROADMAP.md`; run `pnpm test` in `tools/gauntlet` and in `apps/web` and `pnpm --filter matrix-gauntlet-web check`; commit

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **US1 (Phase 2)**: after Setup. If the deploy fails, stop: the roadmap's fallback changes the web stack.
- **Foundational (Phase 3)**: after US1. Blocks US3–US6.
- **US3 (Phase 4)**: after Foundational; needs the export of T019.
- **US2 (Phase 5)**: after US3 (it plays the sets US3 creates).
- **US4 (Phase 6)**: after US2 (logs on the feedback screen).
- **US5 (Phase 7)**: after Foundational; independent of US2–US4 apart from the cookie name in `session.ts` (T040).
- **US6 (Phase 8)**: after US2, US4 and US5 (checks the finished page on the hosting).
- **Polish (Phase 9)**: last.

### Within each phase

- A test task comes before its implementation and must fail first.
- The schema (T022) before both stores (T024, T025); the store before every server module that uses it.
- The solved matrix (T013–T018) before the fresh export (T019), the export before the import (T028–T029).

### Parallel opportunities

- T003 with T002's install; T009 with T005–T008.
- T020–T021 (clock) with T013–T019 (generator), since they touch different packages.
- T030–T031 (drawSet) with T028–T029 (import).
- T043–T044 (share text), T047 (styles) and T048 (icons) with the play logic T041–T042.
- T056 (stats tests) with T054–T055 (logging).
- US5 (T059–T060) with US4 once T040 exists.

---

## Parallel Example: User Story 2

```text
After T042 (play logic):
  T043/T044  share text        apps/web/src/lib/server/daily/shareText.ts
  T047       light styles      apps/web/src/app.css
  T048       icons             apps/web/src/lib/icons.ts
```

---

## Implementation Strategy

### MVP first

1. Phase 1 and US1: the hosting is proven before any feature work.
2. Foundational, US3, US2: the daily puzzles are playable. Stop and play a week locally with `CLOCK_OVERRIDE`.
3. US4 and US5 before anyone outside the maintainer plays (logging and the privacy page).
4. US6 on the hosting, then slice 3.

### Commits

One commit per phase or per step of the plan, each with `pnpm test` passing in both packages; the generator change
(T013–T018) is its own commit with the rebuilt `gauntlet.mjs`.

## Phase 10: Convergence

- [X] T065 CRITICAL: Bring every function in `apps/web/src` down to at most three arguments by grouping related values into one object: `currentPlay`, `serve`, `submitAnswer` in `daily/play.ts`, `submitRating`, `logExplanationView` in `logging.ts`, `visited` in `session.ts`, and `serve`, `rate`, `viewExplanation` of the `Store` interface with both stores; tests stay green per Constitution II (contradicts)
- [X] T066 CRITICAL: Replace the flag `SessionRequest.pageLoad` in `apps/web/src/lib/server/session.ts` with two functions, one that may start a player (page load) and one that only finds the known player (form), and call them from `hooks.server.ts`; test first per Constitution II (contradicts)
- [X] T067 Show the player's current state with the notice after a refused answer also when JavaScript is on: in `Options.svelte` reload the page data on a failed action, so the page matches what the server holds, per Edge Cases (refused answer) and FR-040 (partial)
- [X] T069 Review `.claude/launch.json` (the dev preview configuration added during implementation): keep it and name it in `apps/web/README.md`, or remove it per plan (unrequested)
