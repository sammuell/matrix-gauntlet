import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ruleSentence, valuesSentence } from '../../src/explanation/ruleSentences.ts';
import { layerLabels } from '../../src/explanation/layerName.ts';
import type { LayerFacts, SolutionBlock } from '../../src/generator/solution.ts';
import { SYMMETRY_NAMES } from '../../src/layouts.ts';
import { SET_OPERATIONS } from '../../src/rules/sets.ts';
import { blockOf, layerFacts } from './facts.ts';

function sentence(rule: string, change: Partial<LayerFacts> = {}, block: Partial<SolutionBlock> = {}): string {
  return marked(rule, change, block).replaceAll('**', '');
}

function marked(rule: string, change: Partial<LayerFacts> = {}, block: Partial<SolutionBlock> = {}): string {
  return ruleSentence(layerFacts({ rule, ...change }), blockOf(block));
}

describe('basic and progression sentences', () => {
  it('says what stays and what is shared out', () => {
    assert.equal(sentence('constant/row'), 'It stays the same within each row.');
    assert.equal(sentence('distributeThree/column'), 'Each column holds the same three values, each once.');
    assert.match(sentence('latin(orientation=rising)/matrix'), /every row and every column of the matrix.*bottom left to top right/);
    assert.match(sentence('latin(orientation=falling)/matrix'), /top left to bottom right/);
    assert.equal(sentence('allDifferent/matrix'), 'All nine fields of the matrix have different values.');
  });

  it('says the step of a progression', () => {
    assert.equal(sentence('progression(start=free,step=2)/row'), 'It goes up by 2 from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=-1)/column'), 'It goes down by 1 from field to field in each column.');
    assert.equal(sentence('progression(across=1,down=-2)/matrix'), 'Across the whole matrix: it goes up by 1 from field to field along each row. It goes down by 2 from field to field down each column.');
    assert.equal(sentence('progression(across=1,down=1)/matrix'), 'It goes up by 1 from field to field along each row and down each column.');
  });

  it('turns and moves what has a wrap-around', () => {
    assert.equal(sentence('progression(start=free,step=2)/row', { carrier: 'rotation' }), 'It turns 90° clockwise from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=-1)/row', { carrier: 'position' }), 'It moves 1 position counterclockwise from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=3)/row', { carrier: 'sectorStart' }), 'It moves 3 sectors clockwise from field to field in each row.');
  });

  it('says how steps change', () => {
    assert.equal(sentence('variableStep(change=1,first=1)/row'), 'In each row the step changes: it is +1 from field 1 to field 2 and +2 from field 2 to field 3.');
    assert.equal(sentence('stepByLine(change=-1,first=2)/column'), 'Each column has a step of its own: +2, then +1, then 0.');
    assert.equal(sentence('sequence(order=reading,step=1)/matrix'), 'It runs on through all nine fields of the matrix, row by row from left to right, by +1 from field to field.');
    assert.equal(sentence('sequence(order=snake,step=-2)/matrix'), 'It runs on through all nine fields of the matrix as a snake, with the middle row from right to left, by −2 from field to field.');
  });
});

describe('spiral end sentences', () => {
  const inner = { carrier: 'spiral', end: 'inner' as const };
  const outer = { carrier: 'spiral', end: 'outer' as const };

  it('gains strokes at the inner end with a step up, and loses them at the outer end', () => {
    assert.equal(sentence('progression(start=free,step=1)/row', inner), 'It gains 1 stroke from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=1)/row', outer), 'It loses 1 stroke from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=-2)/column', inner), 'It loses 2 strokes from field to field in each column.');
    assert.equal(sentence('progression(start=free,step=-2)/column', outer), 'It gains 2 strokes from field to field in each column.');
  });

  it('says both directions of an outer end', () => {
    assert.equal(sentence('progression(across=1,down=-2)/matrix', outer),
      'Across the whole matrix: it loses 1 stroke from field to field along each row. It gains 2 strokes from field to field down each column.');
  });

  it('reads a block stored without the end as before', () => {
    assert.equal(sentence('progression(start=free,step=1)/row', { carrier: 'spiral' }), 'It goes up by 1 from field to field in each row.');
  });
});

/** A layer whose shape a rule or noise changes. */
const anyShape = { figure: { region: 'whole' as const, shape: null, size: null, dots: false } };

