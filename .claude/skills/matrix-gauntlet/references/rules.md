# Rule toolkit (exactly one rule per layer)

Every rule has a card: what it does, a table of its variants with their rule level, and its constraints; a constraint that names a variant or form applies only to that one. The rule level is the first level on which the variant appears; see "Levels" in [SKILL.md](../SKILL.md) for what each level asks for and how rule levels are used.

Where a rule may put the "?" is in [question.md](question.md). Place model, ordered scales and sizes are in [drawing.md](drawing.md).

## Which feature carries a rule

A rule runs on one feature of the layer (see "Features of a shape" in [drawing.md](drawing.md)): its carrier. This holds for every figure, the closed shapes and the spiral alike. The rule decides which features can carry it:

| Rule | Possible carriers | Never |
|---|---|---|
| Constant | any feature: type, size, fill, line style, stroke width, count, rotation | – |
| Latin, Distribute Three | type, fill, line style, stroke width, size (three grades), count (three values), position | – |
| Progression, build-up and break-down | count, size, number of corners, filled sectors, position with wrap-around, rotation angle, strokes of a spiral; stroke width, step ±1 only | fill, line style: unordered |
| Progression with changing step | the same, best position with wrap-around | fill, line style |
| Arithmetic with counts | count, filled sectors | size, type, number of corners |
| Rotation, mirroring | angle, orientation | – |
| Inversion | fill (black ↔ white) or places | – |
| Set operations and the rules of the higher levels | places | – |

- **Draw:** after the rules, draw the carrier of every layer uniformly from the possible carriers (draw: see "Random choices" in [SKILL.md](../SKILL.md)), after removing:
  - a feature that another layer already carries (one rule per feature),
  - the noise feature,
  - a feature the level or the place model does not offer: line style needs at least three styles, so from level III (the styles per level are in "Parameters per level" in [SKILL.md](../SKILL.md)); count and position need several places; stroke width is offered on every level.
- **Why a draw:** without it the carrier is whatever comes to mind first (count, type, fill) and line style and stroke width stay constant. Both are as good a carrier as any other feature, so they get the same chance.
- **Counted features stay solid:** a layer that counts something (corners, strokes) keeps a solid line; the line style can then only be carried by another layer or by another element in the field (see "Line style and counting" in [drawing.md](drawing.md)). A spiral is the exception: it may be dashed, wavy or zigzag and thin, medium or thick when that feature carries a rule, see "Spiral" in [drawing.md](drawing.md).
- **Feature bundle:** a second carrier in the same layer is drawn the same way from the features that are left. The bundle is a structure of level IV.
- **Sizes:** the carrier's values set the least size of the shape; for dashed, dotted, wavy, zigzag and thick lines see "Minimum radius" in [drawing.md](drawing.md).

## Basic rules

### Constant

Constant: a feature stays the same within the row or column and may change from row to row or column to column. One direction is enough, by row or by column, like every other rule; it need not also hold in the other direction.

Example by column: the shape is a triangle in every field of column 1, a square in column 2 and a circle in column 3. Next to a layer that runs by row, such a layer also separates the directions of the layers.

Options: a constant on an unordered feature (e.g. shape type) has only the other values of the matrix as plausible mistakes. Prefer constant on ordered features (count, size, number of corners), where the neighboring grade is a plausible mistake. With one layer on an unordered feature, the third mistake is the value next to the solution on its ordered scale, if it has one (e.g. for shapes the neighbor on the corner scale: miscounted).

| Variant | Rule level |
|---|---|
| Constant, by row or by column | I |

### Latin and Distribute Three

- Latin (Latin square): every row and every column contains each variant exactly once. With 3×3 this is always a shift, e.g. A B C / B C A / C A B.
- Distribute Three: each variant once only per row or only per column. The rule does not hold in the other direction, so the direction has to be found first.
- For Latin and Distribute Three: every row contains the same three values; important for features with more than three values (line style, number of corners), so that not just any value missing from the row fits.
- Empty as a value: one of the three values can be "empty", i.e. no element in that field, e.g. black circle, white circle, empty. The two other values are distributed as usual. In the verifier JSON, write the value as `empty` in the nominal kind's values.

| Variant | Rule level |
|---|---|
| Latin | II |
| Distribute Three | IV |
| Latin or Distribute Three with "empty" as one of the three values | V |

### Rotation and mirroring

Rotation or mirroring from field to field (e.g. 90° clockwise, top-bottom); mirroring is easily confused with rotation.

Rotation of a single shape is a progression of its angle and takes the same forms as progression: on levels II–III in both directions (the start angle also turns from row to row or column to column), with free start angle from level IV. In the verifier JSON, mark the angle with the attribute `rotation`.

