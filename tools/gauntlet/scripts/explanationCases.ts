// The puzzles whose explanations the maintainer reviews: together they show every rule family and arrangement
// (test/explanation/sampleCases.test.ts says so when a generator change breaks that).
import type { Level } from '../src/level.ts';

export interface SampleCase {
  readonly level: Level;
  readonly seed: number;
}

/** Level and seed, lowest first. */
const CASES: readonly (readonly [Level, number])[] = [
  [1, 1], [3, 1], [3, 10], [3, 14], [3, 27], [4, 1], [4, 3], [4, 5], [5, 1], [5, 3], [5, 7], [5, 12], [5, 30], [7, 1], [7, 2], [7, 3], [7, 5], [7, 20], [7, 23], [7, 36], [7, 48], [8, 1], [8, 4], [8, 5], [8, 7],
  [9, 1], [9, 3], [9, 4], [9, 6], [9, 7], [9, 12], [9, 17], [9, 22], [9, 31], [9, 35], [9, 57], [9, 70], [9, 76], [9, 135], [9, 138], [9, 139], [9, 144], [9, 161], [9, 447], [9, 716], [10, 1], [10, 2],
];

export const SAMPLE_CASES: readonly SampleCase[] = CASES.map(([level, seed]) => ({ level, seed }));
