/** The set a day serves: drawn from the stock by the first request of the day, once for everyone (FR-008). */

import type { Day } from '../clock.ts';
import type { DailySet, Store } from '../store/store.ts';
import { dailyStocks, drawSet, type RandomIndex } from './drawSet.ts';

export interface AutomaticDrawing {
  readonly random: RandomIndex;
  readonly now: Date;
  /** Where the site notes the draws, so the maintainer sees them. */
  readonly log: (line: string) => void;
}

export async function todaysSet(store: Store, day: Day, { random, now, log }: AutomaticDrawing): Promise<DailySet> {
  const set = await store.dailySetOn(day);
  if (set !== undefined) return set;
  const drawn = drawSet(await dailyStocks(store), random);
  const inserted = await store.insertDailySet({ day, puzzleIds: drawn.puzzleIds, createdAt: now });
  if (inserted === undefined) {
    // Another request drew the day's set first: serve that one.
    const existing = await store.dailySetOn(day);
    if (existing === undefined) throw new Error(`${day} has no set, yet a new one was refused.`);
    return existing;
  }
  log(`${day}: daily set drawn from the stock.`);
  return inserted;
}
