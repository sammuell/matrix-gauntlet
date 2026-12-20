# Research: Generator Performance

Measurements on the reference machine, 2026-12-20, Node 24.15, gate seeds 1–20 per level. Prototypes ran on
a scratch copy of `tools/gauntlet/src`; they show the size of an effect, not the final code.

## R1. Baseline and where the time goes

| Level | Seeds that give a puzzle | Total time |
|---|---|---|
| I | 20 / 20 | 0.2 s |
| IV | 20 / 20 | 0.2 s |
| VII | 20 / 20 | 5.0 s |
| X | 10 / 20 | 63 s; every failure used up the work budget after 3.6–5.8 s |

CPU profile of level X seeds 1, 3, 4, 9, 16, 17 (inclusive time):

- `realWork` check 58 %, nearly all in `solveMatrix`; self time of the `assignments` generator 40 %, `fill` 5 %.
- `drawOptions` 36 %, of it `plausibleWrongValues` → `explainValues` 24 %, and `alternativesFor` → `candidates` 12 %.
- `completionsOf` (line searches) 27 %, mostly in set-operation rules (`sets.ts` `apply`, `compute`).
- Blueprint drawing, room geometry included: 0.8 % (levels III, V, VI, VIII, seeds 1–20).

## R2. Matrix-dependent checks once per draft (P1)

**Finding**: `runChecksIn` runs all 17 checks on each option attempt (up to 20 per draft). Checks marked
`dependsOn: 'matrix'` give the same findings on every option attempt of a draft. Prototype: wrapping them in
`context.shared('check:<name>', …)` lifted level X from 10 to 17 of 20 seeds with the work budget unchanged.
Random draws are untouched, so seeds that succeed keep their puzzle; only seeds that ended on the work budget change.

**Decision**: `runChecksIn` caches the findings of every check whose `dependsOn` is `matrix` in the draft memo
(`CheckContext.shared`), keyed by the check's name. `verify` and `try` create a fresh context per puzzle, so they
see no difference. A `SearchTooLargeError` turned into a finding is cached with the rest, as it would be found again.

**Alternatives considered**:
- *Cache inside each check*: six places doing the same thing (G5). Rejected.
- *Cache only the solver's searches*: `candidatesOf` already does that for whole views; `realWork` and
  `intendedRule` call `solveRule` with their own unknown fields, so findings are the right unit. Rejected.

## R3. `everyCase` reads the options (FR-002)

**Finding**: Of the six matrix checks, only `everyCase` reads the options. Two of its findings name options:
the intended arrangement's open case adds "(option B)" to its message, and a table of another arrangement is an
error only when an option shows its value (`optionsShowing`). The second makes the finding itself depend on the
options; caching it across option attempts would be wrong.

**Decision**: Split the check. `everyCase` keeps what only the matrix decides: missing cases of the full lines,
the open case of the intended arrangement (its message no longer names options), and canceling for side as sign.
A new options check, `tableCounterRule`, reports a table of another arrangement that leads to an option. The
expensive part, the values of the "?" per arrangement (`questionValues`), is computed once per draft through
`context.shared` and read by both. Done as its own commit before R2, with the fingerprint compared: a seed whose
path hit the second finding may now redraw options instead of values, and the commit message lists those seeds.

**Alternatives considered**:
- *Mark the whole of `everyCase` as `options`*: a matrix that leaves a case open would then be retried with new
  options until `SAME_FAILURE_LIMIT`, five wasted draws. Rejected.
- *Keep it `matrix` and exclude it from the cache*: a declaration that lies (FR-002) and a special case. Rejected.

## R4. The matrix search without allocations (P2, FR-004)

**Finding**: `assignments()` is a recursive generator yielding `[value, ...rest]`; `fill()` builds a new matrix
with a `findIndex` per field. Prototype: an odometer over digit indices that writes each change into one
preallocated matrix halved wall time on levels VII (6.2 → 2.9 s) and X (57.6 → 30.8 s) with identical outcomes.

