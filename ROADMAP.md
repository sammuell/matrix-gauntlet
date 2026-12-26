# Roadmap

## Website MVP

Decided in a grilling session on 2026-12-20. Each slice becomes its own spec kit feature.

### Goal

- The MVP validates: do people play and come back? Free only, no payments. Success is measured by return visitors and finished runs.
- The paid tier is the first slice after the MVP. Its split from the free tier is designed now, so the MVP does not block it.

### Scope

- Daily puzzles and full gauntlet run (levels I–X, 3 lives), both anonymous.
- Daily puzzles: 4 puzzles of levels I, III, V and VII (one constant table), in ascending order, the same set for everyone. No lives, no timer; a wrong answer does not stop the set. The result is the correct count and the total time ("3/4 in 6:12"), shareable.
- No accounts. A server-side session behind a cookie holds the run state and an anonymous player id; the id measures return visits and ties attempts to a player for difficulty tuning. Clearing cookies starts fresh. It is a technical session cookie: no consent banner, the privacy page informs about it.
- Accounts come with the paid slice, when something must survive across devices.

### Timer

- The run has a time limit per level. A timeout costs a life and ends the puzzle (the free rule; the paid rule lets the player keep thinking).
- The daily puzzles have no limit; the result shows the total time.
- The server's clock decides: `shown_at` is stored when a puzzle is served, a reload shows the same puzzle with the same `shown_at`, the client countdown is only a display.
- Limits start generous, about 1 min at level I up to 3 min at level X, in one constant table, and are tuned from the logged solve times.

### After the answer

- Run and daily puzzles: correct or wrong, the solution, and on request an explanation. Sentence templates write it from the puzzle's solution block when it is shown (`specs/010-templated-explanations`); nothing is written by hand or stored. Whether one was opened is logged.

### Difficulty data

- Every attempt is logged: player id, puzzle, run, served, answered, option, correct, timed out.
- After every answer (run and daily puzzle) an optional rating "How much thinking did it take?", 1–5, one per player per puzzle.
- The MVP only collects. Fitting difficulty (player skill vs. puzzle difficulty, then a regression on the blueprint features) is offline analysis; new weights go into the constants in code.

### Stack and hosting

- Node/TypeScript end to end. The generator core becomes a shared package in the pnpm workspace; the skill's CLI and the web app both use it.
- SvelteKit with `adapter-node`. Server logic stays in plain TS modules, tested with `node --test`. Fallback if it feels like too much magic after the first deploy: a small Hono server with HTML templates.
- MariaDB on the Infomaniak web hosting, through Drizzle, which also supports Postgres.
- Infomaniak Node.js site. The first step of the first slice is a hello-world deploy that proves the plan supports it.
- One repository: `tools/gauntlet` stays as core and CLI, the web app goes to `apps/web`, and `pnpm-workspace.yaml` moves to the root and lists both. The pool, attempts and secrets stay out of the repository; exports, which hold answers, are never committed.

### Puzzle pool

- Puzzles are generated offline and loaded by one import script into MariaDB, idempotent by seed and generator version. Stored per puzzle: seed, generator version, level, rule type, difficulty and other picking columns, the SVG of matrix and options, the answer, blueprint and solution JSON. Only the SVG ever reaches the client; option order is shuffled at generation and the SVG carries no hint of the answer.
- The run draws from an active pool of 30 puzzles per level, rotated monthly from the generated stock. A small pool gives the overlap between players the difficulty model needs; the rotation brings fresh puzzles and covers more features over time.
- The daily puzzles are the shared anchor: everyone gets the same 4, with many attempts per puzzle. There is one stock and no separate reserve (KISS, decided 2026-12-21): each daily puzzle is drawn at random from the puzzles of its level never used in a daily set, or from the whole stock when none is left. Overlap with the run is accepted; with hundreds of puzzles per level it is negligible.
- A player never sees a puzzle twice in a run. When a level is used up, the puzzle seen longest ago comes back.
- Runs are unlimited. The logged number of runs per player decides the paid split later (e.g. free one run a day, paid unlimited plus practice by level).

### Slices

