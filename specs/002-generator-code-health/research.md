# Research: Generator Code Health, Low-Hanging Fruit

All paths under `tools/gauntlet/`. No open questions remain; each decision below was settled by reading the code.

## R1. How to prove "same output" (FR-001, SC-001)

- **Decision**: Add `scripts/fingerprint.ts`. It runs `generate` for seeds 0–9 on each of the 10 levels with a
  generous time limit (60 s), and prints one line per run: level, seed, and a SHA-256 of the JSON of
  `{ blueprint, puzzle, scene }` on success, or of `{ failure: message, failures }` on a `GenerateFailure`. Run it
  on `main` before the first commit, keep the output in the scratch folder, and diff it after every commit.
- **Rationale**: The stored golden puzzles (`test/golden/puzzles`) are only drawn when missing, so they do not
  compare the generator with itself. A 100-run fingerprint is too slow for `pnpm test` (level X needs seconds a
  seed) but fine as a manual check. Hashing the failure map also covers FR-004: the counts per key must not change.
  The generous limit keeps `timeLeft()` out of the comparison (item 9 stays open).
- **Alternatives**: A `node --test` snapshot (rejected: adds minutes to every test run); `pnpm gate` alone (rejected:
  checks success counts, not equality).
- **Kept or removed afterward**: kept. Items 3, 5, 7 and 8 are refactorings too and need the same proof; the script is
  a tool, not dead code.

## R2. Typed check dependency (item 1, FR-002, FR-003)

- **Finding**: `OPTION_INDEPENDENT` in `src/generator/generate.ts` lists `intendedRule`, `realWork`, `hiddenFields`,
  `questionPosition`, `history`, `everyCase`. Of these, `everyCase` reads `context.puzzle.options`
  (`optionsShowing`): the list says "other options do not fix its failure", not "does not read the options".
- **Decision**: Add `dependsOn: 'matrix' | 'options' | 'scene'` to `Check` in `src/checks/types.ts`, meaning *the
  smallest part of the draft whose redraw can change the outcome*. The six checks above get `'matrix'`;
  `legibility` and `decomposition` get `'scene'`; all others `'options'`. `generate.ts` replaces
  `OPTION_INDEPENDENT.includes(error.check)` with a set derived from `CHECKS` (`src/checks/index.ts`).
  `everyCase` keeps `'matrix'`, with a why-comment: a table entry left open by the full lines stays open whatever
  the options show.
- **Rationale**: "dependsOn" names what the retry logic needs; "reads" would be wrong for `everyCase` and would change
  the retry flow (and every seed). Required field, so a new check without it fails `tsc`.
- **Test first**: a test that every check in `CHECKS` has a `dependsOn` and that the matrix-dependent names equal the
  six above; a test that `generate` redraws values when a matrix-dependent check fails, using the existing
  replay seeds in `test/generate.test.ts`.
- **Alternatives**: deriving dependency from the code (rejected: not checkable); keeping the list but typing it as
  `CheckName[]` (rejected: still a second place to keep in step, which item 1 asks to remove).

## R3. Typed failure keys (item 16, FR-004)

- **Finding**: `failures: Map<string, number>` gets stage keys `values`, `options`, `search` and every `CheckName`.
  `CHECK_NAMES` contains `options` too: a failed `options` check and a failed options stage share one key today.
- **Decision**: Keep the stage names in `const STAGES = ['values', 'options', 'search'] as const` and type the report
  as two maps: `stageFailures: Map<Stage, number>` and `checkFailures: Map<CheckName, number>`. `GenerateFailure`
  exposes both. `mostFrequentCheck` becomes `mostFrequentFailure: Stage | CheckName | null`, the top key of both maps
  summed per key: `src/generateCommand.ts` prints it as "most frequent failure", and a stage can win there today, so
  the CLI output stays the same.
- **Consequence for R1**: splitting the maps separates the `options` collision, so the failure hash changes on
  seeds where both kinds happened. The fingerprint script hashes the **sum per key** (the old shape) so the
  comparison stays exact; the split is checked by its own test.
- **Rationale**: the collision is exactly the mix item 16 warns about.
- **Alternatives**: prefixing stage keys (`stage:values`) in one map (rejected: still strings).

## R4. Room geometry module (item 4, FR-005)

- **Finding**: the room functions in `src/generator/scene.ts` (`Room`, `figureMates`, `regionOfLayer`,
  `smallestGrade`, `sizeVaries`, `legibleBaseGrade`, `placesOfFigure`, `smallestBoxOf`, `smallestSpiralHole`,
  `spiralRadius`, `spiralStrokesAt`, `smallestRadius`) use field geometry the scene also uses: `boxOf`, `px`,
  `radiusOf`, `placesIn`, `regionsOf`, `figureIndex`, `innerBox`, `boxAround`, `isBand`, and constants such as
  `MARGIN`, `USABLE`, `BASE_GRADE`, `OUTER_GRADE`.
