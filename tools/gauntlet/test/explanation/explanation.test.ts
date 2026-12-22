import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { explanationOf } from '../../src/explanation/explanation.ts';
import { blockOf, layerFacts } from './facts.ts';
import type { SolutionBlock } from '../../src/generator/solution.ts';

describe('explanationOf', () => {
  it('writes one line per layer and ends with the difficulty', () => {
    const layers = [layerFacts(), layerFacts({ carrier: 'fill', rule: 'constant/row', solutionLine: ['gray', 'gray', 'gray'] })];
    assert.equal(explanationOf(blockOf({ arrangement: 'bundle', layers, difficulty: { parts: [], total: 6.5, unsupported: [] } })), [
      '- Each field combines **two features**, each with its own rule. You can solve them **independently**.',
      '- **Number of elements:** It **goes up by 1** from field to field in each **row**. In the row with the "?": 3, 4, 5.',
      '- **Fill:** It **stays the same** within each **row**. In the row with the "?": gray, gray, gray.',
      'Difficulty: 6.5',
    ].join('\n'));
  });

  it('starts with the layout where a field has more than one layer', () => {
    const first = (block: Partial<SolutionBlock>) => explanationOf(blockOf(block)).split('\n')[0]?.replaceAll('**', '');
    const two = [layerFacts(), layerFacts()];
    const three = [...two, layerFacts()];
    const tail = 'You can solve them independently.';
    assert.equal(first({ arrangement: 'separate', regions: 'topToBottom', layers: two }), `- Each field has a top and a bottom figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'separate', regions: 'leftToRight', layers: three }), `- Each field has a left, a middle and a right figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'nesting', layers: two }), `- Each field has an outer and an inner figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'nesting', layers: three }), `- Each field has an outer and an inner figure, and a third rule besides. ${tail}`);
    assert.equal(first({ arrangement: 'overlay', layers: two }), `- Each field has two layers on top of each other, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'bundle', layers: three }), `- Each field combines three features, each with its own rule. ${tail}`);
    assert.match(first({}) ?? '', /^- Number of elements:/, 'a single layer needs no layout');
  });

  it('says which feature is noise', () => {
    assert.match(explanationOf(blockOf({ noise: 'lineStyle' })), /\n- The line style changes randomly and \*\*carries no rule\*\*\.\n/);
  });

  it('says where the rules show without the hidden field', () => {
    const hidden = { position: { row: 0 as const, column: 1 as const }, content: { count: '4' }, visibleLines: { count: [{ scope: 'row' as const, number: 2 }, { scope: 'row' as const, number: 3 }] } };
    assert.match(explanationOf(blockOf({ hidden })), /\n- The hidden field follows the same rules\. Number of elements: the rule also shows in row 2 and row 3\.\n/);
  });

  it('leaves the hidden line out of a rule no visible line shows', () => {
    const hidden = { position: { row: 0 as const, column: 1 as const }, content: { count: '4' }, visibleLines: { count: [] } };
    assert.match(explanationOf(blockOf({ hidden })), /\n- The hidden field follows the same rules\.\n/);
  });

  it('is kept out of the generator bundle, so a wording fix changes no generator version', () => {
    const main = readFileSync(new URL('../../../../.claude/skills/matrix-gauntlet/gauntlet.mjs', import.meta.url), 'utf8');
    assert.doesNotMatch(main, /follows the same rules\./);
  });
});
