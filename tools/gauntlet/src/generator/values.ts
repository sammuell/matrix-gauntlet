/** Field values of a layer: a 3×3 matrix of values that satisfies the layer's rule. */

import { popcount } from '../bits.ts';
import { domainOf, type FeatureKind } from '../features.ts';
import { isStrokeLayout, layoutOf } from '../layouts.ts';
import { ALL_POSITIONS, INDICES, linesOf, matrixFrom, type Matrix, type Position } from '../matrix.ts';
import { orderOf } from '../rules/progression.ts';
import { wrapFor } from '../rules/scale.ts';
import { ruleHolds, type MatrixRule, type Rule } from '../rules/types.ts';
import { isStrokeFeature, MOST_EMPTY_FIELDS, MOST_STROKES_OF_A_FIELD } from '../strokeFigures.ts';
import type { Random } from './random.ts';

const MAX_TRIES = 60;

/**
 * A value of the kind; places are neither empty nor full, because those fields show nothing to see. A stroke figure
 * may be empty, up to its limit, and every number of strokes is equally likely.
 */
export function drawValue(random: Random, kind: FeatureKind): number {
  return pickValue(random, kind, domainOf(kind).filter((value) => isDrawable(kind, value)));
}

function pickValue(random: Random, kind: FeatureKind, values: readonly number[]): number {
  if (!isStrokeFeature(kind)) return random.pick(values);
  const size = random.pick([...new Set(values.map(popcount))]);
  return random.pick(values.filter((value) => popcount(value) === size));
}

function isDrawable(kind: FeatureKind, value: number): boolean {
  if (kind.type !== 'placeset') return true;
  const count = popcount(value);
  if (isStrokeLayout(kind.layout)) return count <= MOST_STROKES_OF_A_FIELD[kind.layout];
  return count > 0 && count < layoutOf(kind.layout).size;
}

function distinct(random: Random, kind: FeatureKind, count: number): readonly number[] | undefined {
  const pool = [...domainOf(kind)];
  if (pool.length < count) return undefined;
  const picked: number[] = [];
  while (picked.length < count) {
    const value = random.pick(pool);
    pool.splice(pool.indexOf(value), 1);
    picked.push(value);
  }
  return picked;
}

function shuffled<T>(random: Random, items: readonly T[]): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length > 0) out.push(...rest.splice(random.int(rest.length), 1));
  return out;
}

/** Each line of the scope from two free fields; the third follows. Fields on no line of the scope are free. */
function drawLineRule(random: Random, kind: FeatureKind, rule: Extract<Rule, { form: 'line' }>): Matrix<number> | undefined {
  const domain = new Set(domainOf(kind));
  const values = new Map<string, number>();
  const key = (position: Position): string => `${position.row},${position.column}`;
  for (const line of linesOf(rule.scope)) {
    let done = false;
    for (let attempt = 0; attempt < MAX_TRIES && !done; attempt++) {
      const first = drawValue(random, kind);
      // Few second fields fit a rule such as "every field is the previous one turned", so they are searched, not drawn.
      const fits = domainOf(kind).filter((second) => {
        const third = rule.third?.(first, second);
        return isDrawable(kind, second) && third !== undefined && domain.has(third) && isDrawable(kind, third) && rule.holds(first, second, third);
      });
      if (fits.length === 0) continue;
      const second = pickValue(random, kind, fits);
      const third = rule.third?.(first, second) ?? Number.NaN;
      [first, second, third].forEach((value, index) => values.set(key(line[index] ?? line[0]), value));
      done = true;
    }
    if (!done) return undefined;
  }
  const matrix = matrixFrom((position) => values.get(key(position)) ?? drawValue(random, kind));
  return ruleHolds(rule, matrix) ? matrix : undefined;
}

function matrixOfRows(rows: readonly (readonly number[])[]): Matrix<number> {
  return matrixFrom((position) => rows[position.row]?.[position.column] ?? 0);
}

function drawLatin(random: Random, kind: FeatureKind, rule: MatrixRule): Matrix<number> | undefined {
  const top = distinct(random, kind, 3);
  if (top === undefined) return undefined;
  const base = shuffled(random, top);
  for (const shift of [1, 2]) {
    const matrix = matrixOfRows(INDICES.map((row) => INDICES.map((column) => base[(column + shift * row) % 3] ?? 0)));
    if (rule.holds(matrix)) return matrix;
  }
  return undefined;
}

