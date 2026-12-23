# Contract: Puzzle definition, pins and solution block

## Puzzle definition (`generate` output, `render` input)

```json
{ "format": 1, "scene": { "...": "..." }, "question": { "row": 2, "column": 2 } }
```

A spiral element:

```json
{ "type": "square", "radius": 45, "strokes": 4, "outerStroke": 3, "...": "..." }
```

Shows strokes 3 to 6 of the square spiral of radius 45. Without `outerStroke`, strokes 1 to `strokes`.

- The format number stays 1 although the shape grows (research.md R10). A file without `outerStroke` or `end` reads as before.
- `render` refuses a spiral whose `outerStroke` is below 1 or whose strokes pass the most its shape and radius allow.

## Puzzle file (`verify` input)

A spiral feature has `"attribute": "spiral"` and, for the outer end, `"end": "outer"`. Its values are stroke indices counted from the outer end of the full-size spiral. Format 1, as above.

## Pins (`generate --layer`)

```text
--layer "<rule id>@spiral"          inner end (as before)
--layer "<rule id>@spiral:inner"    inner end
--layer "<rule id>@spiral:outer"    outer end
```

- Two `spiral` pins are accepted only with different ends; else `--layer: carrier spiral is pinned twice; a feature carries one rule`.
- Order of the two pins does not matter; the blueprint puts the inner end first.
- Pins override the level gates, as for every rule.

## Solution block

`layers[].end`: `"inner"` or `"outer"`, present on spiral layers only. `version` stays 1.

Explanation per spiral layer with `end`: label "Inner end" or "Outer end"; sentence "It gains/loses {n} stroke(s) from field to field …" with the direction; values as stroke counts with one end, "The solved matrix shows the ends." with two. A stored block without `end` reads as before.

## Pool record

`format` stays 1. All pool puzzles are erased and exported anew before the site goes live.
