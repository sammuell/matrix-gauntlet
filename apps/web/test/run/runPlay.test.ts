import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COMMENT_MAX_LENGTH } from '../../src/lib/comment.ts';
import { levelOf, livesLeft } from '../../src/lib/server/run/runRules.ts';
import { answerRun, closeRunRating, endRunEarly, isRunAvailable, nextPuzzle, timeOutRun } from '../../src/lib/server/run/runPlay.ts';
import type { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { after, SERVED } from './attempts.ts';
import { CORRECT, WRONG, runner, stocked } from './fixture.ts';

const REFUSED = { kind: 'refused' };

describe('playing a run', () => {
  let store: MemoryStore;
  let play: Awaited<ReturnType<typeof runner>>;
  beforeEach(async () => {
    store = await stocked();
    play = await runner(store);
  });
  const levelOfPuzzle = async () => (await store.publicPuzzle(await play.puzzleId()))?.level;

  it('serves nothing until the run is started', async () => {
    assert.deepEqual(await play.state(), { run: undefined, attempts: [] });
  });

  it('starts on level I with puzzle 1, once', async () => {
    await play.start();
    await play.start();
    const { run, attempts } = await play.state();
    assert.equal(run?.outcome, null);
    assert.deepEqual(attempts.map((attempt) => [attempt.position, attempt.answeredAt]), [[1, null]]);
    assert.equal(await levelOfPuzzle(), 1);
  });

  it('counts the first answer to the open puzzle only', async () => {
    await play.start();
    const shown = await play.state();
    assert.deepEqual(await answerRun(store, shown, { puzzleId: 999, option: CORRECT, at: play.now() }), REFUSED);
    assert.deepEqual(await answerRun(store, shown, { puzzleId: await play.puzzleId(), option: 7, at: play.now() }), REFUSED);
    assert.deepEqual(await play.answer(CORRECT), { kind: 'done', position: 1 });
    assert.deepEqual(await play.answer(WRONG), { kind: 'done', position: 1 });
    assert.equal((await play.state()).attempts[0]?.correct, true);
  });

  it('goes up a level for a correct answer and stays after a wrong one, with another novelty', async () => {
    await play.start();
    await play.play(CORRECT);
    assert.equal(await levelOfPuzzle(), 2);
    const missed = await store.storedPuzzle(await play.puzzleId());
    await play.play(WRONG);
    const { attempts } = await play.state();
    assert.deepEqual([levelOf(attempts), livesLeft(attempts), await levelOfPuzzle()], [2, 2, 2]);
    assert.notEqual((await store.storedPuzzle(await play.puzzleId()))?.noveltyName, missed?.noveltyName);
  });

  it('serves the next puzzle only after the rating step, and only once', async () => {
    await play.start();
    await play.next();
    await play.answer(CORRECT);
    await play.next();
    assert.equal((await play.state()).attempts.length, 1);
    await play.closeStep();
    await play.next();
    await play.next();
    assert.equal((await play.state()).attempts.length, 2);
  });

  it('is won with the correct answer on level X', async () => {
    await play.start();
    for (let level = 1; level <= 10; level++) await play.play(CORRECT);
    const { run, attempts } = await play.state();
    assert.deepEqual([run?.outcome, attempts.length], ['won', 10]);
  });

  it('fails with the last life, and a new run can start', async () => {
    await play.start();
    for (let miss = 0; miss < 3; miss++) await play.play(WRONG);
    const { run, attempts } = await play.state();
    assert.deepEqual([run?.outcome, attempts.length], ['failed', 3]);
    await play.start();
    assert.deepEqual([(await play.state()).run?.outcome, (await play.state()).attempts.length], [null, 1]);
  });

  it('replaces nothing when a next puzzle is asked for twice at once', async () => {
    await play.start();
    await play.answer(CORRECT);
    await play.closeStep();
    const shown = await play.state();
    await nextPuzzle(store, shown, play.drawing());
    await nextPuzzle(store, shown, { ...play.drawing(), random: () => 1 });
    assert.equal((await play.state()).attempts.length, 2);
  });

  const lastAttempt = async () => (await play.state()).attempts.at(-1);
  const timeOut = async () => timeOutRun(store, await play.state(), { puzzleId: await play.puzzleId(), at: play.now() });

  it('accepts an answer within the allowance after the limit', async () => {
    await play.start();
    play.wait(62);
    await play.answer(CORRECT);
    assert.deepEqual([(await lastAttempt())?.correct, (await lastAttempt())?.timedOut], [true, false]);
  });

  it('turns a late answer into a timeout at the deadline, which costs a life', async () => {
    await play.start();
    play.wait(63);
    assert.deepEqual(await play.answer(CORRECT), { kind: 'done', position: 1 });
    const attempt = await lastAttempt();
    assert.deepEqual([attempt?.timedOut, attempt?.correct, attempt?.option, attempt?.answeredAt, attempt?.ratingStepDoneAt], [true, false, null, after(60), null]);
    assert.equal(livesLeft((await play.state()).attempts), 2);
  });

  it('times out on request from the limit on, not before', async () => {
    await play.start();
    play.wait(59);
    assert.deepEqual(await timeOut(), REFUSED);
    play.wait(1);
    assert.deepEqual(await timeOut(), { kind: 'done', position: 1 });
    assert.deepEqual(await timeOut(), { kind: 'done', position: 1 });
    assert.equal((await lastAttempt())?.timedOut, true);
  });

  it('fails with the third life lost to the clock', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    play.wait(100);
    assert.equal((await play.state()).run?.outcome, 'failed');
  });

  it('expires after 24 hours without an action, also when the last life would be lost', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    play.wait(24 * 3600 + 1);
    const { run, attempts } = await play.state();
    assert.deepEqual([run?.outcome, attempts.at(-1)?.timedOut], ['expired', true]);
    await play.start();
    assert.equal((await play.state()).run?.outcome, null);
  });

  it('counts the 24 hours from the last answer, rating or next puzzle', async () => {
    await play.start();
    await play.answer(CORRECT);
    play.wait(20 * 3600);
    await play.closeStep();
    play.wait(20 * 3600);
    await play.next();
    play.wait(30);
    await play.answer(CORRECT);
    assert.equal((await play.state()).run?.outcome, null);
    assert.deepEqual((await play.state()).run?.lastActionAt, play.now());
  });

  it('ends early on request: the open puzzle timed out, a new run free to start', async () => {
    await play.start();
    play.wait(10);
    await endRunEarly(store, await play.state(), play.now());
    const { run, attempts } = await play.state();
    assert.deepEqual([run?.outcome, attempts[0]?.timedOut, attempts[0]?.answeredAt], ['expired', true, after(10, SERVED)]);
    await play.start();
    assert.equal((await play.state()).attempts.length, 1);
    assert.notEqual((await play.state()).run?.id, run?.id);
  });

  it('draws from the active pool only, filling it first', async () => {
    await play.start();
    const active = (await store.activePool()).map((puzzle) => puzzle.id);
    assert.ok(active.includes(await play.puzzleId()));
  });

  it('draws the day\'s daily set first and never takes one of its puzzles', async () => {
    await play.start();
    const set = await store.dailySetOn('2027-01-05');
    assert.ok(set !== undefined);
    for (let level = 1; level <= 7; level++) {
      assert.ok(!set.puzzles.map((entry) => entry.puzzleId).includes(await play.puzzleId()));
      await play.play(CORRECT);
    }
  });

  it('closes the open rating step when a decided run is ended', async () => {
    await play.start();
    await play.play(WRONG);
    await play.play(WRONG);
    await play.answer(WRONG);
    await endRunEarly(store, await play.state(), play.now());
    const { run, attempts } = await play.state();
    assert.deepEqual([run?.outcome, attempts[2]?.ratingStepDoneAt], ['failed', play.now()]);
  });

  it('serves puzzle 1 into a run left without one', async () => {
    const run = await store.startRun(play.player, play.now());
    await play.start();
    const state = await play.state();
    assert.deepEqual([state.run?.id, state.attempts.map((attempt) => attempt.position)], [run?.id, [1]]);
  });

  it('cannot start while a level has no puzzle', async () => {
    const short = await stocked(9);
    const other = await runner(short);
    assert.equal(await isRunAvailable(short, other.drawing()), false);
    await other.start();
    assert.equal((await other.state()).run, undefined);
  });
});

describe('closing the rating step of a run with a comment', () => {
  const comments = async (value: number | undefined, comment: string, { wait = 0 } = {}) => {
    const store = await stocked();
    const play = await runner(store);
    await play.start();
    if (wait > 0) play.wait(wait);
    else await play.answer(WRONG);
    const outcome = await closeRunRating(store, await play.state(), { puzzleId: await play.puzzleId(), value, comment, at: play.now() });
    const [attempt] = (await play.state()).attempts;
    return { kind: outcome.kind, closed: attempt?.ratingStepDoneAt !== null, stored: await store.commentOf(attempt?.id ?? 0) };
  };

  it('stores it with a grade and without, also after a timeout', async () => {
    const expected = { kind: 'done', closed: true, stored: 'B fits too' };
    assert.deepEqual(await comments(3, 'B fits too'), expected);
    assert.deepEqual(await comments(undefined, 'B fits too'), expected);
    assert.deepEqual(await comments(undefined, 'B fits too', { wait: 60 * 60 }), expected);
  });

  it('refuses one over the limit and leaves the step open', async () => {
    assert.deepEqual(await comments(3, 'x'.repeat(COMMENT_MAX_LENGTH + 1)), { kind: 'refused', closed: false, stored: undefined });
  });
});
