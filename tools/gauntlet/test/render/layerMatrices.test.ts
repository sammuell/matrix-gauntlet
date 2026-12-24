import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generate } from '../../src/generator/generate.ts';
import { parsePins } from '../../src/generator/pins.ts';
import { solutionBlock } from '../../src/generator/solution.ts';
import { layerMatricesOf } from '../../src/render/layerMatrices.ts';
import { popcount } from '../../src/bits.ts';

const pins = parsePins({ layers: ['latin(orientation=rising)/matrix@places:squareBlock', 'constant/row@places:squareBlock'] });
const block = solutionBlock(generate({ level: 9, seed: 1, pins }));
const count = (svg: string, pattern: RegExp): number => svg.match(pattern)?.length ?? 0;

describe('layer matrices', () => {
  it('draws one small matrix per layer of a stroke overlay, with that layer alone and its solution marked', () => {
    const matrices = layerMatricesOf(block);
    assert.equal(matrices.length, 2);
    for (const [index, svg] of matrices.entries()) {
      const strokes = block.layers[index]!.matrix!.flat().reduce((sum, figure) => sum + popcount(figure), 0);
      assert.equal(count(svg, /<line /g), strokes);
      assert.equal(count(svg, /data-solution/g), 1);
      assert.match(svg, /^<svg [^>]*width="210"/);
    }
  });

  it('draws none for any other block, one stored before layers held their figures included', () => {
    assert.deepEqual(layerMatricesOf(solutionBlock(generate({ level: 4, seed: 1 }))), []);
    assert.deepEqual(layerMatricesOf({ ...block, layers: block.layers.map(({ matrix: _matrix, ...layer }) => layer) }), []);
  });
});
