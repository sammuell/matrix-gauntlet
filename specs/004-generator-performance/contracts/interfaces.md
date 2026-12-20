# Contracts: Generator Performance

## CLI: `gauntlet.mjs`

- **`generate`, on success:** same JSON. A seed that succeeds today keeps its puzzle through P1, P2 and P5. In
  P3 and P4 a seed's puzzle may change: the puzzle is still verified, and the gate bars do not drop.
- **`generate`, on failure:** same lines (`ended by: …`, `seed`, `most frequent failure`, `blueprint`). After P4,
  the failure counts include only the first blocking check of each draft.
- **`verify`:** runs every check and reports every finding, in the verification order, as today. One finding moves:
  "a table per place fitting the full … leads to …" now comes from `tableCounterRule`, not `everyCase`. The
  intended arrangement's open case no longer ends with "(option X)".
- **`render`, `try`:** unchanged.

The skill reads only the exit code and the success JSON, so it needs no change. Before the split, the docs and skill
files that name `everyCase` findings are found with a search, and any that quote the moved message are updated.

## Checks

| Check | dependsOn | Change |
|---|---|---|
| `everyCase` | matrix | keeps missing cases, the intended arrangement's open case, and side canceling |
| `tableCounterRule` | options | new: a table per place of another arrangement leads to an option |

`checks-a.test.ts` "what each check depends on": the matrix list stays the same six names, and the options count
grows by one.

## TypeScript interfaces (inside `tools/gauntlet`)

```ts
// src/rules/types.ts
export interface PlaceWise {
  readonly base: number;
  readonly places: number;
  readonly groups: readonly (readonly [number, number, number])[];
  holdsAt(first: number, second: number, third: number): boolean;
}
export interface LineRule extends RuleBase {
  // … as today
  readonly placeWise: PlaceWise | null;   // new; null for rules without the form
}
/** What a line rule computes: grouped, so builders take at most three arguments (constitution II, F1). */
export interface LineForm {
  holds(first: number, second: number, third: number): boolean;
  readonly third?: (first: number, second: number) => number;   // absent = null on the rule
  readonly placeWise?: PlaceWise;                                // absent = null on the rule
}
export function lineRule(spec: RuleSpec, scope: LineScope, form: LineForm): LineRule;  // was (spec, scope, holds, third)
export function inEveryScope(spec: RuleSpec, form: LineForm): readonly LineRule[];     // was (spec, holds, third)

// src/workMeter.ts
export type WorkKind = 'line' | 'matrix';
export const WORK_WEIGHTS: Readonly<Record<WorkKind, number>>;   // replaces LINE_/MATRIX_ASSIGNMENT_WORK
export const WORK_BUDGET: number;                                // recalibrated
export const MAX_SEARCH_SHARE: number;                           // new
export interface WorkMeter {
  readonly used: number;
  readonly assignments: Readonly<Record<WorkKind, number>>;     // new
  charge(kind: WorkKind, assignments: number): void;             // was charge(units)
}

// src/solve.ts
/** The line of the "?" one rule is solved on. */
export interface QuestionLine {
  readonly puzzle: Puzzle;
  readonly view: View;
  readonly rule: LineRule;
}
export function questionLineValues(question: QuestionLine, options?: SolveOptions): ReadonlySet<number> | null; // new; reads options.meter
// MAX_ASSIGNMENTS removed; SearchTooLargeError unchanged

// src/checks/index.ts
export const GENERATOR_ORDER: readonly CheckName[];                         // new
export function firstBlockingFindings(context: CheckContext): readonly Finding[]; // new
export function runMatrixChecks(context: CheckContext): readonly Finding[];       // new: matrix checks only, cached
export function runChecksIn(context: CheckContext): readonly Finding[];           // caches matrix findings

// src/generator/generate.ts
export interface Generated {
  // … as today
  readonly assignments: Readonly<Record<WorkKind, number>>;      // new, for scripts/workRate.ts
}
// GenerateFailure gains the same `assignments`.
```

## Scripts

- `scripts/workRate.ts` prints one line per seed: `level`, `seed`, `ms`, line assignments, matrix assignments.
  Then it prints the fitted weights and the budget.
- `scripts/fingerprint.ts` is unchanged. It prints work to stderr, and its stdout is what the before and after
  runs compare.
