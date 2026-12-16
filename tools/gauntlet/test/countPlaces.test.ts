import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FILL_ORDERS, placesOf, SCATTERS, scatteredPlaces } from '../src/countPlaces.ts';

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

  it('fill a 2×2 grid the same way', () => {
    assert.deepEqual(placesOf('topRightByColumn', 3, 2), [1, 3, 0]);
    assert.deepEqual(placesOf('bottomLeftByRow', 4, 2), [2, 3, 0, 1]);
  });

  it('keeps the dice patterns as a placement of their own', () => {
    assert.deepEqual(placesOf('dice', 5), [0, 2, 4, 6, 8]);
  });
});

describe('random places', () => {
  it('take the first places of one of several scattered orders of the 9 places', () => {
    assert.ok(SCATTERS.length >= 8);
    for (const [index, order] of SCATTERS.entries()) {
      assert.deepEqual([...order].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
      assert.deepEqual(scatteredPlaces(index, 3, 3), order.slice(0, 3));
    }
  });

  it('scatter a 2×2 grid over its own 4 places', () => {
    for (const index of SCATTERS.keys()) assert.deepEqual([...scatteredPlaces(index, 4, 2)].sort(), [0, 1, 2, 3]);
  });
});
