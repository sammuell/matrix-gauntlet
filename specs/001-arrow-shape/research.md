# Research: Arrow Shapes

Phase 0 of [plan.md](./plan.md). Every open point of the Technical Context is resolved here.
Code facts are from `tools/gauntlet/src` as of commit `6e08a8b`.

## R1 Which shapes may turn: an explicit list

- **Decision**: `DIRECTIONAL_SHAPES = ['teardrop', 'arrow', 'dart', 'triangle']` in
  `src/generator/pools.ts`, a list (FR-003a). The base list a rotating puzzle draws from is
  `BASE_SHAPES` filtered by it. `distinctRotations()` and `ROTATION_STEPS`-based filtering go;
  `OUTER_ORIENTED_SHAPES` goes (no outer shape is directional any more).
- **Rationale**: today `ORIENTED_SHAPES` is derived (`distinctRotations(type) === 8`), which
  lets in every polygon with an odd number of corners (triangle, pentagon, heptagon) and throws
  for any shape off the corner scale. The user decided by readability, not by arithmetic:
  triangle yes, pentagon and heptagon no. A list says that directly (data in catalogs).
- **Alternatives considered**: a per-shape table of rotation counts plus a "points one way" flag
  (more data for the same answer); keeping the derivation and adding exceptions (the rule then
  lives in two places).

## R2 Nesting with a rotation

- **Decision**: in a nesting, a rotation turns only the inner figure (FR-003b).
  `outerShapesOf()` returns `OUTER_SHAPES` whether or not the puzzle rotates. `applyNoise` in
  `src/generator/scene.ts` skips the outer figure for rotation noise, as it already does for size
  and type noise. A rotation layer never targets the outer figure.
- **Rationale**: today any rotation restricts the outer figure to `OUTER_ORIENTED_SHAPES`
  (pentagon, heptagon), and rotation noise turns every figure, outer included. With R1 that list
  is empty and `random.pick([])` would throw.
- **Alternatives considered**: forbidding nesting with any rotation (loses valid puzzles: a
  turning arrow inside a circle reads well).
- **Consequence**: today's puzzles with a turning pentagon or heptagon as outer figure
  disappear; golden puzzles with such a nesting change (R9).

## R3 Drawing: shapes keyed by name

- **Decision**: in `src/render/shapes.ts`, `ShapeType` becomes the union of shape names
  (`CORNER_SHAPES` plus `'arrow'`, `'dart'`) instead of the corner count `0 | … | 8`.
  `segmentsFor()` switches on the name; polygons take their corner count from `CORNER_SHAPES`.
  `cornersOf()` in `src/render/field.ts` becomes a name check that still throws on unknown shapes.
- **Rationale**: arrow and dart are not on the corner scale (FR-005); a corner count cannot name
  them. Keying by name removes the translation name → count → geometry.
- **Alternatives considered**: numbers 9 and 10 for arrow and dart (magic numbers, and the type
  would still read as "corners"); a mixed union of numbers and names (two key systems).
- **Order**: a pure refactor first, with the existing outline tests (outlines within 0.12 px)
  as safety net; then the new outlines.

## R4 Outline of arrow and dart

- **Decision**: both built around (0, 0) like the other outlines, tip at the top (rotation 0
  points up, as the teardrop), every corner on or inside the circle of the shape's radius r, so
  size grades and the field layout keep working. Starting proportions, named constants next to
  `TEARDROP_*`, tuned on the preview page by eye:
  - arrow: tip (0, −r); head base at y = −0.1 r, half width 0.6 r; shaft half width 0.22 r; tail
    at y = 0.97 r (tail corners at distance ≈ r). 7 corners, all straight lines.
  - dart: tip (0, −r); back corners (±0.63 r, 0.77 r), just inside the circle; notch at (0, 0.35 r).
    4 corners.
- **Rationale**: same frame as every other shape means no special case in placement, nesting
  inner boxes or count grids; the circumcircle bounds what size grades promise.
- **Alternatives considered**: centering on the centroid (the arrow would sit off the field's
  center when it turns).

## R5 Legibility limits

