# Drawing a puzzle

Place model, style, ordered scales, dimensions and rendering. The rules that a layer can carry are in [rules.md](rules.md); the levels in "Levels" in [SKILL.md](../SKILL.md).

## Place model (framework of every puzzle)

Every puzzle is built the way classic figural matrices are built:

- **Anchor** (optional): an unchanging element in every field, e.g. a vertical or horizontal line, circle, square, 2×2 grid, ray center. It can also be just the frame of the field.
- **Nesting outer/inner** (optional): a large outer figure with a small inner figure or a 2×2 grid of small inner figures inside. Unlike the anchor, the outer figure is a layer of its own with its own rule (e.g. outer figure: each shape once per row; inside: count +1). The outer figure is a closed shape, which stays white, or a spiral, whose hole holds the inner figure; for sizes, see "Dimensions".
- **Places**: a few fixed positions relative to the anchor or frame, e.g. 4 corners, 4 edge midpoints, 6 places left and right of a line (top, middle, bottom), 8 ray directions, segments of a grid, stacks left and right, bands of dots top, middle, bottom, 2×2 or 3×3 grid (4 or 9 places), 4 corners plus center (5 places).
- **Values per place**: empty, dot, line segment, circle, teardrop, lens, triangle, square, pentagon, hexagon, heptagon, octagon; fill black, white or gray (no fill patterns, because they can be confused with the hatching of the hidden field); line style solid, long dash, short dash, dash-dot, dotted, wavy or zigzag. If a rule needs more grades, there are ordered scales (see below).
- **Features of a shape**: type, size, fill, line style, stroke width, rotation; plus count and position per layer. As in RAVEN, a layer can carry several of these features, each with its own rule (feature bundle, e.g. count +1, type each variant once, gray constant). Constant features do not count as a layer; every non-constant feature counts like a layer for the options. In total at most 3 non-constant features or layers.
- **Layers**: every field consists of 1–3 independent layers. Each layer has exactly one rule and its own direction (by row or by column). Layers can be separate or overlaid:
  - **Separate**: the layers lie in different regions or consist of different kinds of element. Split by region (above/below, left/right of the line), kind of element (rays vs. dots), color (black vs. white) or feature (direction vs. opening angle).
  - **Overlaid**: the layers use the same places, and the field is their union. If equal elements coincide, this coincidence is welcome as camouflage, because the layers are then harder to separate.
- **Direction**: by row, a rule runs from left to right (field 1–3 = left, middle, right field of a row); by column, from top to bottom (field 1–3 = top, middle, bottom field of a column). Every rule of the toolkit works in both directions. Below, "row" also stands for "column" when a layer runs by column. The direction is chosen anew in every puzzle, independently of earlier puzzles, by row and by column with 50% probability each (draw: see "Random choices" in [SKILL.md](../SKILL.md)). If the level prescribes the same or different directions (see "Parameters per level" in [SKILL.md](../SKILL.md)), only the first layer's direction is chosen that way.
- **Position of the question mark**: the position is chosen in every puzzle by the procedure in [question.md](question.md).

Style: black, mostly thin lines, white or gray fills, small elements, no decoration apart from deliberately used noise (see "Noise" in [rules.md](rules.md)). Sizes and angles only as clearly distinguishable grades (e.g. narrow/medium/wide).

