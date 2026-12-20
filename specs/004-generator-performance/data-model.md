# Data Model: Generator Performance

Everything lives in memory during one run of `generate` or one `verify`. Nothing is stored. The puzzle
definition `format` does not change.

## Draft memo (`DraftMemo`; exists, gains entries)

The memo of one draft of the matrix: `Draft.memo` in `src/checks/context.ts`. `withOptions` and `withScene`
share it, and `createContext` makes a new one.

| Key | Value | Written by |
|---|---|---|
| `check:<name>` | findings of a check with `dependsOn: 'matrix'` | `runChecksIn`, `firstBlockingFindings`, and the matrix checks run before options (R2, R10) |
| `everyCase:questionValues:<feature>:<arrangement>` | values of the "?" per arrangement, or null | `everyCase`, `tableCounterRule` (R3) |
| `explanations:<layer>:<budget>` | exists already | `distractors` |

Rules:
- A key holds findings only for a check that depends only on the matrix. Checks that read the options never
  cache whole findings (FR-002).
- A `SearchTooLargeError` caught by `runChecksIn` becomes a finding and is cached like the others.
- `WorkBudgetExceeded` and `CutoffReached` are never cached: they end the run.

## Place-wise form (`PlaceWise`; new, optional on `LineRule`)

Carried on `LineRule` as `placeWise` (null without the form), and passed to the builders inside the `LineForm`
object (contracts/interfaces.md). A line rule whose fields are values over places, with each place of field 3 depending on one place of fields 1
and 2.

| Field | Type | Meaning |
|---|---|---|
| `base` | number | digits per place: 2 for a set of places, 3 for symbol values |
| `places` | number | places per field, from the layout |
| `groups` | readonly `[number, number, number]`[] | for each group, the place it reads in fields 1, 2 and 3 |
| `holdsAt` | `(first, second, third) => boolean` | the rule on one group's three digits |

Rules:
- Each field's places occur in exactly one group (each column of `groups` is a permutation of `0 … places − 1`).
  A test checks this for every rule that has the form.
- `holds(a, b, c)` must equal "`holdsAt` is true for every group" for all values. An exhaustive test on the small
  layouts checks it.
- Set operations: group `(s, s, target(s))`. `holdsAt` is the operation's table, followed by complement when the
  post-processing is complement. `target` is the symmetry's permutation, or the identity.
- Symbol operations: the same with `combine` modulo 3, followed by `swap` when it is the post-processing.
- Transform steps (inversion, symmetry step): group `(s, target(s), target(target(s)))`, and `holdsAt` is
  "field 2 is the transform of field 1, and field 3 is the transform of field 2", digit-wise.
- The domain of a set kind is every mask (`2^places`), and of a symbol kind every number in base 3
  (`3^places`), so every product of group digits lies in the domain. No filter is needed; a test pins this.

## Work meter (`WorkMeter`; changed)

| Field | Type | Meaning |
|---|---|---|
| `used` | number | weighted work so far (exists) |
| `assignments` | `Readonly<Record<WorkKind, number>>` | unweighted assignments per kind (new, for calibration) |
| `charge(kind, assignments)` | method | adds `assignments × WEIGHT[kind]`, then checks the budget and the cutoff, as today |

`WorkKind` = `'line' | 'matrix'`. Place-wise searches charge `line` work, one unit per case they try in a group.

Constants in `workMeter.ts`:
- `WORK_WEIGHTS: Readonly<Record<WorkKind, number>>` replaces `LINE_ASSIGNMENT_WORK` and `MATRIX_ASSIGNMENT_WORK`.
- `WORK_BUDGET` is recalibrated (R9).
- `MAX_SEARCH_SHARE` (new, ⅛) gives the largest worst case of one search, as a share of `WORK_BUDGET`. It replaces
  `MAX_ASSIGNMENTS` in `solve.ts`.

## Search limit (`SearchLimit`; changed)

Before a search starts, its worst case (cases × the weight of its kind) is compared with
`MAX_SEARCH_SHARE × WORK_BUDGET`. Over the limit, it throws `SearchTooLargeError`, as today. In an option draw
that counts as the `search` stage. In a check it is that check's error finding. The limit is the same for
`verify`, which has no work budget, so `verify` and `generate` refuse the same searches.

## Generator check order (`GeneratorOrder`; new)

`GENERATOR_ORDER: readonly CheckName[]` sits next to `CHECKS`. It lists the same checks, cheapest first.
`firstBlockingFindings(context)` runs them in that order and stops after the first check that returns an error or
an unsupported finding. It returns that check's findings. A test checks that the order contains every check
exactly once.

## Geometry memo (`GeometryMemo`; new, on `Attempt`)

| Key | Value |
|---|---|
| `baseGrade:<roomKey>:<layer>` | the layer's base grade, or null |
| `smallestRadius:<roomKey>:<layer>` | px |

`roomKey` is made from everything the geometry reads: the direction of the regions, the arrangement, the division,
the noise, the spiral gap, and each layer's carrier, layout and dots. A new `Attempt` gets an empty memo. Rooms
that differ in any of these get different keys.

## State per draft in the generator (P4)

```text
values drawn
  → matrix checks on the draft context (cached)
      blocking error → count check → redraw values (as a matrix-dependent failure today)
      none → option attempts:
               draw options → scene → firstBlockingFindings
                 none blocking → runChecksIn for the accepted puzzle's warnings → done
                 blocking      → count check → next option attempt (same early exits as today)
```
