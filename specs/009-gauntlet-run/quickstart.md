# Quickstart: Gauntlet Run

How to check the run end to end. Rules in [data-model.md](./data-model.md), pages in
[contracts/pages-and-actions.md](./contracts/pages-and-actions.md).

## Prerequisites

- The local database and `apps/web/.env` as in `apps/web/README.md`.
- A stock with every level. The export of 2026-12-21 lacks VIII–X. At the repository root:

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 8-10 --count 100 --out pool/export-levels-8-10.jsonl
```

```powershell
pnpm --filter matrix-gauntlet-web maintain migrate
```

Then `maintain import` both export files (paths relative to `apps/web`, e.g. `../../pool/export-levels-8-10.jsonl`).

## Automated

```powershell
pnpm --filter matrix-gauntlet-web test
```

```powershell
pnpm --filter matrix-gauntlet-web check
```

With `TEST_DATABASE_URL` set, the test run also checks the store contract against MariaDB.

## By hand (dev server, at 360 px)

1. `/`: two cards, both new. Open the run, start it: "Puzzle 1 · Level I · ♥♥♥", countdown running.
2. Reload: the countdown goes on; it does not restart.
3. Answer: rating step, then feedback without explanation; "Next puzzle" serves level II after a correct answer.
4. Select an option and let the countdown reach zero: rating step, then "Time is up.", one empty heart, same level.
5. Close the tab on an open puzzle, wait past the limit, reopen: that puzzle is timed out.
6. Lose all lives: result, share text, "New run". Start page shows the run as new.
7. "End run" and confirm: the start state, no result.
8. With `CLOCK_OVERRIDE` a day later: a run left in progress has expired.
9. `maintain renew-pool`, then `maintain stats --from <today> --to <today>`: the runs above with their outcomes.
10. `/daily` still plays as before; `/privacy` names what a run stores.

A won run is played by the automated tests; by hand it needs the answers from the database.

## Deploy

As in `apps/web/README.md`: back up, build, `maintain migrate` (migration `0002`), restart, import levels VIII–X.