describe('key words', () => {
  it('are bold: the direction of the rule and what it does', () => {
    assert.equal(marked('progression(start=free,step=2)/row'), 'It **goes up by 2** from field to field in each **row**.');
    assert.equal(marked('constant/column'), 'It **stays the same** within each **column**.');
    assert.equal(marked('linear(a=1,b=1,offset=0)/row'), 'In each **row**, **field 3 = field 1 + field 2**.');
    assert.equal(marked('setOperation(op=and,post=rotate180)/row', anyShape), 'In each **row**, field 3 is the **AND** of fields 1 and 2: it has a shape only where both have one. Then the result is **turned by 180°**.');
  });

  it('are marked in pairs in every template', () => {
    for (const { name } of SET_OPERATIONS) assert.equal(marked(`setOperation(op=${name})/row`).split('**').length % 2, 1, name);
  });
});

describe('arithmetic and side sentences', () => {
  it('writes field 3 from fields 1 and 2', () => {
    assert.equal(sentence('linear(a=1,b=1,offset=0)/row'), 'In each row, field 3 = field 1 + field 2.');
    assert.equal(sentence('linear(a=-1,b=1,offset=-1)/row'), 'In each row, field 3 = field 2 − field 1 − 1.');
    assert.equal(sentence('linear(a=1,b=0,offset=2)/column'), 'In each column, field 3 = field 1 + 2.');
    assert.equal(sentence('absoluteDifference(offset=0)/row'), 'In each row, field 3 is the difference of fields 1 and 2, the larger minus the smaller.');
    assert.equal(sentence('absoluteDifference(offset=1)/row'), 'In each row, field 3 is the difference of fields 1 and 2, the larger minus the smaller, plus 1.');
    assert.equal(sentence('constantSum(sum=9)/row'), 'The three fields of each row add up to 9.');
  });

  it('reads the two sides of each division as plus and minus', () => {
    const horizontal = sentence('sideSum/row', { carrier: 'sides' }, { division: 'horizontal' });
    assert.equal(horizontal, 'Elements above the line count as plus, elements below it as minus. In each row, field 3 = field 1 + field 2.');
    assert.match(sentence('sideSum/row', {}, { division: 'vertical' }), /^Elements left of the line.*right of it/);
    assert.match(sentence('sideSum/row', {}, { division: 'diagonal' }), /upper side.*lower side/);
    assert.match(sentence('sideDifference(order=secondMinusFirst)/row', {}, { division: 'antiDiagonal' }), /field 3 = field 2 − field 1\.$/);
    assert.match(sentence('sideDifference(order=firstMinusSecond,post=swap)/row', {}, { division: 'horizontal' }), /field 3 = field 1 − field 2\. Then the two sides swap\.$/);
  });
});

describe('place and symbol sentences', () => {
  it('has a sentence for every set operation', () => {
    const texts = SET_OPERATIONS.map(({ name }) => sentence(`setOperation(op=${name})/row`, { carrier: 'places' }));
    assert.equal(new Set(texts).size, SET_OPERATIONS.length);
    assert.equal(sentence('setOperation(op=xor)/row', anyShape), 'In each row, field 3 is the XOR of fields 1 and 2: it has a shape wherever exactly one of them has one.');
  });

  it('adds the step after the operation', () => {
    for (const post of [...SYMMETRY_NAMES, 'complement']) assert.match(sentence(`setOperation(op=and,post=${post})/row`), /only where both have one\. Then the result is .+\.$/);
    assert.match(sentence('setOperation(op=or,post=rotate90)/row'), /turned by 90° clockwise\.$/);
  });

  it('says how a field follows from the one before', () => {
    assert.equal(sentence('inversion/row', anyShape), 'Each field is the inversion of the field before it in its row: shapes and gaps swap.');
    assert.equal(sentence('symmetryStep(by=mirrorLeftRight)/column'), 'Each field is the field before it in its column, mirrored left to right.');
  });

  it('counts symbols as values', () => {
    const intro = 'Position by position, empty counts 0, a black symbol 1 and a white one 2, and counting wraps around after 2.';
    assert.equal(sentence('symbolSum/row'), `${intro} In each row, field 3 = field 1 + field 2.`);
    assert.equal(sentence('symbolDifference(order=firstMinusSecond,post=swap)/row'), `${intro} In each row, field 3 = field 1 − field 2. Then black and white swap.`);
  });
});