function drawDistributeThree(random: Random, kind: FeatureKind, rule: MatrixRule): Matrix<number> | undefined {
  const three = distinct(random, kind, 3);
  if (three === undefined) return undefined;
  const lines = INDICES.map(() => shuffled(random, three));
  const byRow = rule.id.scope === 'row';
  const matrix = matrixFrom((position) => lines[byRow ? position.row : position.column]?.[byRow ? position.column : position.row] ?? 0);
  return rule.holds(matrix) ? matrix : undefined;
}

/** Starts that keep every value of a walk inside the domain; the rule's own wrap-around handles cyclic kinds. */
function drawWalk(random: Random, kind: FeatureKind, rule: MatrixRule, valueOf: (start: number, position: Position) => number): Matrix<number> | undefined {
  const domain = new Set(domainOf(kind));
  const wrap = wrapFor(kind);
  const starts = domainOf(kind).filter((start) => ALL_POSITIONS.every((position) => domain.has(wrap(valueOf(start, position)))));
  if (starts.length === 0) return undefined;
  const start = random.pick(starts);
  const matrix = matrixFrom((position) => wrap(valueOf(start, position)));
  return rule.holds(matrix) ? matrix : undefined;
}

function drawStepByLine(random: Random, kind: FeatureKind, rule: MatrixRule): Matrix<number> | undefined {
  const { first, change } = rule.id.params;
  if (typeof first !== 'number' || typeof change !== 'number') return undefined;
  const domain = new Set(domainOf(kind));
  const wrap = wrapFor(kind);
  const lines = linesOf(rule.id.scope === 'column' ? 'column' : 'row');
  const values = new Map<string, number>();
  for (const [index, line] of lines.entries()) {
    const step = first + index * change;
    const starts = domainOf(kind).filter((start) => [0, 1, 2].every((offset) => domain.has(wrap(start + offset * step))));
    if (starts.length === 0) return undefined;
    const start = random.pick(starts);
    line.forEach((position, offset) => values.set(`${position.row},${position.column}`, wrap(start + offset * step)));
  }
  const matrix = matrixFrom((position) => values.get(`${position.row},${position.column}`) ?? 0);
  return rule.holds(matrix) ? matrix : undefined;
}

function drawMatrixRule(random: Random, kind: FeatureKind, rule: MatrixRule): Matrix<number> | undefined {
  const { family, params } = rule.id;
  switch (family) {
    case 'latin':
      return drawLatin(random, kind, rule);
    case 'distributeThree':
      return drawDistributeThree(random, kind, rule);
    case 'allDifferent': {
      const nine = distinct(random, kind, 9);
      return nine === undefined ? undefined : matrixFrom((position) => nine[position.row * 3 + position.column] ?? 0);
    }
    case 'progression': {
      const [across, down] = [params['across'], params['down']];
      if (typeof across !== 'number' || typeof down !== 'number') return undefined;
      return drawWalk(random, kind, rule, (start, position) => start + position.column * across + position.row * down);
    }
    case 'sequence': {
      const [step, order] = [params['step'], params['order']];
      if (typeof step !== 'number' || (order !== 'reading' && order !== 'snake')) return undefined;
      const path = orderOf(order);
      return drawWalk(random, kind, rule, (start, position) => start + path.findIndex((other) => other.row === position.row && other.column === position.column) * step);
    }
    case 'stepByLine':
      return drawStepByLine(random, kind, rule);
    default:
      return undefined;
  }
}

/** A set operation on strokes, drawn again while it shows too many empty fields. */
function drawStrokeRule(random: Random, kind: FeatureKind, rule: Extract<Rule, { form: 'line' }>): Matrix<number> | undefined {
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const matrix = drawLineRule(random, kind, rule);
    if (matrix !== undefined && matrix.flat().filter((value) => value === 0).length <= MOST_EMPTY_FIELDS) return matrix;
  }
  return undefined;
}

/** Draws values for a rule, or undefined when this kind has no matrix that fits (e.g. nine distinct values of four). */
export function drawLayerValues(random: Random, kind: FeatureKind, rule: Rule): Matrix<number> | undefined {
  if (rule.form !== 'line') return drawMatrixRule(random, kind, rule);
  return isStrokeFeature(kind) ? drawStrokeRule(random, kind, rule) : drawLineRule(random, kind, rule);
}