Each slice is one spec kit feature. The MVP launches publicly after slice 3, complete.

1. **Generator core as a shared package and pool export** (`specs/005-puzzle-pool-export`, done 2026-12-21). No web yet. The skill keeps working; the existing renderer draws the pool's SVGs.
2. **Web skeleton and daily puzzles** (`specs/006-web-daily-puzzles`, built 2026-12-21; open: the deploy on Infomaniak and the legibility check on a phone). Hello-world deploy on Infomaniak first, then the import script, sessions with the anonymous player id, the 4 daily puzzles, attempt logging, the rating, and a privacy page for the cookie and the logging (nDSG). Legibility at phone width is checked by eye on the real page.
3. **Gauntlet run** (`specs/009-gauntlet-run`, built 2026-12-22; open: the deploy with its migration, the export and import of levels VIII–X on the hosting, and the legibility check on a phone). Lives, time limit per level, the rule type avoided after a wrong answer, active pool with monthly renewal, repeat rules.
4. **Templated explanations** (`specs/010-templated-explanations`, built 2026-12-22; open: the maintainer's review of the sample page before a big export, and the fresh database setup). Explanations for every puzzle, written by templates; daily sets are drawn automatically.

5. **Puzzle comments** (`specs/016-puzzle-comments`, built 2026-12-26; open: the fresh database setup, and the check on a phone with its keyboard open). Free text on the rating step and with the feedback, read in the database. The daily set a player started stays theirs when the day changes.

### After the MVP

- **Paid tier:** accounts (hosted auth), monthly subscription (Stripe), the paid timer rule (keep thinking after a timeout), unlimited practice by level, possibly run limits for the free tier.
- **Difficulty fitting** from the collected attempts and ratings, feeding new weights into the constants.

## Families the generator does not draw yet

The generator only draws families that `tools/gauntlet` implements (rule specs in `src/rules/` and a solver). Each item below is one follow-up: solver support and tests, then a rule spec with its axes, and the family joins the draw.

| Family | Level | Needs |
|---|---|---|
| Foreground and background | II | a feature for which shape is in front; rule on swapping it |
| Movement of two elements | IV | two moving elements per layer, each with its own path |
| Coupling between features | V | one feature determines another; candidate search over feature pairs |
| Hidden features: intersections, total corners | V | counted attributes derived from the drawn shapes |
| Hidden features: enclosed areas, free line ends | VI | the same |
| Overlaid symbols as two shapes | VII | symbols drawn as two different outline shapes (e.g. triangle = 1, circle = 2) instead of black/white fill, so a symbols layer can be overlaid; distractors for the shape mix-up |
| Different operations per kind of element | VIII | one operation per element kind within one layer |
| Occlusion | IX | an element disappears when it lands on another one |

Nesting and the feature bundle are structures: they need the model and the drawing, not a solver, and are not listed here.

## Shapes

- Add a cross. It shows only 2 distinct rotations in 45° steps, so it is no directional shape: rotation would need its own limit on the steps it may turn.

## Spirals

- Evaluate whether spirals can rotate. To settle: which spiral shapes and rotation steps can be told apart by eye; confusion with a moving end (dropping a stroke at the outer end looks much like turning the spiral); interaction with nesting, noise and two ends; the level. A spiral is no directional shape yet, so rotation would widen that glossary entry.

## Fills

- Add a fourth fill, light gray, so that filled sectors can be drawn in the fill color and carry a fill rule: black, gray and light gray, with no field or option showing 0 filled sectors. Until then a shape never has both a fill rule and filled sectors (`specs/011-visible-fillings`). To settle first: legibility on a phone (light gray `#d3d1c7` has about 1.5:1 contrast on white, gray 3.6:1), its dark-mode color, whether plain shapes get it too, and the effect on difficulty and the work budget.

## Generator

- Widen the gate of levels VII–X (`tools/gauntlet/test/gate.ts`, `pnpm gate`) from 20 to 50 seeds (`SEEDS_HARD` in `test/gateSeeds.ts`). Since `specs/004-generator-performance` every level gives a puzzle for all of its gate seeds, and levels VII–X for all of seeds 1–50, the slowest in 1.75 s (measured 2026-12-20). The work budget and the limit of one search (`MAX_SEARCH_SHARE`) now bound every run; recalibrate both with `scripts/workRate.ts` when the solver or the checks change.
- The scene does not yet enforce the minimum radius per line style and stroke width (`tools/gauntlet/docs/drawing.md`, "Minimum radius"), and shows side as sign by its net count only, so canceling is not visible.

## Generator code health

Found in a tech-debt review on 2026-12-18. Ordered by priority, (impact + risk) × (6 − effort). Paths are under `tools/gauntlet/src/generator/`.

1. **Pin for the arrangement.** Pinned layers force `separate` or `single` (`blueprint.ts`, `build`), so bundle, nesting and overlay are reached only over many seeds. Add an `--arrangement` pin and replayable tests per structure. The 9 s test "rarely fail: most rules of a family find values" is a distribution test; reconsider it.
2. **Carrier behavior in the catalog.** About 20 comparisons like `carrier === 'count'` across `blueprint.ts` and `scene.ts`, the `applyValue` switch, the lists `OUTER_FIXED`, `OVERLAID_CARRIERS`, `LAYOUT_CARRIERS` and `PLACE_CARRIERS`, and `SPIRAL` (`blueprint.ts`) and `SPIRAL_CARRIER` (`room.ts`) defined twice. Move capabilities and an `apply(figure, layer, value)` onto `Carrier`, one carrier per commit.
3. **Count blueprint rejections.** `build` returns `undefined` without a reason, so `GenerateFailure` cannot see why level X needs up to 400 attempts. Make its steps a named list that reports why it rejected, and count those reasons like the failed checks.
4. **Split `blueprint.ts`** (700 lines) after item 3: choosing layers, fitting steps, assembly. `drawRemaining` repeats the `drawLayers` loop.
5. **Resolve the rule once.** `LayerBlueprint.rule` is a string with family, level, type and difficulty copied beside it; `parseRuleId` and `findRule` run again in `draft.ts`, `withSpiralStrokes` and `fitsPieces`, and the trial draw is written twice. Store the found rule and add one helper that tells whether a rule finds values.
6. **Shared reasoning module.** `draft.ts` imports helpers of the checks (`alternativesFor`, `easierCandidates`, `plausibleWrongValues`, noise patterns). Move them to a module that checks and generator both use. Low priority.
7. **Feasibility from one sample.** `fitsPieces` and `withSpiralStrokes` judge whether a rule finds values with one trial draw (`TRIAL_SEED = 0`). A rule can pass that draw and still fail on others. Judge on several draws, through the one helper of item 5.
8. **Compatibility rules as a table.** Pairwise rules are if-chains in `fitsArrangement`, the `drawNoise` filter, `clashesWithRotation`, `spiralKeepsFullSize` and `dotsCarryOnlyCount`. Make them a list of named predicates, each with its own test.
9. **One return convention.** Blueprint steps return `undefined`, `null` or throw `DrawError` for "redraw" and "impossible pin". Use one result type (ok, redraw with reason, error). This also serves item 3.

The last three items came from a later pass over the same review and are scored the same way. Items 4, 6, 10, 16, 17 and the typing half of item 1 of the review were done in `specs/002-generator-code-health`. The former item 7, attempts instead of the clock, was done in `specs/003-attempts-not-clock`: time sat inside single draws, so a work budget counted from the solver bounds a run, and the time limit is only a cutoff. The former item 1, matrix-dependent checks once per draft, was done in `specs/004-generator-performance`: their findings are kept per draft, and level X gives a puzzle for 17 of the gate's 20 seeds instead of 10. The former item 10, room geometry computed once, was done there too: a memo per blueprint attempt, with no measurable effect on the gate (17.1–17.2 s before and after), since drawing blueprints takes about 5 % of it.

## Known limits

- `render` without a file reads the shared `<tmp>/matrix-gauntlet/puzzle.json`, which `generate` writes; two Gauntlet chats on one machine at the same time overwrite each other's puzzle. To be solved with the web app and its database, where every puzzle has its own stored definition.
