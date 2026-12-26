/** A memory store with a stock of every level, and a player, for tests of the run. */

import { currentRun, answerRun, closeRunRating, nextPuzzle, startRun } from '../../src/lib/server/run/runPlay.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';
import { after, SERVED } from './attempts.ts';

export const CORRECT = 1;
export const WRONG = 0;
const NOVELTIES = ['constant', 'progression', 'rotation'];
/** Puzzles per level: more than one run can use of one level. */
const PER_LEVEL = 6;

export async function stocked(levels = 10): Promise<MemoryStore> {
  const store = new MemoryStore();
  for (let level = 1; level <= levels; level++) {
    for (let seed = 0; seed < PER_LEVEL; seed++) {
      await store.insertPuzzle({ ...puzzleRecord(level, seed), noveltyName: NOVELTIES[seed % NOVELTIES.length] ?? '' }, SERVED);
    }
  }
  return store;
}

/** A player in a run, acting at a settable time. */
export async function runner(store: MemoryStore) {
  const player = await store.createPlayer(SERVED);
  let now = SERVED;
  const drawing = () => ({ random: () => 0, now, log: () => {} });
  const state = () => currentRun(store, player, drawing());
  const puzzleId = async () => (await state()).attempts.at(-1)?.puzzleId ?? 0;
  const start = () => startRun(store, player, drawing());
  const answer = async (option: number) => answerRun(store, await state(), { puzzleId: await puzzleId(), option, at: now });
  const closeStep = async () => closeRunRating(store, await state(), { puzzleId: await puzzleId(), at: now });
  const next = async () => nextPuzzle(store, await state(), drawing());
  /** Answers the open puzzle, closes the rating step without a grade and goes on. */
  const play = async (option: number) => {
    await answer(option);
    await closeStep();
    await next();
  };
  return { player, drawing, state, puzzleId, start, answer, closeStep, next, play, wait: (seconds: number) => { now = after(seconds, now); }, now: () => now };
}
