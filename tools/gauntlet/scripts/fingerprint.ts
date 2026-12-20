// Prints a hash of what generate returns for every level and a fixed set of seeds, one line each. A refactoring
// that must not change any draw is checked by comparing this output before and after. The time limit is generous so
// that the attempt counts, not the clock, end every run; durations go to stderr so they stay out of the comparison.
import { createHash } from 'node:crypto';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { levelFrom, MAX_LEVEL, MIN_LEVEL, type Level } from '../src/level.ts';

const SEEDS = 10;
const TIME_LIMIT_MS = 60_000;

function hash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/** Failure counts per key, sorted: the shape that stays comparable however the generator keeps them. */
function failureCounts(failure: GenerateFailure): readonly (readonly [string, number])[] {
  return [...failure.failureCounts()].sort(([a], [b]) => a.localeCompare(b));
}

function fingerprint(level: Level, seed: number): string {
  try {
    const { blueprint, puzzle, scene } = generate({ level, seed, timeLimitMs: TIME_LIMIT_MS });
    return hash({ blueprint, puzzle, scene });
  } catch (error) {
    if (!(error instanceof GenerateFailure)) throw error;
    return hash({ failure: error.message, failures: failureCounts(error) });
  }
}

for (let number = MIN_LEVEL; number <= MAX_LEVEL; number++) {
  const level = levelFrom(number);
  for (let seed = 0; seed < SEEDS; seed++) {
    const start = Date.now();
    console.log(`${level} ${seed} ${fingerprint(level, seed)}`);
    console.error(`${level} ${seed} ${Date.now() - start} ms`);
  }
}
