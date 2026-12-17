# Presenting a puzzle

`render` has drawn everything: the matrix and every option are finished SVGs. Never change, scale or redraw an SVG, and never add or leave out anything. Why fields are built and sized as they are: `tools/gauntlet/docs/drawing.md`.

## Widget

Show the puzzle with the visualizer (`show_widget`) as an HTML widget, after loading the `interactive` module once via `read_me`:

- On top, `matrix.svg` as `render` printed it: 300 × 300 px, with the "?" field and any hatched hidden field.
- Below, about 20 px from the matrix, one button per option in the order printed (A, B, C, …): its `svg`, 100 × 100 px, with the letter below. At most 4 buttons per row; with less space they wrap. Give the button no padding or border that shrinks the SVG; the SVG draws its own frame. A click calls `sendPrompt("Puzzle N: My answer is X")`.
- Copy every SVG text exactly. Its colors are CSS variables with fallbacks, so dark mode works: set no fill, stroke or color on it. Its ids carry a prefix of their own, so the SVGs can sit side by side.
- Never put the solution, the solution block or the answer index into the widget, and never give the solution away in labels.
