# Gauntlet tools for matrix-gauntlet

Generates the puzzles of the skill and checks them. `generate` draws a puzzle (blueprint, field values, options),
runs every check on it in-process, draws again from the cheapest stage until it passes, and prints the scene the skill
renders, the solution block it explains from, and the difficulty. `verify` runs the same checks on a puzzle written by
hand. The skill runs the compiled `.claude/skills/matrix-gauntlet/gauntlet.mjs`.

Design notes, the reasons behind the rules and checks: [docs/rules.md](docs/rules.md), [docs/drawing.md](docs/drawing.md),
[docs/question.md](docs/question.md), [docs/options.md](docs/options.md), [docs/verification.md](docs/verification.md).
They name no level; what a level draws is in `src/generator/levels.ts` and the rule specs, and a test keeps it so.

## Generate

```
node gauntlet.mjs generate --level N [--after wrong]
```

- Exit 0: JSON with `format`, `seed`, `level`, `novelty`, `question`, `answer`, `scene`, `solution`, `warnings`, `notes`.
  - `format`: 1, the version of this puzzle definition; `render` refuses a definition without it or of a format
    it does not know.
  - `scene`: per field (`null` on the "?" and the hidden field) and per option the elements with `region`, `place`,
    `center` and `radius` in px of a 100 × 100 field, size grade, `type` (`circle`, `teardrop`, `lens`, `arrow`, `dart`,
    `triangle` to `octagon`; `dot` for a count drawn as dots), `fill`, `lineStyle`, `strokeWidth`, `rotation` (degrees,
    clockwise in steps of 45°; 0 is tip up on a directional shape, and the outer figure of a nesting never turns), and `sectors`, `sectorStart`, `sectorPieces` (the division k), `sectorDirection` or `strokes` (counted from the outer end)
    where they apply; and `separations`, what the rules need drawn besides the elements: the dividing line of side
    as sign, or the places of a set operation that fills empty places as guide lines or faint dots. No anchor.
  - The scene is the one the `legibility` check passed: every element reaches the minimum radius of its shape
    (`src/legibility.ts`, reasons in [docs/drawing.md](docs/drawing.md)).
  - `solution`: per layer rule id, rule type, direction, carrier, description and the values of the line with the "?";
    the noise feature; the hidden field with its content and the visible lines that still show each rule; per option
    the layers it gets correct and, for every layer it misses, its value there; the difficulty.
  - `warnings` never block a puzzle; `notes` say when `--after wrong` had to drop its exclusion.
- Exit 1: no puzzle; prints what ended the run (attempts, work budget or the 10 s cutoff) with the work used, the seed, the most frequent failure and the blueprint. The generator runs the checks of the matrix before it draws options and stops each draft at the first check that blocks it (`GENERATOR_ORDER`), so the failure counts hold only that check per draft; `verify` still runs every check.
- The output is also written to `os.tmpdir()/matrix-gauntlet/puzzle.json`, which `render` reads by default.
- The previous puzzle is kept in `os.tmpdir()/matrix-gauntlet/last.json`. The next puzzle avoids its "?" field and its
  rule combination; with `--after wrong` also the rule type it introduced. A missing or unreadable file
  means no history.
- For tests and replays only: `--seed N`, `--state <file>`, and pins: `--layer "<rule id>@<carrier>"` (repeatable,
  `@places:grid2x2` or `@type:empty` for layout and empty value), `--question row,column`,
  `--hidden row,column|none`, `--fill-order dice|topLeftByRow|…|rays0Clockwise|…` (count placement, or the fill order of counted rays, which
  `@count:rays` pins), `--line-style <style>`
  (constant style), `--regions topToBottom|leftToRight`, `--separation guideLines|faintDots`,
  `--division horizontal|vertical|diagonal|antiDiagonal` (a diagonal only for a single side as sign layer),
  `--sector-pieces 2…8` (division of every sectors layer; below level IV only 2, 4, 8 or the corners of a triangle),
  `--sector-direction clockwise|counterclockwise` (fill of every sectors layer). Without `--level` the level is the highest rule level of the pins.
- `--seed N` still reads the saved history, so the same seed can give another puzzle after another run (GF9). A replay
  passes a fresh `--state <file>`, one that does not exist yet, so it starts without history:
  `node gauntlet.mjs generate --level 4 --seed 4 --state <new file>`.

```
node gauntlet.mjs try "<rule id>@<feature>"
```

