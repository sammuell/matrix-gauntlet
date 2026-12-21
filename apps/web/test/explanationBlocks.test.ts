import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { explanationBlocks } from '../src/lib/explanationBlocks.ts';

describe('explanationBlocks', () => {
  it('turns "- " lines into lists and other lines into paragraphs, keeping the text as it is', () => {
    const text = 'Two layers.\n- Dots: count +1 by row.\n- Ring: <b>turns</b> by column.\n\nDifficulty 7.';
    assert.deepEqual(explanationBlocks(text), [
      { kind: 'paragraph', text: 'Two layers.' },
      { kind: 'list', items: ['Dots: count +1 by row.', 'Ring: <b>turns</b> by column.'] },
      { kind: 'paragraph', text: 'Difficulty 7.' },
    ]);
  });
});
