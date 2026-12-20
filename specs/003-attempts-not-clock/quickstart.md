# Quickstart: Validating Attempts, Not the Clock

All commands run in `tools/gauntlet`.

## 0. Before the first change

```powershell
node scripts/fingerprint.ts > $env:TEMP\fingerprint-before.txt
```

This keeps today's hashes. The seeds that today finish within the limit must keep theirs.

## 1. Unit and failure tests (every commit)

```powershell
pnpm test
```

Expected:
- `workMeter.test.ts`: the meter throws past the budget, throws past the deadline, and checks the
  budget before the deadline.
- `solve.test.ts`: a line search charges 1 per assignment and a matrix search 26, and a `firstOnly`
  search charges less than a full one.
- `generate.test.ts` "a failed generation": a small `workBudget` gives `endedBy` `work`, and
  `timeLimitMs: 0` gives `endedBy` `cutoff`. These hold on every machine and in every parallel run.
- A `WorkBudgetExceeded` thrown inside a check ends the run; it never becomes a finding.

## 2. Determinism across speeds (SC-001)

Run the fingerprint twice: once quiet, and once with a CPU hog beside it (e.g. `pnpm test` in a second
terminal). Then compare.

```powershell
node scripts/fingerprint.ts > $env:TEMP\fingerprint-a.txt
```

```powershell
node scripts/fingerprint.ts > $env:TEMP\fingerprint-b.txt
```

```powershell
Compare-Object (Get-Content $env:TEMP\fingerprint-a.txt) (Get-Content $env:TEMP\fingerprint-b.txt)
```

Expected: no difference. Compared with `fingerprint-before.txt`, only seeds that now end by `work`
differ. stderr lists them with their work used.

## 3. Calibration (once, in the budget commit)

Run this on a quiet machine, with nothing else running:

```powershell
node scripts/workRate.ts
```

It runs every gate seed without a budget, then prints milliseconds and work per seed, and finally the budget.
The budget is the work of the cheapest seed that took longer than 5 s, rounded down to a million (research R4).
Below it, every gate seed that succeeds finished within 5 s. A median rate would not do, because the rate
varies about twofold between seeds. Set `WORK_BUDGET` to the printed budget, and update the cheapest seed's work
and the date in its comment.

## 4. Gate (after calibration, SC-002, SC-003)

```powershell
pnpm gate
```

Expected: every level meets its raised bar, and the counts are the same in repeated runs. The slowest
seed's time (`node --test` duration per level) stays within 5 s.

## 5. CLI failure output

Force a failure through a pin whose rule cannot succeed within the budget (or a seed known to fail on
work), using the compiled CLI after `pnpm build`.

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 10 --seed 4
```

Expected on failure: an `ended by: work (…)` line as in [contracts/interfaces.md](./contracts/interfaces.md),
exit code 1. Seed 4 is an example; use whichever seed calibration shows failing on work.
