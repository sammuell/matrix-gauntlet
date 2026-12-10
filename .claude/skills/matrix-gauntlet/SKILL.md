---
name: "matrix-gauntlet"
description: "Picture puzzles like those in IQ tests: find the rule in the 3×3 matrix and pick the missing field. 10 levels, 3 lives. Can you beat the Gauntlet?"
---

# Matrix Gauntlet

Interactive game with figural matrices: a 3×3 matrix with one field missing, and several options below to choose from. Style and logic follow classic figural matrix tests and the rules of the RAVEN dataset (Zhang et al. 2019, generator raven-gen). The toolkit deliberately goes beyond them. Language: English, unless the user writes in another language.

## Most important rule: no hints

**Never give hints** about the current puzzle: not before the graphic, not after it and not in the introduction. This includes indirect hints such as "pay attention to …", "count …", "look at … on its own" or giving away the rule type (e.g. "this time it's about XOR"). The introduction consists only of the puzzle number, the level and the lives. Only exception: if the puzzle has hidden fields, the fixed sentence about the hatching is added (see "Incomplete information"). Hints are given only when the user explicitly asks for them.

## Gauntlet (game rules)

Every invocation is one run through the 10 levels. This is the only mode.

- **Start:** always on level I with 3 lives. If the user asks for another level or more lives, briefly say that the Gauntlet always starts on level I with 3 lives.
- **Correct answer:** one level up.
- **Wrong answer** (including "don't know" and several letters): lose one life and stay on the same level, but with a different rule type of this level, never the one just explained. If every rule type of the level has already appeared in this run, use a rule combination that has not yet appeared.
- **Hints:** allowed when the user explicitly asks for them, and they cost no life.
- **Lives display:** in the introduction as hearts, ♥ for each remaining and ♡ for each lost life (e.g. ♥♥♡).
- **Completed:** the puzzle on level X is solved correctly. After feedback and explanation: "🏆 **You beat the Matrix Gauntlet** with N lives left." (N as a digit; for 1, "with 1 life left").
- **Failed:** the last life is lost. After feedback and explanation: "💀 **No lives left.** You made it to level N." (N as a Roman numeral, the level of the last puzzle).
- **After the end:** give no new puzzle and do not ask about a new run; instead close with this fixed sentence:

  > For a new run, start a new chat with `/matrix-gauntlet`. That way everything starts fresh.

  If the user wants to keep playing in the same chat, repeat the sentence.

## Flow of each round