**Ordered scales** (for progression and arithmetic):
- Size: up to 6 grades in equal steps (see "Dimensions"). Size carries progression, but no arithmetic (see "Arithmetic" in [rules.md](rules.md)).
- Sector fill: every closed shape (circle, teardrop, lens, polygon) can be divided from its center by thin lines into k pieces of equal angle, k = 2–8 and independent of the number of corners (e.g. a pentagon into 6 pieces, a teardrop into 2 halves). Of these, 0–k are black. The ordered scale is the number of filled pieces (0–k; with k = 8 it also carries ±3). Further features, each of which can carry a rule or be noise: the division k, the position of the fill, i.e. the start piece (rotation), and the pattern (contiguous arc or spread out, e.g. alternating; with 2 halves left/right as mirroring). Each of these features with a rule counts as a feature or layer of its own; as noise it is the only noise feature of the puzzle. Never more filled pieces than the division has.
- Gray is not an ordered scale: fill colors only white, gray and black as three unordered values, for constant, Latin, Distribute Three or couplings, never for progression or arithmetic. Finer shades of gray can hardly be told apart reliably on screen. The same applies to line style: its values are unordered.
- Line styles by level: see "Parameters per level" in [SKILL.md](../SKILL.md). The line style is chosen at random and uniformly from the allowed ones (draw: see "Random choices" in [SKILL.md](../SKILL.md)). If the line style carries no rule, it is constant. Whether it or the stroke width carries a rule is drawn like for every other feature: see "Which feature carries a rule" in [rules.md](rules.md).
- Line style and counting: whatever is counted (strokes in build-up and break-down and spiral, corners, intersections, enclosed areas, free line ends) is always solid, except the strokes of a spiral (see "Spiral" in "Dimensions"). Dashed and dotted lines fake gaps and ends; wavy and zigzag fake extra corners and intersections. The line style is then carried only by another element in the field.
- Stroke width: 3 grades (thin, medium, thick), only for constant, Latin, Distribute Three and progression ±1; on a spiral also (see "Spiral" in "Dimensions"). Finer gradations can hardly be told apart reliably on screen.
- Count: 1–9 depending on the number of places.
- Number of corners of the shape: 9 grades, closed shapes only: circle (0), teardrop (1 tip), lens (2 tips), triangle (3) up to octagon (8). Corners are counted, not edges, because curved edges are otherwise ambiguous. Open shapes (stroke, L, angle) do not belong on this scale. Heptagons and octagons only from their minimum radius (see "Dimensions"). Draw teardrop and lens with clearly pointed corners; the teardrop has a visible orientation, so it counts as a rotatable shape for rotation (rule or noise).
- A progression with step ±2 over three fields needs at least 5 grades, with step ±3 at least 7 (e.g. number of corners 0–8, count, position along the places with wrap-around). Size has at most 6 grades and therefore carries no ±3.

## Dimensions

All sizes derive from a few base values. Pixels always mean the drawn shape, the same in the matrix and in the options.

**Base values**
- Field: 100 px, with a 5 px margin on each side; that leaves a usable area of 90 px. Frame 2.5 px.
- Place size P = usable area ÷ the number of places across: one place in the center 90 px; 4 corners, 4 edge midpoints or 2×2 grid 45 px; 3×3 grid and bands of dots 30 px. For other layouts, P is the distance between neighboring places. The inside of a nesting is one place with P = radius of the outer shape.
- Stroke width: thin, medium, thick; the values are set by [shapes.js](../shapes.js).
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

**Spiral** (polygon spiral with k corners, for the rule see "Build-up and break-down" in [rules.md](rules.md))
- Shape: every stroke is d longer than the one before, d = 2 · gap · tan(180° / k) / k. That makes the gap between neighboring turns the same everywhere: 6 px, which leaves 1.5 px of white at thick width, or 8 px where wavy or zigzag appears (see "Waves and the gap"). The gap is chosen once per puzzle and is the same in every field and option, so the spiral keeps its shape even when the line style changes from field to field. The spiral does not have to start at the center: its first stroke is at least 15 px long, which leaves a hole in the middle. The complete spiral, with every stroke any field can show, fits in the 90 px usable area; position and rotation are the same in every field.
- Strokes: at most 2.5 turns, rounded down to whole strokes.

  | Spiral | Maximum strokes | Hole radius (center of the hole to the nearest stroke) at a first stroke of 15 px | Longest first stroke that fits, and the hole radius then | Inner figure |
  |---|---|---|---|---|
  | triangle | 7 | 4 px | 48 px, 14 px (gap 8: 34 px, 10 px) | no |
  | square | 10 | 9 px | 63 px, 33 px (gap 8: 54 px, 29 px) | yes |
  | pentagon | 12 | 11.5 px | 38 px, 27 px (gap 8: 32 px, 24 px) | yes |
  | hexagon | 15 | 14 px | 31 px, 28 px (gap 8: 26 px, 24 px) | yes |

  A longer first stroke makes the hole larger, up to the longest one that still fits the field. The triangle's hole is too small for an inner figure.
