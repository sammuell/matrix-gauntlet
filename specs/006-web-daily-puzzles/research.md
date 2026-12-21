# Research: Web Skeleton and Daily Puzzles

## 1. Web framework and page model

- **Decision**: SvelteKit 2 (Svelte 5) with `@sveltejs/adapter-node`, as `ROADMAP.md` decides. Pages render on the
  server; the answer, the explanation view and the rating are form actions (`POST`) that also work without client
  JavaScript. Client JavaScript only adds the share button and keeps the page from reloading on a form post.
- **Rationale**: the answer check must run on the server anyway (FR-016); form actions give that with no hand-made
  API. Server logic stays in plain modules under `src/lib/server/`, so it is tested with `node --test` and the
  roadmap's fallback (a small Hono server) would reuse it unchanged.
- **Alternatives considered**: a JSON API with a client-rendered page (more code, the solution check is the same);
  Hono with HTML templates (the roadmap's fallback if SvelteKit feels like too much magic after the first deploy).

## 2. Hosting, deploy and where the maintainer tool runs

- **Decision**: build locally, then `pnpm --filter matrix-gauntlet-web deploy --prod <folder>`, which copies
  `apps/web` with its production dependencies and the workspace package into one folder. Upload it over SSH (rsync
  or SFTP) into the Node.js site's folder; the site's start command is `node build/index.js` and the site's Node
  version is 24. Secrets go into an `.env` file on the server only, read at start. The maintainer tool
  `scripts/maintain.ts` runs on the hosting over SSH (`node scripts/maintain.ts <command>`). A deploy that changes
  the schema runs in this order (FR-038): database backup (Infomaniak's backup or a `mysqldump` over SSH), upload into
  a new folder, `maintain migrate` there, then switch the site to the new folder and restart. If `migrate` fails,
  the site keeps serving the old folder. Migrations are written to be safe to run again (`IF NOT EXISTS`, one
  change per migration), since MariaDB cannot roll back schema changes in a transaction.
- **Rationale**: Infomaniak's Node.js sites start the configured command and pass the port in `PORT`; source code
  can come by ZIP, SSH or SFTP. Infomaniak documents outside access to databases only for a Cloud Server, so the
  web hosting's MariaDB is reachable only from the hosting itself: the tool must run there. Building locally keeps
  pnpm and the build off the server.
- **Risk**: whether the site's build environment and Node 24 behave as documented. Step 1 (hello world) proves it:
  deploy, restart, `/health` reports the database reachable. If it fails, the roadmap's fallback applies.
- **Alternatives considered**: building on the server with the site's build command (needs pnpm there and the whole
  workspace); running the tool on the maintainer's machine against the remote database (not reachable); an admin
  page (excluded by FR-031).
- **Sources**: Infomaniak knowledge base, "Modify the configuration of a Node.js site" (FAQ 2535) and "Access
  databases from outside" (FAQ 1017).

## 3. Database access and migrations

- **Decision**: Drizzle ORM with the `mysql2` driver. `drizzle-kit generate` writes SQL migrations into
  `apps/web/drizzle/`, committed; `maintain migrate` applies them with Drizzle's migrator. JSON values (option SVGs,
  definition, blueprint, solution block) are stored as `LONGTEXT` holding JSON and parsed in the store.
- **Rationale**: the roadmap names Drizzle because it also supports Postgres. Generated SQL is reviewable and runs
  the same everywhere. MariaDB's `JSON` type is an alias of `LONGTEXT`, so text is honest about what is stored.
- **Alternatives considered**: `drizzle-kit push` on the server (no record of what changed); hand-written SQL
  (drifts from the schema types).

## 4. Testing the server logic

- **Decision**: the logic talks to one `Store` interface. `memoryStore.ts` implements it with maps for unit tests;
  `drizzleStore.ts` implements it with SQL and has an integration suite that runs against a local MariaDB when
  `TEST_DATABASE_URL` is set and is skipped otherwise. The random source and the clock are injected.
- **Rationale**: constitution I asks for a failing `node --test` test first; the logic (drawing, progress, answers,
  result, import validation) is tested fast and without a database. The integration suite checks the SQL
  (uniqueness, "first answer wins", all-or-nothing import) where it matters.
- **Alternatives considered**: SQLite in tests (another dialect, other SQL); a database for every test run (slow,
  and a setup step for every contributor).

## 5. Session cookie and anonymous player

- **Decision**: one cookie `mg_session` holding a random 32-byte token (base64url). The server stores only its
  SHA-256 hash in `sessions`, which points to a `players` row. Attributes: `HttpOnly`, `Secure`, `SameSite=Lax`,
  `Path=/`, `Max-Age` one year, renewed on every visit. A token the server does not know starts a new player. A
  player counts as started only once they answered a puzzle, so visits without a cookie (blocked cookies, bots)
  create players that the counts leave out.
