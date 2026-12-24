import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fromPlaces, popcount, toPlaces } from '../src/bits.ts';
import type { Feature } from '../src/model.ts';
import { STROKE_LAYOUT_NAMES, type StrokeLayoutName } from '../src/layouts.ts';
import { randomFrom } from '../src/generator/random.ts';
import { parseRuleId } from '../src/rules/id.ts';
import { drawFigures, figureCatalog, isStrokeOverlay } from '../src/strokeFigures.ts';

const holds = (layout: StrokeLayoutName, strokes: readonly number[]): boolean => figureCatalog(layout)[strokes.length]?.includes(fromPlaces(strokes)) ?? false;

describe('figure catalog', () => {
  it('groups the figures of every layout by their size of 0 to 3 strokes, without repeats', () => {
    for (const layout of STROKE_LAYOUT_NAMES) {
      const sizes = figureCatalog(layout);
      assert.equal(sizes.length, 4);
      for (const [size, figures] of sizes.entries()) {
        assert.ok(figures.length > 0, `${layout} ${size}`);
        assert.equal(new Set(figures).size, figures.length);
        for (const figure of figures) assert.equal(popcount(figure), size);
      }
      assert.deepEqual(sizes[0], [0]);
      assert.equal(sizes[1]?.length, layout === 'squareBlock' ? 12 : 8);
    }
  });

  it('keeps pairs that touch, cross or mirror each other', () => {
    assert.equal(holds('squareBlock', [0, 1]), true, 'touch');
    assert.equal(holds('squareBlock', [0, 4]), true, 'mirrored top and bottom');
    assert.equal(holds('squareBlock', [0, 5]), false, 'apart, mirrored by no axis');
    assert.equal(holds('diagonalBox', [4, 6]), true, 'cross');
    assert.equal(holds('diagonalBox', [1, 3]), true, 'mirrored sides');
    assert.equal(holds('diagonalBox', [4, 7]), false, 'parallel diagonals');
  });

  it('keeps three strokes only when connected', () => {
    assert.equal(holds('squareBlock', [0, 1, 7]), true);
    assert.equal(holds('squareBlock', [0, 1, 2]), false);
    assert.equal(holds('diagonalBox', [0, 1, 3]), true);
    assert.equal(holds('diagonalBox', [1, 3, 4]), false, 'the diagonal reaches the left side only');
  });

  it('keeps only mirror-symmetric figures on rays', () => {
    const mirrored = (strokes: readonly number[]): boolean => [0, 2, 4, 6].some((axis) => strokes.every((stroke) => strokes.includes((axis - stroke + 8) % 8)));
    for (let mask = 1; mask < 256; mask++) {
      const strokes = toPlaces(mask);
      if (strokes.length <= 3) assert.equal(holds('rays', strokes), mirrored(strokes), strokes.join());
    }
  });
});

describe('the figures of a layer', () => {
  it('are three different figures of the catalog', () => {
    for (const layout of STROKE_LAYOUT_NAMES) {
      const all = figureCatalog(layout).flat();
      for (let seed = 0; seed < 100; seed++) {
        const figures = drawFigures(randomFrom(seed), layout);
        assert.equal(new Set(figures).size, 3);
        for (const figure of figures) assert.ok(all.includes(figure));
      }
    }
  });
});

describe('stroke overlay', () => {
  const layer = (rule: string, layout: StrokeLayoutName = 'rays'): Feature =>
    ({ kind: { type: 'placeset', layout }, role: 'layer', rule: parseRuleId(rule) }) as unknown as Feature;
  const [rising, falling] = ['latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix'];

  it('is two layers on one stroke layout in one of the three combinations', () => {
    for (const rules of [[rising, falling], [rising, 'constant/row'], ['constant/column', falling], ['constant/row', 'constant/column']]) {
      assert.equal(isStrokeOverlay(rules.map((rule) => layer(rule))), true, rules.join(' + '));
    }
  });

  it('is nothing else', () => {
    for (const rules of [[rising, rising], ['constant/row', 'constant/row'], [rising], [rising, 'setOperation(op=xor)/row'], [rising, falling, 'constant/row']]) {
      assert.equal(isStrokeOverlay(rules.map((rule) => layer(rule))), false, rules.join(' + '));
    }
    assert.equal(isStrokeOverlay([layer(rising), layer(falling, 'squareBlock')]), false, 'two layouts');
    assert.equal(isStrokeOverlay([rising, falling].map((rule) => ({ ...layer(rule), kind: { type: 'placeset' as const, layout: 'halves6' as const } }))), false, 'places');
  });
});
