# Data Model: Generator Code Health, Low-Hanging Fruit

No stored data changes: the puzzle definition and its `format` number stay as they are. The entities below are
in-code shapes that this feature adds to or changes.

## Check (`src/checks/types.ts`)

| Field | Type | Change |
|---|---|---|
| `name` | `CheckName` | unchanged |
| `dependsOn` | `'matrix' \| 'options' \| 'scene'` | **new, required** |
| `run` | `(context) => Finding[]` | unchanged |

- `dependsOn` is the smallest part of the draft whose redraw can change the check's outcome.
- `'matrix'`: `intendedRule`, `realWork`, `hiddenFields`, `questionPosition`, `history`, `everyCase`.
- `'scene'`: `legibility`, `decomposition`.
- `'options'`: every other check.
- Rule: the generator redraws values (not options) after a failure of a `'matrix'` check.

## Failure report (`src/generator/generate.ts`)

| Field | Type | Change |
|---|---|---|
| `stageFailures` | `ReadonlyMap<Stage, number>` | **new**; `Stage = 'values' \| 'options' \| 'search'` |
| `checkFailures` | `ReadonlyMap<CheckName, number>` | **new** |
| `failures` | `ReadonlyMap<string, number>` | **removed**, replaced by the two above |
| `mostFrequentFailure` | `Stage \| CheckName \| null` | replaces `mostFrequentCheck`; the top key of both maps summed per key, so the CLI line "most frequent failure" prints what it did |
| `failureCounts()` | `ReadonlyMap<Stage \| CheckName, number>` | **new**; both maps summed per key, read by `mostFrequentFailure`, the fingerprint and its test |

- Rule: a stage failure and a check failure of the same name (`options`) are counted apart.

## Room (`src/generator/room.ts`, moved from `scene.ts`)

Unchanged shape: arrangement, layers (carrier, layout, base grade), noise, regions, division, spiral gap. Functions
moved with it: `figureMates`, `regionOfLayer`, `legibleBaseGrade`, `spiralStrokesAt`, `smallestRadius`, and their
private helpers.

## Field geometry (`src/generator/fieldGeometry.ts`, moved from `scene.ts`)

Boxes, places and radii inside one field: `Box`, `boxOf`, `boxAround`, `innerBox`, `placesIn`, `placesInField`,
`radiusOf`, `regionsOf`, `figureIndex`, `isBand`, `px`, and the constants they need (`MARGIN`, `USABLE`,
`BASE_GRADE`, `OUTER_GRADE`, `SMALLEST_GRADE`, …). Used by `room.ts` and `scene.ts`.

## Level entry (`src/generator/levels.ts`)

One row per level in `LEVELS: Record<Level, LevelEntry>`:

| Field | Type | Source today |
|---|---|---|
| `layers` | number | `layersAt` |
| `fieldWeights` | `Record<FieldClass, number>` | `FIELD_WEIGHTS` |
| `lineStyles` | readonly string[] | `lineStylesAt` |
| `hidden` | `'never' \| 'maybe' \| 'always'` | `levelDraw` |
| `hiddenPlacement` | `HiddenPlacement` | `levelDraw` |
| `noise` | boolean | `levelDraw` |
| `noiseExcludesHidden` | boolean | `levelDraw` |
| `ruleLevelsNamed` | readonly Level[] | `ruleLevelsNamedAt` |
| `sameDirection` | boolean | **new**; `level === 3` in `fitsDirection` |

- `LevelDraw` gains `sameDirection`; `fieldClasses` stays derived from the weights.
- Rule: no comparison of a level with a literal number remains outside this table.

## Named values

| Name | Home | Value | Replaces |
|---|---|---|---|
| `EQUAL_DIFFICULTY_TIE_CHANCE` | `draft.ts` | 0.5 | `random.chance(0.5)` in `wideLayerOf` |
| `sceneSeedOf(seed)` | `random.ts` | `seed + 1` | `randomFrom(seed + 1)` in `generate` |
| `definedOnly(fields)` | `src/optional.ts` | object without undefined values | 16 `...(x === undefined ? {} : { x })` |
| `mapDefined(value, convert)` | `src/optional.ts` | `convert(value)`, or undefined when the value is missing | the conditional parses of the pins in `pins.ts`, so they fit `definedOnly` |