Checks an idea of the player against the previous puzzle: whether the rule holds on the visible lines (and the first
line that breaks it), the value it gives for the "?", the options left with the other layers correct, and whether it
is a known counter-rule. A rule outside the toolkit is reported as not verifiable.

## Verify

```
node gauntlet.mjs verify <puzzle.json> [--margin n] [--json] [--widget-out <file>]
```

- Exit code 0: passed. 1: a check failed. 2: a rule is not supported; check that layer by hand.
- `--margin n`: how much longer than the intended rule an alternative may be and still count (default 1).
- `--widget-out`: the data for the widget, without the hidden field, the "?", the rules and the solution. Written only
  when no check fails.

## Render

```
node gauntlet.mjs render [<puzzle.json>]
```

- Draws a puzzle definition: without a file the one `generate` printed last (`os.tmpdir()/matrix-gauntlet/puzzle.json`).
  Only `scene` and `question` are read, so the picture never depends on the answer or the solution.
- Exit 0: JSON `{"matrix": {"file", "svg"}, "options": [{"letter", "file", "svg"}, …]}`. The matrix is 300 × 300 px,
  every option 100 × 100 px, drawn like a field; the SVGs are static, colors are CSS variables with a light fallback,
  ids carry a prefix per SVG (`m-`, `a-`, `b-`, …). The files in `os.tmpdir()/matrix-gauntlet/svg/` are for preview.
- Exit 1: no readable file, no or an unknown `format`, or an element that cannot be drawn; the message names it.
- Code: `src/render/` (`renderPuzzle.ts` and the modules it draws with), `src/renderCommand.ts`.

## Commands

All commands: `node gauntlet.mjs <command>`.

| Command | What it does |
|---|---|
| `generate --level N [--after wrong]` | a complete, checked puzzle (see above) |
| `render [<puzzle.json>]` | the matrix and the options as SVG (see above) |
| `layers` | the layers of a stroke overlay as small matrices, one SVG each, for after the answer |
| `try <rule id>@<feature>` | checks an idea against the previous puzzle |
| `verify <puzzle.json>` | checks a puzzle (see above) |
| `level <N>` | layers, field classes, line styles, hidden field and noise of level N, and the rule types it names as new |
| `diff <A> <B>` | what changes from level A to level B |
| `explain <rule id> [--carrier x]` | every contribution to the level, type and difficulty of a rule, and the winner; carriers: `corners`, `rotation`, `movement`, `spiral`, `sectorStart`, `rayStart`, `empty` |
| `matrix` | the table of weights below |
| `difficulty <puzzle.json>` | the parts and the sum of a puzzle's difficulty |
| `export --levels <N>\|<from>-<to> --count N [--first-seed S] [--out file]` | a stock of verified puzzles for the website, one pool record per JSON line, in the gitignored `pool/` folder by default; each record carries the generator version, a hash of `gauntlet.mjs`; exit 2 when a level stopped short after 50 failed seeds |

## Level, rule type and difficulty

Every rule family, axis value (step, start, operation, post-processing), carrier and scope is one contribution with a
level, a group and a difficulty (`src/rules/axes.ts`). For a rule:

- **rule level** = the largest level over its contributions; no combination overrides
- **rule type** = the group of the contribution that wins the level; a tie goes to the first in the order
  family, axes, carrier, scope; with nothing above level I, the family's base group
- **difficulty** = the sum of the difficulties; hand-tuned guesses, not derived from the levels, separate from the
  description length. The `shortcut` check calls a rule easier when its difficulty is lower.

A puzzle's difficulty adds the layers (rule difficulty) to the puzzle parts: field class of the "?", hidden field,
noise, a turning triangle. Levels are only an indication of approximate difficulty. Output of `node gauntlet.mjs matrix` (a test keeps
this table in step with the code; change a weight, run `node scripts/printMatrix.ts` and paste it):

