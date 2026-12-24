/** The solution block, version 1: every fact the templates need, in identifiers and numbers. */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate, type Generated } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';
import { solutionBlock, SOLUTION_BLOCK_VERSION } from '../src/generator/solution.ts';
import type { Arrangement } from '../src/generator/structures.ts';
import { isLevel, type Level } from '../src/level.ts';

const SEEDS_TRIED = 40;

function puzzleOf(level: Level, arrangement: Arrangement): Generated {
  for (let seed = 0; seed < SEEDS_TRIED; seed++) {
    const generated = generate({ level, seed });
    if (generated.blueprint.arrangement === arrangement) return generated;
  }
  throw new Error(`No ${arrangement} puzzle on level ${level} in ${SEEDS_TRIED} seeds.`);
}

function levelOf(value: number): Level {
  assert.ok(isLevel(value));
  return value;
}

describe('solution block', () => {
  const single = solutionBlock(puzzleOf(levelOf(1), 'single'));
  const separate = solutionBlock(puzzleOf(levelOf(3), 'separate'));
  const nesting = solutionBlock(puzzleOf(levelOf(6), 'nesting'));
  const overlay = solutionBlock(puzzleOf(levelOf(7), 'overlay'));

  it('carries its version and arrangement', () => {
    assert.equal(SOLUTION_BLOCK_VERSION, 1);
    assert.equal(single.version, SOLUTION_BLOCK_VERSION);
    assert.equal(single.arrangement, 'single');
    assert.equal(nesting.arrangement, 'nesting');
  });

  it('names the direction of the regions only for separate layers', () => {
    assert.ok(separate.regions === 'topToBottom' || separate.regions === 'leftToRight');
    assert.equal(single.regions, null);
  });

  it('records what each layer is drawn on', () => {
    assert.equal(single.layers[0]?.figure.region, 'whole');
    assert.deepEqual(separate.layers.map((layer) => layer.figure.region).sort(), ['end', 'start', 'middle'].slice(0, separate.layers.length).sort());
    assert.deepEqual(nesting.layers.map((layer) => layer.figure.region), ['outer', 'inner', 'inner'].slice(0, nesting.layers.length));
  });

  it('gives overlaid layers a look of their own', () => {
    const looks = overlay.layers.filter((layer) => layer.figure.shape !== null && layer.figure.size !== null).map((layer) => `${layer.figure.shape} ${layer.figure.size}`);
    assert.equal(new Set(looks).size, looks.length);
  });

  it('leaves out a shape or size that differs between fields', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@size'], hidden: 'none' });
    const block = solutionBlock(generate({ level: 4, seed: 1, pins }));
    assert.equal(block.layers[0]?.figure.size, null);
    assert.equal(typeof block.layers[0]?.figure.shape, 'string');
  });

  it('holds layout, sectors and division where a layer has them', () => {
    const generated = puzzleOf(levelOf(1), 'single');
    const [spec] = generated.blueprint.layers;
    const [layer] = single.layers;
    assert.ok(spec && layer);
    assert.equal(layer.layout, spec.layout);
    assert.deepEqual(layer.sectors, spec.sectorFill && { pieces: spec.sectorFill.pieces, direction: spec.sectorFill.direction });
    assert.equal(single.division, null);
  });

  it('holds identifiers and numbers, no English prose', () => {
    const prose = (value: unknown, path: string): string[] => {
      if (typeof value === 'string') return /\s/.test(value) ? [`${path}: ${value}`] : [];
      if (value === null || typeof value !== 'object') return [];
      return Object.entries(value).flatMap(([key, child]) => prose(child, `${path}.${key}`));
    };
    for (const block of [single, separate, nesting, overlay]) assert.deepEqual(prose(block, ''), []);
  });

  it('names visible lines by scope and number', () => {
    const pins = parsePins({ layers: ['distributeThree/column@size'], question: '1,2', hidden: '0,0' });
    const block = solutionBlock(generate({ level: 5, seed: 1, pins }));
    assert.deepEqual(block.hidden?.visibleLines['size'], [{ scope: 'column', number: 2 }]);
  });
});

describe('the solution block of a spiral end', () => {
  const generatedWith = (end: string): Generated => generate({ level: 2, seed: 1, pins: parsePins({ layers: [`progression(across=1,down=1)/matrix@spiral:${end}`] }) });

  it('names the end', () => {
    assert.equal(solutionBlock(generatedWith('inner')).layers[0]?.end, 'inner');
    assert.equal(solutionBlock(generatedWith('outer')).layers[0]?.end, 'outer');
    assert.equal(solutionBlock(generate({ level: 1, seed: 1 })).layers[0]?.end, undefined);
  });

  it('gives an outer end in numbers of strokes, as a player counts them', () => {
    const generated = generatedWith('outer');
    const { features, options, question } = generated.puzzle;
    const feature = features[0]!;
    assert.ok(feature.kind.type === 'ordinal');
    const most = feature.kind.max;
    const strokes = (index: number): string => String(most - index + 1);
    const block = solutionBlock(generated);
    assert.deepEqual(block.layers[0]?.solutionLine, feature.values[question.row].map(strokes));
    for (const [option, facts] of block.options.entries()) {
      for (const missed of facts.missed) assert.equal(missed.value, strokes(Number(options[option]?.get('spiral'))));
    }
  });
});

describe('the solution block of a stroke overlay', () => {
  const pins = parsePins({ layers: ['latin(orientation=rising)/matrix@places:rays', 'constant/row@places:rays'] });
  const generated = generate({ level: 9, seed: 1, pins });

  it('holds the nine figures of each layer, the solution included', () => {
    const matrices = solutionBlock(generated).layers.map((layer) => layer.matrix);
    assert.deepEqual(matrices, generated.puzzle.features.map((feature) => feature.values));
  });

  it('holds none for any other puzzle', () => {
    assert.equal(solutionBlock(generate({ level: 4, seed: 1 })).layers.some((layer) => 'matrix' in layer), false);
  });
});
