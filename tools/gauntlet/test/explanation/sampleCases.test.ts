import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_CASES } from '../../scripts/explanationCases.ts';
import { generate } from '../../src/generator/generate.ts';
import { solutionBlock } from '../../src/generator/solution.ts';
import { FAMILIES } from '../../src/rules/axes.ts';
import { parseRuleId } from '../../src/rules/id.ts';

describe('sample cases of the explanation review', () => {
  it('show every rule family and every arrangement', () => {
    const blocks = SAMPLE_CASES.map((request) => solutionBlock(generate(request)));
    const families = new Set(blocks.flatMap((block) => block.layers.map((layer) => parseRuleId(layer.rule).family)));
    for (const family of [...Object.keys(FAMILIES), 'setOperation']) assert.ok(families.has(family), family);
    const arrangements = new Set(blocks.map((block) => block.arrangement));
    for (const arrangement of ['single', 'separate', 'overlay', 'bundle', 'nesting']) assert.ok(arrangements.has(arrangement as never), arrangement);
  });
});
