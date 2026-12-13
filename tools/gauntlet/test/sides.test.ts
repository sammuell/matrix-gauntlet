import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distance, domainOf, formatValue } from '../src/features.ts';
import { PuzzleFormatError, loadPuzzle } from '../src/model.ts';
import { rawValue } from '../src/widget.ts';
import { viewsOf, type View } from '../src/derived.ts';
import { sameFunction } from '../src/rules/equivalence.ts';
import { findRule } from '../src/rules/index.ts';
import { ruleHolds, type Rule } from '../src/rules/types.ts';
import { errors, messages, runCheck, severities } from './check-helpers.ts';
import { build, sides, type RawMatrix, type RawPuzzle } from './helpers.ts';

/** Puzzle 2: per color, field 3 = field 1 + field 2 row by row; the "?" on field 2 of row 1. */
export const BLACK: RawMatrix = [[1, -2, -1], [1, -3, -2], [1, 1, 2]];
export const WHITE: RawMatrix = [[2, 1, 3], [2, 1, 3], [-2, 2, 0]];
const OPTIONS = [[-2, -1], [-1, 1], [0, -1], [-2, 1], [0, 1], [-1, -1], [2, -1], [2, 1]];

export function sidesPuzzle(rule = 'sideSum/row'): RawPuzzle {
  return {
    level: 8,
    anchor: 'verticalLine',
    features: [sides('black', 3, rule, BLACK), sides('white', 3, rule, WHITE)],
    hidden: [],
    question: { row: 0, column: 1 },
    options: OPTIONS.map(([black, white]) => ({ black: black ?? 0, white: white ?? 0 })),
    answer: 3,
  };
}

describe('side as sign', () => {
  const kind = { type: 'sides', capacity: 3 } as const;

  it('stores the net count per field, from minus to plus the capacity', () => {
    assert.deepEqual(domainOf(kind), [-3, -2, -1, 0, 1, 2, 3]);
    assert.equal(build(sidesPuzzle()).features[0]?.values[1]?.[1], -3);
  });

  it('measures distances on the net count and writes the sign', () => {
    assert.equal(distance(kind, -2, 1), 3);
    assert.equal(formatValue(kind, 2), '+2');
    assert.equal(formatValue(kind, -1), '-1');
    assert.equal(formatValue(kind, 0), '0');
    assert.equal(rawValue(kind, -2), -2);
  });

  it('asks for a capacity of at least 1', () => {
    const raw = sidesPuzzle();
    const broken = { ...raw, features: [{ ...raw.features[0], kind: { type: 'sides', capacity: 0 } }, raw.features[1]] };
    assert.throws(() => loadPuzzle(broken), (error: unknown) => error instanceof PuzzleFormatError && /capacity/.test(error.message));
  });
});

describe('rules on sides', () => {
  const kind = { type: 'sides', capacity: 3 } as const;
  const rule = (id: string): Rule => {
    const found = findRule(kind, id);
    assert.ok(found !== undefined, id);
    return found;
  };
  const third = (id: string, a: number, b: number): number => {
    const found = rule(id);
    assert.ok(found.form === 'line' && found.third !== null);
    return found.third(a, b);
  };

  it('adds net counts, so equal elements on different sides cancel', () => {
    assert.equal(third('sideSum/row', 1, -3), -2);
    assert.equal(third('sideSum/row', -2, 2), 0);
  });

  it('holds in both colors of Puzzle 2 and is a level VIII rule that works backward', () => {
    const puzzle = build(sidesPuzzle());
    const sum = rule('sideSum/row');
    assert.ok(puzzle.features.every((feature) => ruleHolds(sum, feature.values)));
    assert.equal(sum.level, 8);
    assert.equal(sum.operation, 'invertible');
  });

  it('knows the differences in both orders and the sides swapped afterwards', () => {
    assert.equal(third('sideDifference(order=firstMinusSecond)/row', 1, -2), 3);
    assert.equal(third('sideDifference(order=secondMinusFirst)/row', 1, -2), -3);
    assert.equal(third('sideSum(post=swap)/row', 1, 1), -2);
    assert.equal(sameFunction(kind, rule('sideDifference(order=firstMinusSecond,post=swap)/row'), rule('sideDifference(order=secondMinusFirst)/row')), true);
  });
});

describe('views of sides', () => {
  const view = (name: string): View => {
    const found = viewsOf(build(sidesPuzzle())).find((candidate) => candidate.name === name);
    assert.ok(found !== undefined, name);
    return found;
  };

  it('counts the elements of one color on each side and in all, without the sign', () => {
    assert.equal(view('black.plus').values[1]?.[2], 0);
    assert.equal(view('black.minus').values[1]?.[2], 2);
    assert.equal(view('black.count').values[1]?.[1], 3);
    assert.deepEqual(view('black.count').kind, { type: 'ordinal', min: 0, max: 3 });
  });

  it('counts both colors together on each side, in all, and with the sign but without colors', () => {
    assert.equal(view('sides.plus').values[0]?.[2], 3);
    assert.equal(view('sides.minus').values[0]?.[2], 1);
    assert.equal(view('sides.count').values[0]?.[2], 4);
    assert.equal(view('sides.net').values[0]?.[2], 2);
    assert.deepEqual(view('sides.net').kind, { type: 'sides', capacity: 6 });
    assert.equal(view('sides.net').valueOfOption(new Map([['black', -2], ['white', 1]])), -1);
  });
});

describe('shortcut with several layers on the level', () => {
  it('only warns when one layer is easier but another still needs the hardest rule', () => {
    const findings = runCheck('shortcut', sidesPuzzle()).filter((item) => item.subject?.startsWith('white') === true);
    assert.ok(findings.length > 0);
    assert.deepEqual(severities(findings).filter((severity) => severity !== 'info'), findings.filter((item) => item.severity !== 'info').map(() => 'warning'));
    assert.match(messages(findings), /black still needs the hardest rule/);
    assert.deepEqual(errors(runCheck('shortcut', sidesPuzzle())), []);
  });
});

describe('everyCase for side as sign', () => {
  it('accepts full rows in which elements on different sides cancel', () => {
    assert.deepEqual(runCheck('everyCase', sidesPuzzle()), []);
  });

  it('asks the full lines to show elements canceling', () => {
    const raw = sidesPuzzle();
    const black: RawMatrix = [[1, -2, -1], [1, 1, 2], [-1, -1, -2]];
    const withoutCanceling = { ...raw, features: [sides('black', 3, 'sideSum/row', black), ...raw.features.slice(1)] };
    assert.match(messages(errors(runCheck('everyCase', withoutCanceling))), /black: the full rows never show elements canceling/);
  });
});
