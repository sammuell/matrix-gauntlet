import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FILL_ORDERS, placesOf } from '../src/generator/countPlaces.ts';

describe('fill orders', () => {
  it('are the 4 start corners, each by row or by column', () => {
    assert.equal(FILL_ORDERS.length, 8);
  });

  it('fill from the start corner along its row or column, then the next one', () => {
    assert.deepEqual(placesOf('topLeftByRow', 4), [0, 1, 2, 3]);
    assert.deepEqual(placesOf('topRightByRow', 4), [2, 1, 0, 5]);
    assert.deepEqual(placesOf('bottomLeftByColumn', 4), [6, 3, 0, 7]);
    assert.deepEqual(placesOf('bottomRightByColumn', 9), [8, 5, 2, 7, 4, 1, 6, 3, 0]);
  });

  it('keeps the dice patterns as a placement of their own', () => {
    assert.deepEqual(placesOf('dice', 5), [0, 2, 4, 6, 8]);
  });
});
