# Data Model: Spiral Ends

Only what changes. Decisions: [research.md](research.md).

## Blueprint layer (`LayerBlueprint`)

| Field | Change | Meaning |
|---|---|---|
| `end` | new, `'inner' \| 'outer' \| null` | the changing end of a spiral layer; null for every other carrier |
| `maxStrokes` | unchanged | `N`, the most strokes the spiral can show at its radius (R2, R3) |

| Spiral | Outer value | Inner value |
|---|---|---|
| inner end | fixed: 1 | `1 .. N` |
| outer end | `1 .. N` | fixed: `N` |
| two ends | `1 .. N` | `1 .. N` |

Rules:

- At most two spiral layers, with different ends; the inner end comes first and the outer end follows it directly.
- Two spiral layers share one figure.
- Features per puzzle stay at most 3.
- Two ends: `inner - outer + 1 >= 2` in every field and option.
- Two ends: scopes `matrix`, `row`, `column` only; `row` with `column`, or a step ±2, only on the harder variant's level.

## Puzzle feature

| Field | Change | Meaning |
|---|---|---|
| `end` | new, optional `'outer'` | a spiral feature of the outer end; absent means inner end |

Values of a spiral feature are stroke indices, ordinal over its range. A two-ended spiral is two features `spiral` and `spiral2`, both with attribute `spiral`.

## Scene element (`Element`)

| Field | Change | Meaning |
|---|---|---|
| `strokes` | meaning widened | strokes shown |
| `outerStroke` | new, optional | number of the outermost stroke shown, counted from the outer end of the full-size spiral; 1 when absent |

Rules:

- `outerStroke ≥ 1`; `outerStroke − 1 + strokes ≤` the most strokes of the shape at its radius.
- Some field or option of a puzzle shows stroke 1.
- A stroke lies at the same place in every picture: shape, radius, center, gap and rotation are those of the puzzle.
- The hole an inner figure must fit is that of the innermost stroke shown anywhere.

## Rule contributions

Carrier `spiral` replaces two axis difficulties:

| Contribution | Everywhere else | On `spiral` |
|---|---|---|
| start = free | 3 | 1 |
| step = ±2 | 3 | 1 |

| Spiral end | Difficulty |
|---|---|
| ±1 | 2 |
| ±1, free start | 3 |
| ±2 | 3 |
| ±2, free start | 4 |

Two ends: heavier + half the lighter, 3 to 6.

## Solution block layer facts (`LayerFacts`)

| Field | Change | Meaning |
|---|---|---|
| `end` | new, optional | `'inner'` or `'outer'` on a spiral layer |

## Stroke-count view (verifier)

`spiral.strokes`, attribute `spiral`: the number of strokes a player counts.

| Spiral | Value | Sources |
|---|---|---|
| inner end | none needed: the value is the count | |
| outer end | `N - outer + 1` | the one feature |
| two ends | `inner - outer + 1` | both |

## Glossary

New row in `CLAUDE.md`, before the term is used in prose: **two-ended spiral**: a spiral whose outer end and inner end each have their own rule; like a feature bundle, one layer with two features.