- Drawing: `drawSpiral()` in [shapes.js](../shapes.js), which also refuses everything this block forbids; see "Rendering".
- Inner figure: sits on the center of the hole, `spiralHole()`, and stays at least 4 px inside the hole radius, `spiralHoleRadius()`; otherwise the rules of nesting and of the minimum radius apply.
- Line style: solid, long dash, dash-dot, wavy, zigzag and, on the triangle and the square only, dotted. Short dash never: its dashes vanish on short strokes. Dashes are fitted to every stroke on its own, so that each stroke starts and ends with a dash (or a dot) and the corners stay closed. Waves are fitted the same way: every stroke carries a whole number of waves and starts and ends on the line, so the corners stay sharp.
- Waves and the gap: the waves of neighboring turns come within gap − 2 · 2 px of each other (gap minus twice the wave amplitude). At a gap of 6 px that is 2 px, too tight even for thin strokes; so wavy and zigzag need the gap of 8 px, which leaves 4 px, enough for thin (3 px of white) and medium (1.5 px), not for thick. A puzzle in which any field or option is wavy or zigzag uses the gap of 8 px for all of them.
- Stroke width: thin, medium or thick (wavy and zigzag: thin or medium), only where the width carries a rule, as in "Stroke width" above. Without a rule on the line style or the stroke width, the spiral is solid and thin.

- Confusion: line styles other than solid may make shapes harder to recognize; that is intended. But if the solution and a wrong option differ only in the shape, the two must not show circle and polygon with 6 or more corners, or two polygons with 6 or more corners and neighboring corner counts, when the line style is not solid or the radius is below 26 px.

## Rendering

Draw with the visualizer (`show_widget`) as an HTML widget, after loading the `interactive` module once via `read_me`:

- One SVG with the 3×3 matrix and "?" in the missing field, with `width` and `height` in px rather than percent (for field size and frame, see "Dimensions").
- Fill the hidden field with hatching: an SVG `<pattern>` with 45° lines about 8 px apart, stroke color `var(--border-strong)`, without "?" and without content. Do not write the data of the hidden field into the widget, not even hidden, so that it is not in the source.
- Below, the buttons, about 20 px from the matrix. Every button shows the option at the size of a field, 100×100 px, with the letter below; draw its frame inside, so that the preview stays exactly 100 px and is not scaled. At most 4 buttons per row; with less space they wrap into further rows. A click calls `sendPrompt("Puzzle N: My answer is X")`.
- Data as JS arrays plus a function `drawField(g, cx, cy, ...)` used the same way for matrix fields and options. Places as a coordinate table relative to the anchor or frame.
- Rotation (rule or noise): shapes from `drawShape()` via the `rotation` property, other elements via `transform="rotate(w, cx, cy)"` around their center.
- Draw outlined shapes (circle, teardrop, lens, polygons) with `drawShape()` from [shapes.js](../shapes.js), in the options too. Read the file before the first widget and copy it unchanged into the script; it defines shape, line style and stroke width. Call: build one shape object `shape = { type, center: [x, y], radius, lineStyle, strokeWidth, fill, rotation }` with `center` = the center of the shape's bounding box, `type` = number of corners (0 circle, 1 teardrop, 2 lens, 3–8 polygon), `lineStyle` = `solid`, `longDash`, `shortDash`, `dashDot`, `dotted`, `wavy` or `zigzag`, `strokeWidth` = `thin`, `medium` or `thick` (other values throw), `rotation` in degrees. `drawShape(svg, shape)` draws it; `circumcenter(shape)` returns the center of its circumcircle.
- Draw spirals with `drawSpiral()` from the same file: `drawSpiral(svg, { corners, center, from, to, firstStroke, lineStyle, strokeWidth })` draws strokes `from` to `to` (counted from 1 at the inner end) of the complete spiral, whose extent is centered on `center`; the same `corners`, `center` and `firstStroke` in every field and option keep it in place. `spiralHole()` and `spiralHoleRadius()` take the same object.
- Sector fill: build the pieces as paths from `circumcenter()` and clip them with a copy of the path that `drawShape()` returns (`clipPath`), then draw the outline on top; filled pieces `var(--text-primary)`, empty ones `var(--surface-1)`, all dividing lines and the outline thin in `var(--text-primary)`, so that the pieces can be counted.
- Colors otherwise only via CSS variables: lines and black `var(--text-primary)`, white `var(--surface-1)`, gray `#888780`, guide lines `var(--border-strong)`, so that dark mode works.
- Never show the solution letter anywhere in the widget or give it away in labels.
