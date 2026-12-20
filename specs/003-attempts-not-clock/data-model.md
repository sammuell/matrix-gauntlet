# Data Model: Attempts, Not the Clock

In-code shapes only; the puzzle definition and its `format` stay unchanged.

## WorkMeter (`src/workMeter.ts`, new)

What one run of `generate` may spend, and how much it has spent.

| Field / method | Meaning |
|---|---|
| `used: number` | Work charged so far, in work units |
| `charge(units: number): void` | Adds `units`; throws `WorkBudgetExceeded` once `used` exceeds the budget, else `CutoffReached` once the clock is at or past the deadline |

Constants, each with the measurement as its reason (research R2, R4):

| Constant | Value | Reason |
|---|---|---|
| `LINE_ASSIGNMENT_WORK` | 1 | Unit: one assignment of a line search, about 88 ns |
| `MATRIX_ASSIGNMENT_WORK` | 26 | One assignment of a matrix search, about 2,324 ns |
| `WORK_BUDGET` | about 57,000,000, set by calibration | 5 s of work on the reference machine, half the cutoff |
| `MATRIX_CHARGE_CHUNK` | e.g. 4,096 assignments | A matrix search charges in chunks, so it stops within a few ms of the budget or the deadline |

Constructors:
- `meterFor({ budget, deadline, now })`: used by `generate`. `now` defaults to `Date.now`. Tests never
  need to inject a clock (see R6), but the default keeps the clock read in one place.
- `UNLIMITED`: a meter that counts but never throws, the solver's default. `verify`, `try` and existing
  tests use it.

Rules:
- The budget is checked before the deadline, so a run that has used up its work reports `work` on every
  machine, even a slow one.
- `used` depends only on the request, never on the machine (FR-002, FR-009).

## Errors (`src/workMeter.ts`, new)

| Class | Thrown when | Caught by |
|---|---|---|
| `WorkBudgetExceeded` | `used` > budget | `generate` only, which turns it into `GenerateFailure` with `endedBy: 'work'` |
| `CutoffReached` | clock ≥ deadline | `generate` only, which turns it into `GenerateFailure` with `endedBy: 'cutoff'` |

Neither extends `SearchTooLargeError`, so `runChecksIn` and `tryDrawOptions` let them through.

## SolveOptions (`src/solve.ts`, changed)

| Field | Change |
|---|---|
| `meter?: WorkMeter` | New. Defaults to `UNLIMITED`. `completionsOf` charges `LINE_ASSIGNMENT_WORK` per iteration and `solveMatrix` charges `MATRIX_ASSIGNMENT_WORK` per iteration, both counting the iterations actually run |

## CheckContext (`src/checks/context.ts`, changed)

| Field | Change |
|---|---|
| `meter: WorkMeter` | New. Set by `createContext(puzzle, margin, meter = UNLIMITED)`; `withOptions` and `withScene` keep it. `candidatesOf` and every `solveRule` call of a check pass it on |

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
