import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { candidatesAt, stepSize, type Candidate } from '../src/generator/candidates.ts';
import { lineStylesAt } from '../src/generator/levels.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawEnds, endKindsAt, figureCount, figureSlots, isSecondEnd, type EndDraw, type EndRequest } from '../src/generator/spiralEnds.ts';
import type { Level } from '../src/level.ts';
import { tooFewStrokes } from '../src/legibility.ts';

const inner = { carrier: 'spiral', end: 'inner' } as const;
const outer = { carrier: 'spiral', end: 'outer' } as const;
const other = { carrier: 'fill', end: null } as const;

describe('the two ends of one spiral', () => {
  it('takes the outer end after an inner end as the second end', () => {
    assert.deepEqual([inner, outer, other].map((_layer, index) => isSecondEnd([inner, outer, other], index)), [false, true, false]);
    assert.equal(isSecondEnd([outer], 0), false);
  });

  it('gives both ends one figure slot in every arrangement', () => {
    assert.deepEqual(figureSlots('single', [inner, outer]), [0, 0]);
    assert.deepEqual(figureSlots('separate', [inner, outer, other]), [0, 0, 1]);
    assert.deepEqual(figureSlots('separate', [other, inner, outer]), [0, 1, 1]);
    assert.deepEqual(figureSlots('nesting', [inner, outer, other]), [0, 0, 1]);
    assert.deepEqual(figureSlots('bundle', [inner, outer, other]), [0, 0, 0]);
  });

  it('counts figures, not layers', () => {
    assert.equal(figureCount('separate', [inner, outer]), 1);
    assert.equal(figureCount('separate', [inner, outer, other]), 2);
    assert.equal(figureCount('separate', [inner, other]), 2);
  });

  it('wants at least 2 strokes between the ends', () => {
    assert.deepEqual([3, 4, 5, 6].map((outerStroke) => tooFewStrokes(5, outerStroke)), [false, false, true, true]);
  });
});

const rulesAt = (level: Level): readonly Candidate[] => candidatesAt(level, lineStylesAt(level));
const spiralsAt = (level: Level): readonly Candidate[] => rulesAt(level).filter((candidate) => candidate.carrier.name === 'spiral');
const on = (level: Level, carrier: string): Candidate => rulesAt(level).find((candidate) => candidate.carrier.name === carrier)!;
const SAMPLES = 300;

describe('drawing the end of a spiral', () => {
  const alone = (level: Level, more: Partial<EndRequest> = {}): EndRequest =>
    ({ level, drawn: [spiralsAt(level)[0]!], pool: spiralsAt(level), noveltyPool: null, ...more });
  const sample = (kind: 'inner' | 'outer' | 'both', request: EndRequest): readonly EndDraw[] =>
    Array.from({ length: SAMPLES }, (_unused, seed) => drawEnds(randomFrom(seed), request, kind)!);

  it('offers both ends from level IV only', () => {
    assert.deepEqual(endKindsAt(3), ['inner', 'outer']);
    assert.deepEqual(endKindsAt(4), ['inner', 'outer', 'both']);
  });

  it('draws the rule of one end from every spiral rule of the level, so both step sizes are reachable', () => {
    for (const kind of ['inner', 'outer'] as const) {
      const draws = sample(kind, alone(5));
      assert.deepEqual(new Set(draws.map((drawn) => stepSize(drawn.candidates[0]!.rule))), new Set([1, 2]));
      assert.ok(draws.every((drawn) => drawn.ends.join() === kind));
    }
  });

  it('draws one end of the novelty from the novelty group', () => {
    const noveltyPool = spiralsAt(5).filter((candidate) => stepSize(candidate.rule) === 2);
    for (const drawn of sample('both', alone(5, { noveltyPool }))) {
      assert.deepEqual(drawn.ends, ['inner', 'outer']);
      assert.ok(drawn.candidates.some((candidate) => noveltyPool.includes(candidate)));
    }
  });

  it('never runs two ends along a diagonal, and keeps the harder pair to level V', () => {
    const scopes = (drawn: EndDraw): string => drawn.candidates.map((candidate) => candidate.rule.id.scope).sort().join();
    const harder = (drawn: EndDraw): boolean => drawn.candidates.some((candidate) => stepSize(candidate.rule) === 2) || scopes(drawn) === 'column,row';
    for (const level of [4, 5] as const) assert.ok(sample('both', alone(level)).every((drawn) => !/iagonal/.test(scopes(drawn))));
    assert.ok(sample('both', alone(4)).every((drawn) => !harder(drawn)));
    assert.ok(sample('both', alone(5)).some(harder));
  });

  it('drops a layer that is neither an end nor the novelty where three layers exist', () => {
    const [first, spiral, third] = [on(9, 'fill'), spiralsAt(9)[0]!, on(9, 'size')];
    const drawn = drawEnds(randomFrom(1), alone(9, { drawn: [first, spiral, third] }), 'both')!;
    assert.equal(drawn.candidates.length, 3);
    assert.equal(drawn.candidates[0], first);
    assert.deepEqual(drawn.ends, [undefined, 'inner', 'outer']);
  });

  it('keeps the outer figure of a nesting when it drops a layer', () => {
    const [outer, spiral, third] = [on(9, 'fill'), spiralsAt(9)[0]!, on(9, 'size')];
    for (const drawn of sample('both', alone(9, { drawn: [outer, spiral, third] }))) {
      assert.equal(drawn.candidates[0], outer);
    }
  });
});
