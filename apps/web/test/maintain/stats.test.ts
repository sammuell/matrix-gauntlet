import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../../src/lib/server/daily/play.ts';
import { logExplanationView, submitRating } from '../../src/lib/server/logging.ts';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
import { stats } from '../../src/lib/server/maintain/stats.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-04T07:00:00Z');
const drawing = { random: () => 0, now: AT, log: () => {} };

async function answer(store: MemoryStore, player: number, day: string, count: number): Promise<void> {
  for (let index = 0; index < count; index++) {
    const play = await currentPlay(store, { playerId: player, today: day }, drawing);
    const puzzleId = play.set.puzzles[index]?.puzzleId ?? 0;
    await serve(store, play, { puzzleId, at: AT });
    await submitAnswer(store, await currentPlay(store, { playerId: player, today: day }, drawing), { puzzleId, option: 1, at: AT });
  }
}

describe('stats', () => {
  it('counts per day: kind, visited, started, finished, returned, ratings and explanations opened', async () => {
    const store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
    await schedule(store, { from: '2027-01-03', days: 2 }, { random: () => 0, now: AT });
    for (const day of ['2027-01-03', '2027-01-04']) {
      const set = await store.dailySetOn(day);
      for (const position of [1, 2, 3, 4]) await store.setExplanation(set?.id ?? 0, position, 'Text.');
      await store.markReady(set?.id ?? 0, AT);
    }
    const [returning, finishing, browsing] = [await store.createPlayer(AT), await store.createPlayer(AT), await store.createPlayer(AT)];
    await store.recordVisit(returning, '2027-01-03');
    await answer(store, returning, '2027-01-03', 4);
    for (const player of [returning, finishing, browsing]) await store.recordVisit(player, '2027-01-04');
    await answer(store, returning, '2027-01-04', 1);
    await answer(store, finishing, '2027-01-04', 4);
    const play = await currentPlay(store, { playerId: finishing, today: '2027-01-04' }, drawing);
    const firstId = play.set.puzzles[0]?.puzzleId ?? 0;
    await submitRating(store, play, { puzzleId: firstId, value: 3, at: AT });
    await logExplanationView(store, play, { puzzleId: firstId, at: AT });

    const report = await stats(store, { from: '2027-01-03', to: '2027-01-05' });
    assert.deepEqual(report, {
      ok: true,
      lines: [
        'day         set        visited  started  finished  returned  ratings  explanations',
        '2027-01-03  scheduled        1        1         1         0        0             0',
        '2027-01-04  scheduled        3        2         1         1        1             1',
        '2027-01-05  none             0        0         0         0        0             0',
      ],
    });
  });

  it('refuses a range that ends before it starts', async () => {
    assert.equal((await stats(new MemoryStore(), { from: '2027-01-05', to: '2027-01-04' })).ok, false);
  });
});
