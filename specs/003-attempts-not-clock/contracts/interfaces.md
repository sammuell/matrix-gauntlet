# Contracts: Attempts, Not the Clock

## CLI: `gauntlet.mjs generate`

Success output is unchanged: the same JSON, and the same puzzle for every seed that today finishes well
within the limit.

Failure output (exit code 1). Today:

```text
No puzzle for level 10 within 10000 ms (limit 10000 ms)
seed 4
most frequent failure: …
blueprint: {…}
```

After:

```text
No puzzle for level 10: work budget used up
ended by: work (65087515 work)
seed 4
most frequent failure: …
blueprint: {…}
```

The `ended by:` line reads `attempts`, `work` or `cutoff`:
- `attempts`: every loop ran out.
- `work`: the work budget was used up; this ending is the same on every machine.
- `cutoff`: the 10 s limit was reached; it depends on the machine and should be rare.

The first line names the same ending in words. The skill reads only the exit code and the success JSON,
so it needs no change. Checked: no skill file or test matches the failure text.

`render`, `verify` and `try`: unchanged.

## TypeScript interfaces (inside `tools/gauntlet`)

```ts
// src/workMeter.ts
export interface WorkMeter {
  readonly used: number;
  charge(units: number): void;
}
export const UNLIMITED: WorkMeter;
export function meterFor(limits: { readonly budget: number; readonly timeLimitMs: number; readonly now?: () => number }): WorkMeter;
export class WorkBudgetExceeded extends Error {}
export class CutoffReached extends Error {}
export const LINE_ASSIGNMENT_WORK: number;
export const MATRIX_ASSIGNMENT_WORK: number;
export const WORK_BUDGET: number;

// src/solve.ts
export interface SolveOptions {
  readonly unknown?: readonly Position[];
  readonly firstOnly?: boolean;
  readonly meter?: WorkMeter;        // new
}

// src/checks/context.ts
export function createContext(puzzle: Puzzle, margin: number, meter?: WorkMeter): CheckContext;
export interface CheckContext { readonly meter: WorkMeter; /* … unchanged … */ }

// src/generator/generate.ts
export const ENDINGS = ['attempts', 'work', 'cutoff'] as const;
export type EndedBy = (typeof ENDINGS)[number];
export interface GenerateRequest { /* … */ readonly timeLimitMs?: number; readonly workBudget?: number }
export interface Generated { /* … */ readonly workUsed: number }
export class GenerateFailure extends Error { readonly endedBy: EndedBy; readonly workUsed: number; /* … unchanged … */ }

// src/generateCommand.ts
export function failureReport(failure: GenerateFailure): string;
```

Callers outside `generate` that build a `CheckContext` (`verify`, `try`, tests) pass no meter and keep
today's behavior.
