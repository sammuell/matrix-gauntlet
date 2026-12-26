# Data Model: Countable Rays

## Carrier `count` (changed)

| Layout | Values | Placement |
|---|---|---|
| `grid3x3` | 1–9 | dice or grid fill order |
| `grid2x2` | 1–4 | grid fill order |
| `rays` | 0–8 (1–7 with a `rayStart` rule in the figure) | ray fill order |

## Carrier `rayStart` (new)

| Field | Value |
|---|---|
| kind | cyclic, size 8 |
| attribute | `rayStart` |
| layout | `rays` |
| families | as `sectorStart`: constant, Latin, Distribute Three, progression (no step of 4) |
| ruleEntries | as `sectorStart` |

## Layer blueprint

| Field | Meaning |
|---|---|
| `layout: 'rays'` | the layer counts or rotates rays |
| `placement` | a ray fill order: start ray 0–7 (0 at the top, clockwise) and direction |
| `rays` | only on a rotation-only layer: the constant count, 1–7 |

## Drawing one ray figure

- Rays shown: from the start ray, `count` rays in the direction. With `rayStart`, its value is the start ray.
- Noise `countPlaces`: the first `count` rays of a scatter order instead.
- The center dot is always drawn.
- Length: that of a ray stroke figure, or what the region of the layer leaves, at least `MIN_RAY_LENGTH`.

## Options

Unchanged rule: 4 for one layer, 8 for two or more; a number rule and a ray rotation on one figure are two layers.
