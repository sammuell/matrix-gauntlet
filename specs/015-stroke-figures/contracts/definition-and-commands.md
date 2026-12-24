# Contract: definition, pins and commands

## Puzzle definition

- The format number stays 1 (author decision, plan, Complexity Tracking).
- `features[].kind.layout` may be `rays`, `squareBlock` or `diagonalBox`.
- A scene element of type `stroke` carries `ends: [[x1, y1], [x2, y2]]` in field px, `center` (midpoint), `radius` (half length), `fill: "none"`, `lineStyle: "solid"`.
- Values are lists of places, as for every place set.

## Pins (tests and replays)

```text
--layer "setOperation(op=xor)/row@places:rays"
--layer "latin(orientation=rising)/matrix@places:diagonalBox" --layer "constant/row@places:diagonalBox"
```

The exact rule ids are those `gauntlet.mjs explain` prints. Rejected with a message naming the pin: any other rule on a stroke layout; a stroke layer next to a non-stroke layer; two stroke layers on different layouts or in the same direction; `--hidden` on a stroke overlay.

## Layer matrices (new)

```text
node gauntlet.mjs layers
```

Reads the last generated puzzle and prints one small matrix SVG per stroke overlay layer, solution included. For every other puzzle it prints nothing and exits 0. The skill runs it only after the answer.

## Package export (website)

`layerMatricesOf(block: SolutionBlock): readonly string[]`, empty for blocks without stored layer values, so puzzles already in the pool are unaffected.

## Unchanged

Pool record keys, database schema, `generate` output keys.
