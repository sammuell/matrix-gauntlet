import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../src/lib/server/daily/play.ts';
import { logExplanationView, rate, rateAttempt, RATING_RANGE, skipAttempt, skipRating } from '../src/lib/server/logging.ts';
import { schedule } from '../src/lib/server/maintain/schedule.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { EXPLANATION } from './solutionFixture.ts';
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

  it('rates only after the answer and within the range, and closes the rating step', async () => {
    assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value: 3, at: AT }), { kind: 'refused' }, 'not answered yet');
    await answerFirst();
    for (const value of [0, 6, 2.5, Number.NaN]) assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value, at: AT }), { kind: 'refused' });
    assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value: 4, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), 4);
    assert.ok((await play()).attempts[0]?.ratingStepDoneAt !== null);
  });

  it('keeps the first rating or skip: a later one changes nothing and lands on the feedback', async () => {
    await answerFirst();
    assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value: 2, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value: 5, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await skipRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), 2);
    assert.equal(await store.ratingCountOfSet(setId), 1);
  });

  it('skips without storing a rating, and only after the answer', async () => {
    assert.deepEqual(await skipRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'refused' });
    await answerFirst();
    assert.deepEqual(await skipRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await rate(store, await play(), { puzzleId: firstId, value: 3, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), undefined, 'a skip is final too');
  });

  it('rates and skips any answered attempt, a run attempt too', async () => {
    const run = await store.startRun(player, AT);
    const served = await store.serveInRun({ runId: run?.id ?? 0, playerId: player, puzzleId: firstId, position: 1, at: AT });
    await store.answer(served.id, { option: 1, correct: true, at: AT });
    const [attempt] = await store.runAttempts(run?.id ?? 0);
    assert.ok(attempt !== undefined);
    assert.equal(await rateAttempt(store, attempt, { value: 9, at: AT }), false);
    assert.equal(await rateAttempt(store, attempt, { value: 4, at: AT }), true);
    assert.equal(await skipAttempt(store, attempt, AT), true);
    assert.equal(await store.ratingOf(player, firstId), 4);
  });

  it('logs an explanation view once per player and puzzle, and only after the rating step', async () => {
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), undefined);
    assert.equal(await store.explanationViewCountOfSet(setId), 0);
    await answerFirst();
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), undefined, 'not while the rating step is open');
    await skipRating(store, await play(), { puzzleId: firstId, at: AT });
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), EXPLANATION, 'from the stored solution block');
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), EXPLANATION);
    assert.equal(await store.explanationViewCountOfSet(setId), 1);
  });
});