- **Decision**: in `src/legibility.ts`:
  - `MIN_ARROW_RADIUS` (start 12 px: the shaft is 0.44 r wide, 5 px at 12) and
    `MIN_DART_RADIUS` (start 10 px: the notch must show), added to `minimumRadius()` like
    `MIN_MANY_CORNERS_RADIUS`; dashed, wavy and thick limits apply as for every shape.
  - `maxSectorPieces('arrow' | 'dart')` returns 0, so the sector division draw finds no division
    and never puts a sector fill on them (FR-006); a figure whose type may change and that is
    divided takes its types from `BASE_SHAPES` without arrow and dart.
  - `OUTER_SHAPES` and `SPIRAL_TYPES` stay without them (FR-006).
  - `isConfusable()` stays: its `CORNERS` table has no arrow or dart, so they are never called
    confusable (clarified: distinctive enough).
- **Rationale**: one home for limits (constitution II); the runtime `legibility` check then
  guards every scene.
- **Final numbers**: set on the preview page (testing scope: legibility by eye), one unit test
  per limit.
- **Amendment 2026-12-20 (FR-007a)**: the fill limits (arrow 12, dart 14) guard the fill, not
  the outline: half the medium stroke fills the shaft and the dart's body, and white reads as
  black. Below them a solid black arrow or dart still reads. So each gets a second, lower
  limit for the black fill alone: 7 px for both, picked by eye from a render at 6–12 px in
  all 8 directions (at 6 px a medium outline merges the arrow's head and shaft);
  `minimumRadius()` also reads the fill. The generator gives the black fill where white or gray
  would fall below the fill limit, only when the figure's fill carries no rule and no noise;
  overlaid layers are bare outlines and keep the fill limits. Rejected: dropping the fill only
  (a white arrow at that size is exactly what reads as black).

## R6 Difficulty of a turning triangle

- **Decision**: a new optional feature field `shapes` in the puzzle definition: on a feature
  with attribute `rotation` (layer or noise), the names of the shapes it turns. The generator
  writes it; `puzzleDifficulty()` adds a part `triangle direction` of
  `TRIANGLE_DIRECTION_DIFFICULTY = 0.5` once when any rotation feature lists `triangle`
  (FR-010a).
- **Rationale**: `difficulty <puzzle.json>` and `verify` see only the definition, not the scene,
  so the fact must be in the definition. It follows the precedent of `sectorFill` and `placement`:
  optional feature fields that leave older definitions valid.
- **Format**: stays `1`. The field is optional and old definitions keep their meaning (without
  it, no triangle part). See the Constitution Check in plan.md.
- **Alternatives considered**: a puzzle-level `shape` like `lineStyle` (wrong for overlaid
  layers, each with its own look); computing from the scene (two sources for one number).

## R7 Picking

- **Decision**: no change to `Random.pick`; equal chance per list entry (clarified). Arrow and
  dart join `BASE_SHAPES`, which the type carrier, type noise, the base figure and overlaid
  looks already draw from.
- **Rationale**: lists drive everything; nothing new to tune.

## R8 Mirroring and counter-rules (FR-009, SC-004)

- **Decision**: no new check. No rule mirrors a single shape: `symmetryStep` works on place sets,
  and `checks/noise.ts` already rejects rotation noise next to a turning or mirroring rule. A
  rotation progression on an arrow shows 8 distinct pictures, so it has one reading.
- **Test**: a fixture with a turning arrow next to a mirroring place-set layer, which the
  verifier must reject if the rotation is noise (existing rule, new shape).

## R9 Seeds, golden puzzles and the gate

- **Decision**: golden puzzles are rewritten once, at the end, with `scripts/writeGolden.ts`,
  after reviewing the diff; `pnpm gate` runs after the generator steps (SC-003).
- **Rationale**: a longer `BASE_SHAPES` changes what a given seed draws, R2 removes nestings
  with a turning outer figure, R6 adds 0.5 to triangle rotations: wanted changes (constitution:
  golden files only after a wanted change).

## R10 Explanation wording (FR-010)

- **Decision**: shape names reach the explanation as the scene's `type` strings (`arrow`,
  `dart`). `.claude/skills/matrix-gauntlet/SKILL.md` gets one line: for a directional shape,
  give the direction in words from the rotation value (0 up, 1 up-right, 2 right, … in steps of
  45° clockwise).
- **Rationale**: the skill explains from the solution block and never computes values; turning a
  step into a word is wording, not computing.

## R11 Names

- **Decision**: `ORIENTED_SHAPES` → `DIRECTIONAL_SHAPES`; comments in `scene.ts:516`,
  `pools.ts:50`; `docs/drawing.md:38` ("rotatable shape" → "directional shape"); `ROADMAP.md`
  shapes line removed when the feature is done. `latin(orientation=…)`, mirroring
  "orientation" and RAVEN's "orientation" keep their meaning and stay.