**Decision**: `solveMatrix` keeps one mutable copy of the view's matrix and an index per unknown field, steps the
last unknown field fastest, the same order as today, so `firstOnly` stops at the same assignment and charges the
same work. Rules receive the matrix read-only and never keep it; a test pins that a rule's `holds` result does not
change when the solver reuses the matrix.

**Alternatives considered**: *Precompute all assignments into a flat array*: memory grows with 9⁶. Rejected.

## R5. Line searches place by place (P2, FR-005)

**Finding**: `completionsOf` tries every pair of values when fields 1 and 2 of a line are unknown: 512² = 262,144
for sets on a 3×3 grid of places, once per rule (about 60 set rules per scope). For symbols on a 3×3 grid the
domain is 3⁹ = 19,683, so 19,683² exceeds `MAX_ASSIGNMENTS` and the search throws `SearchTooLargeError` today.
Every set operation, symbol operation and transform step acts on places independently: the value of field 3 at
one place depends only on fields 1 and 2 at one place (after a permutation of places by the post-processing).

**Decision**: A line rule may carry a place-wise form: the base (2 for sets, 3 for symbols), the number of places,
and a list of groups, each naming one place in each of the three fields, with a predicate on the three digits of a
group. Binary operations have the group (s, s, target(s)); transform steps the chain (s, target(s),
target(target(s))). The groups split each field's places exactly once. The solver, given a place-wise rule,
solves each group on its own (at most base² cases), and the values of the "?" are the product of each group's
allowed digits. An empty group means no completion. Rules without a place-wise form keep today's search.
The form reaches the rule through a `LineForm` object (`holds`, optional `third`, optional `placeWise`) that
`lineRule` and `inEveryScope` take in place of their separate `holds` and `third` parameters, so no builder takes
more than three arguments (constitution II, F1). Every rule module that calls them is updated in the same commit.
Work charged: the cases tried, summed over groups.

An exhaustive test compares the place-wise search with the brute-force search for every set and symbol rule on the
small layouts (`corners4`, `edges4`, `grid2x2`) over every line with one or two unknown fields.

Side effect: symbol layers on 3×3 grids with two unknown fields of a line become solvable, so drafts that failed
the `search` stage may now pass. This only adds puzzles; it changes no outcome of a seed that succeeds today.

**Alternatives considered**:
- *Invert the operation*: covers XOR, XNOR and the symbol operations, not AND, OR, NOR or difference. Rejected.
- *Lower `MAX_ASSIGNMENTS`*: turns slow searches into failed drafts, fewer puzzles. Rejected.

## R6. Unseen values tried once (P2, FR-006)

**Finding**: For rules that only compare values (`symbolic`), `valuePool` adds one fresh value per unknown field.
`realWork` makes six fields unknown, so the pool has up to 9 values and the search 9⁶ = 531,441 assignments, though
assignments that differ only by renaming fresh values behave the same.

**Decision**: The matrix search for symbolic rules tries fresh values in canonical order: a fresh value may appear
only after every earlier fresh value has appeared. When the "?" takes a fresh value in a fitting assignment, every
fresh value of the pool is added to the solutions, since renaming fresh values keeps a rule that only compares
values. This gives the same solution set as today (tested against the old search on every symbolic rule). Six
unknown fields with 3 known values drop from 531,441 to 10,481 assignments (counted), about 50 times fewer.

Pruning a partial assignment by complete lines (FR-006 SHOULD) is left out: the rules' `holds` takes a whole matrix,
and after canonical order the search is small. Measured again after P2; added only if `realWork` stays above 10 %.

**Alternatives considered**: *A per-rule analytic answer* (e.g. Distribute Three on one visible line): one
special case per family. Rejected.

## R7. Distractor explanations only on the line of the "?" (FR-007)

