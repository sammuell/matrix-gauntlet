# Rule toolkit (exactly one rule per layer)

Why each rule is as it is. Every rule has a card: what it does, its variants and its constraints; a constraint that names a variant or form applies only to that one. Which variant appears from which level, its rule type and its difficulty come from the rule specs in `src/rules/`: `gauntlet.mjs explain <rule id>` shows them, `gauntlet.mjs level N` lists what a level names as new.

Where a rule may put the "?" is in [question.md](question.md). Place model, ordered scales and sizes are in [drawing.md](drawing.md).

## Which feature carries a rule

A rule runs on one feature of the layer (see "Features of a shape" in [drawing.md](drawing.md)): its carrier. This holds for every figure, the closed shapes and the spiral alike. The rule decides which features can carry it:

| Rule | Possible carriers | Never |
|---|---|---|
| Constant | any feature: type, size, fill, line style, stroke width, count, rotation, start ray | – |
| Latin, Distribute Three | type, fill, line style, stroke width, size (three grades), count (three values), position, start piece of a sector fill | – |
| Progression, build-up and break-down | count, size, number of corners, filled sectors, position with wrap-around, rotation angle, start piece of a sector fill with wrap-around, strokes of a spiral; stroke width, step ±1 only | fill, line style: unordered |
| Progression with changing step | the same, best position with wrap-around | fill, line style |
| Arithmetic with counts | count, filled sectors | size, type, number of corners |
| Rotation, mirroring | angle, orientation | – |
| Inversion | fill (black ↔ white) or places | – |
| Set operations and the later rules on places | places | – |

- **Draw:** after the rules, the generator draws the carrier of every layer uniformly from the possible carriers (`src/generator/carriers.ts`), after removing:
  - a feature that another layer already carries (one rule per feature),
  - the noise feature,
  - a feature the puzzle or the place model does not offer: line style needs at least three styles in use; count and position need several places; stroke width is always offered.
- **Why a draw:** without it the carrier is whatever comes to mind first (count, type, fill) and line style and stroke width stay constant. Both are as good a carrier as any other feature, so they get the same chance.
- **Counted features stay solid:** a layer that counts something (corners, strokes) keeps a solid line; the line style can then only be carried by another layer or by another element in the field (see "Line style and counting" in [drawing.md](drawing.md)). A spiral is the exception: it may be dashed, wavy or zigzag and thin, medium or thick when that feature carries a rule, see "Spiral" in [drawing.md](drawing.md).
- **Feature bundle:** a second carrier in the same layer is drawn the same way from the features that are left. The bundle is a structure (see "Structures"). Some features never share a figure, since one would keep the other from showing: a spiral takes neither a fill nor a sector fill, and a sector fill no fill (`src/generator/clashes.ts`).
- **Sizes:** the carrier's values set the least size of the shape; for dashed, dotted, wavy, zigzag and thick lines see "Minimum radius" in [drawing.md](drawing.md).

## Basic rules

### Constant

Constant: a feature stays the same within the row or column and may change from row to row or column to column. One direction is enough, by row or by column, like every other rule; it need not also hold in the other direction.

Example by column: the shape is a triangle in every field of column 1, a square in column 2 and a circle in column 3. Next to a layer that runs by row, such a layer also separates the directions of the layers.

Options: a constant on an unordered feature (e.g. shape type) has only the other values of the matrix as plausible mistakes. Prefer constant on ordered features (count, size, number of corners), where the neighboring grade is a plausible mistake. With one layer on an unordered feature, the third mistake is the value next to the solution on its ordered scale, if it has one (e.g. for shapes the neighbor on the corner scale: miscounted).

Variants:
- Constant, by row or by column

### Latin and Distribute Three

- Latin (Latin square): every row and every column contains each variant exactly once. With 3×3 this is always a shift, e.g. A B C / B C A / C A B.
- Distribute Three: each variant once only per row or only per column. The rule does not hold in the other direction, so the direction has to be found first.
- For Latin and Distribute Three: every row contains the same three values; important for features with more than three values (line style, number of corners), so that not just any value missing from the row fits.
- Empty as a value: one of the three values can be "empty", i.e. no element in that field, e.g. black circle, white circle, empty. The two other values are distributed as usual. In the verifier JSON, write the value as `empty` in the nominal kind's values.

