/** Seeds the gate tries per level, 1 to this number; shared with the calibration of the work budget. */

import type { Level } from '../src/level.ts';

const SEEDS_ALWAYS = 50;
const SEEDS_HARD = 20;

export const GATE_SEEDS: Readonly<Record<Level, number>> = {
  1: SEEDS_ALWAYS,
  2: SEEDS_ALWAYS,
  3: SEEDS_ALWAYS,
  4: SEEDS_ALWAYS,
  5: SEEDS_ALWAYS,
  6: SEEDS_ALWAYS,
  7: SEEDS_HARD,
  8: SEEDS_HARD,
  9: SEEDS_HARD,
  10: SEEDS_HARD,
};
