# Quickstart: Validating Generator Performance

Run everything in `tools/gauntlet`. "Reference machine" means the maintainer's development machine. Run timings
on a quiet machine.

## Before starting: baseline

```powershell
node scripts/fingerprint.ts > ..\..\specs\004-generator-performance\fingerprint-before.txt
```

```powershell
pnpm gate
```

Record the gate's running time and its count of successful seeds per level. Today the counts are: I–VI all 50,
VII 20/20, VIII ≥ 19, IX ≥ 19, and X 10/20. Delete `fingerprint-before.txt` before the last commit.

## After each draw-keeping step (P1, P2, P5)

```powershell
pnpm test
```

```powershell
node scripts/fingerprint.ts > fingerprint-after.txt
```

Compare the two fingerprint files with `fc`, or open them in a diff. Expected:
- **Lines of seeds that succeeded before:** identical.
- **Lines of seeds that failed before:** may change. A failed seed may now succeed or fail differently, because
  less work is charged.
- **The `everyCase` split (R3):** lines may change only for the seeds listed in the commit message.

## P1: matrix checks once per draft

Expected: level X gives a puzzle for at least 17 of seeds 1–20 (SC-001).

```powershell
node -e "import('./src/generator/generate.ts').then(({generate})=>{let ok=0;for(let s=1;s<=20;s++){try{generate({level:10,seed:s});ok++}catch{}}console.log(ok+'/20')})"
```

## P2: solver

1. The solver's equivalence tests pass. `solve.test.ts` covers the place-wise and canonical searches against brute
   force.
2. Time the level X gate seeds 1–20 with the command above, wrapped in `Measure-Command`. Expected: at most half
   the baseline, 63 s → 31 s or less (SC-003).
3. Profile one slow seed to confirm that no search dominates as before:

   ```powershell
   node --cpu-prof -e "import('./src/generator/generate.ts').then(({generate})=>{try{generate({level:10,seed:3})}catch{}})"
   ```

## P3: calibration and gate bars

```powershell
node scripts/workRate.ts
```

Copy the printed weights and budget into `src/workMeter.ts`, with the date and measurement in the comments. Then:

```powershell
pnpm gate
```

Expected:
- every bar is met;
- no seed that succeeds takes more than 5 s (`workRate.ts` prints ms per seed);
- the counts of levels VII–X are at or above those after P1.

Set `REQUIRED` in `test/gate.ts` to the new counts, and update the "Raise the gate" entry in `ROADMAP.md`.

## P4: doomed drafts end early

```powershell
pnpm gate
```

Expected: no bar drops, and the running time is below P3's.

`verify` on a corpus puzzle still lists every check:

```powershell
node src/main.ts verify test/fixtures/valid/<any>.json
```

## P5: room geometry

The fingerprint is identical for every seed. `pnpm gate` running time is recorded before and after, both in the
commit message and in `ROADMAP.md` when item 11 is closed.

## Done

- `pnpm build` passes (type check, tests, compile, smoke).
- `gauntlet.mjs` is rebuilt and committed.
- `ROADMAP.md`: items 1 and 11 of "Generator code health" are removed. The closing note names
  `specs/004-generator-performance`, and the gate entry has the new bars.