**Finding**: `explainValues` makes every field off the "?" line unknown and calls `solveRule`, which then solves
every line of the scope. The other lines are fully unknown and found trivially, but each costs a search setup.

**Decision**: A solver function `questionLineValues(question, options)` solves only the line of the "?" and returns
its values for the "?". `question` groups puzzle, view and rule; `options` is the existing `SolveOptions`, which carries
the meter. Two arguments, per constitution II (F1). `explainValues` uses it; no flag on `solveRule` (F3).

## R8. A limit per search (P3, FR-009)

**Finding**: `MAX_ASSIGNMENTS` = 2,000,000 assignments; a matrix assignment weighs 26, so one search may use
52,000,000 of the 65,000,000 budget. Seed X/3 ended on work with no stage or check failure counted.

**Decision**: The limit of one search is a named share of the work budget, `MAX_SEARCH_SHARE = 1/8`, checked up
front against the search's worst case (cases × weight), as `MAX_ASSIGNMENTS` is today; the constant replaces
`MAX_ASSIGNMENTS`. A search over the limit throws `SearchTooLargeError`, counted as the `search` stage in option
draws and as a finding of the check otherwise, so the generator moves on. The limit is fixed, not "what is left of
the budget": a `firstOnly` search often stops early, and refusing it because of its worst case near the end of the
budget would fail drafts that would pass. The share is tuned in the calibration step (R9) so no gate seed that
succeeds loses its puzzle; spec User Story 3, scenario 3, is worded accordingly.

**Alternatives considered**: *Limit by remaining budget*: see above. Rejected.

## R9. Recalibrating weights and budget (P3, FR-010)

**Finding**: Weights 1 and 26 and the budget 65,000,000 were fitted on today's solver (specs/003, R2). After R4–R6 a
matrix assignment costs far less, and place-wise line work is new.

**Decision**: The meter charges by kind: `charge(kind, assignments)` with kinds `line` and `matrix`; the weights stay
in `workMeter.ts` and the meter applies them. A run's result keeps the counts per kind. `scripts/workRate.ts` fits
the two weights by least squares (no intercept) over all gate seeds, prints them, then the budget by today's rule
(work of the cheapest seed over 5 s, rounded down). The constants' comments record the new measurement and date.
Then the gate's bars of levels VII–X are set to the new counts; none may drop.

**Alternatives considered**: *Keep the weights, raise only the budget*: the ratio changes most, so time would
track work worse and slow seeds slip past 5 s. Rejected.

## R10. Doomed drafts end early (P4, FR-012)

**Decision**:
- After a draft's values are drawn, the matrix checks run on the draft context (the solution-only puzzle) before
  `drawOptions`; a blocking error redraws values without drawing options. The findings land in the draft memo
  (R2), so the option attempts reuse them.
- The generator runs checks through `firstBlockingFindings(context)`, which runs them in a generator order (cheap
  first: `bounds`, `options`, `noMajority`, `noCenter`, `questionPosition`, `history`, `hiddenFields`, `legibility`,
  `decomposition`, then the solver checks) and stops at the first blocking error. `runChecksIn` keeps the
  verification order and runs every check for `verify`, `try` and the accepted puzzle's warnings. Two functions,
  no flag (F3); the generator order is a table next to `CHECKS`, tested to contain every check once.
- The accepted puzzle's findings (warnings and info) still come from all checks: `runChecksIn` runs once more on
  the accepted draft, cheap because matrix findings are cached.
- Failure counts then count the first blocking check per draft, not every failing check. The report's meaning
  ("what kept failing") holds; the counts shrink. The contract notes it.

This changes the order of random draws, so puzzles of some seeds change; checked with the gate, no bar may drop.

## R11. Room geometry once per attempt (P5, FR-016)

**Finding**: `baseGradeOf` runs per direction of the regions and per layer in `fittingRegions`, and again in
`withBaseGrades`; `smallestRadius` runs in `withDots`-style steps and in the line-style choice. Rooms are rebuilt by
spreading (`{ ...room, regions }`), so object identity cannot key a cache.

