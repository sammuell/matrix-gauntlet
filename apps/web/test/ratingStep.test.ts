import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isRatingOpen } from '../src/lib/server/ratingStep.ts';
import { after, correct, open } from './run/attempts.ts';

describe('the rating step', () => {
  it('is open from the answer until the player closes it', () => {
    assert.equal(isRatingOpen(correct(1)), true);
    assert.equal(isRatingOpen({ ...correct(1), ratingStepDoneAt: after(20) }), false);
    assert.equal(isRatingOpen(open(1)), false);
    assert.equal(isRatingOpen(undefined), false);
  });
});
