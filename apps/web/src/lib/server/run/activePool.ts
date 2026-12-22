/**
 * The puzzles runs draw from: 30 per level, drawn anew each Swiss month or by command
 * (specs/009-gauntlet-run/research.md 7).
 */

import { zurichDay } from '../clock.ts';
import type { RandomIndex } from '../daily/drawSet.ts';
import type { AutomaticDrawing } from '../daily/todaysSet.ts';
import type { PoolPuzzle } from '../store/runStore.ts';
import type { Store } from '../store/store.ts';
import { POOL_SIZE, TOP_LEVEL } from './runRules.ts';

const MONTH_LENGTH = 'YYYY-MM'.length;

export interface LevelPool {
  readonly level: number;
  readonly active: number;
  /** How many of them no renewal had held before. */
  readonly fresh: number;
}

export type Renewal =
  | { readonly missingLevel: undefined; readonly levels: readonly LevelPool[] }
  /** Nothing was written: a level has no puzzle in the stock. */
  | { readonly missingLevel: number };

/** The automatic renewal: the first of the month, unless there was one already. */
export async function refreshActivePool(store: Store, drawing: AutomaticDrawing): Promise<void> {
  if ((await store.renewalCountOf(monthOf(drawing.now))) === 0) await renew(store, drawing, 0);
}

/** The renewal by command: the next one of the month. */
export async function renewActivePool(store: Store, drawing: AutomaticDrawing): Promise<Renewal> {
  return renew(store, drawing, await store.renewalCountOf(monthOf(drawing.now)));
}

function monthOf(instant: Date): string {
  return zurichDay(instant).slice(0, MONTH_LENGTH);
}

/** A renewal of a taken ordinal is refused by the store, so a concurrent one stands (research 7). */
async function renew(store: Store, { random, now }: AutomaticDrawing, ordinal: number): Promise<Renewal> {
  const everActive = await store.everActivePuzzleIds();
  const puzzleIds: number[] = [];
  const levels: LevelPool[] = [];
  for (let level = 1; level <= TOP_LEVEL; level++) {
    const stock = await store.puzzlesOfLevel(level);
    if (stock.length === 0) return { missingLevel: level };
    const fresh = stock.filter((puzzle) => !everActive.has(puzzle.id));
    const used = stock.filter((puzzle) => everActive.has(puzzle.id));
    const picked = [...shuffled(fresh, random), ...shuffled(used, random)].slice(0, POOL_SIZE);
    puzzleIds.push(...picked.map((puzzle) => puzzle.id));
    levels.push({ level, active: picked.length, fresh: Math.min(fresh.length, POOL_SIZE) });
  }
  await store.insertRenewal({ month: monthOf(now), ordinal, puzzleIds, at: now });
  return { missingLevel: undefined, levels };
}

function shuffled(puzzles: readonly PoolPuzzle[], random: RandomIndex): readonly PoolPuzzle[] {
  const rest = [...puzzles];
  return puzzles.map(() => rest.splice(random(rest.length), 1)[0] as PoolPuzzle);
}
