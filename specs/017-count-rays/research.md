# Research: Countable Rays

All points come from reading the generator; nothing needs outside research.

## 1. How is a ray count modeled?

- **Decision**: rays are a third layout of the carrier `count` (`grid3x3`, `grid2x2`, `rays`). Its kind is ordinal 0–8.
- **Rationale**: every count rule, difficulty entry, distractor and check then works as it does for dots. The verifier sees an ordinal feature. The puzzle definition names the fill order in `placement`, so `model.ts` must accept the ray fill orders.
- **Alternatives**: a carrier of its own (every count family listed twice; the draw would not be uniform over what is counted); a `placeset` layer (the verifier would judge which rays, not how many).

## 2. How is ray rotation modeled?

- **Decision**: a new carrier `rayStart`, cyclic over 8, attribute `rayStart`, with the rule entries of `sectorStart`. It may share a figure only with a ray count. Without that mate the ray count is a constant from 1 to 7, as the filled count of a start-piece layer is.
- **Rationale**: the same pattern as `sectors` and `sectorStart`. Unlike that pair, both may carry a rule (spec FR-014).
- **Alternatives**: `rotation` (angle of a directional shape, no Latin or Distribute Three); `position` (places a shape on a ring).

## 3. Where do stroke figures and ray counts differ?

- **Decision**: a predicate "stroke figure" (carrier `places` on a stroke layout) replaces the plain stroke-layout test wherever it means "set operation or overlay": the novelty-only draw, the whole-field rule, and the pins. The scene keeps its stroke-layout tests: a ray count is drawn, and reported in the solution block, as strokes.
- **Rationale**: a ray count may share the puzzle and have noise; a stroke figure may not. Its limits (`MOST_STROKES_OF_A_FIELD`, 8 options) stay with `placeset` kinds and do not apply.

## 4. What does a count layer count?

- **Decision**: after the layers are chosen, a count layer picks uniformly from the shapes it may draw plus rays. Rays are not offered where the arrangement leaves them too small or their figure carries another feature of a shape (type, fill, size, corners, sectors, line style, stroke width, rotation).
- **Rationale**: FR-011. A ray figure has no shape to carry those features.

## 5. How small may rays be?

- **Decision**: `MIN_RAY_LENGTH` in `legibility.ts`, derived from `MIN_STROKE_SPACING`: neighboring ends 45° apart must stand 12 px apart, so 16 px.
- **Consequence**: whole field 42 px; half a field about 21 px; a third (three layers) about 14 px and the inner figure of a nesting fall short, so rays are not offered there.
- **Alternatives**: a smaller spacing for rays (loosens a check, against SC-004).

## 6. Fill order and random places

- **Decision**: 16 ray fill orders (start ray × direction) join the count placements. A ray rotation replaces the start ray and keeps the direction. A counterclockwise ray fill order adds no difficulty, unlike a sector fill: the rays are counted, and the direction does not change how. Random places use a fixed table of orders of the 8 rays, as long as the table for the 3×3 grid, so the noise kind `countPlaces` stays one kind.
- **Rationale**: same drawing, same guard against noise that forms a rule.

## 7. Can the rays be read as a set operation instead?

- **Decision**: no new check.
- **Rationale**: rays in one fill order are nested. XOR is then the absolute difference of the counts, which the verifier already tries. OR is the maximum and AND the minimum; they fit all complete rows only for a constant (same answer) or for sums with an empty field, where the sum is the obvious reading. Dots in a fill order are judged the same way today.
- **Alternatives**: a derived place view of the rays for the verifier, which would have to know the fill order.

## 8. Website

- **Decision**: no change. The website shows stored SVGs and the solution block through the templates of `tools/gauntlet/src/explanation`.