- **Decision**: two moves, one commit each.
  1. `src/generator/fieldGeometry.ts`: boxes, places and radii of a field (the helpers above and their constants).
     `scene.ts` imports them.
  2. `src/generator/room.ts`: `Room` and the room functions. `blueprint.ts`, `draft.ts` and `scene.ts` import from it;
     `test/scene.test.ts` imports `legibleBaseGrade` from it.
  `scene.ts` keeps drawing: pictures, looks, noise, halos, separations.
- **Rationale**: room math importing from `scene.ts` would keep the coupling item 4 wants gone; a shared geometry
  module is the one home for box math. Pure moves: existing tests and the fingerprint are the safety net
  (constitution I allows this for pure renames and moves).
- **Alternatives**: one `room.ts` that also holds the box helpers (rejected: scene would import room for box math,
  which is not room).

## R5. Level gating as a table (item 6, FR-006, FR-007)

- **Finding**: `src/generator/levels.ts` chains `if (level >= N)` in `lineStylesAt`, `layersAt`,
  `ruleLevelsNamedAt` and `levelDraw`. `fitsDirection` in `blueprint.ts` tests `level === 3`. Elsewhere, levels are
  compared with named thresholds (`FILL_ORDER_FROM_LEVEL`, `EITHER_DIRECTION_FROM_LEVEL`,
  `INVERSE_PROBLEMS_FROM_LEVEL`, `ANY_DIVISION_FROM_LEVEL`, `THREE_FEATURE_BUNDLE_FROM_LEVEL`) or with catalog data
  (`rule.level`, `structure.level`).
- **Decision**: `levels.ts` gets `const LEVELS: Readonly<Record<Level, LevelEntry>>`, one row per level with
  `layers`, `lineStyles`, `hidden`, `hiddenPlacement`, `noise`, `noiseExcludesHidden`, `ruleLevelsNamed`,
  `sameDirection` (true only on III) and the field weights (folding `FIELD_WEIGHTS` in). `levelDraw`,
  `lineStylesAt`, `ruleLevelsNamedAt` and `fieldWeight` read the row. `LevelDraw` gains `sameDirection`, and
  `fitsDirection` reads `draw.sameDirection` instead of `level === 3`. Named thresholds and catalog levels stay:
  they already have one home each. SC-005 counts comparisons with a literal number.
- **Line styles**: rows list them by name of an ordered constant (`LINE_STYLES_BASIC` etc.) so the order lives once.
- **Named constants**: `draft.ts` `chance(0.5)` → `EQUAL_DIFFICULTY_TIE_CHANCE = 0.5` with why-comment (a tie picks
  either layer fairly). `generate.ts` `seed + 1` → `sceneSeedOf(seed)` in `random.ts`, beside `randomFrom`, with the
  existing why-comment.
- **Test first**: a new `test/levels.test.ts`: `levelDraw(3).sameDirection` is true and false on every other level
  (red: the field does not exist yet); `sceneSeedOf(7) === 8` (red: the function does not exist). The rest of the
  table is a pure move, guarded by the existing tests and the fingerprint.
- **Alternatives**: moving every `*_FROM_LEVEL` into the table (rejected: grows scope, each already has a home).

## R6. Small cleanups (item 10, FR-009)

- **Import mid-file**: `blueprint.ts` lines 37–40 come after `interface LayerRoom`; move them up with the rest.
- **Old doc comment**: two doc comments stand above `clashesWithRotation`; the first (shape only) is outdated,
  delete it.
- **`nominalName`** (`scene.ts`) only forwards to `formatValue`; callers call `formatValue` directly. If item 3
  later moves `applyValue`, nothing changes.
- **Optional fields**: 16 spreads `...(x === undefined ? {} : { x })` in `generate.ts`, `generateCommand.ts`,
  `pins.ts`, `model.ts`. Add `definedOnly(fields)` in a small `src/optional.ts`: returns the object without
  undefined values, typed so `exactOptionalPropertyTypes` accepts it. `scene.ts:283` (`symbolFill`) is a
  different pattern (computed value) and stays.
- **Test first**: `definedOnly` gets its own test (drops undefined, keeps null and falsy).

## R7. Backlog IDs out of comments (item 17, FR-008)

- **Finding**: about 47 matches of `SF\d+`, `GF\d+`, `D-0\d`, `R\d`, `O\d` in `src` and tests (e.g.
  `checks/decomposition.ts` "decision O3", `blueprint.ts` "(GF1)", "(SF10)").
- **Decision**: remove the ID, keep or add the rule in words. The search pattern
  `\b(SF\d+|GF\d+|D-\d{2}|R\d+|O\d+)\b` must find nothing in `src` and `test` afterward, except glossary terms
  or identifiers that only look like an ID (checked by eye). A test in `test/repository.test.ts` asserts the
  pattern finds nothing, so IDs do not return.
- **Rationale**: the test keeps the rule; the IDs stay in commit messages and docs (FR-008).

## Order of commits

See [tasks.md](./tasks.md): fingerprint first, then the stories in priority order: item 1, item 16, item 6,
item 4 (field geometry, then room), item 10, item 17, roadmap. Moves come before the comment pass, so the comments
are cleaned once, in their final module.
