# Rendering a puzzle

The generator has decided everything visual: `generate` prints the scene, and the widget draws it as it stands. Never change a value, add an element or leave one out. Why fields are built and sized as they are: `tools/gauntlet/docs/drawing.md`.

## The scene

- `scene.fields`: 3 rows of 3 fields. A field is a list of elements, or `null` for the "?" field and for the hidden field.
- `scene.options`: one list of elements per option, in the order A, B, C, …
- Every element: `center` [x, y] and `radius` in px of its 100 × 100 field, `type`, `fill`, `lineStyle`, `strokeWidth`, `rotation` in degrees. Optional: `sectors` and `sectorStart` (sector fill), `strokes` (spiral). `region`, `place` and `size` say where the element came from; the widget does not need them.
- `type` → number of corners for `drawShape`: circle 0, teardrop 1, lens 2, triangle 3, square 4, pentagon 5, hexagon 6, heptagon 7, octagon 8.
- `anchor`: the unchanging element of every field: `frame` (only the field frame), `verticalLine`, `horizontalLine`, `circle` (radius 45 px), `square` (90 px), `grid2x2`, `grid3x3` (thin guide lines between the places), `rayCenter` (8 thin rays from the middle). Draw it in `var(--border-strong)`, under the elements.

## Widget

Draw with the visualizer (`show_widget`) as an HTML widget, after loading the `interactive` module once via `read_me`:

- One SVG with the 3×3 matrix and "?" in the missing field, with `width` and `height` in px rather than percent. Field 100 px, frame 2.5 px; the matrix is 300 px wide. Never scale matrix or options, so that all sizes stay as the scene gives them.
- Fill the hidden field with hatching: an SVG `<pattern>` with 45° lines about 8 px apart, stroke color `var(--border-strong)`, without "?" and without content.
- Below, the buttons, about 20 px from the matrix. Every button shows the option at the size of a field, 100×100 px, with the letter below; draw its frame inside, so that the preview stays exactly 100 px. At most 4 buttons per row; with less space they wrap. A click calls `sendPrompt("Puzzle N: My answer is X")`.
- Data: copy `scene.fields` and `scene.options` into the script as they are, plus one function `drawField(g, x, y, elements)` used the same way for matrix fields and options; it offsets every `center` by the field's corner.
- Never put the solution, the solution block or the answer index into the widget, and never give the solution away in labels.

## Shapes

- Read [shapes.js](../shapes.js) before the first widget and copy it unchanged into the script.
- Outlined shapes, in the options too: `drawShape(svg, { type, center, radius, lineStyle, strokeWidth, fill, rotation })` with `type` as the number of corners. `fill`: black `var(--text-primary)`, white `var(--surface-1)`, gray `#888780`.
- Spiral (an element with `strokes`): `drawSpiral(svg, { corners, center, from: 1, to: strokes, firstStroke: 15, lineStyle, strokeWidth })`, with `corners` from `type`.
- Sector fill (an element with `sectors`): divide the shape into 8 pieces of equal angle from `circumcenter(shape)`; fill `sectors` pieces, starting at piece `sectorStart` (counted clockwise from the top), with `var(--text-primary)` and the rest with `var(--surface-1)`. Clip the pieces with a copy of the path `drawShape()` returns (`clipPath`), then draw the outline on top; all dividing lines thin in `var(--text-primary)`.
- Colors otherwise only via CSS variables: lines `var(--text-primary)`, guide lines `var(--border-strong)`, so that dark mode works.
