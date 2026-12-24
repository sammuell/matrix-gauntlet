# Research: Stroke Figures

Read on the branch `015-stroke-figures` (from `0c50872`). Nothing here was prototyped in the real code yet; points to measure are marked **measure**.

## 1. What a stroke is in the model

**Decision**: a stroke is one place of a new kind of layout. A stroke layout holds one segment per place; a field value stays a `placeset` bit mask.

**Rationale**: set operations, the place-wise solver, count views, distractors and formatting work unchanged.

**Detail**: symmetries are derived from the segments (two unordered endpoints), not from one point per place. In the diagonal box two diagonals share their midpoint, so midpoints cannot tell them apart.

**Alternatives**: a new feature kind `strokes` (every `switch` on the kind grows, for no new behavior).

## 2. Set operations on strokes

**Decision**: the `places` carrier also gets the three stroke layouts. On a stroke layout only OR, AND, XOR and erasure, by row and by column, without post-processing, are candidates. Symbols and side as sign never use them.

**Rationale**: every layout that offers a rule then offers it as the same number of candidates, and the pick among candidates is uniform, so each stroke layout has the same chance as any other layout (FR-013) with no new chance constant.

**Alternatives**: a carrier of its own (the carrier pick would give the three stroke layouts together as much as all other layouts together).

**Solver size**: a place-wise search over 12 places tries 12 independent groups, so it is cheap. Line rules without a place-wise form (constant) try whole values: 4096² for two unknown fields on a line, over the search limit. **measure**: whether a set-operation puzzle with a hidden field hits this; if so, give constant on place sets a place-wise form.

## 3. A set operation on strokes is a single-figure puzzle

**Decision**: when a set operation is drawn on a stroke layout, the puzzle has that one layer, also on levels that otherwise draw two. No noise, solid lines.

**Rationale**: the spec gives stroke figures the whole field (Assumptions), and FR-013 puts each operator on its own levels. The levels that introduce these operators draw two layers and have no single arrangement today, so without this exception no such puzzle would ever be drawn.

**Alternatives**: a second, non-stroke figure beside the strokes (halves the room; against the spec); wait for another ruling on levels.

**Only as the novelty**: a stroke layout is drawn only when the set operation is the level's novelty. As another layer of a higher level it would turn the puzzle into one figure without that level's novelty.

**Confirmed by the author**. The layer logic is to be refactored soon, so keep this exception small and in one place.

## 4. Overlaid strokes: how to verify

**Problem**: today overlaid layers differ in shape or size, so the eye can separate them. Stroke layers cannot be told apart: a field shows the union.

**Decision**: the puzzle keeps two features (they give the options and the explanation), and the scene draws their union. The verifier judges what a player sees:

1. **Readings** (new check): every way to read the eight given fields as two layers of the three combinations, with figures from the catalog. All readings must give the same union for the "?" (FR-011).
2. **Rules on the union**: the existing alternative-rule check runs on a union view (with its count views) instead of the two layer views.
3. **Shortcut on the union**: any toolkit rule on a union view that alone leads to the solution rejects the draft, whatever its difficulty (a comparison with the layers' own rules would not work: constant has the lowest). The other-answer check cannot see this, as such a rule gives the correct union.
4. Checks that read one layer's values as if visible (the per-layer parts of `shortcut` and `uniqueSolution`) do not apply to such a puzzle.

**Cost**: a layer's figure can use only strokes present in every field that shows it, so the search over layer A is at most a few thousand assignments; layer B then follows from lower and upper bounds. Charged to the work meter so runs stay deterministic. **measure**: how often drafts are rejected, per combination and layout.

**Alternatives**: solve on the union with the generic solver (cannot express two layers); trust the draw and check only the intended combination (breaks FR-011).

## 5. Figures of a layer

**Decision**: a figure catalog per stroke layout, computed from the segments: empty; 1 stroke; 2 strokes that touch or cross, or mirror each other; 3 connected strokes. On rays: the mirror-symmetric ones of 1 to 3 strokes. The draw picks the size uniformly from 0 to 3, then a figure; three different figures per layer.

**Note**: rejected drafts can shift the sizes that players see. FR-008 is read as a rule for the draw; no distribution test (constitution I).

## 6. Wrong values

**Decision**: a layer's wrong figures are its two other figures and catalog figures one stroke away from the solution figure. The `distractors` check accepts another value of the matrix for stroke layers. Options whose unions look alike are already rejected by `decomposition`.

**One figure, 8 options**: today one layer gets 4. For a set operation on strokes, three strokes are picked (first those where another operation's result differs from the solution), and the options are all 8 ways of getting each of the three correct or wrong.

**Rationale**: every picked stroke shows in exactly half of the options, so the solution is neither the center of the options nor their majority. Seven figures one stroke off would give it away by counting, and `noCenter` would reject them. `options` expects 8 for stroke layouts, and `distractors` accepts these combinations there.

**Alternatives**: seven unrelated typical errors (needs a search for a set without a center, and two-stroke errors are not typical today).

**Effect**: the counter-rules must miss seven wrong options instead of three, so more drafts are drawn again.

## 7. Where the overlay sits in the generator

**Decision**: a new structure and arrangement `strokeOverlay`, offered on exactly the level its task in tasks.md names. It is drawn only as the novelty (or pinned) and never joins the unlocked arrangements, which would let it replace that level's new rule or appear on higher levels. Its layout is picked uniformly among the three, its combination among the three.

**Alternatives**: reuse `overlay` (unlocks earlier, draws shapes and sizes to separate layers, allows noise).

**Difficulty**: the layer rules are low (Latin, constant), so the arrangement adds its own difficulty part, large enough that the total ranks among the hardest puzzles (FR-016). The number is set at implementation against the existing totals.

## 8. Drawing

**Decision**: the scene element gets optional `ends` (two points); type `stroke`. The renderer draws a line. Limits (stroke width, gap between strokes, box sizes) live in `legibility.ts`. Rays add the center dot as a fixed element. The definition format number stays 1: nothing is in production, and the author truncates and regenerates the stored puzzles.

## 9. Small layer matrices in the explanation

**Decision**: the solution block stores each stroke layer's nine values (optional field). One function in the tools package draws the two small matrices from the block alone; the website calls it where it calls `explanationOf`, and the skill through a new command after the answer.

**Rationale**: no new column in the database, no new pool record key, and nothing about the answer exists as a picture before the answer.

**Alternatives**: store SVGs in the pool record (schema migration).
