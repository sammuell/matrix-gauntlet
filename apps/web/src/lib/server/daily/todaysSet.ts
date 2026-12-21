/**
 * The set a day serves (FR-010, FR-030): its scheduled set once ready; otherwise the same puzzles as an automatic set
 * without explanations; on a day without a set, one automatic set drawn by FR-008, created once for everyone.
 */

import type { Day } from '../clock.ts';
import type { DailySet, Store } from '../store/store.ts';
import { dailyStocks, drawSet, type RandomIndex } from './drawSet.ts';

export interface AutomaticDrawing {
  readonly random: RandomIndex;
  readonly now: Date;
  /** Where the site notes that a day got an automatic set, so the maintainer sees it. */
  readonly log: (line: string) => void;
}

export async function todaysSet(store: Store, day: Day, { random, now, log }: AutomaticDrawing): Promise<DailySet> {
  const set = await store.dailySetOn(day);
  if (set !== undefined) {
    if (set.kind === 'automatic' || set.readyAt !== null) return set;
    await store.makeAutomatic(set.id);
    log(`${day}: the scheduled set was not ready, so it is served as an automatic set without explanations.`);
    return { ...set, kind: 'automatic' };
  }
  const drawn = drawSet(await dailyStocks(store), random);
  const inserted = await store.insertDailySet({ day, kind: 'automatic', puzzleIds: drawn.puzzleIds, createdAt: now });
  if (inserted === undefined) {
    // Another request drew the day's set first: serve that one.
    const existing = await store.dailySetOn(day);
    if (existing === undefined) throw new Error(`${day} has no set, yet a new one was refused.`);
    return existing;
  }
  log(`${day}: no set was scheduled, so an automatic set drawn from the stock is served.`);
  return inserted;
}
