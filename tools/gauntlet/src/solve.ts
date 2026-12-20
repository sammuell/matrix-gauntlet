/**
 * Brute force over the unknown fields (the hidden field and the "?"): which rules fit the visible fields,
 * and which values do they allow for the "?".
 */

import type { View } from './derived.ts';
import { domainOf } from './features.ts';
import { ALL_POSITIONS, linesOf, samePosition, valueAt, type Line, type Matrix, type Position } from './matrix.ts';
import type { Puzzle } from './model.ts';
import { rulesFor } from './rules/index.ts';
import type { LineRule, MatrixRule, Rule } from './rules/types.ts';
import { LINE_ASSIGNMENT_WORK, MATRIX_ASSIGNMENT_WORK, UNLIMITED, type WorkMeter } from './workMeter.ts';

export interface Candidate {
  readonly rule: Rule;
  readonly view: View;
  /** Description length of the rule plus that of the view. */
  readonly descriptionLength: number;
  /** Values the rule allows for the "?". */
  readonly solutions: ReadonlySet<number>;
}

export interface SolveOptions {
  /** Fields treated as unknown in addition to the hidden field and the "?". */
  readonly unknown?: readonly Position[];
  /** Stop at the first completion: enough to know that the rule fits, much faster. */
  readonly firstOnly?: boolean;
  /** Charged for every assignment tried; `generate` ends a run through it. */
  readonly meter?: WorkMeter;
}

/** What one search runs over. */
interface Search {
  readonly view: View;
  readonly unknown: readonly Position[];
  readonly question: Position;
  readonly firstOnly: boolean;
  readonly meter: WorkMeter;
}

/** Assignments tried for one matrix rule before giving up; beyond it the result would take too long. */
const MAX_ASSIGNMENTS = 2_000_000;
/** A matrix search charges its work in chunks: a full one takes seconds and must stop soon after the budget or the cutoff. */
const MATRIX_CHARGE_CHUNK = 4096;

export class SearchTooLargeError extends Error {
  constructor(view: string, rule: string, assignments: number) {
    super(`Too many unknown fields to try ${rule} on ${view}: ${assignments} assignments`);
    this.name = 'SearchTooLargeError';
  }
}

export function unknownPositions(puzzle: Puzzle, options: SolveOptions = {}): readonly Position[] {
  const extra = options.unknown ?? [];
  return ALL_POSITIONS.filter(
    (position) =>
      samePosition(position, puzzle.question) ||
      puzzle.hidden.some((hidden) => samePosition(hidden, position)) ||
      extra.some((other) => samePosition(other, position)),
  );
}

export function candidates(puzzle: Puzzle, view: View, options: SolveOptions = {}): readonly Candidate[] {
  return rulesFor(view.kind, view.attribute).flatMap((rule) => {
    const solutions = solveRule(puzzle, view, rule, options);
    return solutions === null ? [] : [{ rule, view, descriptionLength: rule.descriptionLength + view.extraDescriptionLength, solutions }];
  });
}

/** The values the rule allows for the "?", or null when the rule contradicts the known fields. */
export function solveRule(puzzle: Puzzle, view: View, rule: Rule, options: SolveOptions = {}): ReadonlySet<number> | null {
  const search: Search = {
    view,
    unknown: unknownPositions(puzzle, options),
    question: puzzle.question,
    firstOnly: options.firstOnly ?? false,
    meter: options.meter ?? UNLIMITED,
  };
  const solutions = rule.form === 'line' ? solveLines(search, rule) : solveMatrix(search, rule);
  return solutions.size === 0 ? null : solutions;
}

/** Groups candidates by solution; within each solution the cheapest come first. */
export function solutionTable(list: readonly Candidate[]): ReadonlyMap<number, readonly Candidate[]> {
  const table = new Map<number, Candidate[]>();
  for (const candidate of list) {
    for (const solution of candidate.solutions) table.set(solution, [...(table.get(solution) ?? []), candidate]);
  }
  for (const [solution, group] of table) table.set(solution, [...group].sort((a, b) => a.descriptionLength - b.descriptionLength));
  return table;
}

function isUnknown(unknown: readonly Position[], position: Position): boolean {
  return unknown.some((other) => samePosition(other, position));
}

/** Line rules: the lines of a scope are disjoint, so each line is solved on its own. */
function solveLines(search: Search, rule: LineRule): Set<number> {
  const solutions = new Set<number>();
  for (const line of linesOf(rule.scope)) {
    const questionStep = line.findIndex((position) => samePosition(position, search.question));
    const found = completionsOf(search, rule, line, questionStep >= 0 && !search.firstOnly);
    if (found.length === 0) return new Set();
    if (questionStep >= 0) found.forEach((values) => solutions.add(values[questionStep] ?? Number.NaN));
  }
  return solutions;
}

type Triple = readonly [number, number, number];

