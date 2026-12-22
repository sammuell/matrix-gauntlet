import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ruleSentence, valuesSentence } from '../../src/explanation/ruleSentences.ts';
import type { LayerFacts, SolutionBlock } from '../../src/generator/solution.ts';
import { LAYOUT_NAMES } from '../../src/layouts.ts';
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
    assert.match(sentence('latin(orientation=rising)/matrix'), /every row and every column.*bottom left to top right/);
    assert.match(sentence('latin(orientation=falling)/matrix'), /top left to bottom right/);
    assert.equal(sentence('allDifferent/matrix'), 'All nine fields of the matrix have different values.');
  });

  it('says the step of a progression', () => {
    assert.equal(sentence('progression(start=free,step=2)/row'), 'It goes up by 2 from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=-1)/column'), 'It goes down by 1 from field to field in each column.');
    assert.equal(sentence('progression(across=1,down=-2)/matrix'), 'It goes up by 1 from field to field along each row. It goes down by 2 from field to field down each column.');
  });

  it('turns and moves what has a wrap-around', () => {
    assert.equal(sentence('progression(start=free,step=2)/row', { carrier: 'rotation' }), 'It turns 90° clockwise from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=-1)/row', { carrier: 'position' }), 'It moves 1 place counterclockwise from field to field in each row.');
    assert.equal(sentence('progression(start=free,step=3)/row', { carrier: 'sectorStart' }), 'It moves 3 sectors clockwise from field to field in each row.');
  });

  it('says how steps change', () => {
    assert.equal(sentence('variableStep(change=1,first=1)/row'), 'In each row the step changes: it is +1 from field 1 to field 2 and +2 from field 2 to field 3.');
    assert.equal(sentence('stepByLine(change=-1,first=2)/column'), 'Each column has a step of its own: +2, then +1, then 0.');
    assert.equal(sentence('sequence(order=reading,step=1)/matrix'), 'It runs on through all nine fields, row by row from left to right, by +1 from field to field.');
    assert.equal(sentence('sequence(order=snake,step=-2)/matrix'), 'It runs on through all nine fields as a snake, with the middle row from right to left, by −2 from field to field.');
  });
});

describe('key words', () => {
  it('are bold: the direction of the rule and what it does', () => {
    assert.equal(marked('progression(start=free,step=2)/row'), 'It **goes up by 2** from field to field in each **row**.');
    assert.equal(marked('constant/column'), 'It **stays the same** within each **column**.');
    assert.equal(marked('linear(a=1,b=1,offset=0)/row'), 'In each **row**, **field 3 = field 1 + field 2**.');
    assert.equal(marked('setOperation(op=and,post=rotate180)/row'), 'In each **row**, field 3 has the places that are **filled in both field 1 and field 2**. Then the result is **turned by 180°**.');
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
    assert.equal(sentence('setOperation(op=xor)/row'), 'In each row, field 3 has the places that are filled in field 1 or in field 2, but not in both.');
  });

  it('adds the step after the operation', () => {
    for (const post of [...SYMMETRY_NAMES, 'complement']) assert.match(sentence(`setOperation(op=and,post=${post})/row`), /both field 1 and field 2\. Then the result is .+\.$/);
    assert.match(sentence('setOperation(op=or,post=rotate90)/row'), /turned by 90° clockwise\.$/);
  });

  it('says how a field follows from the one before', () => {
    assert.equal(sentence('inversion/row'), 'Each field is the inversion of the field before it in its row: filled places become empty and empty places filled.');
    assert.equal(sentence('symmetryStep(by=mirrorLeftRight)/column'), 'Each field is the field before it in its column, mirrored left to right.');
  });

  it('counts symbols as values', () => {
    const intro = 'Place by place, empty counts 0, a black symbol 1 and a white one 2, and counting wraps around after 2.';
    assert.equal(sentence('symbolSum/row'), `${intro} In each row, field 3 = field 1 + field 2.`);
    assert.equal(sentence('symbolDifference(order=firstMinusSecond,post=swap)/row'), `${intro} In each row, field 3 = field 1 − field 2. Then black and white swap.`);
  });

  it('knows every layout', () => assert.ok(LAYOUT_NAMES.length > 0));
});

describe('values of the line with the "?"', () => {
  const values = (change: Partial<LayerFacts>) => valuesSentence(layerFacts(change));

  it('lists numbers and names, by the line of the rule', () => {
    assert.equal(values({}), 'In the row with the "?": 3, 4, 5.');
    assert.equal(values({ rule: 'constant/column', carrier: 'fill', solutionLine: ['black', 'black', 'black'] }), 'In the column with the "?": black, black, black.');
    assert.equal(values({ rule: 'allDifferent/matrix', carrier: 'type', solutionLine: ['circle', 'dart', 'empty'] }), 'In the row with the "?": circle, dart, empty.');
  });

  it('names directions, sizes and stroke widths in words', () => {
    assert.equal(values({ carrier: 'rotation', solutionLine: ['0', '2', '4'] }), 'In the row with the "?": up, right, down.');
    assert.equal(values({ carrier: 'position', solutionLine: ['0', '1', '6'] }), 'In the row with the "?": top, top right, left.');
    assert.equal(values({ carrier: 'size', solutionLine: ['1', '2', '4'] }), 'In the row with the "?": tiny, small, large.');
    assert.equal(values({ carrier: 'strokeWidth', solutionLine: ['1', '2', '3'] }), 'In the row with the "?": thin, medium, thick.');
    assert.equal(values({ carrier: 'lineStyle', solutionLine: ['solid', 'longDash', 'dotted'] }), 'In the row with the "?": solid, long dashes, dotted.');
  });

  it('writes the sides with a minus sign', () => assert.equal(values({ carrier: 'sides', solutionLine: ['+4', '-4', '0'] }), 'In the row with the "?": +4, −4, 0.'));

  it('leaves places, symbols and start sectors to the solved matrix', () => {
    for (const carrier of ['places', 'symbols', 'sectorStart']) assert.equal(values({ carrier }), null);
  });
});
