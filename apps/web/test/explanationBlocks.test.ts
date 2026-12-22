import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { explanationBlocks } from '../src/lib/explanationBlocks.ts';

const plain = (text: string) => [{ text, bold: false }];

describe('explanationBlocks', () => {
  it('turns "- " lines into lists and other lines into paragraphs, keeping the text as it is', () => {
    const text = 'Two layers.\n- Dots: count +1 by row.\n- Ring: <b>turns</b> by column.\n\nDifficulty: 7.';
    assert.deepEqual(explanationBlocks(text), [
      { kind: 'paragraph', spans: plain('Two layers.') },
      { kind: 'list', items: [plain('Dots: count +1 by row.'), plain('Ring: <b>turns</b> by column.')] },
      { kind: 'paragraph', spans: plain('Difficulty: 7.') },
    ]);
  });

  it('splits off the words between "**" as bold', () => {
    assert.deepEqual(explanationBlocks('- **Fill:** It **stays**.'), [
      { kind: 'list', items: [[{ text: 'Fill:', bold: true }, { text: ' It ', bold: false }, { text: 'stays', bold: true }, { text: '.', bold: false }]] },
    ]);
  });
});