describe('set operations', () => {
  const triangles = { carrier: 'places', figure: { region: 'whole' as const, shape: 'triangle', size: 2, dots: false } };
  const operation = (op: string, change: Partial<LayerFacts> = triangles) => sentence(`setOperation(op=${op})/row`, change);
  const named = (name: string, rest: string) => `In each row, field 3 is ${name} of fields 1 and 2: it has ${rest}.`;

  it('are named and then told with the shape', () => {
    assert.equal(operation('and'), named('the AND', 'a triangle only where both have one'));
    assert.equal(operation('or'), named('the OR', 'a triangle wherever at least one has one'));
    assert.equal(operation('nor'), named('the NOR', 'a triangle only where neither has one'));
    assert.equal(operation('nand'), named('the NAND', 'a triangle everywhere except where both have one'));
    assert.equal(operation('xnor'), named('the XNOR', 'a triangle wherever they agree: both have one, or neither has'));
    assert.equal(operation('firstErasedBySecond'), "In each row, field 3 is the erasure of field 1 by field 2: it has field 1's triangles, minus those that field 2 also has.");
    assert.equal(operation('secondErasedByFirst'), "In each row, field 3 is the erasure of field 2 by field 1: it has field 2's triangles, minus those that field 1 also has.");
  });

  it('are worded on their own where "of fields 1 and 2" does not fit', () => {
    assert.equal(operation('notFirst'), 'In each row, field 3 is NOT field 1: it has a triangle wherever field 1 has none.');
    assert.equal(operation('firstImpliesSecond'), "In each row, field 3 is the implication from field 1 to field 2: it has a triangle everywhere except where field 1 has one and field 2 doesn't.");
    assert.equal(operation('first'), 'In each row, field 3 repeats field 1.');
    assert.equal(operation('empty'), 'In each row, field 3 is empty.');
    assert.equal(operation('full'), 'In each row, field 3 has a triangle in every position.');
  });

  it('take the article the shape needs', () => {
    assert.match(operation('or', { figure: { ...triangles.figure, shape: 'arrow' } }), /it has an arrow wherever/);
  });
});

describe('values of the line with the "?"', () => {
  const values = (change: Partial<LayerFacts>) => valuesSentence(layerFacts(change));

  it('lists numbers and names, by the line of the rule', () => {
    assert.equal(values({}), 'In the row with the "?": 3, 4, 5.');
    assert.equal(values({ rule: 'constant/column', carrier: 'fill', solutionLine: ['black', 'black', 'black'] }), 'In the column with the "?": black, black, black.');
    assert.equal(values({ rule: 'allDifferent/matrix', carrier: 'type', solutionLine: ['circle', 'dart', 'empty'] }), 'In the row of the matrix with the "?": circle, dart, empty.');
  });

  it('names directions, sizes and stroke widths in words', () => {
    assert.equal(values({ carrier: 'rotation', solutionLine: ['0', '2', '4'] }), 'In the row with the "?": up, right, down.');
    assert.equal(values({ carrier: 'position', solutionLine: ['0', '1', '6'] }), 'In the row with the "?": top, top right, left.');
    assert.equal(values({ carrier: 'size', solutionLine: ['1', '2', '4'] }), 'In the row with the "?": tiny, small, large.');
    assert.equal(values({ carrier: 'strokeWidth', solutionLine: ['1', '2', '3'] }), 'In the row with the "?": thin, medium, thick.');
    assert.equal(values({ carrier: 'lineStyle', solutionLine: ['solid', 'longDash', 'dotted'] }), 'In the row with the "?": solid, long dashes, dotted.');
  });

  it('writes the sides with a minus sign', () => assert.equal(values({ carrier: 'sides', solutionLine: ['+4', '-4', '0'] }), 'In the row with the "?": +4, −4, 0.'));

  it('leaves places, symbols and start sectors to the solved matrix, and says so', () => {
    assert.equal(values({ carrier: 'places' }), 'The solved matrix shows where they sit.');
    assert.equal(values({ carrier: 'symbols' }), 'The solved matrix shows the symbols.');
    assert.equal(values({ carrier: 'sectorStart' }), 'The solved matrix shows where the sectors start.');
  });
});

describe('set operations on strokes', () => {
  const rays: Partial<LayerFacts> = { carrier: 'places', feature: 'places', layout: 'rays', figure: { region: 'whole', shape: 'stroke', size: null, dots: false } };

  it('speaks of lines, never of places or their numbers', () => {
    for (const op of ['or', 'and', 'xor', 'firstErasedBySecond', 'secondErasedByFirst']) {
      const said = sentence(`setOperation(op=${op})/row`, rays);
      assert.match(said, /\blines?\b/, op);
      assert.doesNotMatch(said, /place|position|shape|\{/, op);
    }
  });

  it('labels the layer "Lines"', () => {
    assert.deepEqual(layerLabels(blockOf({ layers: [layerFacts({ rule: 'setOperation(op=xor)/row', ...rays })] })), ['Lines']);
  });
});
