import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../../src/lib/server/daily/play.ts';
import { logExplanationView, rate, skipRating } from '../../src/lib/server/logging.ts';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
import { stats } from '../../src/lib/server/maintain/stats.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-04T07:00:00Z');
const drawing = { random: () => 0, now: AT, log: () => {} };

const playOf = (store: MemoryStore, player: number, day: string) => currentPlay(store, { playerId: player, today: day }, drawing);

/** Answers the player's current puzzle and returns its id; its rating step stays open. */
async function answerCurrent(store: MemoryStore, player: number, day: string): Promise<number> {
  const play = await playOf(store, player, day);
  const puzzleId = play.set.puzzles.find((puzzle) => !play.attempts.some((attempt) => attempt.puzzleId === puzzle.puzzleId && attempt.answeredAt !== null))?.puzzleId ?? 0;
  await serve(store, play, { puzzleId, at: AT });
  await submitAnswer(store, await playOf(store, player, day), { puzzleId, option: 1, at: AT });
  return puzzleId;
}

async function answerAndSkip(store: MemoryStore, player: number, day: string, count: number): Promise<void> {
  for (let index = 0; index < count; index++) {
    const puzzleId = await answerCurrent(store, player, day);
    await skipRating(store, await playOf(store, player, day), { puzzleId, at: AT });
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
    await answerAndSkip(store, returning, '2027-01-03', 4);
    for (const player of [returning, finishing, browsing]) await store.recordVisit(player, '2027-01-04');
    await answerAndSkip(store, returning, '2027-01-04', 1);
    const firstId = await answerCurrent(store, finishing, '2027-01-04');
    await rate(store, await playOf(store, finishing, '2027-01-04'), { puzzleId: firstId, value: 3, at: AT });
    await logExplanationView(store, await playOf(store, finishing, '2027-01-04'), { puzzleId: firstId, at: AT });
    await answerAndSkip(store, finishing, '2027-01-04', 3);

    const report = await stats(store, { from: '2027-01-03', to: '2027-01-05', now: AT });
    assert.deepEqual(report, {
      ok: true,
      lines: [
        'day         set        visited  started  finished  returned  ratings  explanations  runs  runners  won  failed  expired',
        '2027-01-03  scheduled        1        1         1         0        0             0     0        0    0       0        0',
        '2027-01-04  scheduled        3        2         1         1        1             1     0        0    0       0        0',
        '2027-01-05  none             0        0         0         0        0             0     0        0    0       0        0',
      ],
    });
  });

  it('counts runs on the Swiss day they started, an idle one as expired', async () => {
    const store = new MemoryStore();
    const [first, second] = [await store.createPlayer(AT), await store.createPlayer(AT)];
    for (const outcome of ['won', 'failed', 'expired'] as const) {
      const run = await store.startRun(first, AT);
      await store.endRun(run?.id ?? 0, outcome, AT);
    }
    await store.startRun(first, AT);
    // Already the next day in Zurich.
    await store.startRun(second, new Date('2027-01-04T23:30:00Z'));

    const counts = async (now: Date) => (await stats(store, { from: '2027-01-04', to: '2027-01-05', now })).lines.slice(1).map((line) => line.split(/ +/).slice(-5).map(Number));
    assert.deepEqual(await counts(new Date('2027-01-05T06:00:00Z')), [[4, 1, 1, 1, 1], [1, 1, 0, 0, 0]]);
    assert.deepEqual(await counts(new Date('2027-01-07T00:00:00Z')), [[4, 1, 1, 1, 2], [1, 1, 0, 0, 1]]);
  });

  it('refuses a range that ends before it starts', async () => {
    assert.equal((await stats(new MemoryStore(), { from: '2027-01-05', to: '2027-01-04', now: AT })).ok, false);
  });
});