- **Rationale**: the cookie is the technical session cookie of the clarification (FR-028). A random token needs no
  signing key; storing its hash means a leaked database holds no usable cookie. A session table apart from players
  leaves room for accounts in the paid tier.
- **Edge**: an answer posted without a cookie cannot belong to a served puzzle; the page says progress needs
  cookies (spec, Edge Cases).
- **Alternatives considered**: a signed cookie holding the player id (needs a key, cannot be revoked); the player id
  itself as cookie value (a leaked database would hold valid cookies).

## 6. The day and the set a player sees

- **Decision**: the day is the calendar date in `Europe/Zurich` (`Intl.DateTimeFormat`), computed from the server
  clock in `clock.ts`. On load, a player with an unfinished play of yesterday's set continues it; otherwise they get
  today's set. A finished player sees their result and the start of the next day. In development,
  `CLOCK_OVERRIDE` sets the server clock to a given instant so days can be checked by hand; production refuses it.
- **Rationale**: one date for everyone (spec, Assumptions); a set started before midnight stays theirs (Edge Cases).
  Looking back one day is enough because only today's set can be started (FR-032).

## 7. Drawing a daily set

- **Decision**: one pure function `drawSet(levels, candidates, random)`: per level in `DAILY_LEVELS`, the candidates
  are the puzzles of that level never in any daily set; when there are none, all puzzles of that level, and the
  draw reports the fallback. `random` is `crypto.randomInt` in production and a fixed sequence in tests.
- **Rationale**: the clarified rule (FR-008), one home for scheduling and the automatic set. An injected random
  source keeps tests deterministic without a distribution test (constitution I).

## 8. Scheduled sets, explanations and the automatic set

- **Decision**: `maintain schedule --from <day> --days <n>` draws a set per free day and writes it as a `scheduled`
  set without explanations, plus a private file `daily/schedule-<from>.json` (contract `explanation-file.md`) with
  each puzzle's pictures, solution letter and solution block. The maintainer downloads it, the skill's agent fills in
  one explanation per puzzle, the maintainer reviews it, uploads it, and `maintain explanations <file>` stores them;
  a set becomes ready when all 4 are there (FR-009). On a day whose set is missing, the first request draws an
  `automatic` set (FR-030); a scheduled set that is still not ready on its day becomes `automatic` and keeps its
  puzzles but shows no explanation. The unique day of a set makes two simultaneous first requests safe: the second
  insert fails and the set is read again.
- **Rationale**: one stock, one draw rule, one page behavior for "no explanations". Turning an unready set into an
  automatic one serves the same puzzles everyone could already expect and keeps FR-009 (a scheduled set never goes
  live without its 4 explanations).
- **Explanation content**: one text per puzzle, independent of the option the player chose: one point per layer of
  the solution block, then noise and hidden field if set, then the difficulty line, in the skill's style and
  glossary, without the "One life lost." line. Stored as plain text; the page shows paragraphs and "- " lines as a
  list, escaped.
