/**
 * Brute force over the unknown fields (the hidden field and the "?"): which rules fit the visible fields,
 * and which values do they allow for the "?".
 */

import type { View } from './derived.ts';
import { domainOf } from './features.ts';
import { ALL_POSITIONS, linesOf, samePosition, valueAt, type Line, type Position } from './matrix.ts';
import type { Puzzle } from './model.ts';
import { rulesFor } from './rules/index.ts';
import type { LineRule, MatrixRule, PlaceWise, Rule } from './rules/types.ts';
import { assignmentCount, compareAssignments, firstRenaming, Odometer } from './odometer.ts';
import { SEARCH_LIMIT, UNLIMITED, WORK_WEIGHTS, type WorkKind, type WorkMeter } from './workMeter.ts';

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

/** A matrix search charges its work in chunks: a full one takes seconds and must stop soon after the budget or the cutoff. */
const MATRIX_CHARGE_CHUNK = 4096;

export class SearchTooLargeError extends Error {
  constructor(view: string, rule: string, assignments: number) {
    super(`Too many unknown fields to try ${rule} on ${view}: ${assignments} assignments`);
    this.name = 'SearchTooLargeError';
  }
}

/** What a search runs on, for the message when it is refused. */
export interface SearchSubject {
  readonly view: string;
  readonly rule: string;
}

/** Refuses a search before it starts when its worst case, weighted by its kind, exceeds the limit of one search. */
export function limitSearch(kind: WorkKind, cases: number, subject: SearchSubject): void {
  if (cases * WORK_WEIGHTS[kind] > SEARCH_LIMIT) throw new SearchTooLargeError(subject.view, subject.rule, cases);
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
  const search = searchOf({ puzzle, view }, options);
  const solutions = rule.form === 'line' ? solveLines(search, rule) : solveMatrix(search, rule);
  return solutions.size === 0 ? null : solutions;
}

/** The line of the "?" one rule is solved on. */
export interface QuestionLine {
  readonly puzzle: Puzzle;
  readonly view: View;
  readonly rule: LineRule;
}

/**
 * The values the rule allows for the "?" from the visible fields of its line alone: what `solveRule` gives with
 * every field off that line unknown, without trying the other lines, which then hold no known field.
 */
export function questionLineValues(question: QuestionLine, options: SolveOptions = {}): ReadonlySet<number> | null {
  const { puzzle, rule } = question;
  const line = linesOf(rule.scope).find((candidate) => candidate.some((position) => samePosition(position, puzzle.question)));
  if (line === undefined) return null;
  const unknown = ALL_POSITIONS.filter((position) => !line.some((other) => samePosition(other, position)));
  const search = searchOf(question, { ...options, unknown });
  const step = line.findIndex((position) => samePosition(position, puzzle.question));
  const found = lineCompletions(search, rule, { line, question: { step, all: !search.firstOnly } });
  return found.length === 0 ? null : new Set(found);
}

function searchOf(source: { readonly puzzle: Puzzle; readonly view: View }, options: SolveOptions): Search {
  return {
    view: source.view,
    unknown: unknownPositions(source.puzzle, options),
    question: source.puzzle.question,
    firstOnly: options.firstOnly ?? false,
    meter: options.meter ?? UNLIMITED,
  };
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
    const question: LineQuestion = { step: questionStep, all: questionStep >= 0 && !search.firstOnly };
    const found = lineCompletions(search, rule, { line, question });
    if (found.length === 0) return new Set();
    if (questionStep >= 0) found.forEach((value) => solutions.add(value));
  }
  return solutions;
}

function lineCompletions(search: Search, rule: LineRule, searched: SearchedLine): readonly number[] {
  return rule.placeWise === null ? completionsOf(search, rule, searched) : placeWiseCompletions(search, rule.placeWise, searched);
}

/** Where the "?" sits on a line (-1 when not on it), and whether every value it can take is wanted or just one. */
interface LineQuestion {
  readonly step: number;
  readonly all: boolean;
}

/** One line of a search, and what is wanted of the "?" on it. */
interface SearchedLine {
  readonly line: Line;
  readonly question: LineQuestion;
}

