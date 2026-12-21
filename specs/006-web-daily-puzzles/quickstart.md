# Quickstart: Web Skeleton and Daily Puzzles

Validation scenarios for slice 2. Commands run in PowerShell from the repository root unless noted.

## Prerequisites

- Node 24 and pnpm; `pnpm install` at the root.
- A local MariaDB with an empty database; its URL in `apps/web/.env` as `DATABASE_URL` and, for the integration
  suite, `TEST_DATABASE_URL` (a second, throwaway database).
- An export file from slice 1, e.g. `pool/export-<version>.jsonl`, with puzzles of levels I, III, V and VII.
- For the hosting: the Infomaniak Node.js site (Node 24, start command `node build/index.js`), SSH access, and its
  MariaDB database with the URL in the site's `.env`.

## 1. Tests

```powershell
pnpm --filter matrix-gauntlet-web test
```

All unit tests pass; the integration suite runs when `TEST_DATABASE_URL` is set. `pnpm test` in `tools/gauntlet`
still passes.

## 2. Hello world on the hosting (US1)

1. Build and assemble the deploy folder, upload it to the site's folder over SSH (steps in `apps/web/README.md`).
2. Restart the site in the Manager; open `https://<site>/health` on a phone: `ok: true, database: reachable`.
3. Change the page text, deploy again: the new text is served.

## 3. Import and schedule (US3)

Locally (same commands on the hosting over SSH):

```powershell
cd apps/web
node scripts/maintain.ts migrate
node scripts/maintain.ts import ../../pool/export-<version>.jsonl
node scripts/maintain.ts import ../../pool/export-<version>.jsonl
node scripts/maintain.ts schedule --from <tomorrow> --days 7
```

- The second import imports 0 and skips all (SC-005).
- `schedule` lists 7 days with 4 puzzles each and writes `daily/schedule-<tomorrow>.json`.
- Fill in the explanations with the skill's agent, review them, then `node scripts/maintain.ts explanations
  daily/schedule-<tomorrow>.json`: every day reports ready.
- An import file with one line changed to `"format": 999` is refused as a whole.

## 4. Play a set (US2, US4)

Start the app (`pnpm --filter matrix-gauntlet-web dev`) with the clock set to a scheduled day (configuration
`CLOCK_OVERRIDE`, development only), open it in a phone-width window:

- Puzzle 1 of 4, level I; view source: no answer, no solution, no blueprint (SC-003).
- Answer wrong, then reload: the feedback of the first answer, the solution highlighted; the explanation opens; rate
  it 4, then 2.
- Finish the set: "c/4 in m:ss"; share text has date, count, time, 4 marks, the address.
- Reload: the result, not a new set. Next day (clock override): a new set.
- A day with no scheduled set: the first visit gets an automatic set; "No explanation was written for this day."
- `node scripts/maintain.ts stats --from <day> --to <day>`: 1 visited, 1 started, 1 finished, 1 rating, 1
  explanation opened (SC-004, SC-006).

## 5. Privacy (US5)

Footer link on every state of `/` leads to `/privacy`; it names the cookie `mg_session`, visit days, attempts,
ratings, explanation views, the retention, the hosting and a contact.

## 6. Legibility (US6)

On the hosting, on a phone or at 360 px and 430 px width, view one scheduled week: every matrix and option readable
and tappable without zooming, no sideways scrolling (SC-007, FR-033). Once with the phone in dark mode: the page
stays light (FR-029). Note any puzzle that is not legible and fix the layout.
