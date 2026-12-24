/** The generator as a package: what a web app in the same workspace imports by name. */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FAKE_VERSION } from './io.ts';

const PACKAGE_NAME = 'matrix-gauntlet-tools';

describe('library entry', () => {
  it('exposes exactly the names of the contract', async () => {
    const entry = (await import(PACKAGE_NAME)) as Record<string, unknown>;
    assert.deepEqual(Object.keys(entry).sort(), ['DEFINITION_FORMAT', 'GenerateFailure', 'POOL_RECORD_KEYS', 'SOLUTION_BLOCK_VERSION', 'explanationOf', 'generate', 'layerMatricesOf', 'poolRecordOf', 'readDefinition', 'renderPuzzle', 'renderSolvedMatrix']);
  });

  it('generates, describes and renders a puzzle through the package name', async () => {
    const { generate, poolRecordOf, renderPuzzle } = (await import(PACKAGE_NAME)) as typeof import('../src/index.ts');
    const record = poolRecordOf(generate({ level: 1, seed: 7 }), FAKE_VERSION);
    assert.equal(renderPuzzle({ scene: record.scene, question: record.question }).matrix, record.matrixSvg);
  });
});