/** All completions of a line, or just the first one when only existence matters. */
function completionsOf(search: Search, rule: LineRule, line: Line, all: boolean): readonly Triple[] {
  const { view, unknown } = search;
  const known = line.map((position) => (isUnknown(unknown, position) ? null : valueAt(view.values, position)));
  const domain = domainOf(view.kind);
  const inDomain = new Set(domain);
  const computeThird = rule.third !== null && known[2] === null;
  const searched = computeThird ? [0, 1] : [0, 1, 2];
  const free = searched.filter((step) => known[step] === null);
  const results: Triple[] = [];
  const cases = domain.length ** free.length;
  if (cases > MAX_ASSIGNMENTS) throw new SearchTooLargeError(view.name, rule.key, cases);
  if (free.length > 2) throw new RangeError('A line has at most two unknown fields: the "?" and one hidden field');
  const [firstFree, secondFree] = free;
  const choices = (step: number | undefined): readonly (number | null)[] => (step === undefined ? [null] : domain);
  let tried = 0;
  // Two unknown fields cover 512² cases on a 3×3 grid of places, so this loop avoids allocating per case.
  everyChoice: for (const a of choices(firstFree)) {
    for (const b of choices(secondFree)) {
      tried++;
      const values: [number, number, number] = [known[0] ?? Number.NaN, known[1] ?? Number.NaN, known[2] ?? Number.NaN];
      if (firstFree !== undefined && a !== null) values[firstFree] = a;
      if (secondFree !== undefined && b !== null) values[secondFree] = b;
      const [first, second] = values;
      const third = computeThird && rule.third !== null ? rule.third(first, second) : values[2];
      if (!inDomain.has(third) || !rule.holds(first, second, third)) continue;
      results.push([first, second, third]);
      if (!all) break everyChoice;
    }
  }
  // At most 512² assignments, a few ms: charged once, after the loop.
  search.meter.charge(tried * LINE_ASSIGNMENT_WORK);
  return results;
}

/**
 * Symbolic rules only compare values, so unseen values are interchangeable: the known values plus
 * one fresh value per unknown field cover every case.
 */
function valuePool(view: View, rule: MatrixRule, unknown: readonly Position[]): readonly number[] {
  const domain = domainOf(view.kind);
  if (!rule.symbolic) return domain;
  const known = new Set(ALL_POSITIONS.filter((position) => !isUnknown(unknown, position)).map((position) => valueAt(view.values, position)));
  const fresh = domain.filter((value) => !known.has(value)).slice(0, unknown.length);
  return [...known, ...fresh];
}

function solveMatrix(search: Search, rule: MatrixRule): Set<number> {
  const { view, unknown, meter } = search;
  const pool = valuePool(view, rule, unknown);
  const total = pool.length ** unknown.length;
  if (total > MAX_ASSIGNMENTS) throw new SearchTooLargeError(view.name, rule.key, total);
  const solutions = new Set<number>();
  const odometer = new Odometer(view.values, unknown, pool);
  let uncharged = 0;
  do {
    if (++uncharged === MATRIX_CHARGE_CHUNK) {
      meter.charge(uncharged * MATRIX_ASSIGNMENT_WORK);
      uncharged = 0;
    }
    if (!rule.holds(odometer.matrix)) continue;
    solutions.add(valueAt(odometer.matrix, search.question));
    if (search.firstOnly) break;
  } while (odometer.next());
  meter.charge(uncharged * MATRIX_ASSIGNMENT_WORK);
  return solutions;
}

/**
 * Every assignment of the pool to the unknown fields, written into one copy of the matrix: a full search tries up to
 * millions, so nothing is allocated per assignment. The last unknown field steps fastest.
 */
class Odometer {
  readonly matrix: Matrix<number>;
  readonly #rows: number[][];
  readonly #unknown: readonly Position[];
  readonly #pool: readonly number[];
  readonly #indices: number[];

  constructor(values: Matrix<number>, unknown: readonly Position[], pool: readonly number[]) {
    this.#rows = values.map((row) => [...row]);
    this.matrix = this.#rows as unknown as Matrix<number>;
    this.#unknown = unknown;
    this.#pool = pool;
    this.#indices = unknown.map(() => 0);
    unknown.forEach((_, slot) => this.#write(slot));
  }

  /** Steps to the next assignment; false after the last one. */
  next(): boolean {
    for (let slot = this.#indices.length - 1; slot >= 0; slot--) {
      const index = (this.#indices[slot] ?? 0) + 1;
      const carries = index === this.#pool.length;
      this.#indices[slot] = carries ? 0 : index;
      this.#write(slot);
      if (!carries) return true;
    }
    return false;
  }

  #write(slot: number): void {
    const position = this.#unknown[slot];
    const row = position === undefined ? undefined : this.#rows[position.row];
    if (position !== undefined && row !== undefined) row[position.column] = this.#pool[this.#indices[slot] ?? 0] ?? Number.NaN;
  }
}
