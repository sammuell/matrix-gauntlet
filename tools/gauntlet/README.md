# Gauntlet tools for matrix-gauntlet

Checks a puzzle before it is drawn: exactly one solution, no equally simple alternative rule, no
shortcut below its level, and the design rules of the skill (options, distractors, the hidden field,
noise, level). The skill runs the compiled `.claude/skills/matrix-gauntlet/gauntlet.mjs` (subcommand `verify`).

```
node gauntlet.mjs verify <puzzle.json> [--margin n] [--json] [--widget-out <file>]
```

- Exit code 0: passed. 1: a check failed. 2: a rule is not supported; check that layer by hand.
- `--margin n`: how much longer than the intended rule an alternative may be and still count (default 1).
- `--widget-out`: the data for the widget, without the hidden field, the "?", the rules and the solution. Written only
  when no check fails.

## Development

- `pnpm build`: strict type check, tests, compile to `gauntlet.mjs`, smoke run of the compiled file on every
  fixture (`test/fixtures/valid` exits 0, `invalid` 1, `unsupported` 2)
- `pnpm test`: `node --test` runs the TypeScript directly (Node 24 strips the types itself)
- Test-driven: every check, rule family and the solver have their own tests. A puzzle that fools the
  verifier becomes a fixture first.
- Calibration corpus: `test/fixtures/valid` holds a valid puzzle for every level. If a change of
  `src/rules/descriptionLength.ts` makes one of them fail, the description-length table is wrong, not the puzzle.

## Puzzle format

| Field | Meaning |
|---|---|
| `level` | 1–10 |
| `anchor` | anchor or layout, compared with `history` |
| `features[]` | `name`, `kind`, `role` (`layer`, `constant`, `noise`), `rule` (not for noise), optional `attribute`, `values` as a 3×3 matrix |
| `hidden` | positions `{ "row", "column" }`, 0-based |
| `question` | position of the "?" |
| `options[]` | values of **all** features per option, noise included |
| `answer` | index of the correct option |
| `history` | optional: `question`, `rules`, `anchor` of the previous puzzle |

Attributes name the drawn property where a check depends on it: `corners` (number of corners of a shape:
progressions are at least level II, no arithmetic), `size` (no ±3, no arithmetic), `lineStyle` (line styles per level),
`rotation` (angle of a shape: as a layer a progression is a rotation, level II; as noise it is checked against turning
rules), `spiral` (strokes of a spiral with one end: step ±1 level II, free start level IV, ±2 level V, at most ±2),
`movement` (position of one of two moving elements: level IV). Without an attribute a feature is only its kind.

An optional `variants` on a layer gives its number of plausible values, solution included, when it is below 4. The
check that the harder layer gets the 4 option values then skips that layer.

Kinds: `nominal { values }` (values as names; a value `empty` marks an empty field as one of the values, which makes Latin and Distribute Three level V when the matrix shows it), `ordinal { min, max }`, `cyclic { size }`,
`placeset { layout }` (values as lists of occupied places), `symbols { layout }` (arithmetic with symbol
values: one digit per place, 0 empty, 1 and 2 the two symbols), `sides { capacity }` (side as sign, one
feature per color: the net count, elements on the plus side minus those on the minus side; the
orientation of the dividing line does not matter to the verifier). Layouts: `corners4`, `edges4`, `grid2x2`,
`grid3x3`, `ring8`, `halves6` (places 0–2 top, 3–5 bottom).

## Rules

A rule id is `family(key=value,…)/scope` with scope `row`, `column`, `diagonal`, `antiDiagonal` or `matrix`.

| Family | Parameters | Kinds |
|---|---|---|
| `constant` | – | all |
| `latin` | `orientation` rising (equal values on `/` stripes), falling (on `\` stripes) (`/matrix`); every row and every column holds the three values once | all |
| `distributeThree` | –; every line of the scope holds the same three values once | all |
| `allDifferent` | – (`/matrix`) | all |
| `progression` | `start=free`, `step` ±1…±3; or `across`, `down` (`/matrix`) | ordinal, cyclic |
| `variableStep` | `first`, `change` | ordinal, cyclic |
| `stepByLine` | `first`, `change` | ordinal, cyclic |
| `sequence` | `order` reading, snake; `step` (`/matrix`) | ordinal, cyclic |
| `linear` | c = a·first + b·second + offset; `a`, `b` ∈ {−1, 0, 1}, `offset` ±3 | ordinal |
| `absoluteDifference` | `offset` | ordinal |
| `constantSum` | `sum` | ordinal |
| `setOperation` | `op` one of the 16 boolean functions (`or`, `and`, `xor`, `firstMinusSecond`, `nor`, `xnor`, …); optional `post` a symmetry or `complement` | placeset |
| `symmetryStep` | `by` a symmetry of the layout | placeset |
| `inversion` | – | placeset |
| `symbolSum` | per place (field 1 + field 2) rest 3; optional `post` a symmetry or `swap` | symbols |
| `symbolDifference` | `order` firstMinusSecond, secondMinusFirst; optional `post` | symbols |
| `sideSum` | net field 3 = net field 1 + net field 2; optional `post=swap` | sides |
| `sideDifference` | `order` firstMinusSecond, secondMinusFirst; optional `post=swap` | sides |

Alternatives are also searched on derived views: the count of a place set (`X.count`), the count per
region (`X.top`, `X.left`, …) and the number of elements over all place-set layers (`elements`).
Side as sign adds the elements per side and in all without the sign (`X.plus`, `X.minus`, `X.count`)
and, for two or more colors, the same over all colors plus the net count with the colors not kept
apart (`sides.plus`, `sides.minus`, `sides.count`, `sides.net`); `everyCase` asks the full lines to show
elements canceling.

Symbol values add the places of each symbol and of both as place sets (`X.ones`, `X.twos`,
`X.occupied`), the number of symbols (`X.count`) and the sum of their values (`X.sum`).

For symbol values, `everyCase` also asks that the full lines show 1 + 1, 1 + 2 and 2 + 2, and tries every
table per place (all 3^9 functions from two symbols to one), in rows and columns and after every symmetry:
none that fits the full lines may give the "?" another value an option shows. Lines with the hidden field
other than the line of the "?" are left out, which can only make the check stricter.

## Limits

- Every feature is solved on its own. An alternative that explains one layer through another feature
  (coupling) is not found.
- Overlaid layers, coupling, inventories, covering and spirals with two ends are reported as unsupported
  (exit 2).
- `shortcut` reports a layer that a lower-level rule solves as an error only when no layer carrying the
  puzzle's level is left; otherwise it warns, because one easier layer next to a harder one is allowed.
