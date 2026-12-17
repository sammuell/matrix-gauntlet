import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { haloFilter } from '../../src/render/halo.ts';
import { WHITE } from '../../src/render/colors.ts';
import { HALO_WIDTH } from '../../src/legibility.ts';

describe('halo', () => {
  const filter = haloFilter('p1-m-halo');
  const [grown, flood, composite, merge] = filter.children;

  it('is one filter with the given id', () => {
    assert.equal(filter.tag, 'filter');
    assert.equal(filter.attributes['id'], 'p1-m-halo');
  });

  it('grows the shape by the halo width and floods the growth in the surface color', () => {
    assert.deepEqual(grown?.attributes, { in: 'SourceAlpha', operator: 'dilate', radius: HALO_WIDTH, result: 'grown' });
    assert.equal(flood?.attributes['flood-color'], WHITE);
    assert.deepEqual(composite?.attributes, { in2: 'grown', operator: 'in' });
  });

  it('is 1 px wide, so neighboring spiral turns stay apart (H1)', () => {
    assert.equal(HALO_WIDTH, 1);
  });

  it('draws the shape itself unchanged on top of its halo, so its edges stay sharp', () => {
    assert.deepEqual(merge?.children.map((node) => node.attributes['in']), [undefined, 'SourceGraphic']);
  });

  it('reaches past the bounding box by more than a thick stroke and the halo on the smallest shape', () => {
    assert.equal(filter.attributes['x'], '-50%');
    assert.equal(filter.attributes['width'], '200%');
  });
});
