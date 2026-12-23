# Research: Shapes Turn About Their Circumcircle

## 1. Placement of shapes

- **Decision**: An outline is built around the circumcircle center at (0, 0) and drawn there. `centeringShift`,
  the shift in the geometry cache and `circumcenter()` are removed; callers use `center`.
- **Rationale**: One rule for every shape, no wobble, no outline beyond its radius. The inner figure of a nesting
  already takes `center` (`innerBox`), so it now sits where the drawing documentation says it does.
- **Alternatives**: turn about the centroid (tip leaves the circle), about the centroid and shrunk (smaller
  triangle), keep the shift and only turn about the circumcenter (two centers per shape).

## 2. Triangle

- **Decision**: corners at 0°, 130° and 230° clockwise from the top on the circumcircle (tip angle 50°). The tip
  angle is one named constant in `src/render/shapes.ts`; corner angles derive from it.
- **Rationale**: chosen by eye among 40°–60°. 40° looks like a dart without its notch.
- `firstCornerTurn` and the regular polygon code stay for square to octagon.

## 3. Dart

- **Decision**: `DART_NOTCH` 0.35 → 0.3. Rejected: 0.14 and 0 (arms too thin).

## 4. Sector boundaries

- **Decision**: one function gives the boundary angles of a division, clockwise from the top. Triangle in 3: the
  corner angles. Triangle in 6: the corner angles and the angles halfway between them (the middles of the sides).
  Everything else: equal angles, as today. Pieces and dividing lines are drawn from these angles; the middle point
  of a piece lies halfway between its two boundaries.
- **Alternatives**: equal angles on the triangle (lines miss corners; rejected by the user).
- `PIECE_REACH` stays 2; no outline reaches past 1 radius anymore (plus stroke and waves), so its comment and the
  test constant `OUTLINE_REACH` (1.15) drop to 1.

## 5. Spiral

- **Decision**: one construction for all polygons: stroke k (from 0) lies on the line of side k mod n, moved
  inward by gap / n · (k − sin(2πk/n) / sin(2π/n)); it ends where it meets the line of stroke k + 1. The corners come from the
  same function as the outline.
- **Rationale**: the current construction (each stroke shorter by a fixed length) only works for regular
  polygons. Parallel lines keep the gap between turns for any convex polygon; strokes 1 and 2 stay on the outline.
- **Consequence**: regular spirals are drawn exactly as before (goldens unchanged); a turn later, stroke k lies one gap further in.
- **Alternatives**: keep the old code and add a second one for the triangle (two ways for one job).
- `spiralHoleRadius` keeps the regular formula: it is used only for spirals that hold an inner figure, and the
  triangle does not. Stroke caps stay; the triangle's inradius goes from 0.50 r to 0.49 r.

## 6. Limits

- **Decision**: no limit changes up front. Every triangle and dart limit is checked by eye on `pnpm preview`
  (minimum radius 7, sectors 20 with 8 pieces, dart 14, dotted and wavy triangle spirals). A limit that fails is
  raised in `legibility.ts` with its unit test; then `pnpm gate` shows that no level fails more often (SC-004).

## 7. Old puzzles

- **Decision**: nothing in code. `DEFINITION_FORMAT` stays 1; the website is not live, so the maintainer wipes its
  stock and exports new puzzles.
- **Rationale**: no stored puzzle has to survive.
- **Alternatives**: format 2 with a filter in the stock queries (only worth it for a live website).
