import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { explanationOf } from '../../src/explanation/explanation.ts';
import { blockOf, layerFacts } from './facts.ts';

describe('explanationOf', () => {
  it('writes one line per layer and ends with the difficulty', () => {
    const layers = [layerFacts(), layerFacts({ carrier: 'fill', rule: 'constant/row', solutionLine: ['gray', 'gray', 'gray'] })];
    assert.equal(explanationOf(blockOf({ arrangement: 'bundle', layers, difficulty: { parts: [], total: 6.5, unsupported: [] } })), [
      '- Number of elements: It goes up by 1 from field to field in each row. In the row with the "?": 3, 4, 5.',
      '- Fill: It stays the same within each row. In the row with the "?": gray, gray, gray.',
      'Difficulty 6.5',
    ].join('\n'));
  });

  it('says which feature is noise', () => {
    assert.match(explanationOf(blockOf({ noise: 'lineStyle' })), /\n- The line style changes randomly and carries no rule\.\n/);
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
