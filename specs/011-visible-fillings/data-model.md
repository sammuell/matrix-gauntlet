# Data Model: Visible Fillings

No stored shape changes: the puzzle definition, `format`, the pool record and the database stay as they are.

## Filling

The fill of a shape, its filled sectors and its start piece.

| Carrier | Writes |
|---|---|
| `fill` | `fill` |
| `sectors` | `sectorFill` |
| `sectorStart` | `sectorFill` |

## Carriers that never share a figure

| One carrier | Never with | Why |
|---|---|---|
| `spiral` | `fill`, `sectors`, `sectorStart` | a spiral is a line only |
| `fill` | `sectors`, `sectorStart` | divided shapes are drawn with black pieces on the page color |

`sectors` with `sectorStart` is already excluded, since both write `sectorFill`.

## Piece of a divided shape

Polygon of four points: circumcenter, start boundary, middle, end boundary, clipped by the outline.
