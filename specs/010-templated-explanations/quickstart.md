# Quickstart: validating Templated Explanations

## Tests

In `tools/gauntlet`: `pnpm build` (type check, tests, compile, smoke), then `pnpm gate`.

In `apps/web`: `pnpm test`, then `pnpm check`.

## Review the sentences (story 4, SC-004)

In `tools/gauntlet`: `node scripts/previewExplanations.ts`. Open the page it names: every rule family and
arrangement appears with its solved matrix and text. Each sentence is correct and understandable.

## End to end

Prerequisites: a database and `apps/web/.env` as the web README describes.

1. Drop all tables of the local database by hand, `__drizzle_migrations` included.
2. Export a small pool: `node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 1-10 --count 30 --out pool/check.jsonl`
3. In `apps/web`: `pnpm maintain migrate` (the initial setup), `pnpm maintain import ../../pool/check.jsonl`,
   `pnpm maintain renew-pool`, `pnpm dev`.

| Check | Expected |
|---|---|
| Play a daily puzzle, skip the rating, tap "Show explanation" | how the layers share the field, one line per layer and "Difficulty: N" ([contract](contracts/explanation-text.md)) |
| Reload, unfold again | same text; one view logged |
| Run: answer correctly, answer wrong, let one time out | each feedback offers the explanation |
| Read the page source and requests before the feedback | no explanation and no solution block |
| `pnpm maintain schedule` | unknown command |
| Import a pool file exported before this feature | refused, nothing stored |
