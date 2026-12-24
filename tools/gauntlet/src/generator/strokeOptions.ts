/** The wrong values of a single stroke figure: three strokes, each correct or wrong (research §6). */

import { fromPlaces } from '../bits.ts';
import type { CheckContext } from '../checks/context.ts';
import { otherOperationValues } from '../checks/distractors.ts';
import { layoutOf } from '../layouts.ts';
import type { Feature } from '../model.ts';
import type { Rule } from '../rules/types.ts';
import { TOGGLED_STROKES } from '../strokeFigures.ts';
import type { Judging } from './draft.ts';
import type { Random } from './random.ts';

/** Every set of `size` items, keeping their order, so the preferred items are tried first. */
function subsets<T>(items: readonly T[], size: number): readonly (readonly T[])[] {
  if (size === 0) return [[]];
  return items.flatMap((item, index) => subsets(items.slice(index + 1), size - 1).map((rest) => [item, ...rest]));
}

/** The strokes of a layout in random order, those another operation gets wrong first. */
function preferredStrokes(random: Random, size: number, mistaken: number): readonly number[] {
  const rest = Array.from({ length: size }, (_unused, index) => index);
  const shuffled: number[] = [];
  while (rest.length > 0) shuffled.push(...rest.splice(random.int(rest.length), 1));
  const isMistaken = (stroke: number): number => (mistaken >> stroke) & 1;
  return shuffled.sort((a, b) => isMistaken(b) - isMistaken(a));
}

/** The solution first, then the seven other values; undefined when every three strokes give a forbidden one. */
export function strokeValues(random: Random, context: CheckContext, layer: Feature, judging: Judging, intended: Rule): readonly number[] | undefined {
  if (layer.kind.type !== 'placeset') return undefined;
  const solution = context.solutionValue(layer);
  const mistaken = otherOperationValues(context, layer, intended).reduce((strokes, value) => strokes | (value ^ solution), 0);
  const strokes = preferredStrokes(random, layoutOf(layer.kind.layout).size, mistaken);
  for (const picked of subsets(strokes, TOGGLED_STROKES)) {
    const toggles = picked.reduce<readonly number[]>((all, stroke) => all.flatMap((mask) => [mask, mask | fromPlaces([stroke])]), [0]);
    const values = toggles.map((mask) => solution ^ mask);
    if (values.every((value) => value === solution || !judging.of(value).forbidden)) return values;
  }
  return undefined;
}
