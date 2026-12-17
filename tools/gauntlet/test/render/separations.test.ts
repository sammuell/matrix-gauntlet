import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { separationOf } from '../../src/render/separations.ts';
import { GUIDE_COLOR } from '../../src/render/colors.ts';
import { serialize } from '../../src/render/svg.ts';
import type { Separation } from '../../src/scene.ts';
import { MIN_DOT_RADIUS } from '../../src/legibility.ts';

describe('separations', () => {
  it('draws the dividing line of side as sign from end to end', () => {
    const line: Separation = { kind: 'line', region: 'whole', from: [5, 95], to: [95, 5] };
    const drawn = separationOf(line);
    assert.equal(drawn.tag, 'line');
    assert.deepEqual([drawn.attributes['x1'], drawn.attributes['y1'], drawn.attributes['x2'], drawn.attributes['y2']], [5, 95, 95, 5]);
    assert.equal(drawn.attributes['stroke'], GUIDE_COLOR);
  });

  it('draws the dividing line wider than the guide lines, since a rule depends on its side', () => {
    const line = separationOf({ kind: 'line', region: 'whole', from: [5, 50], to: [95, 50] });
    const guides = separationOf({ kind: 'guideLines', region: 'whole', layout: 'grid2x2', lines: [[[27.5, 27.5], [72.5, 27.5]]] });
    assert.ok(Number(line.attributes['stroke-width']) > Number(guides.attributes['stroke-width']));
  });

  it('draws every guide line in one path, from its first place to its last', () => {
    const guides: Separation = {
      kind: 'guideLines', region: 'whole', layout: 'grid2x2',
      lines: [[[27.5, 27.5], [72.5, 27.5]], [[27.5, 72.5], [72.5, 72.5]], [[27.5, 27.5], [27.5, 72.5]], [[72.5, 27.5], [72.5, 72.5]]],
    };
    const drawn = separationOf(guides);
    assert.equal(drawn.tag, 'path');
    assert.equal(drawn.attributes['d'], 'M27.5,27.5L72.5,27.5M27.5,72.5L72.5,72.5M27.5,27.5L27.5,72.5M72.5,27.5L72.5,72.5');
    assert.equal(drawn.attributes['fill'], 'none');
    assert.equal(drawn.attributes['stroke'], GUIDE_COLOR);
  });

  it('draws one faint dot on every place', () => {
    const dots: Separation = { kind: 'faintDots', region: 'whole', layout: 'corners4', centers: [[27.5, 27.5], [72.5, 27.5], [72.5, 72.5], [27.5, 72.5]] };
    const drawn = separationOf(dots);
    assert.equal(drawn.tag, 'g');
    assert.deepEqual(drawn.children.map((dot) => [dot.tag, dot.attributes['cx'], dot.attributes['cy']]), [
      ['circle', 27.5, 27.5], ['circle', 72.5, 27.5], ['circle', 72.5, 72.5], ['circle', 27.5, 72.5],
    ]);
    assert.equal(drawn.attributes['fill'], GUIDE_COLOR);
  });

  it('keeps faint dots smaller than a counted dot, so they are never counted', () => {
    const drawn = separationOf({ kind: 'faintDots', region: 'whole', layout: 'corners4', centers: [[27.5, 27.5]] });
    assert.ok(Number(drawn.children[0]?.attributes['r']) < MIN_DOT_RADIUS);
    assert.match(serialize(drawn), /<circle cx="27.5" cy="27.5" r="[\d.]+"\/>/);
  });
});