| source | value | level | group | difficulty | toolkit |
| --- | --- | --- | --- | --- | --- |
| family | family = constant | I | constant | 1 | yes |
| family | family = latin | II | latin | 2 | yes |
| family | family = distributeThree | IV | distributeThree | 4 | yes |
| family | family = allDifferent | IX | wholeMatrix | 9 | yes |
| family | family = progression | I | progression | 1 | yes |
| family | family = variableStep | VII | variableStep | 7 | yes |
| family | family = stepByLine | V | stepByLine | 5 | yes |
| family | family = sequence | IX | sequence | 9 | yes |
| family | family = linear | V | arithmetic | 5 | yes |
| family | family = absoluteDifference | V | arithmetic | 5 | yes |
| family | family = constantSum | V | arithmetic | 5 | yes |
| family | family = symmetryStep | II | symmetry | 2 | yes |
| family | family = inversion | II | inversion | 2 | yes |
| family | family = symbolSum | IX | symbolArithmetic | 8 | yes |
| family | family = symbolDifference | IX | symbolArithmetic | 9 | yes |
| family | family = sideSum | VIII | sideAsSign | 7 | yes |
| family | family = sideDifference | VIII | sideAsSign | 8 | yes |
| axis | start = both | I | progression | 0 | yes |
| axis | start = free | IV | freeStart | 3 | yes |
| axis | step = 1 | I | progression | 0 | yes |
| axis | step = 2 | V | stepTwo | 3 | yes |
| axis | step = 3 | VI | stepThree | 5 | yes |
| axis | op = empty | X | exoticSet | 13 | no |
| axis | op = nor | VII | nor | 7 | yes |
| axis | op = secondErasedByFirst | VI | xorErasure | 6 | yes |
| axis | op = notFirst | X | notOperand | 10 | yes |
| axis | op = firstErasedBySecond | VI | xorErasure | 6 | yes |
| axis | op = notSecond | X | notOperand | 10 | yes |
| axis | op = xor | VI | xorErasure | 6 | yes |
| axis | op = nand | X | exoticSet | 13 | no |
| axis | op = and | V | simpleSet | 4 | yes |
| axis | op = xnor | VIII | xnor | 8 | yes |
| axis | op = second | X | exoticSet | 13 | no |
| axis | op = firstImpliesSecond | X | exoticSet | 13 | no |
| axis | op = first | X | exoticSet | 13 | no |
| axis | op = secondImpliesFirst | X | exoticSet | 13 | no |
| axis | op = or | V | simpleSet | 4 | yes |
| axis | op = full | X | exoticSet | 13 | no |
| axis | post = any | VII | postProcessing | 3 | yes |
| axis | start = free (progression on spiral) | IV | freeStart | 1 | yes |
| axis | step = 2 (progression on spiral) | V | stepTwo | 1 | yes |
| carrier | carrier = corners (progression) | II | corners | 1 | yes |
| carrier | carrier = rotation (progression) | II | rotation | 1 | yes |
| carrier | carrier = movement (progression) | IV | movement | 3 | yes |
| carrier | carrier = spiral (progression) | II | spiral | 1 | yes |
| carrier | carrier = sectorStart (progression) | II | rotation | 1 | yes |
| carrier | carrier = rayStart (progression) | II | rotation | 1 | yes |
| carrier | carrier = empty (latin) | V | emptyValue | 3 | yes |
| carrier | carrier = empty (distributeThree) | V | emptyValue | 3 | yes |
| scope | scope = row | I | row | 0 | yes |
| scope | scope = column | I | column | 0 | yes |
| scope | scope = diagonal | IX | wholeMatrix | 6 | yes |
| scope | scope = antiDiagonal | IX | wholeMatrix | 6 | yes |
| scope | scope = matrix | I | matrix | 0 | yes |
| puzzle | field class A |  |  | 0 |  |
| puzzle | field class B |  |  | 1 |  |
| puzzle | field class C |  |  | 2 |  |
| puzzle | field class D |  |  | 3 |  |
| puzzle | field class E |  |  | 4 |  |
| puzzle | hidden field |  |  | 3 |  |
| puzzle | hidden field with an operation |  |  | 6 |  |
| puzzle | noise feature |  |  | 1 |  |
| puzzle | triangle direction |  |  | 0.5 |  |

## Development

- `pnpm build`: strict type check, tests, compile to `gauntlet.mjs`, smoke run of the compiled file on every
  fixture (`test/fixtures/valid` exits 0, `invalid` 1, `unsupported` 2) and `generate` plus `render` on every level
- `pnpm preview`: writes `preview-renderer.html` with the golden puzzles and the visual-check cases, and
  `preview-spirals.html` with every spiral case; open them in a browser to check by eye, in light and dark mode
- `scripts/writeGolden.ts`: rewrites the golden files after a wanted change of a rule set or a drawing
- `pnpm test`: `node --test` runs the TypeScript directly (Node 24 strips the types itself)
- `pnpm gate`: the generator gate (`test/gate.ts`), seeds per level that must give a verified puzzle within the time
  limit; it takes about 2 minutes, so `pnpm test` and `pnpm build` leave it out
