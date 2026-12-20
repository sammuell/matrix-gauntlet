# Data Model: Arrow Shapes

Phase 1 of [plan.md](./plan.md). Entities from [spec.md](./spec.md); decisions in
[research.md](./research.md).

## Shapes

| Shape | On corner scale | Directional | Base shape | Outer shape | Sector fill | Spiral |
|---|---|---|---|---|---|---|
| circle | 0 | no | yes | yes | yes | no |
| teardrop | 1 | yes | yes | no | yes (≤ 6 pieces) | no |
| lens | 2 | no | yes | no | yes (≤ 6 pieces) | no |
| triangle | 3 | yes (+0.5 difficulty) | yes | no | yes | yes |
| square … octagon | 4–8 | no | no | yes | yes | square–hexagon |
| **arrow** | no | yes | yes | no | no | no |
| **dart** | no | yes | yes | no | no | no |

Pentagon and heptagon are no longer directional (they were, by rotation count).

### Arrow

- Outline: tip, two head corners, two shaft corners at the head, two tail corners; 7 straight
  lines. Tip at the top at rotation 0.
- Fits inside the circle of radius r around its center (R4); proportions are named constants.
- Features: type `arrow`, size grade, fill, line style, stroke width, rotation (0–7, steps of 45°).
- Minimum radius: `MIN_ARROW_RADIUS` (12 px) for white and gray and the shared style limits (R5);
  black (`SMALL_SHAPE_FILL`) only needs the 7 px of every shape, `MIN_RADIUS` (FR-007a).

### Dart

- Outline: tip, two back corners, notch; 4 straight lines. Tip at the top at rotation 0.
- Same frame and features as the arrow; minimum radius `MIN_DART_RADIUS` (14 px) for white
  and gray, 7 px in black (FR-007a).

### Black when small (FR-007a)

- `minimumRadius()` (`src/legibility.ts`) reads the element's `fill`: for `SMALL_SHAPE_FILL`
  the arrow and dart limits drop out; thick and dashed limits stay.
- `drawScene()` (`src/generator/scene.ts`) draws a figure black in every field and option when
  an arrow or a dart of it is illegible in its fill and legible in black; not where a `fill` or
  `symbols` rule tells its values by fill, never in an overlay.

## Lists (`src/generator/pools.ts`)

| List | Content after this feature | Drawn by |
|---|---|---|
| `CORNER_SHAPES` | unchanged: circle … octagon | rule on number of corners |
| `BASE_SHAPES` | circle, teardrop, lens, triangle, arrow, dart | base figure, type carrier, type noise, overlaid looks |
| `DIRECTIONAL_SHAPES` | teardrop, arrow, dart, triangle (a list, not derived) | base figure and looks when something turns |
| `OUTER_SHAPES` (`legibility.ts`) | unchanged | outer figure of a nesting, with or without rotation |
| sector shapes | `BASE_SHAPES` without arrow and dart (via `maxSectorPieces` 0) | divided figures |

Every list is drawn with equal chance per entry.

Validation rules:
- `DIRECTIONAL_SHAPES` ⊆ `BASE_SHAPES`.
- No shape of `DIRECTIONAL_SHAPES` except teardrop and triangle is on the corner scale.
- `DIRECTIONAL_SHAPES` ∩ `OUTER_SHAPES` = ∅, so the outer figure of a nesting never turns.

## Puzzle definition: feature field `shapes`

| Field | On | Type | Meaning |
|---|---|---|---|
| `shapes` | a feature with `attribute: "rotation"` (layer or noise) | `string[]`, optional | the shapes this rotation turns, as in the scene |

- Written by the generator; read by `difficulty` and `verify`.
- Absent: no shape is known; no triangle part. Old format-1 definitions keep their meaning.
- A value outside the known shapes is a read error, like an unknown fill.

## Difficulty part

| Part | Value | When |
|---|---|---|
| `triangle direction` | `TRIANGLE_DIRECTION_DIFFICULTY` = 0.5 | once per puzzle, when any rotation feature lists `triangle` in `shapes` |

## State transitions

None: shapes, lists and the difficulty part are static data per puzzle.
