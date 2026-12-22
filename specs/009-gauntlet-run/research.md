# Research: Gauntlet Run

Decisions behind [plan.md](./plan.md). Paths are under `apps/web/` unless they start with `specs/` or `tools/`.

## 1. Pages and addresses

- **Decision**: `/` is the start page, `/daily` holds the daily puzzles (today's `/` moved, with its actions), `/run`
  the run. All three start a session (`hooks.server.ts`); `/privacy` and `/health` still do not.
- **Rationale**: FR-001. Shared result texts hold only the site's address, so old ones land on the start page.
- **Alternatives**: the daily puzzles staying on `/` (rejected in clarification); one page switching by query (two
  unrelated flows in one load function).

## 2. A clock starts only on a form post

- **Decision**: loading `/run` never serves a puzzle. The `start` and `next` actions serve it; the page load shows the
  run as it stands.
- **Rationale**: FR-012. A reload, a back button or a link preview starts nothing. The daily puzzles keep serving on
  load, since they have no limit.
- **Alternatives**: serving on load with a ready page (rejected in clarification).

## 3. Timeouts and expiry are settled when the run is next read

- **Decision**: no scheduled job. Every load and action first settles the run: an open attempt past its deadline is
  written as a timeout with `answeredAt = servedAt + limit`; a run idle for more than 24 hours is ended as expired.
  Expiry wins over a lost last life. A run nobody comes back to stays without an outcome, and the counts treat a run
  without outcome that is idle for more than 24 hours as expired.
- **Rationale**: the hosting offers no dependable job; the result is the same however late the run is read.
- **Alternatives**: a cron job (another thing to deploy and watch).
- **Deadlines**: an answer is accepted until `servedAt + limit + 2 s`; the `timeout` action of the countdown is
  accepted from `servedAt + limit`. Answer and timeout write through the same "only while unanswered" condition, so
  one of them wins.

## 4. The countdown does not use the device's clock

- **Decision**: the page data holds the remaining milliseconds as the server computed them; the browser counts them
  down with its monotonic clock and posts `timeout` at zero. Without scripts the page shows the time remaining at load.
- **Rationale**: FR-010, FR-011. A wrong device clock changes nothing, and the browser reaches zero no earlier than
  the server does.

## 5. Level and lives are derived from the attempts

- **Decision**: a run stores start, last action, end and outcome. Level, lives and the missed novelty are computed
  from its attempts by pure functions.
- **Rationale**: one home per fact, as the daily play already does. The outcome is stored because counts and the
  "one run in progress" rule need it.
- **One run in progress** (FR-002): `runs.active_player_id` holds the player while the run is in progress and null
  afterwards, under a unique key; MariaDB allows many nulls. **One next puzzle**: unique `(run_id, run_position)`.

## 6. Drawing a run puzzle

- **Decision**: a pure function over the active pool of the level, in this order:
  1. drop puzzles already in the run and puzzles of today's or a later daily set (FR-016, FR-025);
  2. after a miss, keep those with another novelty (`novelty_kind` + `novelty_name`), if any (FR-004);
  3. keep those the player has never been served, if any; else the one served longest ago (FR-016);
  4. draw at random among what is left (FR-017).
- **Rationale**: the novelty is already stored per puzzle; no import change is needed.
- **Today's set**: the draw first calls `todaysSet`, so a day without a set has its automatic set before the run can
  pick. Otherwise that set could later take a puzzle the player has just solved.
- **Limit**: a set of a *later* day that does not exist yet can still take a puzzle some player has met in a run, as
  the roadmap accepts.

## 7. Active pool

- **Decision**: each renewal is a row (month, ordinal) with its 30 puzzle ids per level; the active pool is the latest
  renewal. Old renewals stay, so "never active before" is known.
- **Automatic renewal** (FR-015): the first run draw of a month without a renewal writes ordinal 0; a concurrent one
  loses on the unique key and reads the winner's. It only happens once every level has at least one puzzle, so a
  half-imported stock does not fill a pool with holes; until then the run is not available.
- **Manual renewal**: `maintain renew-pool` writes the next ordinal of the month.
- **Alternatives**: a flag on `puzzles` (loses the history, and renewal would update many rows at once).

## 8. Ratings are replaced on a repeat

- **Decision**: `Store.rate` becomes insert-or-update.
- **Rationale**: the spec says a new rating of a repeated puzzle replaces the old one. A second tap on the same
  attempt still changes nothing, because only the request that closed the rating step calls `rate`.

## 9. Shared code with the daily puzzles

- **Decision**: what both flows use moves out of daily modules first, as pure moves: option marking and Roman numerals
  into `pageParts.ts`, share marks and `formatDuration` into `shareMarks.ts`, the rating step's "close, then rate" into
  a function over one attempt. The components `Options`, `RatingStep`, `MarkedOptions`, `Matrix` and `StickyBar` are
  reused; their action addresses are relative, so they work on both pages.
- **Rationale**: constitution II (no duplication).
- **Store**: run methods get their own `RunStore` interface, which `Store` extends, so the daily modules keep a
  readable interface.

## 10. Levels VIII–X in the stock

- **Decision**: no code. The maintainer runs `gauntlet export --levels 8-10 --count 100` with the committed
  `gauntlet.mjs` and imports the file.
- **Rationale**: the export of 2026-12-21 holds levels I–VII only.