- `node scripts/fingerprint.ts`: one hash per level and seed (I–X, seeds 0–9) of what `generate` returns, for
  refactorings that must not change any draw: save the output before, diff it after. About 2 minutes; a 60 s limit
  per run keeps the clock out, but a stalled machine can still change a hash, so rerun before hunting a bug
- Test-driven: every check, rule family and the solver have their own tests. A puzzle that fools the
  verifier becomes a fixture first.
- Calibration corpus: `test/fixtures/valid` holds a valid puzzle for every level. If a change of
  `src/rules/descriptionLength.ts` makes one of them fail, the description-length table is wrong, not the puzzle.

## Puzzle format

| Field | Meaning |
|---|---|
| `format` | `1`, as `generate` writes it; `verify` exits 1 without it or with another number |
| `level` | 1–10 |
| `features[]` | `name`, `kind`, `role` (`layer`, `constant`, `noise`), `rule` (not for noise), optional `attribute` and `end`, `values` as a 3×3 matrix |
| `hidden` | positions `{ "row", "column" }`, 0-based |
| `question` | position of the "?" |
| `options[]` | values of **all** features per option, noise included |
| `answer` | index of the correct option |
| `history` | optional: `question`, `rules` of the previous puzzle |
| `lineStyle` | optional: the constant line style of the figures; solid when absent |

Attributes name the drawn property where a check or a rule level depends on it: `corners` (number of corners of a
shape: no arithmetic), `size` (4 grades, only ±1, no arithmetic), `rotation` (angle of a shape: as a layer a progression is a
rotation; as noise it is checked against turning rules; an optional `shapes` lists the shapes it turns, as the scene
draws them, and a `triangle` among them adds the part `triangle direction`; an unknown name is a read error), `spiral` (strokes of a spiral, see below; at most ±2),
`movement` (position of one of two moving elements), `sectorStart` (first filled piece of a sector fill: as a layer a
progression is a rotation), `rayStart` (start ray of counted rays, likewise). `gauntlet.mjs explain <rule id> --carrier <attribute>` shows what
each adds to level and difficulty. Without an attribute a feature is only its kind.

A spiral layer changes its inner end, or its outer end with `"end": "outer"`, the only value of `end`. Its values are
stroke indices counted from the outer end of the full-size spiral, so a higher index lies further in. A spiral with two
ends is two such layers, one with `end` and one without; every field and option shows the strokes from the outer index
to the inner one, at least 2.

An optional `variants` on a layer gives its number of plausible values, solution included, when it is below 4. The
check that the harder layer gets the 4 option values then skips that layer.

Kinds: `nominal { values }` (values as names; a value `empty` marks an empty field as one of the values), `ordinal { min, max }`, `cyclic { size }`,
`placeset { layout }` (values as lists of occupied places), `symbols { layout }` (arithmetic with symbol
values: one digit per place, 0 empty, 1 and 2 the two symbols), `sides { capacity }` (side as sign, one
feature per color: the net count, elements on the plus side minus those on the minus side; the
orientation of the dividing line does not matter to the verifier). Layouts: `corners4`, `edges4`, `grid2x2`,
`grid3x3`, `ring8`, `halves6` (places 0–2 top, 3–5 bottom); for side as sign `halves8`, `leftRight8`, `diagonal8`,
`antiDiagonal8` (places 0–3 on one side of the line, 4–7 on the other).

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
| `setOperation` | `op` one of the 16 boolean functions (`or`, `and`, `xor`, `firstErasedBySecond`, `nor`, `xnor`, …); optional `post` a symmetry or `complement` | placeset |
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

For symbol values, `everyCase` also asks that the full lines show 1 + 1, 1 + 2 and 2 + 2, and that no
table per place (all 3^9 functions from two symbols to one) fitting the full lines of the intended
arrangement gives the "?" another value. `tableCounterRule` tries every table in the other arrangements,
rows and columns and after every symmetry: none that fits the full lines may give the "?" another value an
option shows. Lines with the hidden field other than the line of the "?" are left out, which can only make
the checks stricter.

## Limits

- Every feature is solved on its own. An alternative that explains one layer through another feature
  (coupling) is not found.
- Overlaid layers, coupling, inventories and covering are reported as unsupported (exit 2).
- `shortcut` reports a layer that a lower-level rule solves as an error only when no layer carrying the
  puzzle's level is left; otherwise it warns, because one easier layer next to a harder one is allowed.
