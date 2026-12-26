import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, serve, submitAnswer } from '../src/lib/server/daily/play.ts';
import { closeDailyRating, closeRatingStep, logExplanationView, logRunExplanationView } from '../src/lib/server/logging.ts';
import { COMMENT_MAX_LENGTH } from '../src/lib/comment.ts';
import type { ExplanationView } from '../src/lib/server/store/store.ts';
import { CORRECT, WRONG, runner, stocked } from './run/fixture.ts';
import { todaysSet } from '../src/lib/server/daily/todaysSet.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { dailyPage } from '../src/lib/server/pageData.ts';
import { OVERLAY_JSON, UNFOLDED } from './solutionFixture.ts';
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
    await todaysSet(store, TODAY, { random: () => 0, now: AT, log: () => {} });
    const set = await store.dailySetOn(TODAY);
    setId = set?.id ?? 0;
    firstId = set?.puzzles[0]?.puzzleId ?? 0;
    player = await store.createPlayer(AT);
  });
  const answerFirst = async () => {
    await serve(store, await play(), { puzzleId: firstId, at: AT });
    await submitAnswer(store, await play(), { puzzleId: firstId, option: 1, at: AT });
  };

  for (const value of [1, 5]) {
    it(`accepts ${value}, an end of the rating range`, async () => {
      await answerFirst();
      assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value, at: AT }), { kind: 'done', position: 1 });
      assert.equal(await store.ratingOf(player, firstId), value);
    });
  }

  it('rates only after the answer and within the range, and closes the rating step', async () => {
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 3, at: AT }), { kind: 'refused' }, 'not answered yet');
    await answerFirst();
    for (const value of [0, 6, 2.5, Number.NaN]) assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value, at: AT }), { kind: 'refused' });
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 4, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), 4);
    assert.ok((await play()).attempts[0]?.ratingStepDoneAt !== null);
  });

  it('keeps what the first call sent, a grade or none: a later one changes nothing and lands on the feedback', async () => {
    await answerFirst();
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 2, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 5, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), 2);
    assert.equal(await store.ratingCountOfSet(setId), 1);
  });

  it('closes without a grade and stores no rating, and only after the answer', async () => {
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'refused' });
    await answerFirst();
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, at: AT }), { kind: 'done', position: 1 });
    assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 3, at: AT }), { kind: 'done', position: 1 });
    assert.equal(await store.ratingOf(player, firstId), undefined, 'final without a grade too');
  });

  it('closes the step of any answered attempt, a run attempt too', async () => {
    const run = await store.startRun(player, AT);
    const served = await store.serveInRun({ runId: run?.id ?? 0, playerId: player, puzzleId: firstId, position: 1, at: AT });
    await store.answer(served.id, { option: 1, correct: true, at: AT });
    const [attempt] = await store.runAttempts(run?.id ?? 0);
    assert.ok(attempt !== undefined);
    assert.equal(await closeRatingStep(store, attempt, { value: 9, at: AT }), false);
    assert.equal(await closeRatingStep(store, attempt, { value: 4, at: AT }), true);
    assert.equal(await closeRatingStep(store, attempt, { at: AT }), true);
    assert.equal(await store.ratingOf(player, firstId), 4);
  });

  describe('with a comment', () => {
    const LATER = new Date(AT.getTime() + 60_000);
    const TOO_LONG = 'x'.repeat(COMMENT_MAX_LENGTH + 1);
    const commentOfFirst = async () => store.commentOf((await play()).attempts[0]?.id ?? 0);
    beforeEach(answerFirst);

    it('stores it at the very time the step closed, so it counts as written before the solution', async () => {
      const times: Date[] = [];
      const write = store.writeComment.bind(store);
      store.writeComment = async (comment) => {
        times.push(comment.at);
        await write(comment);
      };
      await closeDailyRating(store, await play(), { puzzleId: firstId, value: 3, comment: 'unclear', at: LATER });
      assert.equal(await commentOfFirst(), 'unclear');
      assert.deepEqual([(await play()).attempts[0]?.ratingStepDoneAt, times], [LATER, [LATER]]);
    });

    it('stores it without a grade, and nothing for an empty one', async () => {
      await closeDailyRating(store, await play(), { puzzleId: firstId, comment: 'fun', at: AT });
      assert.equal(await commentOfFirst(), 'fun');
      const other = (await play()).set.puzzles[1]?.puzzleId ?? 0;
      await serve(store, await play(), { puzzleId: other, at: AT });
      await submitAnswer(store, await play(), { puzzleId: other, option: 1, at: AT });
      await closeDailyRating(store, await play(), { puzzleId: other, comment: '', at: AT });
      assert.equal(await store.commentOf((await play()).attempts[1]?.id ?? 0), undefined);
    });

    it('refuses one over the limit and leaves the step open, with no rating', async () => {
      assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, value: 3, comment: TOO_LONG, at: AT }), { kind: 'refused' });
      assert.deepEqual(await closeDailyRating(store, await play(), { puzzleId: firstId, comment: TOO_LONG, at: AT }), { kind: 'refused' });
      assert.equal((await play()).attempts[0]?.ratingStepDoneAt, null);
      assert.deepEqual([await store.ratingOf(player, firstId), await commentOfFirst()], [undefined, undefined]);
    });

    it('stores nothing from a second call, with a grade or without', async () => {
      await closeDailyRating(store, await play(), { puzzleId: firstId, value: 3, comment: 'first', at: AT });
      await closeDailyRating(store, await play(), { puzzleId: firstId, value: 5, comment: 'second', at: AT });
      await closeDailyRating(store, await play(), { puzzleId: firstId, comment: 'third', at: AT });
      assert.deepEqual([await store.ratingOf(player, firstId), await commentOfFirst()], [3, 'first']);
    });
  });

  it('logs an explanation view once per player and puzzle, and only after the rating step', async () => {
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), undefined);
    assert.equal(await store.explanationViewCountOfSet(setId), 0);
    await answerFirst();
    assert.equal(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), undefined, 'not while the rating step is open');
    await closeDailyRating(store, await play(), { puzzleId: firstId, at: AT });
    assert.deepEqual(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), UNFOLDED, 'from the stored solution block');
    assert.deepEqual(await logExplanationView(store, await play(), { puzzleId: firstId, at: AT }), UNFOLDED);
    assert.equal(await store.explanationViewCountOfSet(setId), 1);
  });
});

