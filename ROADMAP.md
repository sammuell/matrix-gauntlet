# Roadmap

## Families the generator does not draw yet

The generator only draws families that `tools/gauntlet` implements (rule specs in `src/rules/` and a solver). Each item below is one follow-up: solver support and tests, then a rule spec with its axes, and the family joins the draw.

| Family | Level | Needs |
|---|---|---|
| Foreground and background | II | a feature for which shape is in front; rule on swapping it |
| Movement of two elements | IV | two moving elements per layer, each with its own path |
| Spiral with two ends, same direction | IV | inner end and outer end as two features of one spiral; step ±1 |
| Spiral with two ends, step ±2 or different directions | V | the same, with one end by row and the other by column |
| Coupling between features | V | one feature determines another; candidate search over feature pairs |
| Hidden features: intersections, total corners | V | counted attributes derived from the drawn shapes |
| Hidden features: enclosed areas, free line ends | VI | the same |
| Overlay with coincidence | VII | overlaid layers on the same places; equal elements merge into one |
| Different operations per kind of element | VIII | one operation per element kind within one layer |
| Occlusion | IX | an element disappears when it lands on another one |

Nesting and the feature bundle are structures: they need the model and the drawing, not a solver, and are not listed here.

## Renderer

The generator outputs a resolved scene: every element of every field and option with place, shape type, size grade, fill, line style, stroke width and rotation. Today the LLM turns that scene into widget code with `shapes.js`. A renderer in `tools/gauntlet` would build the SVG and the click widget from the scene directly (place coordinates, sizes, hatching of the hidden field, option row), with visual tests, so the LLM only shows the result.
