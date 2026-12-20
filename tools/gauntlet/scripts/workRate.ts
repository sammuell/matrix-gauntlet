// Calibrates WORK_BUDGET in src/workMeter.ts on this machine. Runs every gate seed without a work budget, prints
// milliseconds and work per seed, then the budget: the work of the cheapest seed that took longer than the target,
// rounded down. Below it, every gate seed that succeeds finished within the target. The rate of work per ms varies
// about twofold between seeds, so a median rate would let slow seeds through. Run it alone on a quiet machine: other
// load slows the clock, never the work.
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { levelFrom, MAX_LEVEL, MIN_LEVEL } from '../src/level.ts';
import { GATE_SEEDS } from '../test/gateSeeds.ts';

/** Half the cutoff: a machine twice as slow still finishes before it. */
const TARGET_MS = 5000;
const ROUNDING = 1_000_000;

let cheapestTooSlow = Number.POSITIVE_INFINITY;
for (let number = MIN_LEVEL; number <= MAX_LEVEL; number++) {
  const level = levelFrom(number);
  for (let seed = 1; seed <= GATE_SEEDS[level]; seed++) {
    const start = performance.now();
    let work: number;
    try {
      work = generate({ level, seed, workBudget: Number.POSITIVE_INFINITY, timeLimitMs: Number.POSITIVE_INFINITY }).workUsed;
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
      work = error.workUsed;
    }
    const ms = performance.now() - start;
    console.log(`${level}\t${seed}\t${Math.round(ms)} ms\t${work}`);
    if (ms > TARGET_MS) cheapestTooSlow = Math.min(cheapestTooSlow, work);
  }
}
const budget = Math.floor((cheapestTooSlow - 1) / ROUNDING) * ROUNDING;
console.log(`cheapest seed over ${TARGET_MS} ms: ${cheapestTooSlow} work; budget ${budget}`);