describe('logging explanation views of a run', () => {
  let store: MemoryStore;
  let play: Awaited<ReturnType<typeof runner>>;
  let views: ExplanationView[];
  beforeEach(async () => {
    store = await stocked();
    play = await runner(store);
    views = [];
    const view = store.viewExplanation.bind(store);
    store.viewExplanation = async (entry) => {
      views.push(entry);
      await view(entry);
    };
    await play.start();
  });

  const unfold = async (puzzleId: number) => logRunExplanationView(store, await play.state(), { puzzleId, at: AT });

  it('refuses an open puzzle, an open rating step and a puzzle of another run, storing nothing', async () => {
    const puzzleId = await play.puzzleId();
    assert.equal(await unfold(puzzleId), undefined, 'not answered');
    await play.answer(WRONG);
    assert.equal(await unfold(puzzleId), undefined, 'rating step open');
    await play.closeStep();
    assert.equal(await unfold(puzzleId + 1000), undefined, 'not in the run');
    assert.deepEqual(views, []);
  });

  it('shows it after an answer and the rating step, logged without a daily set', async () => {
    const puzzleId = await play.puzzleId();
    await play.answer(CORRECT);
    await play.closeStep();
    assert.deepEqual(await unfold(puzzleId), UNFOLDED);
    assert.deepEqual(views, [{ playerId: play.player, puzzleId, dailySetId: null, at: AT }]);
  });

  it('shows it after a timeout, and on the last puzzle of a finished run', async () => {
    await play.play(WRONG);
    await play.play(WRONG);
    const puzzleId = await play.puzzleId();
    play.wait(60 * 60);
    await play.state();
    await play.closeStep();
    assert.equal((await play.state()).run?.outcome, 'failed');
    assert.deepEqual(await unfold(puzzleId), UNFOLDED);
  });
});

describe('the layer matrices of a stroke overlay', () => {
  it('come with the unfolded explanation and are in no page before it', async () => {
    const store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) await store.insertPuzzle({ ...puzzleRecord(level, 0), solution: OVERLAY_JSON }, AT);
    await todaysSet(store, TODAY, { random: () => 0, now: AT, log: () => {} });
    const puzzleId = (await store.dailySetOn(TODAY))?.puzzles[0]?.puzzleId ?? 0;
    const playerId = await store.createPlayer(AT);
    const play = () => currentPlay(store, { playerId, today: TODAY }, drawing);
    await serve(store, await play(), { puzzleId, at: AT });
    await submitAnswer(store, await play(), { puzzleId, option: 1, at: AT });
    await closeDailyRating(store, await play(), { puzzleId, at: AT });
    const page = await dailyPage(store, await play(), { requestedDay: undefined, requestedPosition: 1, siteOrigin: 'https://example.test', now: AT });
    assert.equal(JSON.stringify(page).includes('<line'), false);
    const unfolded = await logExplanationView(store, await play(), { puzzleId, at: AT });
    assert.equal(unfolded?.layerMatrices.length, 2);
    assert.match(unfolded?.layerMatrices[0] ?? '', /^<svg .*<line /);
  });
});
