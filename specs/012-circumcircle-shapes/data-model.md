# Data Model: Shapes Turn About Their Circumcircle

No new entities and no schema change.

## Outline geometry

| Shape | Corners, clockwise from the top (rotation 0) |
|---|---|
| triangle | 0°, 130°, 230° |
| square | 45°, 135°, 225°, 315° (unchanged) |
| pentagon to octagon | equal steps from 0° (unchanged) |
| dart | tip (0, −r), back (±0.63 r, 0.77 r), notch (0, 0.3 r) |
| arrow, teardrop, lens, circle | unchanged |

`center` of an element = circumcircle center = pivot of its rotation = start of sector lines = center of its hole.

## Sector boundaries (angles clockwise from the top, before rotation)

| Shape, pieces | Boundaries |
|---|---|
| triangle, 3 | 0, 130, 230 |
| triangle, 6 | 0, 65, 130, 180, 230, 295 |
| square, 4 | 45, 135, 225, 315 (unchanged) |
| any other | equal steps of 360 / k from 0 |

Piece i runs from boundary i to boundary i + 1.

## Spiral

Stroke k = 0 … strokes − 1: line of side k mod n, moved inward by gap / n · (k − sin(2πk/n) / sin(2π/n)).

## Puzzle definition and pool

Shape and `format` (1) unchanged; `center` now means the circumcircle center for every shape.