**Decision**: The `Attempt` gets a geometry memo, created with the attempt. `baseGradeOf` and `smallestRadius` go
through it, keyed by what they read: the direction of the regions, the arrangement, the division, the noise, the
spiral gap, the layer index and each layer's carrier, layout and dots. A new attempt gets a new memo. The gate's
running time before and after is recorded in the commit message and in `ROADMAP.md` when item 11 is closed.

**Alternatives considered**: *Compute geometry for all directions up front*: computes rooms never asked for. Rejected.

## R12. Small costs in rules (P2, finding 8)

**Decision**: Only where the profile after R4–R7 still shows them above 2 %: `sameSet` compares sorted copies
without joining to strings; `range` results per kind are kept in a table; `everyCase` `completions` reuses one table
copy per case. Each with an existing test as the guard (pure refactor, fingerprint unchanged).

**Measured after R4–R7 (T029)**: a profile of level X seeds 3, 4 and 17 (3.5 s in all) shows `range`, through
`domainOf`, at 10.9 % inclusive, `sameSet` at 0.7 % and `everyCase` `completions` at 0 % (the split keeps it to
the intended arrangement, once per draft). Only the domains were changed: each range is built once and shared,
frozen. Level X seeds 1–20 then take 9.3 s instead of 10.3 s.

## Baseline (T001, T002)

Measured 2026-12-20 on the reference machine, Node v24.15.0, before any change.

- Fingerprint (`scripts/fingerprint.ts`, seeds 0–9 per level): 95 of 100 seeds succeed. Level X seeds 1, 3, 4, 5
  and 9 fail on work, at about 65M after 5.5–8 s each. The whole run takes 61 s.
- Gate seeds per level, with the time per level:

  | Level | Succeeded | Time | Failed seeds |
  |---|---|---|---|
  | I–V | 50 / 50 each | 0.3–1.1 s each | — |
  | VI | 50 / 50 | 5.8 s | — |
  | VII | 20 / 20 | 5.0 s | — |
  | VIII | 19 / 20 | 10.5 s | 18 |
  | IX | 19 / 20 | 11.9 s | 12 |
  | X | 10 / 20 | 67.7 s | 1, 3, 4, 5, 9, 15, 16, 17, 18, 19 |

  The gate takes 104 s in all.

## Result

Measured 2026-12-20 on the reference machine, after every step.

| Level | Successful seeds | Time | Was |
|---|---|---|---|
| I–VI | 50 / 50 each | 3.5 s together | 50 / 50 each |
| VII | 20 / 20 | 1.6 s | 20 / 20 |
| VIII | 20 / 20 | 1.1 s | 19 / 20 |
| IX | 20 / 20 | 1.7 s | 19 / 20 |
| X | 20 / 20 | 9.5 s | 10 / 20 in 67.7 s |

- `pnpm gate` takes 17 s (was 104 s), and `REQUIRED` is now the full count on every level.
- Levels VII–X also give a puzzle for all of seeds 1–50. The slowest successful seed takes 1.75 s, within SC-004's 5 s.
- Calibration (`scripts/workRate.ts`): `WORK_WEIGHTS` = { line: 1, matrix: 2 }, `WORK_BUDGET` = 21,000,000,
  `MAX_SEARCH_SHARE` = 1/8.
- Steps by effect:
  - Large: the solver (place-wise form, canonical unseen values, P2).
  - Large: metering and speeding up the tables search of `everyCase`. It was 70 % of the slowest level IX seed and
    charged no work.
  - Moderate: matrix checks once per draft (P1).
  - None measurable on the gate: early exits (P4) and the geometry memo (P5). Once the solver was fast, all checks
    of one option attempt took under 2.5 ms, and drawing blueprints about 5 % of the gate.
