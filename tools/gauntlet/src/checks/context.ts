/** Everything checks share, computed once per puzzle and on demand. */

import { featureView, UNION_VIEW, viewsOf, type View } from '../derived.ts';
import { valueAt } from '../matrix.ts';
import { optionValue, type Feature, type Option, type Puzzle } from '../model.ts';
import { findRule } from '../rules/index.ts';
import type { Rule } from '../rules/types.ts';
import { candidates, type Candidate } from '../solve.ts';
import type { Scene } from '../scene.ts';
import { UNLIMITED, type WorkMeter } from '../workMeter.ts';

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
  /** Charged by every solver search of the checks; unlimited outside `generate`. */
  readonly meter: WorkMeter;
  /** The feature itself and the views derived only from it. */
  viewsOfFeature(feature: Feature): readonly View[];
  /** The views of the strokes between the two ends of a spiral, which read both. */
  endViews(): readonly View[];
  /** The views of what a stroke overlay shows, which read both layers; none for any other puzzle. */
  unionViews(): readonly View[];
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

export function createContext(puzzle: Puzzle, margin: number, meter: WorkMeter = UNLIMITED): CheckContext {
  return contextOver(puzzle, { margin, meter, views: viewsOf(puzzle), candidateCache: new Map(), memo: new Map() }, null);
}

/** What stays the same across the options and scenes of one draft of the matrix. */
interface Draft {
  readonly margin: number;
  readonly meter: WorkMeter;
  readonly views: readonly View[];
  readonly candidateCache: Map<string, readonly Candidate[]>;
  readonly memo: Map<string, unknown>;
}

function contextOver(puzzle: Puzzle, draft: Draft, scene: Scene | null): CheckContext {
  const { margin, meter, views, candidateCache, memo } = draft;
  const solutionOption = puzzle.options[puzzle.answer];
  if (solutionOption === undefined) throw new RangeError('The answer index lies outside the options');
  return {
    puzzle,
    margin,
    layers: puzzle.features.filter((feature) => feature.role === 'layer'),
    ruled: puzzle.features.filter((feature) => feature.role !== 'noise'),
    solutionOption,
    scene,
    meter,
    viewsOfFeature: (feature) => views.filter((view) => view.sources.length === 1 && view.sources[0] === feature.name),
    endViews: () => views.filter((view) => view.attribute === 'spiral' && view.sources.length > 1),
    unionViews: () => views.filter((view) => view.name === UNION_VIEW || view.name.startsWith(`${UNION_VIEW}.`)),
    baseView: featureView,
    candidatesOf(view) {
      const cached = candidateCache.get(view.name);
      if (cached !== undefined) return cached;
      const list = candidates(puzzle, view, { meter });
      candidateCache.set(view.name, list);
      return list;
    },
    intendedRule: (feature) => (feature.rule === null ? undefined : findRule(feature.kind, feature.rule, feature.attribute)),
    truthOf: (view) => valueAt(view.values, puzzle.question),
    solutionValue: (feature) => optionValue(solutionOption, feature.name),
    withOptions: (options, answer) => contextOver({ ...puzzle, options, answer }, draft, null),
    withScene: (drawn) => contextOver(puzzle, draft, drawn),
    shared<T>(key: string, compute: () => T): T {
      if (!memo.has(key)) memo.set(key, compute());
      return memo.get(key) as T;
    },
  };
}
