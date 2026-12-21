# Matrix Gauntlet website

The daily puzzles, served by SvelteKit (adapter-node) from the hosting's MariaDB. Design: `specs/006-web-daily-puzzles/`.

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
| `SITE_ORIGIN` | the site's public address, as the share text shows it |
| `CONTACT` | how to reach the maintainer, as the privacy page shows it |
| `CLOCK_OVERRIDE` | development only: a fixed "now" in ISO 8601, to play other days |

Secrets live only in `.env` on the machine that runs the site, never in the repository (FR-002).

## Deploy to the Infomaniak Node.js site

Database changes go in before the new version is served, and a failed change leaves the old version running
(FR-038):

1. Build locally: `pnpm --filter matrix-gauntlet-web build`.
2. Collect the app with its production dependencies into one folder:
   `pnpm --filter matrix-gauntlet-web deploy --prod ../mg-deploy` (run at the repository root).
3. Back up the database over SSH before a deploy that brings a new migration:
   `mysqldump --single-transaction <database> > backup-<YYYY-MM-DD>.sql`.
4. Upload that folder over SSH (rsync or SFTP) into a **new** folder next to the served one, and copy the served
   folder's `.env` into it. The served folder stays untouched.
5. In the new folder run `node --env-file=.env build/maintain.js migrate`. If it fails, stop here: the old folder
   is still served and the database holds only the migrations that completed. Fix, upload again, and run
   `migrate` again; it skips what is already applied.
6. Point the Node.js site in the Infomaniak Manager at the new folder (Node 24, start command
   `node --env-file=.env build/index.js`; the hosting passes the port in `PORT` and serves HTTPS) and restart it.
7. Open `https://<site>/health`: `{"ok":true,"database":"reachable"}`. Keep the previous folder until the next
   deploy, to switch back.

Infomaniak's web hosting database is reachable only from the hosting itself, so the maintainer commands run there
over SSH (research 2): `node --env-file=.env build/maintain.js <command>`. Locally: `pnpm maintain <command>`.
The commands are in `specs/006-web-daily-puzzles/contracts/maintainer-commands.md`; `migrate` first.

## Ratings for the difficulty analysis

Since migration `0001_rating_step` the rating is asked on the rating step, before the player learns whether the
answer was correct (`specs/007-answer-flow`). Ratings given before that were given after the feedback, so they may
lean toward "hard" after a wrong answer: analyze them apart. The migration set `rating_step_done_at` to
`answered_at` for every attempt answered before it, while a rating step closed later is always after the answer;
so a rating whose attempt (same player and puzzle) has `rating_step_done_at = answered_at` is the old kind.

## Store tests against a database

The Drizzle store runs the same contract as the in-memory twin when `TEST_DATABASE_URL` names a database the
suite may empty: `TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/mg_test pnpm test`.
