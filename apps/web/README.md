# Matrix Gauntlet website

The daily puzzles and the gauntlet run, served by SvelteKit (adapter-node) from the hosting's MariaDB. Design:
`specs/006-web-daily-puzzles/`, `specs/009-gauntlet-run/`,
`specs/010-templated-explanations/`.

| Page | Shows |
|---|---|
| `/` | the start page: both ways to play, with the player's state in each |
| `/daily` | the daily puzzles |
| `/run` | the gauntlet run |

## Puzzles for the run

A run needs puzzles of every level I–X in the stock; until then it is not available. Export and import what is
missing, at the repository root:

```sh
node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 1-10 --count 100 --out pool/export.jsonl
pnpm --filter matrix-gauntlet-web maintain import ../../pool/export.jsonl
```

The run draws from the active pool of 30 puzzles per level. The first run of a month renews it;
`maintain renew-pool` renews it at once, say after an import.

## Develop

```sh
pnpm install                         # at the repository root
cp .env.example .env                 # in apps/web, then fill in the values
pnpm --filter matrix-gauntlet-web dev
pnpm --filter matrix-gauntlet-web test
pnpm --filter matrix-gauntlet-web check
```

`.claude/launch.json` at the repository root starts the same dev server on port 5173 for the preview pane of the
Claude desktop app, so the page can be checked by eye at phone width.

The server reads its settings from the environment (`src/lib/server/config.ts`):

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | `mysql://user:password@host:3306/database` |
| `CONTACT` | how to reach the maintainer, as the privacy page shows it |
| `ORIGIN` | built server only: the address in the browser, when the server cannot tell it (see below); share texts show it |
| `CLOCK_OVERRIDE` | development only: a fixed "now" in ISO 8601, to play other days |

Secrets live only in `.env` on the machine that runs the site, never in the repository (FR-002).

SvelteKit refuses a form post with a 403 when its origin is not the server's own. The built server takes that from the
`Host` header and assumes HTTPS, so set `ORIGIN` for plain HTTP on localhost, or behind a proxy that changes `Host`.

## Test the built site on localhost

The dev server hides some errors, such as a missing setting, so check the build before a push. With the local
database running, at the repository root:

```sh
pnpm --filter matrix-gauntlet-web maintain migrate
npm run build
ORIGIN=http://localhost:3000 npm start
```

Open `http://localhost:3000/health`, then submit an answer. A database without puzzles needs an export first:
`pnpm --filter matrix-gauntlet-web maintain import ../../pool/<export>.jsonl`.

## Deploy to the Infomaniak Node.js site

The hosting clones this repository, then builds and serves it in place. It offers only npm, so the root `package.json`
has a `build` script that fetches pnpm with `npx`, and a `start` script.

Settings in the Infomaniak Manager (site, advanced settings, Node.js):

| Setting | Value |
|---|---|
| Execution folder | the repository root, `./` |
| Node.js version | 24 |
| Build command | `git pull --ff-only && npm run build` |
| Start command | `npm start` |

The hosting passes the port in `PORT`. The settings file is `apps/web/.env`, created once on the hosting from
`.env.example`; Git ignores it, so a pull leaves it alone.

### Set up the database

Once, on an empty database: over SSH in `apps/web`, after the first build, run
`node --env-file=.env build/maintain.js migrate`, then import the puzzles.

### Each deploy

Database changes go in before the new version is served (FR-038):

1. Push to `main`.
2. Back up the database over SSH before a deploy that brings a new migration:
   `mysqldump --single-transaction <database> > backup-<YYYY-MM-DD>.sql`. Keep the file outside the repository.
3. Run the build in the Manager. If it fails, stop here and do not restart.
4. Over SSH in `apps/web`, run `node --env-file=.env build/maintain.js migrate`. If it fails, do not restart: the
   running server is still the old version, and the database holds only the migrations that completed. Fix, build and
   run `migrate` again; it skips what is already applied.
5. Restart the site in the Manager.
6. Open `https://<site>/health`: `{"ok":true,"database":"reachable"}`. Then submit an answer.

To go back, revert the commit, push, build and restart. That does not undo a migration.

Infomaniak's web hosting database is reachable only from the hosting itself, so the maintainer commands run there
over SSH in `apps/web` (research 2): `node --env-file=.env build/maintain.js <command>`. Locally:
`pnpm maintain <command>`; `migrate` first. The commands:

```text
migrate | import <file> | stats --from <YYYY-MM-DD> --to <YYYY-MM-DD> | renew-pool
```

The daily sets need no command: the first visit of a day draws its set.

## Read the comments

What players wrote about the puzzles is read in the database only. The newest first, each with its puzzle, answer and
rating:

```sql
SELECT c.attempt_id, c.written_at, c.text, p.level, p.id AS puzzle, a.`option`, a.correct, a.timed_out, r.value AS rating,
       c.written_at <= a.rating_step_done_at AS before_solution, c.changed_at > c.written_at AS changed,
       IF(a.run_id IS NULL, 'daily', 'run') AS played
FROM comments c
JOIN attempts a ON a.id = c.attempt_id
JOIN puzzles p ON p.id = a.puzzle_id
LEFT JOIN ratings r ON r.player_id = a.player_id AND r.puzzle_id = a.puzzle_id
ORDER BY c.written_at DESC;
```

`before_solution` is 1 for a comment written on the rating step, before the player saw the solution. To delete one
comment, take its `attempt_id`: `DELETE FROM comments WHERE attempt_id = …;`. Nothing else refers to it.

## Store tests against a database

The Drizzle store runs the same contract as the in-memory twin when `TEST_DATABASE_URL` names a database the
suite may empty: `TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/mg_test pnpm test`.
