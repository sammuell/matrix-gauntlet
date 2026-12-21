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

The server reads its settings from the environment (`src/lib/server/config.ts`):

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | `mysql://user:password@host:3306/database` |
| `PUBLIC_ORIGIN` | the site's public address, as the share text shows it |
| `CONTACT` | how to reach the maintainer, as the privacy page shows it |
| `CLOCK_OVERRIDE` | development only: a fixed "now" in ISO 8601, to play other days |

Secrets live only in `.env` on the machine that runs the site, never in the repository (FR-002).

## Deploy to the Infomaniak Node.js site

1. Build locally: `pnpm --filter matrix-gauntlet-web build`.
2. Collect the app with its production dependencies into one folder:
   `pnpm --filter matrix-gauntlet-web deploy --prod ../mg-deploy` (run at the repository root).
3. Upload that folder over SSH (rsync or SFTP) into the Node.js site's folder on the hosting. The `.env` file stays
   on the server and is not overwritten.
4. In the Infomaniak Manager, the site runs Node 24 with the start command `node --env-file=.env build/index.js`;
   the hosting passes the port in `PORT` and serves HTTPS.
5. Restart the site in the Manager and open `https://<site>/health`: `{"ok":true,"database":"reachable"}`.

Infomaniak's web hosting database is reachable only from the hosting itself, so the maintainer commands run there
over SSH (research 2): `node --env-file=.env build/maintain.js <command>`. Locally: `pnpm maintain <command>`.
The commands are in `specs/006-web-daily-puzzles/contracts/maintainer-commands.md`; `migrate` first.

## Store tests against a database

The Drizzle store runs the same contract as the in-memory twin when `TEST_DATABASE_URL` names a database the
suite may empty: `TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/mg_test pnpm test`.