| Variant | Rule level |
|---|---|
| Rotation | II |
| Mirroring | II |

### Inversion (NOT)

Inversion (NOT) from field to field, in two forms: color inversion (black ↔ white, gray does not occur) or place complement (occupied ↔ empty).

| Variant | Rule level |
|---|---|
| Color inversion | II |
| Place complement, if all places are visible (e.g. 2×2 or 3×3 grid as anchor) | II |
| Place complement, otherwise | III |

### Progression

Progression: constant step from field to field on an ordered scale (count, size, filled sectors, number of corners of the shape, position along the places with wrap-around). Step −3, −2, −1, +1, +2 or +3, the same in all rows or columns.

| Variant | Rule level |
|---|---|
| Step ±1 in both directions (not on the number of corners of the shape) | I |
| Step ±1 of the number of corners | II |
| Free start value | IV |
| Step ±2 | V |
| Step ±3 | VI |

A larger step raises the upper limit and includes the smaller ones, in both forms: from level V both forms may use ±1 or ±2, from level VI also ±3.

Two forms:
- In both directions (from level I; on levels I–III the only form): the start values of the rows or columns also change with a fixed step (never 0, never half a cycle), e.g. +1 to the right and +1 or −1 downward. Every field thus follows from its row and from its column. All 9 values must lie on the scale; for short scales (stroke width, strokes of a triangle) therefore choose opposite steps, e.g. +1 to the right and −1 downward.
- With free start value (from level IV): the start value may change freely per row or column, so the progression holds in one direction only.
- For both forms: with ±2 and ±3 the intermediate grades never occur. For position with wrap-around, a step equal to half a cycle (e.g. 4 of 8 places) is not allowed, because forward and backward then cannot be told apart.

### Progression with changing step

Progression with changing step: the step itself changes by a fixed amount, either from column to column or row to row (e.g. −1 / 0 / +1: column 1 runs backward, column 2 stands still, column 3 runs forward) or within the row or column from step to step (e.g. first +1, then +2, the same in all rows or columns). Best on positions with wrap-around (ring, corners, grid cycle), because no edge is in the way there and several cycles are possible. On bounded scales only if all values stay on the scale. No step of half a cycle, steps at most ±3. On the wrap-around, steps can only be told apart modulo the number of places (on 8 places +7 looks like −1), so prefer 8 places and small steps.

| Variant | Rule level |
|---|---|
| Step that changes per column or row | V |
| Step that changes within the row or column | VII |

### Arithmetic

- Arithmetic with counts: A + B = C, A − B = C (field 1 always the larger), |A − B| = C, constant sum per row or column
- What is counted: the number of elements, or the number of filled pieces of a sector fill. For sectors, the result must not exceed the division of the shape.
- No arithmetic on size, on the shape type or on the number of corners of a single shape: sizes are seen as areas, so a sum of sizes does not look like a sum, and growing sizes read as a progression; a triangle plus a square does not look like a heptagon. Total corners of several shapes, as a hidden feature (level V), is allowed.

| Variant | Rule level |
|---|---|
| Arithmetic with counts (elements or filled sectors) | V |

## Set operations on places

Field 3 from fields 1 and 2 in the layer's direction: by row the right-hand field from the left-hand and the middle one, by column the bottom one from the top and the middle one.

| Variant | Meaning | Rule level |
|---|---|---|
| OR | everything together | V |
| AND | only what is shared remains | V |
| XOR | what is shared disappears | VI |
| Difference | field 1 minus field 2 (the reverse direction, field 2 minus field 1, only as a distractor) | VI |
| NOR | OR, then invert: only the places occupied in neither of the two fields | VII |
| XNOR | XOR, then invert: only the places where both fields agree, i.e. both occupied or both empty | VIII |

NOR and XNOR need a fixed, visible set of places (e.g. a grid as anchor), because the result lies on the empty places. Do not use NAND or implication.

## Rules of the higher levels

| Variant | Rule level |
|---|---|
| Overlaid layers with coincidences (see "Place model" in [drawing.md](drawing.md)) | VII |
| Operation + post-processing: e.g. AND, then mirror top-bottom | VII |
| Inverse problem: the "?" on field 1 or 2 of an invertible operation (see [question.md](question.md)) | VII |
| Different operations per kind of element in the same field (e.g. rays XOR, dots AND) | VIII |
| Rotation along the diagonals instead of the rows or columns (the diagonals wrap around, so three diagonals of three fields cover the matrix) | IX |

### Arithmetic with symbol values

Arithmetic with symbol values per place, modulo 3: two clearly distinguishable values from "Values per place" in [drawing.md](drawing.md) (different shapes or the same shape in different fills), chosen anew and at random for each puzzle (draw: see "Random choices" in [SKILL.md](../SKILL.md)). One counts 1, the other 2, empty counts 0: 1 + 1 = 2, 1 + 2 = empty, 2 + 2 = 1