Variants:
- Latin
- Distribute Three
- Latin or Distribute Three with "empty" as one of the three values

### Rotation and mirroring

Rotation or mirroring from field to field (e.g. 90° clockwise, top-bottom); mirroring is easily confused with rotation.

Rotation of a single shape is a progression of its angle and takes the same forms as progression: in both directions (the start angle also turns from row to row or column to column), or later with a free start angle. Only directional shapes turn: teardrop, arrow, dart and triangle, each picked with equal chance; the triangle's tip is less plain than that of an arrow or dart, so a turning triangle adds 0.5 difficulty. The outer figure of a nesting never turns. In the verifier JSON, mark the angle with the attribute `rotation` and list the turned shapes in `shapes`.

Counted rays rotate too: a progression of their start ray on the cycle of 8, with the attribute `rayStart` in the verifier JSON. A count of rays takes every rule a count of dots takes, from 0 to 8.

A sector fill that turns is a rotation too: a progression of its start piece on the cycle of its k pieces, with the count of filled pieces the same in every field. Its step is at most half the pieces, since at k/2 both ways round give the same picture. In the verifier JSON, mark the start piece with the attribute `sectorStart`.

Variants:
- Rotation
- Mirroring

### Inversion (NOT)

Inversion (NOT) from field to field, in two forms: color inversion (black ↔ white, gray does not occur) or place complement (occupied ↔ empty).

Variants:
- Color inversion
- Place complement, if all places are visible (shown by guide lines or faint dots, see "Separation" in [drawing.md](drawing.md))
- Place complement, otherwise

### Progression

Progression: constant step from field to field on an ordered scale (count, size, filled sectors, number of corners of the shape, position along the places with wrap-around). Step −3, −2, −1, +1, +2 or +3, the same in all rows or columns.

Variants:
- Step ±1 in both directions (not on the number of corners of the shape)
- Step ±1 of the number of corners
- Free start value
- Step ±2
- Step ±3

A larger step raises the upper limit and includes the smaller ones, in both forms: once ±2 is allowed, ±1 stays allowed, and the same for ±3.

Two forms:
- In both directions (the first form, and the only one early in a run): the start values of the rows or columns also change with a fixed step (never 0, never half a cycle), e.g. +1 to the right and +1 or −1 downward. Every field thus follows from its row and from its column. All 9 values must lie on the scale; for short scales (stroke width, strokes of a triangle) therefore choose opposite steps, e.g. +1 to the right and −1 downward.
- With free start value (later): the start value may change freely per row or column, so the progression holds in one direction only.
- For both forms: with ±2 and ±3 the intermediate grades never occur. For position with wrap-around, a step equal to half a cycle (e.g. 4 of 8 places) is not allowed, because forward and backward then cannot be told apart.

### Progression with changing step

Progression with changing step: the step itself changes by a fixed amount, either from column to column or row to row (e.g. −1 / 0 / +1: column 1 runs backward, column 2 stands still, column 3 runs forward) or within the row or column from step to step (e.g. first +1, then +2, the same in all rows or columns). Best on positions with wrap-around (ring, corners, grid cycle), because no edge is in the way there and several cycles are possible. On bounded scales only if all values stay on the scale. No step of half a cycle, steps at most ±3. On the wrap-around, steps can only be told apart modulo the number of places (on 8 places +7 looks like −1), so prefer 8 places and small steps.

Variants:
- Step that changes per column or row
- Step that changes within the row or column

### Arithmetic

- Arithmetic with counts: A + B = C, A − B = C (field 1 always the larger), |A − B| = C, constant sum per row or column
- The drawn forms are A + B, A − B, B − A and |A − B|, each with or without an offset from −3 to 3 (e.g. A + B + 2). No rule with one field alone or with both subtracted: the verifier still tries those as counter-rules.
- An offset is much harder to spot, so whether a rule has one is drawn on its own (`src/generator/variants.ts`).
- What is counted: the number of elements, or the number of filled pieces of a sector fill. For sectors, the result must not exceed the division of the shape.
- No arithmetic on size, on the shape type or on the number of corners of a single shape: sizes are seen as areas, so a sum of sizes does not look like a sum, and growing sizes read as a progression; a triangle plus a square does not look like a heptagon. Total corners of several shapes, as a hidden feature, is allowed.

