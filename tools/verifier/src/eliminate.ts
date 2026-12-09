/** Which answer options survive when each view only allows certain values. */

import type { View } from './derived.ts';
import type { Puzzle } from './model.ts';

export interface Constraint {
  readonly view: View;
  readonly allowed: ReadonlySet<number>;
}

/** Indices of the options that satisfy every constraint. */
export function eliminate(puzzle: Puzzle, constraints: readonly Constraint[]): readonly number[] {
  return puzzle.options.flatMap((option, index) =>
    constraints.every((constraint) => constraint.allowed.has(constraint.view.valueOfOption(option))) ? [index] : [],
  );
}