| Variant | Rule level |
|---|---|
| Arithmetic with symbol values | IX |

### Side as sign

Side as sign: a line as anchor divides every field into two sides; one counts plus, the other minus, each color counted separately; field 1 + field 2 = field 3, equal elements on different sides cancel.
- Division: vertical (left/right), horizontal (top/bottom) or along one of the two diagonals (top left/bottom right or top right/bottom left), chosen at random and uniformly per puzzle (draw: see "Random choices" in [SKILL.md](../SKILL.md)). The line is the same in all fields and options.
- The elements lie on fixed places parallel to the line, the same number on each side (e.g. 3); for a diagonal in the triangular half, at the same distance from the line, so that the side of every element is unambiguous.
- Which side counts plus does not matter for the solution: if all signs are swapped, the calculation still holds. So the plus side never needs to be explained.

| Variant | Rule level |
|---|---|
| Side as sign | VIII |

### Inventory

Fixed inventory: every row, column and position (left/middle/right) across all 9 fields contains the same set of symbols

| Variant | Rule level |
|---|---|
| Inventory | IX |

### Occlusion

Occlusion: an element disappears when it lands on another one

| Variant | Rule level |
|---|---|
| Occlusion | IX |

## Further rule types

### Build-up and break-down

Step-by-step build-up or break-down: a figure appears or disappears stroke by stroke in a fixed order; the ordered scale is the number of strokes.
- Within one figure: at most up to the number of corners (for the triangle up to 3 strokes), step ±1. As with progression: in both directions from level I (on levels I–III the only form), with free start value from level IV.
- Spiral with one end: the strokes continue past the number of corners as a spiral in the shape of the polygon; one end grows or shrinks, the other stays fixed. Same forms as within one figure: on level II in both directions, with free start value from level IV, with step ±2 from level V. In the verifier JSON, mark the number of strokes with the attribute `spiral`.
- Spiral with two ends: the spiral is a fixed sequence of strokes, and every field shows a connected piece of it. Inner end and outer end each carry their own progression and count as two features (layers) for the options. Step ±1 and the same direction on level IV; step ±2 or different directions (one end by row, the other by column) from level V.
- Polygons only: within one figure triangle to octagon, as a spiral triangle to hexagon. Not circle, teardrop or lens, because curved edges cannot be divided into countable strokes.
- Recognizability: every stroke and every turn must be clearly recognizable and countable (for minimum sizes, see "Dimensions" in [drawing.md](drawing.md)). At most 2.5 turns, as a maximum number of strokes per polygon, step at most ±2 per end; all values must fit in that range. Position and rotation of the spiral stay the same in all fields. Sizes, line styles and stroke widths: "Spiral" in [drawing.md](drawing.md).
- Other features: the stroke count and the line style or stroke width of the spiral can form a feature bundle (level IV, see "Structures" and "Which feature carries a rule"); without a rule on them, the spiral is solid and thin.
- Nesting: a spiral can be the outer figure; its hole then holds the inner figure (level VI, see "Structures").

| Variant | Rule level |
|---|---|
| Within one figure, step ±1 | I |
| Spiral with one end, step ±1 | II |
| Spiral with one end, free start value | IV |
| Spiral with two ends, step ±1, same direction | IV |
| Spiral with one end, step ±2 | V |
| Spiral with two ends, step ±2 or different directions | V |

### Foreground and background

Foreground and background: two or three shapes overlap. Which shape lies in front is a feature and carries constant, Latin, Distribute Three or a cyclic change. All shapes filled white, so that it is visible which shape is in front.

| Variant | Rule level |
|---|---|
| Foreground and background | II |

### Movement

Movement: two elements travel around the ring or corners, each with its own speed or direction. Each movement is a progression of position with wrap-around and counts as a feature of its own. A single traveling element is an ordinary progression of position. In the verifier JSON, mark both positions with the attribute `movement`.

| Variant | Rule level |
|---|---|
| Movement of two elements | IV |

### Coupling between features

Coupling between features: in every field one feature determines another, e.g. number of dots = number of corners of the shape, or black shapes always large. The coupling holds in all 9 fields; the leading feature carries a rule of its own across the row or column.

| Variant | Rule level |
|---|---|
| Coupling between features | V |

### Counting hidden features

