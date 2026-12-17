import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FeatureKind } from '../src/features.ts';
import { hiddenPositions } from '../src/generator/constraints.ts';
import { findRule } from '../src/rules/index.ts';
import type { Rule } from '../src/rules/types.ts';
import { BOTTOM_RIGHT } from './helpers.ts';

const COUNT: FeatureKind = { type: 'ordinal', min: 1, max: 5 };
const FILL: FeatureKind = { type: 'nominal', values: ['black', 'white', 'gray'] };

function rule(kind: FeatureKind, id: string): Rule {
  const found = findRule(kind, id);
  assert.ok(found, `${id} exists`);
  return found;
}

const rowsOf = (rules: readonly Rule[]): readonly number[] => [...new Set(hiddenPositions(rules, BOTTOM_RIGHT, 'anywhere').map((position) => position.row))];

describe('hiddenPositions', () => {
  it('keeps the hidden field off the solution line of an operation, a constant sum and Distribute Three (HF3)', () => {
    for (const blocking of [rule(COUNT, 'linear(a=1,b=1,offset=0)/row'), rule(COUNT, 'constantSum(sum=9)/row'), rule(FILL, 'distributeThree/row')]) {
      assert.deepEqual(rowsOf([blocking]), [0, 1], blocking.key);
    }
  });

  it('lets a rule within a row hide a field on the solution line', () => {
    assert.deepEqual(rowsOf([rule(COUNT, 'progression(start=free,step=1)/row')]), [0, 1, 2]);
  });
});
