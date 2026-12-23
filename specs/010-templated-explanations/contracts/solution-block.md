# Contract: Solution Block, version 1

Written by `generate` and `export`, read by the templates and the skill. Private until the puzzle's feedback.

```jsonc
{
  "version": 1,
  "arrangement": "nesting",            // single | separate | bundle | nesting | overlay
  "regions": null,                     // topToBottom | leftToRight, for separate
  "division": null,                    // division of side as sign
  "layers": [
    {
      "feature": "corners",            // feature name, "count2" for a second count
      "carrier": "corners",
      "rule": "progression(start=free,step=1)/row",
      "type": "freeStart",             // rule type
      "direction": "row",
      "figure": {
        "region": "outer",             // whole | outer | inner | start | middle | end
        "shape": null,                 // shape id when the same in every field and option
        "size": null,                  // size grade when the same in every field and option
        "dots": false
      },
      "layout": null,                  // layout of places
      "sectors": null,                 // { "pieces": 6, "direction": "clockwise" }
      "solutionLine": ["3", "4", "5"]  // identifiers, numbers or value codes, field 1 to 3
    }
  ],
  "noise": null,                       // noise kind
  "hidden": {
    "position": { "row": 0, "column": 1 },
    "content": { "corners": "4" },
    "visibleLines": { "corners": [ { "scope": "row", "number": 2 } ] }
  },
  "options": [ { "letter": "A", "correct": ["corners"], "missed": [] } ],
  "difficulty": { "parts": [], "total": 6.5, "unsupported": [] }
}
```

Rules:

- No value is an English word or phrase meant for reading. Identifiers are fine; templates translate them.
- The names of `difficulty.parts` are identifiers too: `layer:<feature>`, `fieldClass`, `hiddenField`, `noise`,
  `fillOrder`, `sectorDivision`, `sectorDirection`, `triangleDirection`, `lineStyle`.
- A template needs nothing but this block.
- `version` changes only when facts change, never for wording.
- `maintain import` refuses a record whose block has another version.
