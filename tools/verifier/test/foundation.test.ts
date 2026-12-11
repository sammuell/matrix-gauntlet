import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { complement, fromPlaces, permute, popcount, toPlaces } from '../src/bits.ts';
import { LAYOUT_NAMES, layoutOf, symmetryOf } from '../src/layouts.ts';
import { distance, domainOf } from '../src/features.ts';
import { isLevel, maxHiddenAt, minHiddenAt, toRoman } from '../src/levels.ts';
import { formatRuleId, parseRuleId } from '../src/rules/id.ts';

describe('bits', () => {
  it('converts between place lists and bit masks', () => {
    assert.equal(fromPlaces([0, 2]), 0b101);
    assert.deepEqual(toPlaces(0b101), [0, 2]);
    assert.equal(popcount(0b1011), 3);
  });

  it('complements within the number of places', () => {
    assert.equal(complement(0b0011, 4), 0b1100);
  });

  it('moves every place along a permutation', () => {
    assert.equal(permute(0b001, [2, 0, 1]), 0b100);
  });
});

describe('layouts', () => {
  it('derives symmetries that are permutations of the places', () => {
    for (const name of LAYOUT_NAMES) {
      for (const symmetry of layoutOf(name).symmetries) {
        const sorted = [...symmetry.permutation].sort((a, b) => a - b);
        assert.deepEqual(sorted, [...Array(layoutOf(name).size).keys()], `${name} ${symmetry.name}`);
      }
    }
  });

  it('gives the square layouts all seven non-trivial symmetries of the square', () => {
    assert.equal(layoutOf('grid3x3').symmetries.length, 7);
    assert.equal(layoutOf('ring8').symmetries.length, 7);
  });

  it('gives the two halves only the symmetries of a rectangle', () => {
    const names = layoutOf('halves6').symmetries.map((symmetry) => symmetry.name).sort();
    assert.deepEqual(names, ['mirrorLeftRight', 'mirrorTopBottom', 'rotate180']);
  });

  it('swaps top and bottom of the two halves with the horizontal mirror', () => {
    const swap = symmetryOf('halves6', 'mirrorTopBottom');
    assert.deepEqual(swap.permutation, [3, 4, 5, 0, 1, 2]);
  });

  it('turns the corners clockwise with a quarter rotation', () => {
    assert.deepEqual(symmetryOf('corners4', 'rotate90').permutation, [1, 2, 3, 0]);
  });

  it('composes a symmetry with its inverse to the identity', () => {
    const quarter = symmetryOf('ring8', 'rotate90').permutation;
    const threeQuarters = symmetryOf('ring8', 'rotate270').permutation;
    quarter.forEach((image, place) => assert.equal(threeQuarters[image], place));
  });

  it('marks the places of grid anchors as visible', () => {
    assert.equal(layoutOf('grid2x2').placesVisible, true);
    assert.equal(layoutOf('halves6').placesVisible, false);
  });
});

describe('features', () => {
  it('lists the domain of every kind of feature', () => {
    assert.deepEqual(domainOf({ type: 'nominal', values: ['black', 'white', 'gray'] }), [0, 1, 2]);
    assert.deepEqual(domainOf({ type: 'ordinal', min: 1, max: 4 }), [1, 2, 3, 4]);
    assert.deepEqual(domainOf({ type: 'cyclic', size: 3 }), [0, 1, 2]);
    assert.equal(domainOf({ type: 'placeset', layout: 'halves6' }).length, 64);
  });

  it('measures distance by the kind of feature', () => {
    assert.equal(distance({ type: 'nominal', values: ['a', 'b', 'c'] }, 0, 2), 1);
    assert.equal(distance({ type: 'ordinal', min: 0, max: 8 }, 2, 7), 5);
    assert.equal(distance({ type: 'cyclic', size: 8 }, 1, 7), 2);
    assert.equal(distance({ type: 'placeset', layout: 'corners4' }, 0b0011, 0b0110), 2);
  });
});

describe('levels', () => {
  it('accepts the levels I to X only', () => {
    assert.equal(isLevel(1), true);
    assert.equal(isLevel(10), true);
    assert.equal(isLevel(0), false);
    assert.equal(isLevel(3.5), false);
  });

  it('allows hidden fields from level VI, two from level VIII and requires one at level X', () => {
    assert.equal(maxHiddenAt(5), 0);
    assert.equal(maxHiddenAt(6), 1);
    assert.equal(maxHiddenAt(8), 1);
    assert.equal(maxHiddenAt(10), 1);
    assert.equal(minHiddenAt(9), 0);
    assert.equal(minHiddenAt(10), 1);
  });

  it('writes levels as roman numerals', () => {
    assert.equal(toRoman(4), 'IV');
    assert.equal(toRoman(9), 'IX');
  });
});

describe('rule ids', () => {
  it('formats a rule id with sorted parameters', () => {
    assert.equal(formatRuleId({ family: 'progression', params: { step: 2, start: 'free' }, scope: 'row' }), 'progression(start=free,step=2)/row');
    assert.equal(formatRuleId({ family: 'constant', params: {}, scope: 'column' }), 'constant/column');
  });

  it('parses what it formats', () => {
    for (const text of ['progression(start=free,step=-2)/row', 'latin/matrix', 'setOperation(post=mirrorTopBottom,table=14)/row']) {
      assert.equal(formatRuleId(parseRuleId(text)), text);
    }
  });

  it('rejects malformed ids with a clear message', () => {
    assert.throws(() => parseRuleId('progression(step)/row'), /step/);
    assert.throws(() => parseRuleId('constant/sideways'), /sideways/);
  });
});
