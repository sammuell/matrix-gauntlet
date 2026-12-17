/** The drawn pictures of a puzzle's scene, each with where it sits, for the checks that look at the scene. */

import type { Picture } from '../scene.ts';
import type { CheckContext } from './context.ts';
import { optionLetter } from './types.ts';

export interface Located {
  readonly kind: 'field' | 'option';
  /** "field 1,2" or "option B". */
  readonly where: string;
  readonly picture: Picture;
}

/** The shown fields, then the options; none for a puzzle file without a scene. */
export function pictures(context: CheckContext): readonly Located[] {
  const scene = context.scene;
  if (scene === null) return [];
  const fields = scene.fields.flatMap((row, rowIndex) =>
    row.flatMap((picture, column) => (picture === null ? [] : [{ kind: 'field' as const, where: `field ${rowIndex + 1},${column + 1}`, picture }])),
  );
  return [...fields, ...scene.options.map((picture, index) => ({ kind: 'option' as const, where: `option ${optionLetter(index)}`, picture }))];
}
