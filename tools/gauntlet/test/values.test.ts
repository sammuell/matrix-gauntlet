import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isInDomain } from '../src/features.ts';
import { candidatesAt } from '../src/generator/candidates.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawLayerValues } from '../src/generator/values.ts';
import { lineStylesAt } from '../src/generator/levels.ts';
import { ALL_POSITIONS, valueAt } from '../src/matrix.ts';
import { ruleHolds } from '../src/rules/types.ts';

describe('layer values', () => {
  it('satisfy the rule and stay inside the domain, for every family and carrier the generator draws', () => {
    const random = randomFrom(11);
    const byFamily = new Map<string, number>();
    for (const candidate of candidatesAt(10, lineStylesAt(10))) {
      const key = `${candidate.rule.id.family}@${candidate.carrier.name}`;
      if ((byFamily.get(key) ?? 0) >= 3) continue;
      byFamily.set(key, (byFamily.get(key) ?? 0) + 1);
      const kind = candidate.carrier.kindOf({ lineStyles: lineStylesAt(10), layout: candidate.layout, withEmpty: candidate.withEmpty });
      const matrix = drawLayerValues(random, kind, candidate.rule);
      if (matrix === undefined) continue;
      assert.ok(ruleHolds(candidate.rule, matrix), candidate.rule.key);
      for (const position of ALL_POSITIONS) assert.ok(isInDomain(kind, valueAt(matrix, position)), `${candidate.rule.key} ${position.row},${position.column}`);
    }
    for (const family of ['constant', 'latin', 'distributeThree', 'progression', 'setOperation', 'linear', 'symbolSum', 'sideSum', 'stepByLine', 'sequence', 'variableStep']) {
      assert.ok([...byFamily.keys()].some((key) => key.startsWith(`${family}@`)), family);
    }
  });

  it('rarely fail: most rules of a family find values', () => {
    const random = randomFrom(5);
    let failed = 0;
    let total = 0;
    for (const candidate of candidatesAt(9, lineStylesAt(9)).filter((_c, index) => index % 7 === 0)) {
      const kind = candidate.carrier.kindOf({ lineStyles: lineStylesAt(9), layout: candidate.layout, withEmpty: candidate.withEmpty });
      total++;
      if (drawLayerValues(random, kind, candidate.rule) === undefined) failed++;
    }
    assert.ok(failed / total < 0.35, `${failed} of ${total}`);
  });
});
