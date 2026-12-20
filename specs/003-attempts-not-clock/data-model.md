# Data Model: Attempts, Not the Clock

In-code shapes only; the puzzle definition and its `format` stay unchanged.

## WorkMeter (`src/workMeter.ts`, new)

What one run of `generate` may spend, and how much it has spent.

| Field / method | Meaning |
|---|---|
| `used: number` | Work charged so far, in work units |
| `charge(units: number): void` | Adds `units`; throws `WorkBudgetExceeded` once `used` exceeds the budget, else `CutoffReached` once the time limit has passed since the meter was made |

Constants, each with the measurement as its reason (research R2, R4):

| Constant | Value | Reason |
|---|---|---|
| `LINE_ASSIGNMENT_WORK` | 1 | Unit: one assignment of a line search, about 88 ns |
| `MATRIX_ASSIGNMENT_WORK` | 26 | One assignment of a matrix search, about 2,324 ns |
| `WORK_BUDGET` | 65,000,000, set by `scripts/workRate.ts` | Below it, every gate seed that succeeds took at most 5 s, half the cutoff |
| `MATRIX_CHARGE_CHUNK` (in `solve.ts`) | 4,096 assignments | A matrix search charges in chunks, so it stops within a few ms of the budget or the cutoff |

Constructors:
- `meterFor({ budget, timeLimitMs, now })`: used by `generate`; the deadline counts from its creation.
  `now` defaults to `Date.now`, the one place the generator reads the clock.
- `UNLIMITED`: a meter that ignores every charge (`used` stays 0), the solver's default. `verify`, `try`
  and existing tests use it; keeping no count avoids shared state between runs.

Rules:
- The budget is checked before the deadline, so a run that has used up its work reports `work` on every
  machine, even a slow one.
- `used` depends only on the request, never on the machine (FR-002, FR-009).

## Errors (`src/workMeter.ts`, new)

| Class | Thrown when | Caught by |
|---|---|---|
| `WorkBudgetExceeded` | `used` > budget | `generate` only, which turns it into `GenerateFailure` with `endedBy: 'work'` |
| `CutoffReached` | time limit passed | `generate` only, which turns it into `GenerateFailure` with `endedBy: 'cutoff'` |

Neither extends `SearchTooLargeError`, so `runChecksIn` and `tryDrawOptions` let them through.

## SolveOptions (`src/solve.ts`, changed)

| Field | Change |
|---|---|
| `meter?: WorkMeter` | New. Defaults to `UNLIMITED`. `completionsOf` charges `LINE_ASSIGNMENT_WORK` per iteration and `solveMatrix` charges `MATRIX_ASSIGNMENT_WORK` per iteration, both counting the iterations actually run |

## CheckContext (`src/checks/context.ts`, changed)

| Field | Change |
|---|---|
| `meter: WorkMeter` | New. Set by `createContext(puzzle, margin, meter = UNLIMITED)`; `withOptions` and `withScene` keep it, through one `Draft` object of per-draft state. `candidatesOf` and every `solveRule` call of a check pass it on |

## GenerateRequest (`src/generator/generate.ts`, changed)

| Field | Change |
|---|---|
| `timeLimitMs?: number` | Unchanged name. Now only the outer cutoff, default `TIME_LIMIT_MS` (10,000) |
| `workBudget?: number` | New. Default `WORK_BUDGET`; tests pass a small value to force a failure (FR-007) |

## Generated (changed)

| Field | Change |
|---|---|
| `workUsed: number` | New (FR-010) |

## GenerateFailure (changed)

| Field | Change |
|---|---|
| `endedBy: EndedBy` | New: `'attempts'` (all loops ran out), `'work'` or `'cutoff'` |
| `workUsed: number` | New (FR-010) |
| `message` | Names `endedBy` instead of the time limit |

`EndedBy` is a `const` list plus a type, like `STAGES` and `Stage`.

State of one run:

```text
start ──draw/check──▶ success (workUsed)
  │
  ├─ loops ran out ─────────▶ failure endedBy=attempts
  ├─ meter: used > budget ──▶ failure endedBy=work      (same on every machine)
  └─ meter: now ≥ deadline ─▶ failure endedBy=cutoff    (machine-dependent, safety net)
```