Variants:
- Arithmetic with counts (elements or filled sectors)

## Set operations on places

Field 3 from fields 1 and 2 in the layer's direction: by row the right-hand field from the left-hand and the middle one, by column the bottom one from the top and the middle one.

Variants:
- OR: everything together
- AND: only what is shared remains
- XOR: what is shared disappears
- Erasure: the places of one field, minus those the other field also has, in either order (field 2 erases from field 1, or field 1 from field 2)
- NOR: OR, then invert: only the places occupied in neither of the two fields
- XNOR: XOR, then invert: only the places where both fields agree, i.e. both occupied or both empty

On a stroke layout (see "Stroke figures" in [drawing.md](drawing.md)) the places are lines. It takes OR, AND, XOR and erasure, by row or by column, without post-processing: an operation that fills empty places would need the absent lines shown. Such a puzzle has this one layer, and it is drawn only as the novelty, on the level of its operator. A field or option shows at most 6 strokes (square block: 7), so that it never looks full; every number of strokes from 0 on is equally likely in a drawn field, and at most 2 fields of the matrix are empty. Each stroke a field shows on average adds 1 to the difficulty.

NOR and XNOR need a fixed, visible set of places (shown by guide lines or faint dots), because the result lies on the empty places. Do not use NAND or implication.

## Later rules

Whether a rule is post-processed is drawn on its own, before the step itself (`src/generator/variants.ts`): each operation has many post-processed variants and one plain one, so they would otherwise win most draws.

Variants:
- Overlaid symbols, drawn as two outline shapes instead of black and white (see "Place model" in [drawing.md](drawing.md): overlaid layers have no fill)
- Operation + post-processing: e.g. AND, then mirror top-bottom
- Inverse problem: the "?" on field 1 or 2 of an invertible operation (see [question.md](question.md))
- Different operations per kind of element in the same field (e.g. rays XOR, dots AND)
- Rotation along the diagonals instead of the rows or columns (the diagonals wrap around, so three diagonals of three fields cover the matrix)

### Arithmetic with symbol values

Arithmetic with symbol values per place, modulo 3: two clearly distinguishable values from "Values per place" in [drawing.md](drawing.md) (different shapes or the same shape in different fills), drawn anew for each puzzle. One counts 1, the other 2, empty counts 0: 1 + 1 = 2, 1 + 2 = empty, 2 + 2 = 1

Variants:
- Arithmetic with symbol values

### Side as sign

Side as sign: a dividing line splits every field into two sides; one counts plus, the other minus, each color counted separately; field 1 + field 2 = field 3, equal elements on different sides cancel.
- Division: vertical (left/right), horizontal (top/bottom) or along one of the two diagonals (top left/bottom right or top right/bottom left), drawn uniformly per puzzle. The line is the same in all fields and options and runs from corner to corner of its region (in a band, a diagonal is flatter than 45°). A diagonal needs the whole field: in a band its places would fall below the minimum radius, so beside another layer the division is horizontal or vertical, and the line runs along the long side of its band.
- The elements lie on 4 fixed places on each side, in rows parallel to the line and at the same distance from it, so that the side of every element is unambiguous (layouts `halves8`, `leftRight8`, `diagonal8`, `antiDiagonal8`). A side fills its places in order from the first, so the net count runs from −4 to +4. A diagonal line needs the whole field, as the single layer or overlaid: in a band its places would fall below the minimum radius (at most 5.3 px), so beside another layer the line runs horizontal or vertical.
- Which side counts plus does not matter for the solution: if all signs are swapped, the calculation still holds. So the plus side never needs to be explained.

Variants:
- Side as sign

### Occlusion

Occlusion: an element disappears when it lands on another one

Variants:
- Occlusion

## Further rule types

### Build-up and break-down

