/**
 * Every assignment of a pool of values to the unknown fields of a matrix, written into one copy of the matrix: a full
 * search tries up to millions, so nothing is allocated per assignment. The last unknown field steps fastest.
 *
 * Symbolic rules only compare values, so unseen values are interchangeable: an assignment and its renamings of the
 * unseen values fit alike. Such a search tries each renaming once, the first in the order of the full search: an
 * unseen value appears only after every earlier unseen value of the pool has.
 */

import type { Matrix, Position } from './matrix.ts';

export interface OdometerSpec {
  readonly values: Matrix<number>;
  readonly unknown: readonly Position[];
  /** The values to try: the seen ones first, then the unseen ones. */
  readonly pool: readonly number[];
  /** How many values of the pool are seen; null when every value is tried in every field. */
  readonly seen: number | null;
}

export class Odometer {
  readonly matrix: Matrix<number>;
  readonly #rows: number[][];
  readonly #spec: OdometerSpec;
  readonly #indices: number[];

  constructor(spec: OdometerSpec) {
    this.#spec = spec;
    this.#rows = spec.values.map((row) => [...row]);
    this.matrix = this.#rows as unknown as Matrix<number>;
    this.#indices = spec.unknown.map(() => 0);
    spec.unknown.forEach((_unused, slot) => this.#write(slot));
  }

  /** The pool index of each unknown field's value in the current assignment. */
  get indices(): readonly number[] {
    return this.#indices;
  }

  /** Steps to the next assignment; false after the last one. */
  next(): boolean {
    for (let slot = this.#indices.length - 1; slot >= 0; slot--) {
      const index = (this.#indices[slot] ?? 0) + 1;
      const carries = index >= this.#limit(slot);
      this.#indices[slot] = carries ? 0 : index;
      this.#write(slot);
      if (!carries) return true;
    }
    return false;
  }

  /** How many values of the pool this field may take, given the fields before it. */
  #limit(slot: number): number {
    const { pool, seen } = this.#spec;
    if (seen === null) return pool.length;
    let unseenSoFar = 0;
    for (let earlier = 0; earlier < slot; earlier++) unseenSoFar = Math.max(unseenSoFar, (this.#indices[earlier] ?? 0) - seen + 1);
    return Math.min(pool.length, seen + unseenSoFar + 1);
  }

  #write(slot: number): void {
    const position = this.#spec.unknown[slot];
    const row = position === undefined ? undefined : this.#rows[position.row];
    if (position !== undefined && row !== undefined) row[position.column] = this.#spec.pool[this.#indices[slot] ?? 0] ?? Number.NaN;
  }
}

/** How many assignments the odometer steps through: with unseen values tried once, far fewer than pool^fields. */
export function assignmentCount(spec: Pick<OdometerSpec, 'unknown' | 'pool' | 'seen'>): number {
  const { unknown, pool, seen } = spec;
  if (seen === null) return pool.length ** unknown.length;
  // ways[u]: assignments of the fields so far that use u unseen values.
  let ways = [1];
  for (let field = 0; field < unknown.length; field++) {
    const next = new Array<number>(ways.length + 1).fill(0);
    ways.forEach((count, used) => {
      next[used] = (next[used] ?? 0) + count * Math.min(pool.length, seen + used);
      if (seen + used < pool.length) next[used + 1] = (next[used + 1] ?? 0) + count;
    });
    ways = next;
  }
  return ways.reduce((sum, count) => sum + count, 0);
}

/** An assignment of pool indices, and the field among them whose unseen value is to be renamed. */
export interface Renaming {
  readonly indices: readonly number[];
  readonly slot: number;
  /** How many values of the pool are seen. */
  readonly seen: number;
}

/**
 * The first renaming of the assignment's unseen values, in the order of the full search, that gives the field the
 * unseen value `target`: every other unseen value takes the smallest index still free when it first appears.
 */
export function firstRenaming(renaming: Renaming, target: number): readonly number[] {
  const { indices, slot, seen } = renaming;
  const renamed = new Map<number, number>();
  const taken = new Set<number>([target]);
  const from = indices[slot];
  return indices.map((index) => {
    if (index < seen) return index;
    const known = renamed.get(index);
    if (known !== undefined) return known;
    let label = target;
    if (index !== from) for (label = seen; taken.has(label); label++);
    renamed.set(index, label);
    taken.add(label);
    return label;
  });
}

/** The order of the full search: the earlier field decides, from the smallest pool index. */
export function compareAssignments(a: readonly number[], b: readonly number[]): number {
  for (let slot = 0; slot < a.length; slot++) {
    const difference = (a[slot] ?? 0) - (b[slot] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
