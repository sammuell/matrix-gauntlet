/** What sets a stroke figure apart from the other figures: which rules it takes and how its options are made. */

import type { FeatureKind } from './features.ts';
import { isStrokeLayout, type LayoutName } from './layouts.ts';
import type { Rule } from './rules/types.ts';

/** The operations a player reads off strokes: the others fill empty places, which strokes do not show. */
const STROKE_OPERATIONS: readonly string[] = ['or', 'and', 'xor', 'firstErasedBySecond', 'secondErasedByFirst'];

/** A single stroke figure gets these many strokes correct or wrong, so its options are all 2³ = 8 ways (research §6). */
export const TOGGLED_STROKES = 3;
export const STROKE_FIGURE_OPTIONS = 2 ** TOGGLED_STROKES;

export function isStrokeFeature(kind: FeatureKind): boolean {
  return kind.type === 'placeset' && isStrokeLayout(kind.layout);
}

/** Whether a layout takes a rule: a stroke layout takes the plain set operations by row and column alone. */
export function layoutTakes(layout: LayoutName | null, rule: Rule): boolean {
  if (!isStrokeLayout(layout)) return true;
  const { family, params, scope } = rule.id;
  return (scope === 'row' || scope === 'column') && family === 'setOperation' && STROKE_OPERATIONS.includes(String(params['op'])) && params['post'] === undefined;
}