Step-by-step build-up or break-down: a figure appears or disappears stroke by stroke in a fixed order; the ordered scale is the number of strokes.
- Within one figure: at most up to the number of corners (for the triangle up to 3 strokes), step ±1. As with progression: in both directions first, with free start value later.
- Spiral with one end: the strokes continue past the number of corners as a spiral in the shape of the polygon; one end grows or shrinks, the other stays fixed. Same forms as within one figure: both directions first, then free start value, then step ±2. In the verifier JSON, mark the number of strokes with the attribute `spiral`.
- Spiral with two ends: the spiral is a fixed sequence of strokes, and every field shows a connected piece of it. Inner end and outer end each carry their own progression and count as two features (layers) for the options. Every field and option shows at least 2 strokes. Which end changes is drawn evenly: inner, outer or, where allowed, both; each changing end draws its own step. First step ±1 with both ends in the same direction; later step ±2 or different directions (one end by row, the other by column).
- Polygons only: within one figure triangle to octagon, as a spiral triangle to hexagon. Not circle, teardrop or lens, because curved edges cannot be divided into countable strokes.
- Recognizability: every stroke and every turn must be clearly recognizable and countable (for minimum sizes, see "Dimensions" in [drawing.md](drawing.md)). At most 2.5 turns, as a maximum number of strokes per polygon, step at most ±2 per end; all values must fit in that range. Position and rotation of the spiral stay the same in all fields. Sizes, line styles and stroke widths: "Spiral" in [drawing.md](drawing.md).
- Other features: the stroke count and the line style or stroke width of the spiral can form a feature bundle (see "Structures" and "Which feature carries a rule"); without a rule on them, the spiral is solid and thin.
- Nesting: a spiral can be the outer figure; its hole then holds the inner figure (see "Structures").

Variants:
- Within one figure, step ±1
- Spiral with one end, step ±1
- Spiral with one end, free start value
- Spiral with two ends, step ±1, same direction
- Spiral with one end, step ±2
- Spiral with two ends, step ±2 or different directions

### Foreground and background

Foreground and background: two or three shapes overlap. Which shape lies in front is a feature and carries constant, Latin, Distribute Three or a cyclic change. All shapes filled white, so that it is visible which shape is in front.

Variants:
- Foreground and background

### Movement

Movement: two elements travel around the ring or corners, each with its own speed or direction. Each movement is a progression of position with wrap-around and counts as a feature of its own. A single traveling element is an ordinary progression of position. In the verifier JSON, mark both positions with the attribute `movement`.

Variants:
- Movement of two elements

### Coupling between features

Coupling between features: in every field one feature determines another, e.g. number of dots = number of corners of the shape, or black shapes always large. The coupling holds in all 9 fields; the leading feature carries a rule of its own across the row or column.

Variants:
- Coupling between features

### Counting hidden features

Counting hidden features: what is counted is a feature that is not drawn as an element of its own but only arises from the arrangement. The number carries a rule like a count (constant, progression, arithmetic). The allowed features are:
- **Intersections**: points where two lines cross
- **Total corners**: sum of the corners of all shapes in the field, by the corner scale (circle 0, teardrop 1, lens 2, triangle 3 etc.)
- **Enclosed areas**: regions closed in by lines all around, including those that only arise from overlap
- **Free line ends**: ends of a line that touch no other line or shape
- Do not count edges: for polygons they match the corners, for curved shapes they are ambiguous, and hardly anyone intuitively counts segments between intersections.
- Draw unambiguously: no mere touching, never three lines through one point, ends clearly free or clearly attached.
- Camouflage: in at least one field the counted number differs from the number of visible lines or shapes, otherwise the feature is not hidden.

Variants:
- Intersections
- Total corners
- Enclosed areas
- Free line ends

### Rules over the whole matrix

Rules over the whole matrix: all 9 fields different, sequence in reading order or in snake order

Variants:
- Rules over the whole matrix

## Structures

Not rules of their own: they arrange the layers, and each comes in as the novelty of a level (`src/generator/structures.ts`). If a structure is drawn as the novelty, all layers carry rules of earlier levels. The seed draws the novelty once, so each novelty of a level gets the same share of its puzzles; only one that cannot be built, or never verifies, gives way to another. Definitions in "Place model" in [drawing.md](drawing.md).

Variants:
- Second layer, separate from the first, both in the same direction
- Two layers with different directions (by row vs. by column)
- Feature bundle with two non-constant rules
- Nesting outer/inner
- Third layer, one of them with a late rule
- Stroke overlay: two stroke figures on one layout, drawn as their sum (below)

### Stroke overlay

Each layer runs over three different figures, and a field shows both as one, a shared stroke drawn once. No look tells the layers apart, so only their rules do:

| Combination | Layer 1 | Layer 2 |
|---|---|---|
| two Latin squares | equal figures on one diagonal | on the opposite one |
| Latin square and constant | either diagonal | by row or by column |
| two constants | by row | by column |

- A figure has 0 to 3 strokes, every size equally likely, then any figure of that size that reads as one unit: two strokes that touch, cross or mirror each other, three that are connected; on rays only mirror-symmetric ones.
- No hidden field, no noise. It is never unlocked for other puzzles: it is drawn only as the novelty of its level.
- Difficulty: 10 for each Latin layer, 5 for each constant one, and 3 for each stroke a field shows on average.

## Noise (distracting features)

Features that follow no rule and vary at random. They test whether irrelevant differences are ignored.

- **Rotation per shape** (RAVEN, "uniformity off"): every shape in the field gets its own random angle (steps of 45° or 90°).
- **Rotation per field** (RAVEN, "orientation"): all shapes of a field share a random angle that changes from field to field.
- **Further features** (beyond RAVEN, sparingly): e.g. size or type of the shapes randomly mixed when neither size nor type carries a rule, or the start piece of a sector fill on a count layer (the pattern of a sector fill is not drawn).
- **Line style per field:** one random style per field and option, shared by its elements, from the styles of the run so far that the smallest element has room for. It replaces the constant line style.
- **Places of a count:** the elements of a count layer on new random places in every field and option instead of a fixed pattern; the places must form no places rule of their own.
- Noise never touches the outer figure of a nesting (its type and size stay fixed) or the size of a spiral, which is always full size.

Rules:
- At most one noise feature per puzzle; from which level on is in `src/generator/levels.ts`.
- Never on a feature that carries a rule, and no rotation as noise if the puzzle contains a rotation or mirroring rule. Rotation only on directional shapes (teardrop, arrow, dart, triangle), on which every step of 45° can be seen; never on the outer figure of a nesting.
- The options get noise in the same way as the fields. No option may stand out just because its shapes are more uniform or more mixed than the others. (raven-gen has exactly this flaw: there, wrong options have mixed values within the field, the correct one never.)

## Incomplete information (hidden field)

As in many online tests, one further field besides the one asked for can be hidden. It is hatched and belongs to the matrix but is not shown. The rules must then be inferred from the visible fields, often from an incomplete row or via the other direction.

- **Amount:** at most one hidden field per puzzle, either present or not. Whether it may, may not or must appear is in `src/generator/levels.ts`.
- **Position** (only when present; the "?" is drawn first), in three stages over a run:
  - Restricted: in the same row or column as the "?", never on the "?" itself. This blocks exactly one more row or column than the "?" already does, so three complete rows and columns remain.
  - Random: uniformly among all fields except the "?" and the fields on the "?" line of an axis that carries an operation layer.
  - Off line: in neither the row nor the column of the "?", so two more lines become incomplete.
  - Drawn uniformly among the fields that qualify. If no field qualifies, the puzzle has no hidden field.
- **Free axis:** an operation or constant-sum layer needs its line with the "?" fully visible (see "Real work" below): a constant sum relates all three fields of a line, so with a second unknown field there it can't give the "?". So a hidden field in the row of the "?" is allowed only if no layer by row is an operation or a constant sum; the same for the column. Where the hidden field must share the row or column of the "?", this means: if neither axis is free, the puzzle has no hidden field. Distribute Three needs its line of the "?" free too: with a second unknown field there it leaves two values.
- **Fixed data:** the complete matrix exists in the data; the hidden field is only covered in the graphic.
- **Solvability:** the solution must follow from the visible fields alone, either directly or via a rule that reconstructs the hidden field uniquely (e.g. Latin: exactly one variant is missing).
- **Suitable rules:** rules with redundancy work well (constant, Latin, Distribute Three, progression, rotation), because they can also be confirmed from an incomplete row or from the other direction. With set operations and arithmetic (constant sum included), every layer needs at least one fully visible row or column in its direction, and no further field may be hidden in the solution row or column.
- **Real work:** the hiding should leave open at least one obvious alternative rule that is consistent with a fully visible row or column and is only ruled out by a partly visible row or column. That way inferring is practiced, not just ignoring.
- **Introduction and hints:** the fixed hatching sentence and what not to say about the hidden field are in the skill.
