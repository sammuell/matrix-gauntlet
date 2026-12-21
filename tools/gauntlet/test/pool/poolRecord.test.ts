import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINITION_FORMAT } from '../../src/definition.ts';
import { generate } from '../../src/generator/generate.ts';
import { solutionBlock } from '../../src/generator/solution.ts';
import { poolRecordOf, POOL_RECORD_KEYS } from '../../src/pool/poolRecord.ts';
import { FAKE_VERSION } from '../io.ts';

// Level V draws a hidden field or noise on some seeds; seed 7 gives a puzzle (test/generate.test.ts).
const generated = generate({ level: 5, seed: 7 });
const record = poolRecordOf(generated, FAKE_VERSION);

describe('pool record', () => {
  it('names the puzzle by level, seed and generator version', () => {
    assert.equal(record.level, 5);
    assert.equal(record.seed, 7);
    assert.equal(record.generatorVersion, FAKE_VERSION);
  });

  it('holds the definition, so the puzzle can be rendered again without its seed', () => {
    assert.equal(record.format, DEFINITION_FORMAT);
    assert.deepEqual(record.scene, generated.scene);
    assert.deepEqual(record.question, generated.puzzle.question);
  });

  it('holds the columns a run picks puzzles by', () => {
    const { blueprint, puzzle } = generated;
    assert.deepEqual(record.novelty, blueprint.novelty);
    assert.equal(record.difficulty, solutionBlock(puzzle, blueprint).difficulty.total);
    assert.equal(record.fieldClass, blueprint.fieldClass);
    assert.equal(record.hasHiddenField, blueprint.hidden !== null);
    assert.equal(record.hasNoise, blueprint.noise !== null);
  });

  it('holds the answer as an index into the option SVGs, with blueprint and solution beside it', () => {
    assert.equal(record.answer, generated.puzzle.answer);
    assert.ok(record.answer >= 0 && record.answer < record.optionSvgs.length);
    assert.deepEqual(record.blueprint, generated.blueprint);
    assert.deepEqual(record.solution, solutionBlock(generated.puzzle, generated.blueprint));
  });

  it('lists its fields in the order of the contract', () => {
    assert.deepEqual(Object.keys(record), [...POOL_RECORD_KEYS]);
    assert.deepEqual([...POOL_RECORD_KEYS], [
      'level', 'seed', 'generatorVersion', 'format', 'scene', 'question', 'novelty', 'difficulty', 'fieldClass',
      'hasHiddenField', 'hasNoise', 'matrixSvg', 'optionSvgs', 'answer', 'blueprint', 'solution',
    ]);
  });
});
