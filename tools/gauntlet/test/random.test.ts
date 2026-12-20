import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomFrom, sceneSeedOf } from '../src/generator/random.ts';

describe('random', () => {
  it('derives the seed of the scene from the seed of the puzzle', () => {
    assert.equal(sceneSeedOf(0), 1);
    assert.equal(sceneSeedOf(7), 8);
  });

  it('draws the same numbers for the same seed', () => {
    const [a, b] = [randomFrom(42), randomFrom(42)];
    assert.deepEqual([a.int(1000), a.int(1000), a.int(1000)], [b.int(1000), b.int(1000), b.int(1000)]);
    assert.notDeepEqual([randomFrom(1).int(1000000)], [randomFrom(2).int(1000000)]);
  });

  it('draws every item of a list about equally often', () => {
    const random = randomFrom(7);
    const counts = [0, 0, 0, 0];
    for (let index = 0; index < 4000; index++) counts[random.int(4)]!++;
    for (const count of counts) assert.ok(count > 850 && count < 1150, String(count));
  });

  it('never draws an item with weight 0 and follows the other weights', () => {
    const random = randomFrom(9);
    const counts = new Map<string, number>();
    for (let index = 0; index < 3000; index++) {
      const item = random.pickWeighted(['a', 'b', 'c'], (name) => ({ a: 0, b: 1, c: 2 })[name] ?? 0);
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
    assert.equal(counts.get('a'), undefined);
    assert.ok((counts.get('c') ?? 0) > 1.7 * (counts.get('b') ?? 1));
  });

  it('refuses to draw from nothing', () => {
    assert.throws(() => randomFrom(1).pick([]), RangeError);
    assert.throws(() => randomFrom(1).pickWeighted(['a'], () => 0), RangeError);
  });
});