/**
 * The values of the "?" in the line's completions: all of them, or the first completion's when only existence
 * matters (any value when the "?" is not on the line). Empty when no completion fits.
 */
function completionsOf(search: Search, rule: LineRule, { line, question }: SearchedLine): readonly number[] {
  const { view, unknown } = search;
  const known = line.map((position) => (isUnknown(unknown, position) ? null : valueAt(view.values, position)));
  const domain = domainOf(view.kind);
  const inDomain = new Set(domain);
  const computeThird = rule.third !== null && known[2] === null;
  const searched = computeThird ? [0, 1] : [0, 1, 2];
  const free = searched.filter((step) => known[step] === null);
  const results: number[] = [];
  const cases = domain.length ** free.length;
  limitSearch('line', cases, { view: view.name, rule: rule.key });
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
      results.push([first, second, third][Math.max(question.step, 0)] ?? Number.NaN);
      if (!question.all) break everyChoice;
    }
  }
  // At most 512² assignments, a few ms: charged once, after the loop.
  search.meter.charge('line', tried);
  return results;
}

/**
 * A rule in place-wise form, solved group by group: each group tries at most base² digits for its unknown fields
 * (at most 81 cases on a line, far below the limit of one search),
 * and the groups are independent, so the "?" takes every product of the digits its groups allow. The first
 * completion is the brute force's first: the smallest digits of the earlier unknown field, group by group.
 */
function placeWiseCompletions(search: Search, form: PlaceWise, { line, question }: SearchedLine): readonly number[] {
  const { view, unknown } = search;
  const known = line.map((position) => (isUnknown(unknown, position) ? null : valueAt(view.values, position)));
  const open = [0, 1, 2].filter((step) => known[step] === null);
  const cases = form.base ** open.length;
  const digits: [number, number, number] = [0, 0, 0];
  const allowed: number[][] = [];
  let tried = 0;
  for (const group of form.groups) {
    const fitting: number[] = [];
    for (let index = 0; index < cases; index++) {
      tried++;
      group.forEach((place, step) => (digits[step] = digitAt(known[step] ?? 0, place, form.base)));
      open.forEach((step, slot) => (digits[step] = Math.floor(index / form.base ** (open.length - 1 - slot)) % form.base));
      if (form.holdsAt(...digits)) fitting.push(index);
    }
    if (fitting.length === 0) {
      search.meter.charge('line', tried);
      return [];
    }
    allowed.push(fitting);
  }
  search.meter.charge('line', tried);
  if (open.indexOf(question.step) < 0) return [0];
  return completionsByGroup({ form, open, question }, allowed)
    .sort((a, b) => compareAssignments(a.fields, b.fields))
    .map((completion) => completion.question);
}

/** The unknown fields of a line in place-wise form, and the "?" among them. */
interface OpenLine {
  readonly form: PlaceWise;
  /** The steps of the unknown fields, in line order. */
  readonly open: readonly number[];
  readonly question: LineQuestion;
}

/** One value of the "?" with the values of the unknown fields of its first completion, in line order. */
interface GroupedCompletion {
  readonly question: number;
  readonly fields: readonly number[];
}

/**
 * Every value of the "?" (or the first completion's alone), each with its first completion: within a group the
 * cases are tried in the brute force's order, so its first fitting case for a digit of the "?" is the smallest.
 */
function completionsByGroup(line: OpenLine, allowed: readonly (readonly number[])[]): GroupedCompletion[] {
  const { form, open, question } = line;
  const digitOf = (index: number, slot: number): number => Math.floor(index / form.base ** (open.length - 1 - slot)) % form.base;
  const questionSlot = open.indexOf(question.step);
  let completions: GroupedCompletion[] = [{ question: 0, fields: open.map(() => 0) }];
  allowed.forEach((fitting, group) => {
    const places: readonly number[] = form.groups[group] ?? [0, 0, 0];
    const placeOf = (step: number): number => places[step] ?? 0;
    const firstByDigit = new Map<number, number>();
    for (const index of question.all ? fitting : fitting.slice(0, 1)) {
      const digit = digitOf(index, questionSlot);
      if (!firstByDigit.has(digit)) firstByDigit.set(digit, index);
    }
    completions = completions.flatMap((completion) =>
      [...firstByDigit].map(([digit, index]) => ({
        question: completion.question + digit * form.base ** placeOf(question.step),
        fields: completion.fields.map((value, slot) => value + digitOf(index, slot) * form.base ** placeOf(open[slot] ?? 0)),
      })),
    );
  });
  return completions;
}

