import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isRayFillOrder, RAY_FILL_ORDERS, RAY_SCATTERS, raysShown, scatteredRays } from '../src/rayPlaces.ts';
import { SCATTERS } from '../src/countPlaces.ts';
import { build, ordinal, singleLayer } from './helpers.ts';

describe('ray fill orders', () => {
  it('has one for every start ray and direction', () => {
    assert.equal(RAY_FILL_ORDERS.length, 16);
    assert.equal(new Set(RAY_FILL_ORDERS).size, 16);
  });

  it('shows the rays next to each other from the start ray', () => {
    assert.deepEqual(raysShown('rays6Clockwise', 4), [6, 7, 0, 1]);
    assert.deepEqual(raysShown('rays1Counterclockwise', 3), [1, 0, 7]);
  });

  it('shows none for 0 and all for 8', () => {
    assert.deepEqual(raysShown('rays3Clockwise', 0), []);
    assert.equal(new Set(raysShown('rays3Clockwise', 8)).size, 8);
  });

  it('begins at another ray when told to, in the same direction', () => {
    assert.deepEqual(raysShown('rays0Counterclockwise', 2, 5), [5, 4]);
  });

  it('knows its own names only', () => {
    assert.equal(isRayFillOrder('rays7Clockwise'), true);
    assert.equal(isRayFillOrder('rays8Clockwise'), false);
    assert.equal(isRayFillOrder('topLeftByRow'), false);
  });
});

describe('a ray count in the puzzle definition', () => {
  const counts = ordinal('count', 0, 8, 'progression(start=free,step=1)/row', [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);

  it('takes a ray fill order as its placement', () => {
    const puzzle = build(singleLayer({ ...counts, placement: 'rays2Counterclockwise' }, [8, 7, 6, 5], 0));
    assert.equal(puzzle.features[0]?.placement, 'rays2Counterclockwise');
  });
});

describe('scattered rays', () => {
  it('has one order of all 8 rays for every scattered order of the grid', () => {
    assert.equal(RAY_SCATTERS.length, SCATTERS.length);
    for (const order of RAY_SCATTERS) assert.equal(new Set(order).size, 8);
  });

  it('shows the first rays of an order', () => {
    assert.deepEqual(scatteredRays(0, 3), RAY_SCATTERS[0]!.slice(0, 3));
  });

  it('never starts like a fill order: the first three rays are not next to each other', () => {
    const fills = new Set(RAY_FILL_ORDERS.map((order) => raysShown(order, 3).join()));
    for (const order of RAY_SCATTERS) assert.ok(!fills.has(order.slice(0, 3).join()), order.join());
  });
});
