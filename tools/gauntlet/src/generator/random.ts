/** A seeded random source: the same seed draws the same puzzle, so a failed run can be replayed. */

export interface Random {
  /** A whole number from 0 to n − 1. */
  int(n: number): number;
  /** True with probability p. */
  chance(p: number): boolean;
  /** One item, uniformly. */
  pick<T>(items: readonly T[]): T;
  /** One item with the given weights; items with weight 0 are never drawn. */
  pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number): T;
}

/** The scene draws from its own stream, so drawing a scene leaves the draws of values and options as they were. */
export function sceneSeedOf(seed: number): number {
  return seed + 1;
}

/** The seed of the stream that draws the novelty: every blueprint of one run draws the same one. */
export function noveltySeedOf(seed: number): number {
  return seed + 2;
}

/** mulberry32: small, fast and good enough for drawing puzzles. */
export function randomFrom(seed: number): Random {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  const int = (n: number): number => {
    if (!Number.isInteger(n) || n < 1) throw new RangeError(`Cannot draw from ${n} items`);
    return Math.floor(next() * n);
  };
  return {
    int,
    chance: (p) => next() < p,
    pick(items) {
      const item = items[int(items.length)];
      if (item === undefined) throw new RangeError('Cannot pick from an empty list');
      return item;
    },
    pickWeighted(items, weightOf) {
      const weights = items.map(weightOf);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      if (total <= 0) throw new RangeError('Cannot pick: no item has a weight above 0');
      let point = next() * total;
      for (const [index, item] of items.entries()) {
        point -= weights[index] ?? 0;
        if (point < 0 && (weights[index] ?? 0) > 0) return item;
      }
      const last = items.filter((_item, index) => (weights[index] ?? 0) > 0).pop();
      if (last === undefined) throw new RangeError('Cannot pick from an empty list');
      return last;
    },
  };
}
