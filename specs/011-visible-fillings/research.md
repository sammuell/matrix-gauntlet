# Research: Visible Fillings

## 1. Why halves are never filled

**Finding**: `tools/gauntlet/src/render/sectors.ts` draws a piece as the triangle center, start boundary, end
boundary, both boundaries `PIECE_REACH` (2) radii out, clipped by the outline. At 2 pieces the three points are on one
line. The same triangle reaches only 1 radius at its middle for 3 pieces, while a wavy outline or a rotated triangle
reaches 1.15 radii.

**Decision**: Every piece gets a third outer point halfway between its boundaries (center, start, middle, end). One
path for every k. The nearest point of its outer edge is then `PIECE_REACH * cos(angle / 4)` radii away: 1.41 at
k = 2, 1.73 at k = 3, more beyond.

**Rejected**: an arc command (a second kind of path data, harder to test); a special case for k = 2 (keeps the sliver
at k = 3, which follows from the numbers above and was not checked by eye).

**Consequence**: the path of every divided shape changes, so golden drawings are rewritten.

## 2. Where to forbid a filling that cannot show

**Finding**: two layers write one figure only in the feature bundle. Nesting gives each layer its own figure and keeps
the outer one away from `fill`; separate and overlaid layers have their own figures or cannot carry a filling.

**Decision**: a pairwise predicate on carriers, used by `fitsArrangement` for the bundle, next to
`clashesWithRotation`. Both move to a new module `src/generator/clashes.ts`, where they can be tested directly.
The pairs: `spiral` with `fill`, `sectors` or `sectorStart`; `fill` with `sectors` or `sectorStart`.

**Rejected**: discarding the finished blueprint in `build` (draws again for nothing); a verifier check (the user
decided against rejection, see the spec's clarifications); dropping the fill in the renderer (it already does).

## 3. Noise and base looks

**Finding**: there is no fill noise. Start piece noise needs a `sectors` layer, which now never shares a figure with a
spiral or a fill rule. The scene gives every figure a random fill, also a spiral or a divided shape; the renderer
never draws it there and no rule runs on it, so it stays.

## 4. Pinned requests

**Finding**: pinned layers force the arrangement `single` or `separate` (`blueprint.ts`, `build`), so a pin can never
put two rules on one figure.

**Decision**: no refusal to build. The requirement on refusing such a request is removed from the spec.

## 5. Effect on the draw

A spiral in a bundle keeps `strokeWidth`, `count` and `position` as partners, so every level still has candidates;
`pnpm gate` confirms it. The same level and seed may give another puzzle, and sample cases that relied on a removed
combination (Level IV, seed 4) need a look.
