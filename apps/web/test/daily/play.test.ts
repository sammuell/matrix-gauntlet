import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, explanationOf, resultOf, serve, submitAnswer, viewOf, type Play } from '../../src/lib/server/daily/play.ts';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const START = new Date('2027-01-04T07:00:00Z');
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);
const TODAY = '2027-01-04';
/** puzzleRecord's answer is option 1 of 2. */
const CORRECT = 1;
const WRONG = 0;
const drawing = { random: () => 0, now: START, log: () => {} };

describe('daily play', () => {
  let store: MemoryStore;
  let player: number;
  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1]) await store.insertPuzzle(puzzleRecord(level, seed), START);
    await schedule(store, { from: '2027-01-03', days: 2 }, { random: () => 0, now: START });
    for (const day of ['2027-01-03', TODAY]) await store.markReady((await store.dailySetOn(day))?.id ?? 0, START);
    player = await store.createPlayer(START);
  });

  const play = () => currentPlay(store, { playerId: player, today: TODAY }, drawing);
  async function answerOnly(option: number, seconds: number): Promise<Play> {
    const now = await play();
    const view = viewOf(now, undefined);
    assert.equal(view.kind, 'puzzle');
    const puzzleId = now.set.puzzles[(view as { position: number }).position - 1]?.puzzleId ?? 0;
    await serve(store, now, { puzzleId, at: at(seconds - 30) });
    await submitAnswer(store, await play(), { puzzleId, option, at: at(seconds) });
    return play();
  }
  async function closeRatingStep(position: number, seconds: number): Promise<Play> {
    const now = await play();
    const puzzleId = now.set.puzzles[position - 1]?.puzzleId;
    const attempt = now.attempts.find((served) => served.puzzleId === puzzleId);
    await store.finishRatingStep(attempt?.id ?? 0, at(seconds));
    return play();
  }
  async function answerAndRate(option: number, seconds: number): Promise<Play> {
    const answered = await answerOnly(option, seconds);
    const position = answered.attempts.filter((attempt) => attempt.answeredAt !== null).length;
    return closeRatingStep(position, seconds + 5);
  }

  it("starts on puzzle 1 of today's set", async () => {
    const today = await play();
    assert.equal(today.set.day, TODAY);
    assert.deepEqual(viewOf(today, undefined), { kind: 'puzzle', position: 1 });
  });

  it('writes the served time once, so a reload keeps it', async () => {
    const today = await play();
    const first = await serve(store, today, { puzzleId: today.set.puzzles[0]?.puzzleId ?? 0, at: at(0) });
    const again = await serve(store, await play(), { puzzleId: today.set.puzzles[0]?.puzzleId ?? 0, at: at(60) });
    assert.equal(again.servedAt.toISOString(), first.servedAt.toISOString());
  });

  it('shows the feedback of an answered puzzle when asked for it, and the next puzzle otherwise', async () => {
    const after = await answerAndRate(CORRECT, 40);
    assert.deepEqual(viewOf(after, 1), { kind: 'feedback', position: 1 });
    assert.deepEqual(viewOf(after, undefined), { kind: 'puzzle', position: 2 });
    assert.deepEqual(viewOf(after, 3), { kind: 'puzzle', position: 2 }, 'an unanswered puzzle has no feedback');
  });

  it('shows the rating step after an answer, whatever position is asked for, until the player rates or skips', async () => {
    await store.setExplanation((await play()).set.id, 1, 'Each row counts up.');
    const answered = await answerOnly(WRONG, 40);
    for (const requested of [undefined, 1, 2]) assert.deepEqual(viewOf(answered, requested), { kind: 'rating', position: 1 });
    const firstId = answered.set.puzzles[0]?.puzzleId ?? 0;
    assert.equal(explanationOf(answered, firstId), undefined, 'no explanation behind the rating step');
    const rated = await closeRatingStep(1, 45);
    assert.deepEqual(viewOf(rated, 1), { kind: 'feedback', position: 1 });
    assert.deepEqual(viewOf(rated, undefined), { kind: 'puzzle', position: 2 });
    assert.ok(explanationOf(rated, firstId) !== undefined);
  });

  it('shows the result only once the fourth rating step is done, timed to the last answer', async () => {
    await answerAndRate(CORRECT, 40);
    await answerAndRate(WRONG, 100);
    await answerAndRate(CORRECT, 200);
    const answered = await answerOnly(CORRECT, 372);
    assert.deepEqual(viewOf(answered, undefined), { kind: 'rating', position: 4 });
    const done = await closeRatingStep(4, 900);
    assert.deepEqual(viewOf(done, undefined), { kind: 'result' });
    assert.equal(resultOf(done).seconds, 362, 'the rating step adds no time (FR-014)');
  });

  it('keeps the first answer and returns it for a second one', async () => {
    const today = await play();
    const puzzleId = today.set.puzzles[0]?.puzzleId ?? 0;
    await serve(store, today, { puzzleId, at: at(0) });
    assert.deepEqual(await submitAnswer(store, await play(), { puzzleId, option: WRONG, at: at(10) }), { kind: 'answered', position: 1 });
    assert.deepEqual(await submitAnswer(store, await play(), { puzzleId, option: CORRECT, at: at(20) }), { kind: 'answered', position: 1 });
    const [attempt] = (await play()).attempts;
    assert.deepEqual([attempt?.option, attempt?.correct], [WRONG, false]);
  });

  it('refuses an answer to a puzzle that is not the current one, or an option out of range', async () => {
    const today = await play();
    const [first, second] = today.set.puzzles;
    assert.deepEqual(await submitAnswer(store, today, { puzzleId: first?.puzzleId ?? 0, option: CORRECT, at: at(5) }), { kind: 'refused' }, 'not served yet');
    await serve(store, today, { puzzleId: first?.puzzleId ?? 0, at: at(0) });
    assert.deepEqual(await submitAnswer(store, await play(), { puzzleId: second?.puzzleId ?? 0, option: CORRECT, at: at(5) }), { kind: 'refused' });
    assert.deepEqual(await submitAnswer(store, await play(), { puzzleId: first?.puzzleId ?? 0, option: 2, at: at(5) }), { kind: 'refused' });
    assert.deepEqual(await submitAnswer(store, await play(), { puzzleId: first?.puzzleId ?? 0, option: Number.NaN, at: at(5) }), { kind: 'refused' }, 'a form sent with no option selected');
    assert.equal((await play()).attempts[0]?.answeredAt, null);
  });

  it('goes on after a wrong answer and reports count, time and marks', async () => {
    await answerAndRate(CORRECT, 40);
    await answerAndRate(WRONG, 100);
    await answerAndRate(CORRECT, 200);
    const done = await answerAndRate(CORRECT, 372);
    assert.deepEqual(viewOf(done, undefined), { kind: 'result' });
    assert.deepEqual(resultOf(done), { correct: 3, total: 4, seconds: 362, marks: [true, false, true, true] });
  });

  it("continues an unfinished play of yesterday's set, and offers no other day", async () => {
    const yesterday = await currentPlay(store, { playerId: player, today: '2027-01-03' }, drawing);
    await serve(store, yesterday, { puzzleId: yesterday.set.puzzles[0]?.puzzleId ?? 0, at: at(0) });
    assert.equal((await play()).set.day, '2027-01-03');
    assert.equal((await currentPlay(store, { playerId: player, today: '2027-01-05' }, drawing)).set.day, '2027-01-05');
  });

  it("keeps yesterday's set while its last rating step is open, so the player can still rate after midnight", async () => {
    const yesterday = () => currentPlay(store, { playerId: player, today: '2027-01-03' }, drawing);
    for (const [index, entry] of (await yesterday()).set.puzzles.entries()) {
      await serve(store, await yesterday(), { puzzleId: entry.puzzleId, at: at(index) });
      await submitAnswer(store, await yesterday(), { puzzleId: entry.puzzleId, option: CORRECT, at: at(index) });
      const attempt = (await yesterday()).attempts.find((served) => served.puzzleId === entry.puzzleId);
      if (index < 3) await store.finishRatingStep(attempt?.id ?? 0, at(index));
    }
    const afterMidnight = await play();
    assert.equal(afterMidnight.set.day, '2027-01-03');
    assert.deepEqual(viewOf(afterMidnight, undefined), { kind: 'rating', position: 4 });
  });
});
