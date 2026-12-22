import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fill } from '../../src/explanation/fill.ts';
import { DIRECTION_WORDS, FILL_WORDS, LINE_STYLE_WORDS, NOISE_SENTENCES, PLACE_WORDS, PROPERTY_WORDS, SHAPE_PLURALS, SHAPE_WORDS } from '../../src/explanation/words.ts';
import { CARRIERS } from '../../src/generator/carriers.ts';
import { lineStylesAt } from '../../src/generator/levels.ts';
import { FILLS, NOISE_KINDS, SHAPES } from '../../src/generator/pools.ts';

describe('words of the explanation', () => {
  it('has a property word for every carrier', () => {
    for (const { name } of CARRIERS) assert.ok(PROPERTY_WORDS[name], name);
  });

  it('has words for every shape, fill, line style and noise kind', () => {
    for (const shape of SHAPES) assert.ok(SHAPE_WORDS[shape] && SHAPE_PLURALS[shape], shape);
    for (const value of FILLS) assert.ok(FILL_WORDS[value], value);
    for (const style of lineStylesAt(10)) assert.ok(LINE_STYLE_WORDS[style], style);
    for (const { name } of NOISE_KINDS) assert.ok(NOISE_SENTENCES[name], name);
  });

  it('names the eight rotation steps and ring places as directions', () => {
    assert.deepEqual(DIRECTION_WORDS, ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left']);
    assert.equal(PLACE_WORDS.length, 8);
  });
});

describe('fill', () => {
  it('puts the values into the placeholders', () => {
    assert.equal(fill('It goes up by {step} in each {line}.', { step: 2, line: 'row' }), 'It goes up by 2 in each row.');
  });

  it('refuses a placeholder without a value', () => {
    assert.throws(() => fill('by {step}', {}), /step/);
  });
});
