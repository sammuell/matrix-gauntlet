import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COMMENT_MAX_LENGTH } from '../src/lib/comment.ts';
import { goesOn, isTooLong, saveComment, sentComment, sentText } from '../src/lib/server/comments.ts';
import { playOn, serve, submitAnswer } from '../src/lib/server/daily/play.ts';
import { dailyFeedback, runFeedback } from '../src/lib/server/feedbackAccess.ts';
import { closeDailyRating } from '../src/lib/server/logging.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { CORRECT, WRONG, runner, stocked } from './run/fixture.ts';
import { puzzleRecord } from './store/storeContract.ts';

function formOf(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}

const AT = new Date('2027-01-04T07:00:00Z');
const LONGEST = 'x'.repeat(COMMENT_MAX_LENGTH);

describe('the comment a form sends', () => {
  it('counts a line break once, as the text box does, and refuses only what is over the limit', () => {
    const broken = `${'x'.repeat(COMMENT_MAX_LENGTH - 1)}\r\n`;
    assert.equal(sentText(formOf({ comment: broken })).length, COMMENT_MAX_LENGTH);
    assert.deepEqual([LONGEST, `${LONGEST}x`].map(isTooLong), [false, true]);
  });

  it('is kept as written, except that only white space is no text', () => {
    assert.equal(sentText(formOf({ comment: '  a\r\n\r\nb ' })), '  a\n\nb ');
    assert.equal(sentText(formOf({ comment: ' \r\n\t' })), '');
    assert.equal(sentText(formOf({})), '');
  });

  it('is unchanged when it equals the one shown, or was not sent', () => {
    const isChanged = (fields: Record<string, string>) => sentComment(formOf(fields)).isChanged;
    assert.equal(isChanged({ comment: 'a\r\nb', shown: 'a\r\nb' }), false);
    assert.equal(isChanged({ comment: '  ', shown: '' }), false);
    assert.equal(isChanged({ shown: 'a' }), false);
    assert.equal(isChanged({ comment: '', shown: 'a' }), true);
    assert.equal(isChanged({ comment: 'b', shown: 'a' }), true);
  });
});

/** What both modes do with a comment on a feedback page. */
function savingRules(name: string, prepare: () => Promise<{ store: MemoryStore; feedback: () => Promise<Parameters<typeof saveComment>[1]>; closeRatingStep: () => Promise<unknown> }>): void {
  describe(`saving a comment, ${name}`, () => {
    let store: MemoryStore;
    let feedback: Awaited<ReturnType<typeof prepare>>['feedback'];
    let closeRatingStep: () => Promise<unknown>;
    beforeEach(async () => {
      ({ store, feedback, closeRatingStep } = await prepare());
    });
    const save = async (comment: string, shown = '') => saveComment(store, await feedback(), { comment: sentComment(formOf({ comment, shown })), at: AT });

    it('is refused while the rating step is open; "next" goes on without it', async () => {
      const outcome = await save('early');
      assert.deepEqual([outcome, goesOn(outcome)], [{ kind: 'notAccepted' }, true]);
      await closeRatingStep();
      assert.equal(await store.commentOf((await feedback())?.id ?? 0), undefined);
    });

    it('stores, replaces and removes', async () => {
      await closeRatingStep();
      const id = (await feedback())?.id ?? 0;
      assert.deepEqual(await save('B fits too'), { kind: 'saved', text: 'B fits too' });
      assert.deepEqual(await save('B fits too!', 'B fits too'), { kind: 'saved', text: 'B fits too!' });
      assert.equal(await store.commentOf(id), 'B fits too!');
      assert.deepEqual(await save(' ', 'B fits too!'), { kind: 'saved', text: '' });
      assert.equal(await store.commentOf(id), undefined);
    });

    it('writes nothing for an unchanged text, so an older tab keeps a newer comment', async () => {
      await closeRatingStep();
      await save('newer');
      assert.deepEqual(await save('', ''), { kind: 'saved', text: 'newer' });
      assert.deepEqual(await save('old', 'old'), { kind: 'saved', text: 'newer' });
    });

    it('refuses a text over the limit, and "next" waits (FR-022)', async () => {
      await closeRatingStep();
      const outcome = await save(`${LONGEST}x`);
      assert.deepEqual([outcome, goesOn(outcome)], [{ kind: 'tooLong' }, false]);
      assert.equal(await store.commentOf((await feedback())?.id ?? 0), undefined);
    });
  });
}

async function answeredDaily() {
  const store = new MemoryStore();
  for (const level of [1, 3, 5, 7]) for (const seed of [0, 1, 2]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
  const playerId = await store.createPlayer(AT);
  const play = (today = '2027-01-04') => playOn(store, { playerId, today, requestedDay: '2027-01-04' }, { random: () => 0, now: AT, log: () => {} });
  const puzzleIds = (await play()).set.puzzles.map((puzzle) => puzzle.puzzleId);
  const answer = async (puzzleId: number) => {
    await serve(store, await play(), { puzzleId, at: AT });
    await submitAnswer(store, await play(), { puzzleId, option: CORRECT, at: AT });
  };
  const closeStep = async (puzzleId: number) => closeDailyRating(store, await play(), { puzzleId, at: AT });
  return { store, play, puzzleIds, answer, closeStep };
}

savingRules('daily', async () => {
  const { store, play, puzzleIds: [first = 0], answer, closeStep } = await answeredDaily();
  await answer(first);
  return { store, feedback: async () => dailyFeedback(await play(), first), closeRatingStep: () => closeStep(first) };
});

savingRules('run', async () => {
  const store = await stocked();
  const run = await runner(store);
  await run.start();
  await run.answer(WRONG);
  const puzzleId = await run.puzzleId();
  return { store, feedback: async () => runFeedback(await run.state(), puzzleId), closeRatingStep: run.closeStep };
});

describe('whose feedback takes a comment (FR-011)', () => {
  it("is a finished set's through the day after its day", async () => {
    const { play, puzzleIds, answer, closeStep } = await answeredDaily();
    for (const puzzleId of puzzleIds) {
      await answer(puzzleId);
      await closeStep(puzzleId);
    }
    const [first = 0] = puzzleIds;
    assert.ok(dailyFeedback(await play('2027-01-05'), first) !== undefined);
    assert.equal(dailyFeedback(await play('2027-01-06'), first), undefined);
    assert.equal(dailyFeedback(await play(), 9999), undefined, 'not of the set');
  });

  it('is not that of an expired run or of a puzzle of another one', async () => {
    const run = await runner(await stocked());
    await run.start();
    const puzzleId = await run.puzzleId();
    await run.answer(CORRECT);
    await run.closeStep();
    assert.ok(runFeedback(await run.state(), puzzleId) !== undefined);
    assert.equal(runFeedback(await run.state(), 9999), undefined);
    run.wait(25 * 3600);
    assert.equal(runFeedback(await run.state(), puzzleId), undefined);
  });
});
