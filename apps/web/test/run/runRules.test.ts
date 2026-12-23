import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { deadlineOf, hasTimedOut, isExpired, isLate, levelOf, livesLeft, missedPuzzleId, outcomeAfter, TIME_LIMITS_SECONDS, totalSeconds } from '../../src/lib/server/run/runRules.ts';
import { after, correct, open, SERVED, wrong } from './attempts.ts';

const nineCorrect = Array.from({ length: 9 }, (_, index) => correct(index + 1));

describe('run rules', () => {
  it('starts on level I with 3 lives', () => {
    assert.deepEqual([levelOf([]), livesLeft([])], [1, 3]);
    assert.deepEqual([levelOf([open(1)]), livesLeft([open(1)])], [1, 3], 'an open puzzle costs nothing');
  });

  it('goes up a level for a correct answer and costs a life for a wrong one', () => {
    const attempts = [correct(1), wrong(2), correct(3)];
    assert.deepEqual([levelOf(attempts), livesLeft(attempts)], [3, 2]);
  });

  it('names the missed puzzle only while the last answer was wrong', () => {
    assert.equal(missedPuzzleId([correct(1), wrong(2)]), 102);
    assert.equal(missedPuzzleId([wrong(1), correct(2)]), undefined);
    assert.equal(missedPuzzleId([]), undefined);
  });

  it('is won with the correct answer on level X and lost with the last life', () => {
    assert.equal(outcomeAfter(nineCorrect), undefined);
    assert.equal(outcomeAfter([...nineCorrect, correct(10)]), 'won');
    assert.equal(levelOf([...nineCorrect, correct(10)]), 10);
    assert.equal(outcomeAfter([wrong(1), wrong(2)]), undefined);
    assert.equal(outcomeAfter([wrong(1), wrong(2), wrong(3)]), 'failed');
  });

  it('adds up the time from first shown to the answer', () => {
    assert.equal(totalSeconds([correct(1, 20), wrong(2, 45), open(3)]), 65);
  });

  it('gives each of the ten levels a longer time limit than the one before', () => {
    assert.equal(TIME_LIMITS_SECONDS.length, 10);
    for (const [index, limit] of TIME_LIMITS_SECONDS.entries()) assert.ok(limit > (TIME_LIMITS_SECONDS[index - 1] ?? 0), `level ${index + 1}`);
  });
});

describe('the time limit', () => {
  it('is that of the level the puzzle was served on', () => {
    assert.deepEqual(deadlineOf([open(1)], open(1)), after(60));
    assert.deepEqual(deadlineOf([correct(1), wrong(2), open(3)], open(3)), after(75), 'level II');
  });

  it('has passed from the limit on; an answer is late only after the allowance', () => {
    assert.equal(hasTimedOut([open(1)], open(1), after(59)), false);
    assert.equal(hasTimedOut([open(1)], open(1), after(60)), true);
    assert.equal(isLate([open(1)], open(1), after(62)), false);
    assert.equal(isLate([open(1)], open(1), after(63)), true);
  });

  it('lets a run expire 24 hours after the last action', () => {
    assert.equal(isExpired({ lastActionAt: SERVED }, after(24 * 3600)), false);
    assert.equal(isExpired({ lastActionAt: SERVED }, after(24 * 3600 + 1)), true);
  });
});
