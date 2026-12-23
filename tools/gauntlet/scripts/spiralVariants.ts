// The pinned forms of a spiral's ends, each on its level: the preview page shows them and the gate runs them.
import type { Level } from '../src/level.ts';

export interface Variant {
  readonly name: string;
  readonly level: Level;
  readonly layers: readonly string[];
}

export const OUTER_END_VARIANTS: readonly Variant[] = [
  { name: 'outer end ±1', level: 2, layers: ['progression(across=1,down=1)/matrix@spiral:outer'] },
  { name: 'outer end, free start', level: 4, layers: ['progression(start=free,step=1)/row@spiral:outer'] },
  { name: 'outer end ±2', level: 5, layers: ['progression(across=2,down=1)/matrix@spiral:outer'] },
];

/** Easier: each end steps by 1. Harder: a step of 2, or one end by row and the other by column. */
export const TWO_END_VARIANTS: readonly Variant[] = [
  { name: 'two ends, easier', level: 4, layers: ['progression(across=1,down=1)/matrix@spiral:inner', 'progression(start=free,step=-1)/row@spiral:outer'] },
  { name: 'two ends, harder', level: 5, layers: ['progression(start=free,step=2)/row@spiral:inner', 'progression(start=free,step=1)/column@spiral:outer'] },
];
