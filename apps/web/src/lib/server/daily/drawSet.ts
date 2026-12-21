/** Drawing a daily set from the stock (FR-008): per level a puzzle never used in a daily set, else any of that level. */

import type { Store } from '../store/store.ts';
import { DAILY_LEVELS } from './dailyLevels.ts';

/** An integer from 0 up to, not including, the bound. Injected, so tests need no distribution check. */
export type RandomIndex = (bound: number) => number;

export interface LevelStock {
  readonly level: number;
  readonly all: readonly number[];
  /** Never in a daily set, future sets included. */
  readonly unused: readonly number[];
}

export interface DrawnSet {
  readonly puzzleIds: readonly number[];
  /** Levels where no unused puzzle was left, so any puzzle of the level was drawn. */
  readonly fallbackLevels: readonly number[];
}

export function drawSet(stocks: readonly LevelStock[], random: RandomIndex): DrawnSet {
  const puzzleIds: number[] = [];
  const fallbackLevels: number[] = [];
  for (const { level, all, unused } of stocks) {
    const candidates = unused.length > 0 ? unused : all;
    if (candidates.length === 0) throw new Error(`No puzzle of level ${level} in the stock: import an export first.`);
    if (unused.length === 0) fallbackLevels.push(level);
    puzzleIds.push(candidates[random(candidates.length)] as number);
  }
  return { puzzleIds, fallbackLevels };
}

/** The stock of every daily level as it stands in the store. */
export async function dailyStocks(store: Store): Promise<readonly LevelStock[]> {
  const used = await store.usedPuzzleIds();
  return Promise.all(DAILY_LEVELS.map(async (level) => {
    const all = await store.puzzleIdsOfLevel(level);
    return { level, all, unused: all.filter((id) => !used.has(id)) };
  }));
}
