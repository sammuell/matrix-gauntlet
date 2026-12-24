# Data Model: Stroke Figures

## Stroke layout (`src/layouts.ts`)

| Name | Places | Segments |
|---|---|---|
| `rays` | 8 | center to the rim, clockwise from the top in 45° steps |
| `squareBlock` | 12 | edges of a 2×2 block: horizontal ones by row, then vertical ones by row |
| `diagonalBox` | 8 | top, right, bottom, left side of a 2:1 box; then the two diagonals of the V, then the two of the mirrored V |

- `Layout.segments`: one pair of points per place; `null` on the other layouts.
- `Layout.points`: the segments' midpoints, not unique in `diagonalBox`; nothing draws or derives symmetries from them.
- `Layout.spread`: `box`. `Layout.divider`: `null`.
- `Layout.regions` (what a player may count): `rays` none; `squareBlock` horizontal 0–5, vertical 6–11; `diagonalBox` sides 0–3, diagonals 4–7.
- Symmetries are derived from segments. `diagonalBox`: rotate180 and the two mirrors only.
- `STROKE_LAYOUT_NAMES` is separate from `PLACE_LAYOUT_NAMES`, so symbols never use it.
- Invariant: no two different sets of strokes look the same (no two segments overlap along a stretch).

## Figure catalog

Per stroke layout, a list of place-set values, grouped by size 0 to 3 (research §5). Derived from the segments, never listed by hand.

## Feature

Unchanged: `kind: { type: 'placeset', layout }`.

| Puzzle | Layers | Rules |
|---|---|---|
| set operation on strokes | 1 | `setOperation(op=or\|and\|xor\|…ErasedBy…)` / row or column |
| stroke overlay | 2, same stroke layout | per layer `latin(orientation)` or `constant` / row or column, in one of three combinations |

**Stroke overlay** (one predicate, derived from the features): two layers on the same stroke layout whose rules are
`latin`+`latin` (opposite orientations), `latin`+`constant`, or `constant/row`+`constant/column`.

Rules of validity:
- no hidden field, no noise, solid lines
- three different catalog figures per layer
- every reading gives the same union for the "?"
- 8 options, pairwise different unions, solution once

## Options of a set operation on strokes

A field or option shows at most 6 strokes (`squareBlock`: 7), and at most 2 fields of the matrix are empty (`src/strokeFigures.ts`).

8 options: the solution and the seven other ways of getting three picked strokes correct or wrong (research §6). Solution once, all different.

## Reading

`{ first: { rule, figures }, second: { rule, figures }, solutionUnion }`; used only inside the readings check.

## Views

`union` (derived): per field the OR of both layers; option value the OR of both option values. Count views of it as for any place set. The alternative-rule and shortcut checks of a stroke overlay run on these views.

## Arrangement

Adds `strokeOverlay`. Set operations on strokes use `single`.

## Scene element

Adds `ends?: readonly [Point, Point]`, present exactly when `type` is `stroke`. A union stroke appears once per field.

## Solution block

`LayerFacts` adds `matrix?: readonly (readonly number[])[]`, present on stroke overlay layers only; the block adds `question?` beside them, so the matrices can mark the solution. It is private until the answer, like the rest of the block.

## Difficulty

Adds two parts, both 0 for every other puzzle:

- `strokeOverlay`: 10 for each Latin layer and 5 for each constant layer of a stroke overlay.
- `strokes`: the strokes a field shows on average (the sum of the layers), times 3 for a stroke overlay and 1 for a single set operation, rounded to halves.
