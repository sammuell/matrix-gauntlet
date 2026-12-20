// Prints a hash of what generate returns for every level and a fixed set of seeds, one line each. A refactoring
// that must not change any draw is checked by comparing this output before and after. Attempts and the work budget end
// every run the same way on every machine; durations and work go to stderr so they stay out of the comparison.
import { createHash } from 'node:crypto';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { levelFrom, MAX_LEVEL, MIN_LEVEL, type Level } from '../src/level.ts';

const SEEDS = 10;

function hash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/** Failure counts per key, sorted: the shape that stays comparable however the generator keeps them. */
function failureCounts(failure: GenerateFailure): readonly (readonly [string, number])[] {
  return [...failure.failureCounts()].sort(([a], [b]) => a.localeCompare(b));
}

function fingerprint(level: Level, seed: number): { readonly hash: string; readonly work: number } {
  try {
    const { blueprint, puzzle, scene, workUsed } = generate({ level, seed });
    return { hash: hash({ blueprint, puzzle, scene }), work: workUsed };
  } catch (error) {
    if (!(error instanceof GenerateFailure)) throw error;
    return { hash: hash({ endedBy: error.endedBy, failures: failureCounts(error) }), work: error.workUsed };
  }
}

for (let number = MIN_LEVEL; number <= MAX_LEVEL; number++) {
  const level = levelFrom(number);
  for (let seed = 0; seed < SEEDS; seed++) {
    const start = Date.now();
    const { hash: printed, work } = fingerprint(level, seed);
    console.log(`${level} ${seed} ${printed}`);
    console.error(`${level} ${seed} ${Date.now() - start} ms ${work} work`);
  }
}
