# Research: Templated Explanations

## 1. Where the templates live

**Decision**: in the generator package, `tools/gauntlet/src/explanation/`, exported from `src/index.ts`. The web app
calls it on the server. `src/main.ts` must not import it.

**Rationale**: the templates read families, carriers and layouts that are defined there, so a type check and a test
over generated puzzles can cover them. The generator version is the hash of the compiled `gauntlet.mjs`, which is
bundled from `main.ts`: a wording fix therefore changes no generator version and reaches every stored puzzle with a
web deploy.

**Alternatives**: in `apps/web` (no access to the generator's catalogs and test corpus without exporting them all);
in `gauntlet.mjs` (every wording fix would make a new generator version).

## 2. When the text is made

**Decision**: on the server, when the player unfolds it (spec, Clarifications).

**Rationale**: the solution block stays private, and the unfold request and its logging exist already.

## 3. The solution block is version 1

**Decision**: the block starts with `version: 1`. Nothing is deployed, so the database is purged and no older block
exists: the templates handle this one shape only, and every puzzle has an explanation. The import refuses a record
whose block has another version.

**Rationale**: the check sits where data comes in, so no page needs a path for a puzzle without an explanation. The
number is there for the first change of facts after the launch.

## 4. How a layer is named

**Decision**: the block records per layer what it is drawn on: region, and, where it is the same in every field and
option, shape and size grade. The template names the layer:

| Arrangement | Name comes from |
|---|---|
| single, bundle | the feature the rule runs on ("Fill", "Number") |
| separate | the region and the direction of the regions ("Left figure") |
| nesting | "Outer figure", "Inner figure" |
| overlay | the layer's own shape and size ("Small squares") |

Two layers of one figure are told apart by their feature, since a figure never carries the same property twice. An
overlay whose shapes are changed by a rule falls back to the feature.

The overlay shapes are drawn with the scene, not in the blueprint, so `drawSolvedScene` also returns the figures.
It draws no additional random number: every seed keeps its puzzle.

**Alternatives**: reading the figures from the scene in the template (FR-013 forbids it, and elements carry no
layer); "layer 1", "layer 2" (the player cannot match it to the picture).

## 5. Language-neutral facts

**Decision**: remove `description` (English half-prose) from the layer facts and store `visibleLines` as
`{ scope, number }` instead of "row 1". Rule ids, carrier names, nominal values (`circle`, `black`, `empty`) and
value codes (`{0,3}`) stay: they are identifiers. The skill reads `rule` instead of `description`.

## 6. Shape of the templates

**Decision**: one entry is a label (the layer's name) and whole sentences with `{placeholders}`, held in tables:
one per rule family, plus tables for set operations, post-processing, carriers, shapes and fills. The tables are
typed by `Family`, `SetOperationName` and `SymmetryName`, so a missing entry fails `pnpm typecheck`. Carriers and
shapes are plain strings in the catalog; a test asserts that each has a phrase.

**Rationale**: FR-007 and FR-015. No i18n library and no locale parameter now; a second language is a second set of
tables.

## 7. Values in words

**Decision**: counts, sizes, stroke widths, corners, sectors, side sums and nominal values are listed; rotations and
positions are named as directions; places and symbols are never listed, the text points to the solved matrix.

## 8. Explanation views in the run

**Decision**: `explanation_views.daily_set_id` becomes nullable; a run view stores none. The primary key (player,
puzzle) stays, so a view is logged once.

**Alternatives**: a `run_id` column (nothing asks which run a view belonged to).

## 9. One kind of daily set, one initial setup

**Decision**: drop `daily_sets.kind`, `daily_sets.ready_at` and `daily_set_puzzles.explanation` from the schema.
`todaysSet` returns the day's set or draws one. The `set` column of `stats` goes.

No migration is written for this. Migrations `0000` to `0002` are removed and one `0000_initial` is generated from
the new schema; `maintain migrate` runs it as the initial setup. The maintainer drops the existing tables by hand,
`__drizzle_migrations` included, and runs the setup.

**Rationale**: nothing is deployed, so there is no data to carry over and no history worth replaying. Changes after
the launch are migrations on top of this one.

**Alternatives**: a migration `0003` (keeps a history no database needs); removing `maintain migrate` and creating the
tables from hand-run SQL (a second setup path beside the one the store tests use).

## 10. Coverage over generated puzzles (SC-002)

**Decision**: `pnpm test` explains a small fixed set of seeds per level; the gate (`pnpm gate`) explains 100 per
level. Both assert that no text holds a rule id, an internal name, a value code outside its allowed place or an
unfilled placeholder.

**Rationale**: generating 1000 puzzles is too slow for every commit.