- **Alternatives considered**: drafting explanations on the server (the agent runs on the maintainer's machine);
  per-option explanations (four times the review work for a set).

## 9. Answers and the first answer

- **Decision**: serving a puzzle inserts its attempt with `served_at` once (unique player, set and puzzle); a reload
  reads the same row, so the time stays. An answer updates the attempt only where `answered_at` is still empty; when
  no row changes, the page shows the recorded answer (two tabs). An answer for a puzzle that is not the player's
  current puzzle of their set is refused.
- **Rationale**: the server's clock decides (roadmap, "Timer"); one conditional update makes the first answer final
  without locks (FR-016).

## 10. Result and share text

- **Decision**: total time = last `answered_at` − first `served_at` of the play, shown as `m:ss` (or `h:mm:ss` past
  an hour). The share text is four lines: `Matrix Gauntlet <day>`, `<correct>/4 in <time>`, one mark per puzzle
  (🟩 correct, 🟥 wrong), and the site's address. The share button uses the Web Share API, else the clipboard;
  without JavaScript the text is shown ready to copy.
- **Rationale**: FR-019 and FR-020; the marks reveal no solution.

## 11. Counts for the maintainer

- **Decision**: `maintain stats --from <day> --to <day>` prints per day: players who visited, started (answered at
  least one puzzle of that day's set), finished (all 4), returned (visited that day and on an earlier day), the set's
  kind, ratings given and explanations opened. A visit is one row per player and day in `visits`.
- **Rationale**: FR-025 and SC-006 with one table that is cheap to write and to count.

## 12. Light mode, mobile first and the privacy page

- **Decision**: `app.css` sets `--text-primary`, `--surface-1` and `--border-strong` to light values only, as the
  exported SVGs expect (slice 1, research 6), and `color-scheme: light`, so a phone in dark mode still shows the
  light page (FR-029). Styles are written for 360 px first and widen with `min-width` media queries; above phone
  width the page is centered with a maximum width (FR-033). The matrix SVG scales to the page width; options sit in
  a grid of as many columns as fit at 90 px or more, at most 4: 3 at 360 px, 4 at 430 px (FR-033). Options shown
  at 90 px instead of 100 px stay above the minimum sizes of `legibility.ts` only if those were chosen with margin;
  the legibility pass checks it (US6). The privacy page is static text with the contact
  address from the server configuration; it names the cookie, each logged item, the purpose, the retention (no fixed
  period) and the hosting in Switzerland.
- **Rationale**: FR-027, FR-029, FR-033, US6; one theme halves the legibility checks; the contact address stays
  out of the repository.
- **Alternatives considered**: following the device's dark mode (dropped for the MVP on 2026-12-21).

## 13. Health check

- **Decision**: `GET /health` returns `{ "ok": true, "database": "reachable" | "unreachable" }` after a `SELECT 1`
  with a short timeout; no error text, no configuration.
- **Rationale**: US1 scenario 3 without leaking secrets (FR-002).

## 14. Answer and solution in the puzzle table

- **Decision**: one `puzzles` table holds the whole pool record, answer, blueprint and solution block included. The
  store offers `publicPuzzle(id)` (id, level, matrix and option SVGs) for serving a puzzle, and reads the answer and
  solution only for the answer check, the feedback and the maintainer tool. A test renders the page data of every
  state before an answer and checks it holds neither the answer nor the solution (SC-003).
- **Rationale**: the data is not personal and the table is internal to the server, so a second table for a
  one-to-one relation adds joins and nothing else. The real risk is a page load handing a whole row to the page,
  since SvelteKit serializes whatever `load` returns into the HTML; one named public view and its test guard that.
- **Alternatives considered**: a separate `puzzle_secrets` table (dropped on 2026-12-21: more complex, same
  protection as the public view).

## 15. The solved matrix

- **Decision**: the generator draws it, at export time. `drawScene` also returns the pictures of the "?" field and
  the hidden field (`solvedFields`), drawn like every other field; this uses no random draw, so every puzzle stays
  the same for its seed. A new `renderSolvedMatrix(scene, question, solvedFields)` draws the full matrix: the "?"
  field with its solution and a thick green frame, the same green as the solution's frame among the options; the
  hidden field with its content and the hatching kept as a band along the inside of its frame, a little stronger
  than in the mockup, so the content stays legible and the field stays recognizable. Variant A of the solved-matrix
  mockup of 2026-12-21, chosen over corner marks (easy to miss on a phone) and a dashed frame (a third frame style). The
  pool record gets one private field, `solvedMatrixSvg`; `render` and `renderPuzzle` stay unchanged. The import
  requires the field, so stock is exported again after this step (cheap since slice 1).
- **Rationale**: the hidden field's content is in no record today (the scene holds `null` there), so only the
  generator can draw it (constitution IV). Drawing at export keeps the web app free of rendering code.
- **Alternatives considered**: placing the correct option's SVG over the "?" field on the page (cannot show the
  hidden field, and positions would be guessed outside the renderer); rendering in the web app at import (needs the
  hidden field's picture, which the record lacks).
- **To check by eye**: frame color and hatching band in the quickstart's legibility pass (US6).

## 16. Marking the options

- **Decision**: the solution gets a green frame outside its picture, a ✓ badge and the label "Solution"; a wrong
  choice a red frame, a ✗ badge and the label "Your answer"; a correct choice a green frame, ✓ and "Your answer";
  all other options are dimmed. A headline repeats the outcome: "Correct" or "Wrong. The solution is X." Agreed on
  the feedback mockup of 2026-12-21.
- **Rationale**: FR-035; color, symbol and label together stay readable with red-green color blindness. The frame
  sits outside the SVG, which draws its own frame and must not shrink.

## 17. Font and icons

- **Decision**: Inter from `@fontsource/inter` (weights 400 and 600, Latin subset), bundled by Vite and served by
  the site; Phosphor icons from `@phosphor-icons/core`, the few used (check, x, share) inlined as SVG at build.
- **Rationale**: FR-036. A font or icon CDN sends every visitor's IP address to a third party before any consent;
  self-hosting keeps the privacy page true (FR-026, FR-028). Both are free: Inter under the SIL Open Font License,
  Phosphor under MIT.
- **Alternatives considered**: Google Fonts (dropped on 2026-12-21 for the reason above); an icon font (loads every
  icon for three).