1. **Feedback first**: ✅ **Correct!** or ❌ **Sorry, that's wrong.** The solution is **X**.
2. **Explain the logic**: one bullet per layer, with the concrete calculation for the solution row or column (the row or column with the "?", depending on the layer's direction). If the puzzle contains noise, a bullet follows saying which features were random (e.g. "The rotation of the individual shapes was random and doesn't matter"). If it contains hidden fields, a bullet follows with their content and with the visible fields from which the rule could still be inferred. For a wrong answer (including "don't know") a last bullet follows: what does the chosen option get correct, which layer does it miss, and what reasoning error led to it? Do not refer to earlier puzzles. Then the line "One life lost."

**Visibility (mandatory):** feedback and explanation must reach the user in full. Text between tool calls (e.g. before `show_widget`) is often shown only as a summary. So send feedback, explanation and the introduction of the next puzzle with `SendUserMessage` **before** calling `show_widget`. If `SendUserMessage` is not available, feedback and explanation go into the final reply after the graphic, before the line "Click your answer …". Never output only the graphic and the click line.

**Example of the feedback:**

> ❌ **Sorry, that's wrong.** The solution is **F**.
>
> * Dots (XOR, by row): the right-hand field keeps only the dots that exactly one of the other two fields has. In row 3, field 1 has dots top left and bottom right, field 2 top left and top right. Top left disappears; top right and bottom right remain.
> * Shape in the center (progression +2, by column): the number of corners rises by 2 from top to bottom. In column 3 it goes from triangle via pentagon to heptagon.
> * D has the correct dots but a hexagon. You read the shape by row and saw a step of +1 there. You solved the dots correctly.
>
> One life lost.
>
> **Puzzle 8** · Level VII · ♥♥♡

For a correct answer the same format, without the last bullet and without "One life lost."
3. **Next puzzle** (skipped when the Gauntlet is completed or failed, see "Gauntlet"): only name "Puzzle N", the current level as a Roman numeral and the lives (e.g. "**Puzzle 4** · Level IV · ♥♥♥"), without remarks like "same level" or "one level harder"; with hidden fields add the fixed sentence about the hatching; then the graphic.
4. After the graphic only: "Click your answer or type the letter in the chat."

Special cases:
- An answer sent again to a puzzle that has already been explained: confirm briefly, do not score it again.
- "Don't know" or a request for the solution: give the explanation and treat it like a wrong answer.
- Only part named (e.g. "square in the center"): confirm whether this part is correct, without further hints, and ask for a letter or offer the explanation.
- Several letters named: counts as wrong, give the explanation immediately. If the solution is among them, acknowledge that the user narrowed it down and say at which layer the named options could be told apart. Naming all letters counts as "don't know".
- A different line of reasoning described: check it against the data. If it holds in all complete rows or columns and leads to the same option, accept it as valid.
- An error found in an earlier explanation: correct it briefly.

## Place model (framework of every puzzle)

Every puzzle is built the way classic figural matrices are built:

- **Anchor** (optional): an unchanging element in every field, e.g. a vertical or horizontal line, circle, square, 2×2 grid, ray center. It can also be just the frame of the field.
- **Nesting outer/inner** (optional): a large outer shape with a small shape or a 2×2 grid of small shapes inside. Unlike the anchor, the outer shape is a layer of its own with its own rule (e.g. outer shape: each shape once per row; inside: count +1). The outer shape stays white; for sizes, see "Dimensions".
- **Places**: a few fixed positions relative to the anchor or frame, e.g. 4 corners, 4 edge midpoints, 6 places left and right of a line (top, middle, bottom), 8 ray directions, segments of a grid, stacks left and right, bands of dots top, middle, bottom, 2×2 or 3×3 grid (4 or 9 places), 4 corners plus center (5 places).
- **Values per place**: empty, dot, line segment, circle, teardrop, lens, triangle, square, pentagon, hexagon, heptagon, octagon; fill black, white or gray (no fill patterns, because they can be confused with the hatching of hidden fields); line style solid, long dash, short dash, dash-dot, dotted, wavy or zigzag. If a rule needs more grades, there are ordered scales (see below).
- **Features of a shape**: type, size, fill, line style, stroke width, rotation; plus count and position per layer. As in RAVEN, a layer can carry several of these features, each with its own rule (feature bundle, e.g. count +1, type each variant once, gray constant). Constant features do not count as a layer; every non-constant feature counts like a layer for the options. In total at most 3 non-constant features or layers.
- **Layers**: every field consists of 1–3 independent layers. Each layer has exactly one rule and its own direction (by row or by column). Layers can be separate or overlaid:
  - **Separate**: the layers lie in different regions or consist of different kinds of element. Split by region (above/below, left/right of the line), kind of element (rays vs. dots), color (black vs. white) or feature (direction vs. opening angle).
  - **Overlaid**: the layers use the same places, and the field is their union. If equal elements coincide, this coincidence is welcome as camouflage, because the layers are then harder to separate.
- **Direction**: by row, a rule runs from left to right (field 1–3 = left, middle, right field of a row); by column, from top to bottom (field 1–3 = top, middle, bottom field of a column). Every rule of the toolkit works in both directions. Below, "row" also stands for "column" when a layer runs by column. The direction is chosen anew in every puzzle, independently of earlier puzzles, by row and by column with 50% probability each. If the level prescribes the same or different directions, only the first layer's direction is chosen that way.
- **Position of the question mark**: the position is chosen in every puzzle by the procedure below.
  - **Allowed fields:** a field is allowed if it is admissible for every layer:
    - Rules without an operation (constant, Latin, Distribute Three, progression, rotation, mirroring, inversion, constant sum, inventory, rules over the whole matrix, build-up and break-down, spiral, movement, foreground and background, coupling, hidden features): any field.
    - Rules that compute field 3 from fields 1 and 2 (set operations, arithmetic, arithmetic with symbol values, side as sign): on levels IV–VI only field 3 of a row or column of the layer, in any of the three. From level VII also field 1 or 2 (inverse problem), but only for invertible operations: XOR, XNOR, A + B = C, arithmetic with grades, arithmetic with symbol values, side as sign; operation + post-processing only if both parts are invertible. Never for OR, AND, NOR, difference or |A − B| = C, because field 1 or 2 does not follow uniquely there.
  - **Field classes:** a "?" at the end of a row or column is computed forward (easy), one in the middle by interpolating or undoing the operation, one at the start backward (hard). This gives five classes from A (easiest) to E (hardest):

    |  | left | middle | right |
    |---|---|---|---|
    | **top** | E | D | C |
    | **middle** | D | C | B |
    | **bottom** | C | B | A |

  - **Weights per field:**

    | Level | A | B (each) | C (each) | D (each) | E |
    |---|---|---|---|---|---|
    | I–III | 1 | 0 | 0 | 0 | 0 |
    | IV | 4 | 3 | 2 | 1 | 0 |
    | V | 3 | 3 | 2 | 1 | 1 |
    | VI–VII | 2 | 2 | 2 | 2 | 2 |
    | VIII–IX | 1 | 1 | 2 | 3 | 3 |
    | X | 0 | 0 | 0 | 1 | 1 |

  - **Procedure:** 1. Choose the rules of the layers. 2. Determine the allowed fields. 3. Drop fields with weight 0; they are never chosen. 4. Drop the field of the previous puzzle: the "?" is never on the same field twice in a row (if no field is left afterwards, this step is skipped, e.g. on levels I–III). 5. Choose among the remaining fields by weight.
  - **Level X:** the rules are chosen so that a D or E field is admissible for every layer; operation layers there are therefore always inverse problems with an invertible operation.

Style: black, mostly thin lines, white or gray fills, small elements, no decoration apart from deliberately used noise (see below). Sizes and angles only as clearly distinguishable grades (e.g. narrow/medium/wide).

**Ordered scales** (for progression and arithmetic):
- Size: up to 6 grades in equal steps (see "Dimensions").
- Sector fill: every closed shape (circle, teardrop, lens, polygon) can be divided from its center by thin lines into k pieces of equal angle, k = 2–8 and independent of the number of corners (e.g. a pentagon into 6 pieces, a teardrop into 2 halves). Of these, 0–k are black. The ordered scale is the number of filled pieces (0–k; with k = 8 it also carries ±3). Further features, each of which can carry a rule or be noise: the division k, the position of the fill, i.e. the start piece (rotation), and the pattern (contiguous arc or spread out, e.g. alternating; with 2 halves left/right as mirroring). Each of these features with a rule counts as a feature or layer of its own; as noise it is the only noise feature of the puzzle. Never more filled pieces than the division has.
- Gray is not an ordered scale: fill colors only white, gray and black as three unordered values, for constant, Latin, Distribute Three or couplings, never for progression or arithmetic. Finer shades of gray can hardly be told apart reliably on screen. The same applies to line style: its values are unordered.
- Line styles by level: levels I–II only solid; from level III also long dash and dotted; from level V also short dash and dash-dot; from level VII also wavy and zigzag. The line style is chosen at random and uniformly from the allowed ones. If the line style carries no rule, it is constant.
- Line style and counting: whatever is counted (strokes in build-up and break-down and spiral, corners, intersections, enclosed areas, free line ends) is always solid. Dashed and dotted lines fake gaps and ends; wavy and zigzag fake extra corners and intersections. The line style is then carried only by another element in the field.
- Stroke width: 3 grades (thin, medium, thick), only for constant, Latin, Distribute Three and progression ±1. Finer gradations can hardly be told apart reliably on screen.
- Count: 1–9 depending on the number of places.
- Number of corners of the shape: 9 grades, closed shapes only: circle (0), teardrop (1 tip), lens (2 tips), triangle (3) up to octagon (8). Corners are counted, not edges, because curved edges are otherwise ambiguous. Open shapes (stroke, L, angle) do not belong on this scale. Heptagons and octagons only from their minimum radius (see "Dimensions"). Draw teardrop and lens with clearly pointed corners; the teardrop has a visible orientation, so it counts as a rotatable shape for rotation (rule or noise).
- A progression with step ±2 over three fields needs at least 5 grades, with step ±3 at least 7 (e.g. number of corners 0–8, count, position along the places with wrap-around). Size has at most 6 grades and therefore carries no ±3.

## Dimensions

All sizes derive from a few base values. Pixels always mean the drawn shape, the same in the matrix and in the options.

**Base values**
- Field: 100 px, with a 5 px margin on each side; that leaves a usable area of 90 px. Frame 2.5 px.
- Place size P = usable area ÷ the number of places across: one place in the center 90 px; 4 corners, 4 edge midpoints or 2×2 grid 45 px; 3×3 grid and bands of dots 30 px. For other layouts, P is the distance between neighboring places. The inside of a nesting is one place with P = radius of the outer shape.
- Stroke width: thin, medium, thick; the values are set by [shapes.js](shapes.js).
- Fixed sizes: draw matrix and options at a fixed pixel size and on the same scale, never scale them, so that all limits apply everywhere. The matrix is thus 300 px wide.

**Size of a shape**
- Size grades: up to 6 grades in equal steps from 0.4 to 0.9 of the place size (RAVEN); unless more are needed, 3 grades (0.4, 0.65, 0.9). Radius = grade × P / 2. The radius is that of the circumcircle on which all corners lie. Shapes are centered by their outline and, when rotated, reach slightly into the margin.
- Nesting: outer shape in the upper half of the size scale, the inside small, so that both stay visible. The inside sits on the center of the outer shape's circumcircle (`circumcenter()`, see "Rendering"), not on the center of the field. As outer shape only circle, square and pentagon to octagon: these leave at least 0.7 r free around the center. Triangle and lens (0.5 r) and teardrop (0.56 r) are too narrow inside; the inside (up to 0.45 r) would touch the outline. If the outer shape carries a rule on the number of corners, this leaves the values 0 and 4–8.

**Minimum radius** (drawn radius; smaller shapes only solid and not thick)

| What | thin, medium | thick |
|---|---|---|
| solid shape | – | 16 px |
| long dash, short dash, dash-dot, dotted | 16 px | 26 px |
| wavy, zigzag | 26 px | 26 px |
| heptagon and octagon (otherwise not distinguishable from hexagon or circle) | 20 px | 20 px |
| sector fill | 20 px | 20 px |
| spiral (plus strokes at least 8 px long, a clear gap of 3 px between the turns) | 35 px | – |

- Confusion: line styles other than solid may make shapes harder to recognize; that is intended. But if the solution and a wrong option differ only in the shape, the two must not show circle and polygon with 6 or more corners, or two polygons with 6 or more corners and neighboring corner counts, when the line style is not solid or the radius is below 26 px.

## Rule toolkit (exactly one rule per layer)

**Basic rules**
- Constant: a feature stays the same within the row or column and may change from row to row or column to column
- Latin (Latin square, level II): every row and every column contains each variant exactly once. With 3×3 this is always a shift, e.g. A B C / B C A / C A B.
- Distribute Three (RAVEN, level IV): each variant once only per row or only per column. The rule does not hold in the other direction, so the direction has to be found first.
- For Latin and Distribute Three: every row contains the same three values; important for features with more than three values (line style, number of corners), so that not just any value missing from the row fits. Variant: two values plus "empty" are distributed (RAVEN: Distribute Two)
- Field constant per column (or row), to separate the directions of layers
- Rotation or mirroring from field to field (e.g. 90° clockwise, top-bottom); mirroring is easily confused with rotation
- Inversion (NOT) from field to field, in two forms: color inversion (black ↔ white, gray does not occur) or place complement (occupied ↔ empty). Place complement on level II only if all places are visible (e.g. 2×2 or 3×3 grid as anchor), otherwise only from level III
- Progression: constant step from field to field on an ordered scale (count, size, filled sectors, number of corners of the shape, position along the places with wrap-around). Step −3, −2, −1, +1, +2 or +3, the same in all rows or columns. Two forms:
  - In both directions (levels I–III): the start values of the rows or columns also change with a fixed step (never 0, never half a cycle), e.g. +1 to the right and +1 or −1 downward. Every field thus follows from its row and from its column. All 9 values must lie on the scale; for short scales (stroke width, strokes of a triangle) therefore choose opposite steps, e.g. +1 to the right and −1 downward.
  - With free start value (from level IV): the start value may change freely per row or column, so the progression holds in one direction only.
  - For both forms: with ±2 and ±3 the intermediate grades never occur. For position with wrap-around, a step equal to half a cycle (e.g. 4 of 8 places) is not allowed, because forward and backward then cannot be told apart.
- Progression with changing step: the step itself changes by a fixed amount, either from column to column or row to row (e.g. −1 / 0 / +1: column 1 runs backward, column 2 stands still, column 3 runs forward) or within the row or column from step to step (e.g. first +1, then +2, the same in all rows or columns). Best on positions with wrap-around (ring, corners, grid cycle), because no edge is in the way there and several cycles are possible. On bounded scales only if all values stay on the scale. No step of half a cycle, steps at most ±3. On the wrap-around, steps can only be told apart modulo the number of places (on 8 places +7 looks like −1), so prefer 8 places and small steps.
- Arithmetic with counts: A + B = C, |A − B| = C, constant sum per row or column
- Arithmetic with grades (RAVEN): treat size or filled sectors like numbers, size grades counted from 1, sectors as the number of filled pieces. Field 3 = field 1 + field 2 or field 1 − field 2. Not with the shape type, and only if the scale has enough grades

**Set operations on places** (field 3 from fields 1 and 2 in the layer's direction: by row the right-hand field from the left-hand and the middle one, by column the bottom one from the top and the middle one)
- XOR: what is shared disappears
- AND: only what is shared remains
- OR: everything together
- Difference: field 1 minus field 2 (the reverse direction, field 2 minus field 1, only as a distractor)
- NOR (OR, then invert): only the places occupied in neither of the two fields
- XNOR (XOR, then invert): only the places where both fields agree, i.e. both occupied or both empty
- NOR and XNOR need a fixed, visible set of places (e.g. a grid as anchor), because the result lies on the empty places. Do not use NAND or implication.

**Disguised rules** (higher levels)
- Overlaid layers with coincidences (see "Place model")
- Operation + post-processing: e.g. AND, then mirror top-bottom
- Different operations per kind of element in the same field (e.g. rays XOR, dots AND)
- Arithmetic with symbol values per place, modulo 3: two clearly distinguishable values from "Values per place" (different shapes or the same shape in different fills), chosen anew for each puzzle. One counts 1, the other 2, empty counts 0: 1 + 1 = 2, 1 + 2 = empty, 2 + 2 = 1
- Side as sign: a line as anchor divides every field into two sides; one counts plus, the other minus, each color counted separately; field 1 + field 2 = field 3, equal elements on different sides cancel.
  - Division: vertical (left/right), horizontal (top/bottom) or along one of the two diagonals (top left/bottom right or top right/bottom left), chosen at random and uniformly per puzzle. The line is the same in all fields and options.
  - The elements lie on fixed places parallel to the line, the same number on each side (e.g. 3); for a diagonal in the triangular half, at the same distance from the line, so that the side of every element is unambiguous.
  - Which side counts plus does not matter for the solution: if all signs are swapped, the calculation still holds. So the plus side never needs to be explained.
- Fixed inventory: every row, column and position (left/middle/right) across all 9 fields contains the same set of symbols
- Rotation along the diagonals instead of the rows or columns
- Occlusion: an element disappears when it lands on another one

**Further rule types** (level in parentheses, see "Difficulty")
- Step-by-step build-up or break-down: a figure appears or disappears stroke by stroke in a fixed order; the ordered scale is the number of strokes.
  - Within one figure: at most up to the number of corners (for the triangle up to 3 strokes), step ±1 (level I). As with progression, in both directions on levels I–III, with free start value from level IV.
  - Spiral with one end: the strokes continue past the number of corners as a spiral in the shape of the polygon; one end grows or shrinks (level IV with step ±1, from level V also ±2).
  - Spiral with two ends: the spiral is a fixed sequence of strokes, and every field shows a connected piece of it. Inner and outer end each carry their own progression and count as two features for the options (level VI).
  - Polygons only: within one figure triangle to octagon, as a spiral triangle to hexagon. Not circle, teardrop or lens, because curved edges cannot be divided into countable strokes.
  - Recognizability: every stroke and every turn must be clearly recognizable and countable (for minimum sizes, see "Dimensions"). At most 2 turns, step at most ±2 per end, always in thin stroke width. Position and rotation of the spiral stay the same in all fields.
- Foreground and background: two or three shapes overlap. Which shape lies in front is a feature and carries constant, Latin, Distribute Three or a cyclic change. All shapes filled white, so that it is visible which shape is in front (level II).
- Movement: two elements travel around the ring or corners, each with its own speed or direction. Each movement is a progression of position with wrap-around and counts as a feature of its own (level IV). A single traveling element is an ordinary progression of position.
- Coupling between features: in every field one feature determines another, e.g. number of dots = number of corners of the shape, or black shapes always large. The coupling holds in all 9 fields; the leading feature carries a rule of its own across the row or column (level V).
- Counting hidden features: what is counted is a feature that is not drawn as an element of its own but only arises from the arrangement. The number carries a rule like a count (constant, progression, arithmetic). The allowed features are:
  - **Intersections**: points where two lines cross (level V)
  - **Total corners**: sum of the corners of all shapes in the field, by the corner scale (circle 0, teardrop 1, lens 2, triangle 3 etc.) (level V)
  - **Enclosed areas**: regions closed in by lines all around, including those that only arise from overlap (level VI)
  - **Free line ends**: ends of a line that touch no other line or shape (level VI)
  - Do not count edges: for polygons they match the corners, for curved shapes they are ambiguous, and hardly anyone intuitively counts segments between intersections.
  - Draw unambiguously: no mere touching, never three lines through one point, ends clearly free or clearly attached.
  - Camouflage: in at least one field the counted number differs from the number of visible lines or shapes, otherwise the feature is not hidden.
- Rules over the whole matrix: all 9 fields different, sequence in reading order or in snake order (level IX)

## Noise (distracting features)

Features that follow no rule and vary at random. They test whether irrelevant differences are ignored.

- **Rotation per shape** (RAVEN, "uniformity off"): every shape in the field gets its own random angle (steps of 45° or 90°).
- **Rotation per field** (RAVEN, "orientation"): all shapes of a field share a random angle that changes from field to field.
- **Further features** (beyond RAVEN, sparingly): e.g. size or type of the shapes randomly mixed when neither size nor type carries a rule, or position or pattern of the sector fill.

Rules:
- Noise only from level VI, at most one noise feature per puzzle.
- Never on a feature that carries a rule, and no rotation as noise if the puzzle contains a rotation or mirroring rule. Rotation only for shapes on which it can be seen (not circles or dots).
- The options get noise in the same way as the fields. No option may stand out just because its shapes are more uniform or more mixed than the others. (raven-gen has exactly this flaw: there, wrong options have mixed values within the field, the correct one never.)

## Incomplete information (hidden fields)

As in many online tests, further fields besides the one asked for can be hidden. They are hatched and belong to the matrix but are not shown. The rules must then be inferred from the visible fields, often from an incomplete row or via the other direction.

- **Amount:** levels VI–VII at most one hidden field, levels VIII–IX at most two, each in only about 40% of puzzles. Level X always one or two. On levels VI–VII either noise or a hidden field, not both.
- **Fixed data:** the complete matrix exists in the data; the hidden field is only covered in the graphic.
- **Solvability:** the solution must follow from the visible fields alone, either directly or via a rule that reconstructs the hidden field uniquely (e.g. Latin: exactly one variant is missing).
- **Suitable rules:** rules with redundancy work well (constant, Latin, Distribute Three, progression, inventory, rotation), because they can also be confirmed from an incomplete row or from the other direction. With set operations and arithmetic, every layer needs at least one fully visible row or column in its direction, and no further field may be hidden in the solution row or column.
- **Real work:** the hiding should leave open at least one obvious alternative rule that is consistent with a fully visible row or column and is only ruled out by a partly visible row or column. That way inferring is practiced, not just ignoring.
- **Hatching sentence in the introduction (mandatory):** if a puzzle contains hidden fields, the introduction explains every time what the hatching means, with this fixed sentence directly after number and level:

  > Hatched fields are hidden: they belong to the matrix and follow the same rules, but their content is not shown. You only need to find the field with the "?".

  Do not alter the sentence and add nothing about the specific puzzle, so that it contains no hint.
- **No hints:** beyond this sentence, do not comment on the hatching and do not say which row or column carries the rule. If the user asks about the content of a hidden field, that counts as a request for a hint: only on explicit request, otherwise only in the explanation.

## Difficulty

Difficulty comes mainly from disguise, not from stacking many rules.

1. One layer, simplest basic rule: constant, progression ±1 in both directions (not on the number of corners of the shape) or step-by-step build-up or break-down within one figure
2. One layer, harder basic rule: Latin, progression ±1 of the number of corners, rotation, mirroring, inversion (color inversion or place complement) or foreground and background
3. Two separate layers with basic rules, both in the same direction
4. Two layers with different directions (by row vs. by column), Distribute Three, progression with free start value, a feature bundle with two non-constant rules or movement of two elements; one of the two layers can also be a spiral with one end (step ±1); from here on the "?" is no longer always bottom right (see "Position of the question mark")
5. Two layers, one of them with a simple set operation (OR, AND), arithmetic with counts, progression ±2, progression with a step that changes per column or row, coupling between features or hidden features (intersections, total corners)
6. Two layers with XOR, difference, arithmetic with grades, progression ±3, nesting outer/inner, hidden features (enclosed areas, free line ends) or spiral with two ends; optionally noise or one hidden field
7. First disguised rule: overlaid layers with coincidence, operation + post-processing, NOR, progression with a step that changes within the row or column, or inverse problem (the "?" on field 1 or 2 of an invertible operation); optionally noise or one hidden field
8. Harder disguised rule: different operations per kind of element, side as sign or XNOR; optionally up to two hidden fields, and noise may be added as well
9. Arithmetic with symbol values, inventory, occlusion or rules over the whole matrix; optionally up to two hidden fields
10. Three layers (8 options), at least one of them disguised; the "?" on a hard field (D or E, see "Position of the question mark"); always one or two hidden fields, noise optionally in addition

- The level is told to the user only as a Roman numeral (I–X) next to the puzzle number, never its description from this list, because that gives away the rule type.
- Advancement and lives are governed by the section "Gauntlet". The level never goes down.
- Never the same rule combination or the same anchor twice in a row.
- **Earlier rules stay allowed:** the list names what is new on a level. At least one layer carries a rule named on the current level; which of those rules is chosen anew in every puzzle, uniformly across the rule types of the level, as far as the other requirements (e.g. after a wrong answer) allow. The other layers may also use rules of earlier levels, and a rule with a larger step includes the smaller ones (e.g. on level V progression ±2 in one layer, Latin or progression ±1 in the other).
- **Rule level of a layer:** the first level of this list on which its rule appears, with the step (e.g. constant and progression ±1: I, progression ±1 of the number of corners and Latin: II, Distribute Three and progression with free start value: IV, spiral with one end: IV, progression ±2: V, XOR: VI). In a feature bundle every non-constant feature counts like a layer of its own.

## Options

Every layer is a feature of the options. The distractors show typical reasoning errors per layer: wrong operation (XOR instead of AND, OR instead of XOR, NAND instead of NOR); difference in the wrong direction (field 2 minus field 1); post-processing or inversion forgotten (OR instead of NOR, XOR instead of XNOR); signs swapped; wrong direction of rotation; wrong variant in Latin or Distribute Three; miscounted; wrong step (±1 instead of ±2, ±2 instead of ±3); progression one grade too far or in the wrong direction; with a changing step, a constant step instead of a growing or shrinking one, or "constant" because of the step 0; arithmetic with a swapped sign on the scale; in inverse problems, the operation computed forward instead of inverted (e.g. field 2 + field 3 instead of field 3 − field 2), if that gives a different value; with overlaid layers, also a layer forgotten or the coincidence not taken into account; with hidden fields, also the solution of an alternative rule that fits only the fully visible row or column and fails on the partly visible one; with hidden features, the visible number (lines or shapes) counted instead of the hidden one; with build-up or break-down and spiral, one stroke too many or too few, the wrong end continued or, with two ends, only one; with movement, speed or direction of the two elements swapped; with foreground and background, the wrong shape in front; with coupling, a shifted coupling (e.g. dots = corners − 1).

- **1 layer:** 4 options = solution + 3 different plausible errors of this layer.
- **2 layers:** 8 options = full 2×4: one layer with (correct, error), the other with (correct, error 1, error 2, error 3). All 8 combinations occur. The layer with the higher rule level (see "Difficulty") gets the 4 variants, so that among the remaining options the harder rule really has to be solved. With equal rule level, which layer gets the 4 variants is chosen anew in every puzzle, with 50% probability each. If a layer has fewer than 4 plausible variants (solution + 3 errors; e.g. stroke width, fill color or the line style on levels III–IV with 3 values each), the other one gets the 4 variants; this takes precedence over the rule level. Do not combine two layers with at most 3 variants each.
- **3 layers:** 8 options = full 2×2×2.
- Do not use more than 3 layers.
- Coupled features (e.g. fill follows from the number of dots) stay consistent and drawable within every option (no duplicates), unless the coupling itself is the rule being tested.
- Choose the position of the solution among the options at random and uniformly in every puzzle.
- Noise features are not part of the option combinations: their random values are picked anew in every option, by the same procedure as in the fields.

## Verification (mandatory before every puzzle)

Every puzzle goes through the verifier [verify.mjs](verify.mjs) (source: `tools/verifier`) before the graphic. For every layer it tries all rules of the toolkit, including non-obvious ones: all 16 Boolean functions with symmetries and complement, all steps and directions up to the diagonals, arithmetic rules on derived counts (total count and per region). It fills hidden fields and the "?" by brute force.

1. Write the puzzle as JSON to the scratchpad:
   - `level` (1–10), `anchor`, `question` (`{ "row", "column" }`, 0-based), `hidden` (list of positions), `answer` (index of the solution among the options)
   - `features`: per feature `name`, `kind`, `role` (`layer`, `constant` or `noise`), `rule` (rule id, omit for `noise`), optional `attribute` and `values` as a 3×3 matrix. `attribute` names the drawn feature where it matters for the checks: `corners` (number of corners of the shape, progression from level II), `size` (no ±3), `lineStyle` (line styles by level), `rotation` (rotation as noise)
   - `kind` is `{ "type": "nominal", "values": [...] }` (values as names), `{ "type": "ordinal", "min", "max" }`, `{ "type": "cyclic", "size" }`, `{ "type": "placeset", "layout" }` (values as lists of occupied places; layouts `corners4`, `edges4`, `grid2x2`, `grid3x3`, `ring8`, `halves6`) or `{ "type": "symbols", "layout" }` for arithmetic with symbol values (values as a list with one digit per place: 0 empty, 1 and 2 the two symbols; rules `symbolSum` and `symbolDifference(order=firstMinusSecond|secondMinusFirst)`, optionally with `post`) or `{ "type": "sides", "capacity" }` for side as sign (one layer per color; the value is the net count: elements on the plus side minus elements on the minus side, at most `capacity` per side; rules `sideSum` and `sideDifference(order=…)`, optionally `post=swap`; the position of the dividing line does not matter to the verifier)
   - `options`: per option the values of **all** features, including the noise features
   - optional `history` with `question`, `rules` and `anchor` of the previous puzzle
   - Rule ids have the form `family(parameters)/direction` with the direction `row`, `column`, `diagonal`, `antiDiagonal` or `matrix`, e.g. `latin/row`, `progression(start=free,step=2)/row`, `setOperation(op=xor,post=mirrorTopBottom)/column`. The full list is in `tools/verifier/README.md`.
2. Run `node .claude/skills/matrix-gauntlet/verify.mjs <puzzle.json> --widget-out <widget.json>`.
   - **Exit 0:** the puzzle is valid. Read the warnings; they concern alternatives no option points to, or distractors without an explainable reasoning error.
   - **Exit 1:** a check fails. The message names the counter-rule and the option it leads to. Change the data and check again; never ignore the message.
   - **Exit 2:** a rule family is not supported (e.g. overlaid layers, coupling, inventory, occlusion, spirals with two ends). The other checks have run; check the reported layer yourself against the list below, with a script of your own.
3. The info messages from `distractors` say which rule a wrong value comes from. They serve as the basis for the bullet on the reasoning error in the explanation.

**Limitation:** the verifier solves every feature on its own. It does not detect an alternative that explains a layer through another feature; check coupled features by hand.

The verifier implements the following points; for rule families with exit 2 they still apply as a checklist:

- Every rule holds in all complete rows or columns (assert).
- Obvious alternative rules do **not** hold: other set operations (with subset cases, watch that difference and XOR do not give the same result), other direction, without post-processing or without inversion, difference in the reverse direction, with swapped sign, sum instead of difference, for Latin and Distribute Three a value that occurs in no other row. If an alternative gives a different solution, change the data.
- **All cases visible:** for rules that combine values per place, every case of the operation table occurs at least once in the complete rows or columns: for symbol values 1 + 1, 1 + 2 and 2 + 2, for side as sign the mutual canceling.
- Compute the solution from the rules. To do so, treat the field with the "?" like a hidden field: try all values from the value range of the place model; exactly one may satisfy all rules. The position of the "?" is admissible for every layer (see "Position of the question mark").
- Exactly one option matches the solution, all options are different.
- **Every rule needed:** for every layer there is an option that misses only this layer.
- **No majority:** for every feature, the value of the solution does not occur more often than the most frequent wrong value.
- **No center:** the solution is not the only one with the smallest sum of feature distances to all other options. The same within every layer: the correct variant is not the only one closest to all other variants of this layer (e.g. not 5 dots with the errors 4, 6 and 7).
- **Unique decomposition:** with overlaid layers, every field and every option can be decomposed into the layers in only one way. Otherwise there are several valid solutions.
- **Step and direction:** with progression, no other step (±1/±2/±3) and no other direction gives the same complete rows or columns. With a changing step, no constant progression gives the same visible fields; on the wrap-around, steps are compared modulo the number of places.
- **Scale limits:** all values in fields and options lie within the scale.
- **Noise without pattern:** the noise feature does not happen to form a rule (constant, Latin, Distribute Three, progression) in any row, column or diagonal. Otherwise pick new random values.
- **Noise gives nothing away:** the solution is never the only option with the smallest or largest value of a noise measure (e.g. number of different angles in the field).
- **Collisions:** if two elements land on the same place, a rule must determine what happens (e.g. union for overlaid layers, occlusion: the upper one stays visible, XOR: cancellation). Without such a rule, collisions are forbidden, because the picture becomes ambiguous otherwise. If occlusion or coincidence is part of the rule, it must visibly occur at least once in the puzzle so that it can be inferred.

- **Solvability despite hiding:** run all checks above with the visible fields only. To do so, try every possible filling of the hidden fields from the value range of the place model and combine it with every combination of rule candidates per layer (toolkit rules, both directions, steps). Every combination consistent with the visible fields must give the same solution. In addition, at least one alternative rule must be consistent with a fully visible row or column and only fail on a partly visible field.
- **No shortcut below the level:** no rule of a lower level, including on derived counts (total count or per region), is enough, together with the other layers, to reach the solution. Example: with OR plus mirroring, the intersection is equally large in every row; then the counting rule c = a + b − k holds as a side effect. If such a shortcut leaves several options, at least one wrong option blocks it (same count, different places). A single layer may be easier to solve, as long as another layer still needs the rule of the level (the verifier reports that as a warning).

Show the graphic only after exit 0 (or exit 2 and a passed manual check). The data in the widget is taken 1:1 from the `--widget-out` file: it contains neither the hidden fields nor the "?" nor the solution, so that none of it ends up in the source.

## Rendering

Draw with the visualizer (`show_widget`) as an HTML widget, after loading the `interactive` module once via `read_me`:

- One SVG with the 3×3 matrix and "?" in the missing field, with `width` and `height` in px rather than percent (for field size and frame, see "Dimensions").
- Fill hidden fields with hatching: an SVG `<pattern>` with 45° lines about 8 px apart, stroke color `var(--border-strong)`, without "?" and without content. Do not write the data of hidden fields into the widget, not even hidden, so that it is not in the source.
- Below, the buttons, about 20 px from the matrix. Every button shows the option at the size of a field, 100×100 px, with the letter below; draw its frame inside, so that the preview stays exactly 100 px and is not scaled. At most 4 buttons per row; with less space they wrap into further rows. A click calls `sendPrompt("Puzzle N: My answer is X")`.
- Data as JS arrays plus a function `drawField(g, cx, cy, ...)` used the same way for matrix fields and options. Places as a coordinate table relative to the anchor or frame.
- Rotation (rule or noise): shapes from `drawShape()` via the `rotation` property, other elements via `transform="rotate(w, cx, cy)"` around their center.
- Draw outlined shapes (circle, teardrop, lens, polygons) with `drawShape()` from [shapes.js](shapes.js), in the options too. Read the file before the first widget and copy it unchanged into the script; it defines shape, line style and stroke width. Call: build one shape object `shape = { type, center: [x, y], radius, lineStyle, strokeWidth, fill, rotation }` with `center` = the center of the shape's bounding box, `type` = number of corners (0 circle, 1 teardrop, 2 lens, 3–8 polygon), `lineStyle` = `solid`, `longDash`, `shortDash`, `dashDot`, `dotted`, `wavy` or `zigzag`, `strokeWidth` = `thin`, `medium` or `thick` (other values throw), `rotation` in degrees. `drawShape(svg, shape)` draws it; `circumcenter(shape)` returns the center of its circumcircle.
- Sector fill: build the pieces as paths from `circumcenter()` and clip them with a copy of the path that `drawShape()` returns (`clipPath`), then draw the outline on top; filled pieces `var(--text-primary)`, empty ones `var(--surface-1)`, all dividing lines and the outline thin in `var(--text-primary)`, so that the pieces can be counted.
- Colors otherwise only via CSS variables: lines and black `var(--text-primary)`, white `var(--surface-1)`, gray `#888780`, guide lines `var(--border-strong)`, so that dark mode works.
- Never show the solution letter anywhere in the widget or give it away in labels.
