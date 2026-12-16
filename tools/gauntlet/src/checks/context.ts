/** Everything checks share, computed once per puzzle and on demand. */

import { featureView, viewsOf, type View } from '../derived.ts';
import { valueAt } from '../matrix.ts';
import { optionValue, type Feature, type Option, type Puzzle } from '../model.ts';
import { findRule } from '../rules/index.ts';
import type { Rule } from '../rules/types.ts';
import { candidates, type Candidate } from '../solve.ts';
import type { Scene } from '../scene.ts';

export interface CheckContext {
  readonly puzzle: Puzzle;
  /** How much longer an alternative rule's description may be than the intended one's and still count. */
  readonly margin: number;
  /** Features that are a dimension of the options. */
  readonly layers: readonly Feature[];
  /** Features with a rule: layers and constants. */
  readonly ruled: readonly Feature[];
  readonly solutionOption: Option;
  /** The drawn picture, when the generator has drawn one; puzzle files have none. */
  readonly scene: Scene | null;
  /** The feature itself and the views derived only from it. */
  viewsOfFeature(feature: Feature): readonly View[];
  baseView(feature: Feature): View;
  candidatesOf(view: View): readonly Candidate[];
  /** The intended rule, or undefined when the verifier does not know it. */
  intendedRule(feature: Feature): Rule | undefined;
  /** The value of the view in the "?" field. */
  truthOf(view: View): number;
  /** The value of the feature in the solution option. */
  solutionValue(feature: Feature): number;
  /** The same puzzle with other options; what was solved from the matrix alone is reused. */
  withOptions(options: readonly Option[], answer: number): CheckContext;
  /** The same puzzle with its drawn scene. */
  withScene(scene: Scene): CheckContext;
  /** Computes once per draft of the matrix: what does not depend on the options, kept across `withOptions`. */
  shared<T>(key: string, compute: () => T): T;
}

export function createContext(puzzle: Puzzle, margin: number): CheckContext {
  return contextOver(puzzle, margin, viewsOf(puzzle), new Map(), new Map(), null);
}

function contextOver(
  puzzle: Puzzle,
  margin: number,
  views: readonly View[],
  candidateCache: Map<string, readonly Candidate[]>,
  memo: Map<string, unknown>,
  scene: Scene | null,
): CheckContext {
  const solutionOption = puzzle.options[puzzle.answer];
  if (solutionOption === undefined) throw new RangeError('The answer index lies outside the options');
  return {
    puzzle,
    margin,
    layers: puzzle.features.filter((feature) => feature.role === 'layer'),
    ruled: puzzle.features.filter((feature) => feature.role !== 'noise'),
    solutionOption,
    scene,
    viewsOfFeature: (feature) => views.filter((view) => view.sources.length === 1 && view.sources[0] === feature.name),
    baseView: featureView,
    candidatesOf(view) {
      const cached = candidateCache.get(view.name);
      if (cached !== undefined) return cached;
      const list = candidates(puzzle, view);
      candidateCache.set(view.name, list);
      return list;
    },
    intendedRule: (feature) => (feature.rule === null ? undefined : findRule(feature.kind, feature.rule, feature.attribute)),
    truthOf: (view) => valueAt(view.values, puzzle.question),
    solutionValue: (feature) => optionValue(solutionOption, feature.name),
    withOptions: (options, answer) => contextOver({ ...puzzle, options, answer }, margin, views, candidateCache, memo, null),
    withScene: (drawn) => contextOver(puzzle, margin, views, candidateCache, memo, drawn),
    shared<T>(key: string, compute: () => T): T {
      if (!memo.has(key)) memo.set(key, compute());
      return memo.get(key) as T;
    },
  };
}
