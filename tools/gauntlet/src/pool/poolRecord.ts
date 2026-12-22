/**
 * A pool record: one puzzle as the website stores it. The SVGs and option letters are public; the answer, blueprint
 * block and solved matrix are private and must never reach a player before the answer.
 */

import { DEFINITION_FORMAT } from '../definition.ts';
import type { Blueprint, Novelty } from '../generator/blueprint.ts';
import type { Generated } from '../generator/generate.ts';
import { solutionBlock, type SolutionBlock } from '../generator/solution.ts';
import type { Level } from '../level.ts';
import type { Position } from '../matrix.ts';
import { renderPuzzle } from '../render/renderPuzzle.ts';
import { renderSolvedMatrix } from '../render/solvedMatrix.ts';
import type { Scene } from '../scene.ts';

export interface PoolRecord {
  readonly level: Level;
  readonly seed: number;
  readonly generatorVersion: string;
  readonly format: number;
  readonly scene: Scene;
  readonly question: Position;
  readonly novelty: Novelty | null;
  readonly difficulty: number;
  readonly fieldClass: Blueprint['fieldClass'];
  readonly hasHiddenField: boolean;
  readonly hasNoise: boolean;
  readonly matrixSvg: string;
  readonly optionSvgs: readonly { readonly letter: string; readonly svg: string }[];
  readonly answer: number;
  readonly blueprint: Blueprint;
  readonly solution: SolutionBlock;
  /** The matrix with the solution and the hidden field drawn; shown only after the answer. */
  readonly solvedMatrixSvg: string;
}

/** The order of the fields in every record, as the contract lists them. */
export const POOL_RECORD_KEYS = [
  'level', 'seed', 'generatorVersion', 'format', 'scene', 'question', 'novelty', 'difficulty', 'fieldClass',
  'hasHiddenField', 'hasNoise', 'matrixSvg', 'optionSvgs', 'answer', 'blueprint', 'solution', 'solvedMatrixSvg',
] as const satisfies readonly (keyof PoolRecord)[];

export function poolRecordOf(generated: Generated, generatorVersion: string): PoolRecord {
  const { blueprint, puzzle, scene, solvedFields } = generated;
  const solution = solutionBlock(generated);
  // Rendered from scene and question alone, as render does, so no picture can depend on the answer.
  const rendered = renderPuzzle({ scene, question: puzzle.question });
  return {
    level: blueprint.level,
    seed: blueprint.seed,
    generatorVersion,
    format: DEFINITION_FORMAT,
    scene,
    question: puzzle.question,
    novelty: blueprint.novelty,
    difficulty: solution.difficulty.total,
    fieldClass: blueprint.fieldClass,
    hasHiddenField: blueprint.hidden !== null,
    hasNoise: blueprint.noise !== null,
    matrixSvg: rendered.matrix,
    optionSvgs: rendered.options,
    answer: puzzle.answer,
    blueprint,
    solution,
    solvedMatrixSvg: renderSolvedMatrix({ scene, question: puzzle.question }, solvedFields),
  };
}
