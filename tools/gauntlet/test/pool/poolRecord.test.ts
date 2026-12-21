import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINITION_FORMAT } from '../../src/definition.ts';
import { generate } from '../../src/generator/generate.ts';
import { solutionBlock } from '../../src/generator/solution.ts';
import { poolRecordOf, POOL_RECORD_KEYS, type PoolRecord } from '../../src/pool/poolRecord.ts';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import { renderSolvedMatrix } from '../../src/render/solvedMatrix.ts';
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

  it('holds exactly the SVGs render draws from its scene and question', () => {
    const rendered = renderPuzzle({ scene: record.scene, question: record.question });
    assert.equal(record.matrixSvg, rendered.matrix);
    assert.deepEqual(record.optionSvgs, rendered.options);
  });

  it('holds the solved matrix, drawn from the definition and the solved fields', () => {
    assert.equal(record.solvedMatrixSvg, renderSolvedMatrix({ scene: record.scene, question: record.question }, generated.solvedFields));
  });

  it('lists the solved matrix after the solution block', () => {
    assert.equal(POOL_RECORD_KEYS[POOL_RECORD_KEYS.indexOf('solution') + 1], 'solvedMatrixSvg');
  });

  it('changes no public field when only the answer changes', () => {
    const otherAnswer = (generated.puzzle.answer + 1) % record.optionSvgs.length;
    const moved = poolRecordOf({ ...generated, puzzle: { ...generated.puzzle, answer: otherAnswer } }, FAKE_VERSION);
    const publicPart = ({ answer: _answer, blueprint: _blueprint, solution: _solution, solvedMatrixSvg: _solved, ...rest }: PoolRecord) => rest;
    assert.notEqual(moved.answer, record.answer);
    assert.deepEqual(publicPart(moved), publicPart(record));
  });

  it('builds every id of an option from the puzzle hash and the option letter only', () => {
    for (const { letter, svg } of record.optionSvgs) {
      const ids = [...svg.matchAll(/\bid="([^"]*)"|url\(#([^)]*)\)/g)].map(([, id, reference]) => id ?? reference ?? '');
      for (const id of ids) assert.match(id, new RegExp(`^p[0-9a-f]{8}-${letter.toLowerCase()}-`), `${letter}: ${id}`);
    }
  });

  it('lists its fields in the order of the contract', () => {
    assert.deepEqual(Object.keys(record), [...POOL_RECORD_KEYS]);
    assert.deepEqual([...POOL_RECORD_KEYS], [
      'level', 'seed', 'generatorVersion', 'format', 'scene', 'question', 'novelty', 'difficulty', 'fieldClass',
      'hasHiddenField', 'hasNoise', 'matrixSvg', 'optionSvgs', 'answer', 'blueprint', 'solution', 'solvedMatrixSvg',
    ]);
  });
});
