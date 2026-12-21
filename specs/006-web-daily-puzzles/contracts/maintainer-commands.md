# Contract: Maintainer Commands

`node --env-file=.env build/maintain.js <command> [arguments]`, run in the deployed `apps/web` folder on the hosting
over SSH (research 2); `pnpm build` bundles it with the workspace package, since Node strips no types inside
`node_modules`. In development: `pnpm maintain <command>`. Reads `DATABASE_URL` from `.env`; never prints it. Exit 0 on success, 1 on a refused
input or a failure, with one line saying why.

## `migrate`

Applies the pending SQL migrations of `drizzle/`. Prints the migrations applied, or "up to date".

## `import <file>`

Reads an export file (JSON Lines, contract `specs/005-puzzle-pool-export/contracts/pool-record.md`).

- Validates every line first; one invalid line refuses the whole file, naming line number and reason (unknown
  `format`, missing key such as `solvedMatrixSvg` in an export from before step 2, answer out of range).
- Then stores all records in one transaction; a record whose (`level`, `seed`, `generator_version`) exists is
  skipped.
- Prints per level: imported, skipped as already present.

## `schedule --from <YYYY-MM-DD> --days <n>`

For each day from `from` on that has no set (a puzzle in any set, future days included, counts as used): draws one puzzle per daily level (FR-008) and stores a scheduled set
without explanations. Days that already have a set are left as they are and listed.

- Prints per day the puzzles drawn, and per level whether the fallback (a puzzle already used in a daily set) was
  needed.
- Writes `daily/schedule-<from>.json` (contract `explanation-file.md`) with every newly scheduled set. The folder is
  private and not part of the repository.

## `explanations <file>`

Reads a filled explanation file. Stores each non-empty explanation for its set and position, replacing a text
already loaded, also on or after the set's day, to correct it; a set with all 4 becomes ready (FR-039). Refuses the
file if a set or position does not exist, if a set is automatic, or if a puzzle id does not match the stored set.
Prints per day: ready, corrected, or which positions are still missing.

## `stats --from <YYYY-MM-DD> --to <YYYY-MM-DD>`

One line per day: set kind, visited, started, finished, returned, ratings, explanations opened (research 11).
