import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../src/lib/server/daily/play.ts';
import { logExplanationView, RATING_RANGE, submitRating } from '../src/lib/server/logging.ts';
import { schedule } from '../src/lib/server/maintain/schedule.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from './store/storeContract.ts';

const AT = new Date('2027-01-04T07:00:00Z');
const TODAY = '2027-01-04';
const drawing = { random: () => 0, now: AT, log: () => {} };

describe('logging ratings and explanation views', () => {
  let store: MemoryStore;
  let player: number;
  let firstId: number;
  let setId: number;
  const play = () => currentPlay(store, { playerId: player, today: TODAY }, drawing);
  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) await store.insertPuzzle(puzzleRecord(level, 0), AT);
    await schedule(store, { from: TODAY, days: 1 }, { random: () => 0, now: AT });
    const set = await store.dailySetOn(TODAY);
    for (const position of [1, 2, 3, 4]) await store.setExplanation(set?.id ?? 0, position, 'Text.');
    await store.markReady(set?.id ?? 0, AT);
    setId = set?.id ?? 0;
    firstId = set?.puzzles[0]?.puzzleId ?? 0;
    player = await store.createPlayer(AT);
  });
  const answerFirst = async () => {
    await serve(store, await play(), { puzzleId: firstId, at: AT });
    await submitAnswer(store, await play(), { puzzleId: firstId, option: 1, at: AT });
  };

  it('rates 1 to 5', () => {
    assert.deepEqual(RATING_RANGE, { min: 1, max: 5 });
  });

  it('accepts a rating only after the answer and within the range; a later tap replaces it', async () => {
    assert.equal(await submitRating(store, await play(), { puzzleId: firstId, value: 3, at: AT }), false, 'not answered yet');
    await answerFirst();
    for (const value of [0, 6, 2.5]) assert.equal(await submitRating(store, await play(), { puzzleId: firstId, value, at: AT }), false);
    assert.equal(await store.ratingOf(player, firstId), undefined, 'skipping stores nothing');
    assert.equal(await submitRating(store, await play(), { puzzleId: firstId, value: 4, at: AT }), true);
    assert.equal(await submitRating(store, await play(), { puzzleId: firstId, value: 2, at: AT }), true);
    assert.equal(await store.ratingOf(player, firstId), 2);
    assert.equal(await store.ratingCountOfSet(setId), 1);
  });

  it('logs an explanation view once per player and puzzle, and only after the answer', async () => {
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), undefined);
    assert.equal(await store.explanationViewCountOfSet(setId), 0);
    await answerFirst();
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), 'Text.');
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), 'Text.');
    assert.equal(await store.explanationViewCountOfSet(setId), 1);
  });
});
