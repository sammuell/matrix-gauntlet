/** Progressions on ordinal and cyclic scales. */

import type { FeatureKind } from '../features.ts';
import { ALL_POSITIONS, INDICES, lineValues, linesOf, valueAt, type LineScope, type Matrix, type Position } from '../matrix.ts';
import { axisContribution, FAMILIES, numericValues, PROGRESSION_START, PROGRESSION_STEP } from './axes.ts';
import { PROGRESSION } from './descriptionLength.ts';
import { signedSteps, wrapFor, type Wrap } from './scale.ts';
import { inEveryScope, LINE_SCOPES, matrixRule, type Rule } from './types.ts';

const STEP_CHANGES = [-2, -1, 1, 2] as const;
const FIRST_STEPS = [-3, -2, -1, 0, 1, 2, 3] as const;
const ORDERS = ['reading', 'snake'] as const;
type Order = (typeof ORDERS)[number];

export function progressionRules(kind: FeatureKind): readonly Rule[] {
  const wrap = wrapFor(kind);
  const steps = signedSteps(numericValues(PROGRESSION_STEP));
  return [
    ...steps.flatMap((step) => freeStart(step, wrap)),
    ...steps.flatMap((across) => steps.map((down) => bothDirections(across, down, wrap))),
    ...FIRST_STEPS.flatMap((first) => STEP_CHANGES.flatMap((change) => variableStep(first, change, wrap))),
    ...FIRST_STEPS.flatMap((first) => STEP_CHANGES.flatMap((change) => LINE_SCOPES.map((scope) => stepByLine(first, change, scope, wrap)))),
    ...ORDERS.flatMap((order) => steps.map((step) => sequence(order, step, wrap))),
  ];
}

function stepDescriptionLength(step: number): number {
  return Math.abs(step) - 1;
}

function freeStart(step: number, wrap: Wrap): readonly Rule[] {
  const spec = {
    family: 'progression',
    params: { start: 'free', step },
    descriptionLength: PROGRESSION.freeStart.descriptionLength + stepDescriptionLength(step),
    contributions: [FAMILIES.progression, axisContribution(PROGRESSION_START, 'free'), axisContribution(PROGRESSION_STEP, Math.abs(step))],
  };
  return inEveryScope(spec, { holds: (a, b, c) => wrap(a + step) === b && wrap(b + step) === c, third: (_a, b) => wrap(b + step) });
}

/** Every field follows from its row and its column: value = start + column * across + row * down. */
function bothDirections(across: number, down: number, wrap: Wrap): Rule {
  const spec = {
    family: 'progression',
    params: { across, down },
    descriptionLength: PROGRESSION.bothDirections.descriptionLength + Math.max(stepDescriptionLength(across), stepDescriptionLength(down)),
    contributions: [FAMILIES.progression, axisContribution(PROGRESSION_START, 'both'), axisContribution(PROGRESSION_STEP, Math.max(Math.abs(across), Math.abs(down)))],
  };
  return matrixRule(spec, 'matrix', false, (matrix) => {
    const start = matrix[0][0];
    return ALL_POSITIONS.every((p) => valueAt(matrix, p) === wrap(start + p.column * across + p.row * down));
  });
}

/** Within each line the step changes: field 2 = field 1 + first, field 3 = field 2 + first + change. */
function variableStep(first: number, change: number, wrap: Wrap): readonly Rule[] {
  const spec = { family: 'variableStep', params: { first, change }, ...PROGRESSION.variableStep, contributions: [FAMILIES.variableStep] };
  return inEveryScope(spec, {
    holds: (a, b, c) => wrap(a + first) === b && wrap(b + first + change) === c,
    third: (_a, b) => wrap(b + first + change),
  });
}

/** Line i of the scope runs with step first + i * change. */
function stepByLine(first: number, change: number, scope: LineScope, wrap: Wrap): Rule {
  const spec = { family: 'stepByLine', params: { first, change }, ...PROGRESSION.stepByLine, contributions: [FAMILIES.stepByLine] };
  return matrixRule(spec, scope, false, (matrix) =>
    linesOf(scope).every((line, index) => {
      const step = first + index * change;
      const [a, b, c] = lineValues(matrix, line);
      return wrap(a + step) === b && wrap(b + step) === c;
    }),
  );
}

export function orderOf(order: Order): readonly Position[] {
  return INDICES.flatMap((row) => {
    const columns = order === 'snake' && row === 1 ? [...INDICES].reverse() : INDICES;
    return columns.map((column) => ({ row, column }));
  });
}

/** One progression through all nine fields, in reading order or as a snake. */
function sequence(order: Order, step: number, wrap: Wrap): Rule {
  const spec = { family: 'sequence', params: { order, step }, descriptionLength: PROGRESSION.sequence.descriptionLength + stepDescriptionLength(step), contributions: [FAMILIES.sequence] };
  const path = orderOf(order);
  return matrixRule(spec, 'matrix', false, (matrix: Matrix<number>) =>
    path.every((position, index) => index === 0 || valueAt(matrix, position) === wrap(valueAt(matrix, path[0] ?? position) + index * step)),
  );
}