Counting hidden features: what is counted is a feature that is not drawn as an element of its own but only arises from the arrangement. The number carries a rule like a count (constant, progression, arithmetic). The allowed features are:
- **Intersections**: points where two lines cross
- **Total corners**: sum of the corners of all shapes in the field, by the corner scale (circle 0, teardrop 1, lens 2, triangle 3 etc.)
- **Enclosed areas**: regions closed in by lines all around, including those that only arise from overlap
- **Free line ends**: ends of a line that touch no other line or shape
- Do not count edges: for polygons they match the corners, for curved shapes they are ambiguous, and hardly anyone intuitively counts segments between intersections.
- Draw unambiguously: no mere touching, never three lines through one point, ends clearly free or clearly attached.
- Camouflage: in at least one field the counted number differs from the number of visible lines or shapes, otherwise the feature is not hidden.

| Variant | Rule level |
|---|---|
| Intersections | V |
| Total corners | V |
| Enclosed areas | VI |
| Free line ends | VI |

### Rules over the whole matrix

Rules over the whole matrix: all 9 fields different, sequence in reading order or in snake order

| Variant | Rule level |
|---|---|
| Rules over the whole matrix | IX |

## Structures

Not rules of their own: they arrange the layers, and each comes in as the novelty of a level. If a structure is drawn as the novelty, all layers carry rules of earlier levels (see "Earlier rules stay allowed" in [SKILL.md](../SKILL.md)). Definitions in "Place model" in [drawing.md](drawing.md).

| Variant | Level |
|---|---|
| Second layer, separate from the first, both in the same direction | III |
| Two layers with different directions (by row vs. by column) | IV |
| Feature bundle with two non-constant rules | IV |
| Nesting outer/inner | VI |
| Third layer, one of them with a rule of level VII–IX | X |

## Noise (distracting features)

Features that follow no rule and vary at random (draw: see "Random choices" in [SKILL.md](../SKILL.md)). They test whether irrelevant differences are ignored.

- **Rotation per shape** (RAVEN, "uniformity off"): every shape in the field gets its own random angle (steps of 45° or 90°).
- **Rotation per field** (RAVEN, "orientation"): all shapes of a field share a random angle that changes from field to field.
- **Further features** (beyond RAVEN, sparingly): e.g. size or type of the shapes randomly mixed when neither size nor type carries a rule, or position or pattern of the sector fill.

Rules:
- At most one noise feature per puzzle; from which level on, see "Parameters per level" in [SKILL.md](../SKILL.md).
- Never on a feature that carries a rule, and no rotation as noise if the puzzle contains a rotation or mirroring rule. Rotation only for shapes on which it can be seen (not circles or dots).
- The options get noise in the same way as the fields. No option may stand out just because its shapes are more uniform or more mixed than the others. (raven-gen has exactly this flaw: there, wrong options have mixed values within the field, the correct one never.)

## Incomplete information (hidden field)

As in many online tests, one further field besides the one asked for can be hidden. It is hatched and belongs to the matrix but is not shown. The rules must then be inferred from the visible fields, often from an incomplete row or via the other direction.

- **Amount:** at most one hidden field per puzzle, either present or not. Whether it is present is a percentage draw on levels VI–IX (see "Parameters per level" in [SKILL.md](../SKILL.md)); on level X it is always present.
- **Position** (only when present; the "?" is drawn first):
  - Levels VI–VII (restricted): in the same row or column as the "?", never on the "?" itself. This blocks exactly one more row or column than the "?" already does, so three complete rows and columns remain.
  - Levels VIII–IX (random): uniformly among all fields except the "?" and the fields on the "?" line of an axis that carries an operation layer.
  - Level X (always): in neither the row nor the column of the "?", so two more lines become incomplete.
  - Drawn uniformly among the fields that qualify. If no field qualifies, the puzzle has no hidden field.
- **Free axis:** an operation layer needs its line with the "?" fully visible (see "Real work" below). So a hidden field in the row of the "?" is allowed only if no layer by row is an operation; the same for the column. On levels VI–VII, where the hidden field must share the row or column of the "?", this means: if neither axis is free, the puzzle has no hidden field.
- **Fixed data:** the complete matrix exists in the data; the hidden field is only covered in the graphic.
- **Solvability:** the solution must follow from the visible fields alone, either directly or via a rule that reconstructs the hidden field uniquely (e.g. Latin: exactly one variant is missing).
- **Suitable rules:** rules with redundancy work well (constant, Latin, Distribute Three, progression, inventory, rotation), because they can also be confirmed from an incomplete row or from the other direction. With set operations and arithmetic, every layer needs at least one fully visible row or column in its direction, and no further field may be hidden in the solution row or column.
- **Real work:** the hiding should leave open at least one obvious alternative rule that is consistent with a fully visible row or column and is only ruled out by a partly visible row or column. That way inferring is practiced, not just ignoring.
- **Introduction and hints:** the fixed hatching sentence and what not to say about the hidden field are in "Hidden field in the introduction" in [SKILL.md](../SKILL.md).
