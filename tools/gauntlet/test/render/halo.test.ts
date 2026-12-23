import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { haloFilter } from '../../src/render/halo.ts';
import { WHITE } from '../../src/render/colors.ts';
import { HALO_WIDTH, MIN_DOT_RADIUS, MIN_RADIUS } from '../../src/legibility.ts';
import { STROKE_WIDTH } from '../../src/render/shapes.ts';

describe('halo', () => {
  const filter = haloFilter('p1-m-halo');
  const [grown, flood, composite, merge] = filter.children;

  it('grows the shape by the halo width and floods the growth in the surface color', () => {
    assert.deepEqual(grown?.attributes, { in: 'SourceAlpha', operator: 'dilate', radius: HALO_WIDTH, result: 'grown' });
    assert.equal(flood?.attributes['flood-color'], WHITE);
    assert.deepEqual(composite?.attributes, { in2: 'grown', operator: 'in' });
  });

  it('draws the shape itself unchanged on top of its halo, so its edges stay sharp', () => {
    assert.deepEqual(merge?.children.map((node) => node.attributes['in']), [undefined, 'SourceGraphic']);
  });

  it('reaches past the bounding box by more than a thick stroke and the halo on the smallest shape', () => {
    const percent = (name: string): number => Number.parseFloat(String(filter.attributes[name]));
    for (const [start, size] of [['x', 'width'], ['y', 'height']] as const) {
      assert.equal(percent(size), 100 - 2 * percent(start), 'the same margin on both sides');
      const margin = (box: number): number => (-percent(start) / 100) * box;
      // The narrowest box of the smallest shape: a triangle is 1.5 radii high. A dot has no outline.
      assert.ok(margin(1.5 * MIN_RADIUS) >= STROKE_WIDTH.thick / 2 + HALO_WIDTH);
      assert.ok(margin(2 * MIN_DOT_RADIUS) >= HALO_WIDTH);
    }
  });
});
