import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HATCHING_SENTENCE, NOTICES, RATING_PURPOSE, RUN_HOW_TO_SOLVE, RUN_INTRO } from '../../src/lib/server/pageParts.ts';
import { BLOCKED_RUN_PAGE, runPage, type RunPage } from '../../src/lib/server/run/runPage.ts';
import type { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { CORRECT, WRONG, runner, stocked } from './fixture.ts';

describe('run page data', () => {
  let store: MemoryStore;
  let play: Awaited<ReturnType<typeof runner>>;
  beforeEach(async () => {
    store = await stocked();
    play = await runner(store);
  });
  const page = async <S extends RunPage['state']>(state: S, requestedPosition?: number) => {
    const data = await runPage(store, await play.state(), { requestedPosition, siteOrigin: 'https://example.org', drawing: play.drawing() });
    assert.equal(data.state, state);
    return data as Extract<RunPage, { state: S }>;
  };

  it('offers a start before the first run, and says when there can be none', async () => {
    const { intro, howToSolve } = await page('start');
    assert.deepEqual([intro, howToSolve], [RUN_INTRO, RUN_HOW_TO_SOLVE]);
    store = await stocked(9);
    play = await runner(store);
    await page('unavailable');
  });

  it('shows number, level and lives above the puzzle, and nothing private', async () => {
    await play.start();
    const data = await page('puzzle');
    assert.deepEqual([data.number, data.level, data.lives, data.hatching], [1, 'I', { left: 3, total: 3 }, undefined]);
    assert.deepEqual(data.puzzle.options.map((option) => option.name), ['Option A', 'Option B']);
    for (const secret of ['solved', '"answer"', 'blueprint', 'rules', 'correct', 'novelty']) assert.ok(!JSON.stringify(data).includes(secret), secret);
  });

  it('adds the hatching sentence to a puzzle with a hidden field', async () => {
    const hidden = await stocked(0);
    const { puzzleRecord } = await import('../store/storeContract.ts');
    for (let level = 1; level <= 10; level++) {
      for (const seed of [0, 1]) await hidden.insertPuzzle({ ...puzzleRecord(level, seed), hasHiddenField: true }, play.now());
    }
    store = hidden;
    play = await runner(store);
    await play.start();
    assert.equal((await page('puzzle')).hatching, HATCHING_SENTENCE);
  });

  it('asks for a rating without telling anything about the answer, lives included', async () => {
    await play.start();
    await play.answer(WRONG);
    const data = await page('rating', 1);
    assert.deepEqual(Object.keys(data).sort(), ['heading', 'purpose', 'puzzleId', 'scale', 'state']);
    assert.deepEqual([data.heading, data.purpose], ['Puzzle 1 · Level I', RATING_PURPOSE]);
  });

  it('gives the feedback after the rating step: headline, solved matrix, marks, lives, next', async () => {
    await play.start();
    await play.answer(WRONG);
    await play.skip();
    const data = await page('feedback', 1);
    assert.equal(data.headline, 'Wrong. The solution is B.');
    assert.equal(data.solvedMatrixSvg, '<svg>solved</svg>');
    assert.deepEqual(data.options.map((option) => option.marking), ['wrong', 'correct']);
    assert.deepEqual([data.lives, data.next, data.inProgress], [{ left: 2, total: 3 }, 'puzzle', true]);
    assert.equal(data.puzzleId, (await play.state()).attempts[0]?.puzzleId, 'to ask for the explanation');
    assert.ok(!('explanation' in data));
    assert.equal((await page('feedback')).number, 1, 'the run stays on the feedback until Next');
  });

  it('shows the stored comment of the attempt with its feedback', async () => {
    await play.start();
    await play.answer(CORRECT);
    await play.skip();
    assert.equal((await page('feedback', 1)).comment, undefined);
    await store.writeComment({ attemptId: (await play.state()).attempts[0]?.id ?? 0, text: 'fun', at: play.now() });
    assert.equal((await page('feedback', 1)).comment, 'fun');
  });

  it('says "Correct" and shows the next puzzle after Next', async () => {
    await play.start();
    await play.answer(CORRECT);
    await play.skip();
    assert.equal((await page('feedback', 1)).headline, 'Correct');
    await play.next();
    assert.deepEqual([(await page('puzzle')).number, (await page('puzzle')).level], [2, 'II']);
  });

  it('leads from the last feedback to the result', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    await play.answer(WRONG);
    await play.skip();
    assert.deepEqual([(await page('feedback', 3)).next, (await page('feedback', 3)).inProgress], ['result', false]);
    const result = await page('result');
    assert.equal(result.headline, 'No lives left. You made it to level I.');
    assert.deepEqual([result.time, result.levels], ['0:00', [{ level: 'I', tries: ['wrong', 'wrong', 'wrong'] }]]);
    assert.equal(result.shareText, 'Matrix Gauntlet 2027-01-05\nLevel I · 0:00\n🟥🟥🟥\nhttps://example.org');
  });

  it('words a won run with the lives left', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    for (let level = 1; level <= 10; level++) {
      await play.answer(CORRECT);
      await play.skip();
      if (level < 10) await play.next();
    }
    assert.equal((await page('result')).headline, 'You beat the Matrix Gauntlet with 1 life left.');
  });

  it('counts down what is left of the limit', async () => {
    await play.start();
    assert.equal((await page('puzzle')).remainingMs, 60_000);
    play.wait(45);
    assert.equal((await page('puzzle')).remainingMs, 15_000);
    play.wait(16);
    assert.equal((await page('puzzle')).remainingMs, 0, 'within the allowance');
  });

  it('says that time is up and marks only the solution', async () => {
    await play.start();
    play.wait(120);
    await page('rating');
    await play.skip();
    const data = await page('feedback', 1);
    assert.equal(data.headline, 'Time is up. The solution is B.');
    assert.deepEqual(data.options.map((option) => [option.marking, option.label]), [['other', null], ['correct', 'Solution']]);
    assert.deepEqual(data.lives, { left: 2, total: 3 });
  });

  it('shows the start again for an expired run', async () => {
    await play.start();
    play.wait(25 * 3600);
    await page('start', 1);
  });

  it('shows the same rating step whether or not the answer ended the run', async () => {
    await play.start();
    await play.answer(WRONG);
    const going = Object.keys(await page('rating'));
    await play.skip();
    await play.next();
    await play.play(WRONG);
    await play.answer(WRONG);
    assert.deepEqual(Object.keys(await page('rating')), going);
  });

  it('gives one row per level, with a mark per try in order', async () => {
    await play.start();
    await play.play(CORRECT);
    await play.play(WRONG);
    play.wait(100);
    await play.skip();
    await play.next();
    await play.play(CORRECT);
    await play.play(WRONG);
    assert.deepEqual((await page('result')).levels, [
      { level: 'I', tries: ['correct'] },
      { level: 'II', tries: ['wrong', 'timeUp', 'correct'] },
      { level: 'III', tries: ['wrong'] },
    ]);
  });

  it('says that progress needs cookies', () => {
    assert.deepEqual(BLOCKED_RUN_PAGE, { state: 'blocked', notice: NOTICES.cookiesBlocked });
  });
});
