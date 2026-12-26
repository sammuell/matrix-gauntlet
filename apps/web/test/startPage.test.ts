import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../src/lib/server/daily/play.ts';
import { closeDailyRating } from '../src/lib/server/logging.ts';
import { startPage } from '../src/lib/server/startPage.ts';
import type { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { after, SERVED } from './run/attempts.ts';
import { CORRECT, WRONG, runner, stocked } from './run/fixture.ts';

const DAY = 24 * 3600;

describe('start page', () => {
  let store: MemoryStore;
  let play: Awaited<ReturnType<typeof runner>>;
  beforeEach(async () => {
    store = await stocked();
    play = await runner(store);
  });
  const cards = async (now = play.now()) => (await startPage(store, play.player, { ...play.drawing(), now })).cards;
  const daily = async (now?: Date) => (await cards(now))[0];
  const run = async () => (await cards())[1];

  /** Answers and rates the next daily puzzles, one second apart. */
  async function playDaily(count: number, at = SERVED): Promise<void> {
    const state = () => currentPlay(store, { playerId: play.player, today: '2027-01-05' }, { ...play.drawing(), now: at });
    for (let index = 0; index < count; index++) {
      const { set, attempts } = await state();
      const puzzleId = set.puzzles.find((puzzle) => !attempts.some((attempt) => attempt.puzzleId === puzzle.puzzleId))?.puzzleId ?? 0;
      await serve(store, await state(), { puzzleId, at: after(index, at) });
      await submitAnswer(store, await state(), { puzzleId, option: CORRECT, at: after(index + 1, at) });
      await closeDailyRating(store, await state(), { puzzleId, at: after(index + 1, at) });
    }
  }

  it('offers both ways to play as new, drawing no daily set', async () => {
    assert.deepEqual((await cards()).map(({ href, state, lives }) => [href, state, lives]), [['/daily', 'New', undefined], ['/run', 'New', undefined]]);
    assert.equal(await store.dailySetOn('2027-01-05'), undefined);
  });

  it('shows how far the daily puzzles are, then the result', async () => {
    await playDaily(2);
    assert.equal((await daily())?.state, '2/4 done');
    await playDaily(2, after(2));
    assert.equal((await daily())?.state, '4/4 in 0:04');
    assert.equal((await daily(after(DAY)))?.state, 'New');
  });

  it('keeps showing an unfinished set of yesterday', async () => {
    await playDaily(1);
    assert.equal((await daily(after(DAY)))?.state, '1/4 done');
  });

  it('shows level and lives of the run in progress', async () => {
    await play.start();
    await play.play(CORRECT);
    await play.play(WRONG);
    assert.deepEqual([(await run())?.state, (await run())?.lives], ['Level II', { left: 2, total: 3 }]);
  });

  it('tells nothing about an answer whose rating step is open, even the last one', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    await play.answer(WRONG);
    assert.deepEqual([(await run())?.state, (await run())?.lives], ['Level I', { left: 1, total: 3 }]);
  });

  it('shows a finished or expired run as new', async () => {
    await play.start();
    for (let miss = 0; miss < 3; miss++) await play.play(WRONG);
    assert.deepEqual([(await run())?.state, (await run())?.lives], ['New', undefined]);
    await play.start();
    play.wait(DAY + 1);
    assert.equal((await run())?.state, 'New');
  });

  it('shows both as new to a browser without a player', async () => {
    assert.deepEqual((await startPage(store, undefined, play.drawing())).cards.map((card) => card.state), ['New', 'New']);
  });
});