function digitAt(value: number, place: number, base: number): number {
  return Math.floor(value / base ** place) % base;
}

/** The values a matrix search tries, the seen ones first; `seen` counts them, null when no value is left out. */
interface ValuePool {
  readonly values: readonly number[];
  readonly seen: number | null;
}

/**
 * Symbolic rules only compare values, so unseen values are interchangeable: the known values plus
 * one fresh value per unknown field cover every case.
 */
function valuePool(view: View, rule: MatrixRule, unknown: readonly Position[]): ValuePool {
  const domain = domainOf(view.kind);
  if (!rule.symbolic) return { values: domain, seen: null };
  const known = new Set(ALL_POSITIONS.filter((position) => !isUnknown(unknown, position)).map((position) => valueAt(view.values, position)));
  const fresh = domain.filter((value) => !known.has(value)).slice(0, unknown.length);
  return { values: [...known, ...fresh], seen: known.size };
}

function solveMatrix(search: Search, rule: MatrixRule): Set<number> {
  const { view, unknown, meter } = search;
  const { values: pool, seen } = valuePool(view, rule, unknown);
  limitSearch('matrix', assignmentCount({ unknown, pool, seen }), { view: view.name, rule: rule.key });
  const odometer = new Odometer({ values: view.values, unknown, pool, seen });
  const slot = unknown.findIndex((position) => samePosition(position, search.question));
  const found = new FoundValues({ seen, slot, poolSize: pool.length });
  let uncharged = 0;
  do {
    if (++uncharged === MATRIX_CHARGE_CHUNK) {
      meter.charge('matrix', uncharged);
      uncharged = 0;
    }
    if (!rule.holds(odometer.matrix)) continue;
    // The first assignment that fits is the full search's first: it alone answers whether the rule fits.
    if (search.firstOnly) {
      meter.charge('matrix', uncharged);
      return new Set([valueAt(odometer.matrix, search.question)]);
    }
    found.add(odometer.indices);
  } while (odometer.next());
  meter.charge('matrix', uncharged);
  return new Set(found.inSearchOrder().map((index) => pool[index] ?? Number.NaN));
}

/** Where the "?" sits among the unknown fields of a matrix search, and how its pool is made up. */
interface FoundSpec {
  readonly slot: number;
  readonly seen: number | null;
  readonly poolSize: number;
}

/**
 * The pool indices the "?" takes, each with the first assignment that gave it. With unseen values tried once,
 * an unseen "?" stands for every unseen value of the pool: each one's first assignment is the first renaming that
 * gives it, so the values come in the order of the full search.
 */
class FoundValues {
  readonly #spec: FoundSpec;
  readonly #firsts = new Map<number, readonly number[]>();
  readonly #unseenHits: (readonly number[])[] = [];

  constructor(spec: FoundSpec) {
    this.#spec = spec;
  }

  add(indices: readonly number[]): void {
    const { slot, seen } = this.#spec;
    const index = indices[slot] ?? 0;
    if (seen !== null && index >= seen) this.#unseenHits.push([...indices]);
    else if (!this.#firsts.has(index)) this.#firsts.set(index, [...indices]);
  }

  inSearchOrder(): readonly number[] {
    const { slot, seen, poolSize } = this.#spec;
    const found = [...this.#firsts];
    if (seen !== null && this.#unseenHits.length > 0) {
      for (let target = seen; target < poolSize; target++) {
        const renamed = this.#unseenHits.map((indices) => firstRenaming({ indices, slot, seen }, target));
        found.push([target, renamed.reduce((best, candidate) => (compareAssignments(candidate, best) < 0 ? candidate : best))]);
      }
    }
    return found.sort(([, a], [, b]) => compareAssignments(a, b)).map(([index]) => index);
  }
}
