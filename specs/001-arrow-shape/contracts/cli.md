# Contract: `gauntlet.mjs` output changes

Only the parts of the CLI contract (`tools/gauntlet/README.md`) that this feature changes.
Everything else stays as documented there.

## `generate`

- `scene`: an element's `type` may now be `"arrow"` or `"dart"`. Its `rotation` is in degrees,
  0 = tip up, clockwise in steps of 45°.
- In a nesting, the outer figure's `rotation` is always 0.
- `solution`: the difficulty breakdown may contain the part `triangle direction` (0.5).
- `format` stays `1`.

Puzzle definition (the JSON `verify`, `difficulty` and `render` read):

```json
{
  "name": "rotation",
  "kind": { "type": "cyclic", "size": 8 },
  "role": "layer",
  "rule": "progression(step=1)/row",
  "attribute": "rotation",
  "shapes": ["triangle"],
  "values": [[0, 1, 2], [1, 2, 3], [2, 3, 4]]
}
```

`shapes` is optional; only meaningful with `attribute: "rotation"`.

## `render`

- Draws `"arrow"` and `"dart"` elements in every fill, line style and stroke width.
- Exit 1 for an unknown shape name stays (message names it).

## `difficulty <puzzle.json>`

- New part `triangle direction`: 0.5 when a rotation feature lists `triangle`, else 0.

## `verify <puzzle.json>`

- Reads `shapes`; rejects a `shapes` entry that is not a known shape (exit 1, message names the
  path `features[i].shapes`).
- A definition without `shapes` verifies as before.

## `matrix`

- The table gains the row `puzzle | triangle direction | | | 0.5 |`.
