/**
 * Unique decomposition: a field shows only the union of its overlaid layers, so it must split into them
 * in one way only, and no two options may look the same. A safety net behind the generator's rules that overlaid
 * layers draw bare outlines and never share both shape and size: the generator draws again on a violation; a puzzle
 * file without a scene is skipped.
 *
 * The scene does not say which layer drew an element. Overlaid layers never share both shape and size, so two
 * equal elements on one place mean two layers drew the same thing there, and the field no longer tells which layer
 * holds the place.
 */

import type { Element, Picture } from '../scene.ts';
import { pictures, type Located } from './pictures.ts';
import { finding, type Check, type Finding } from './types.ts';

/** What the eye sees of an element: everything it is drawn with, in a fixed order. */
function look(element: Element): string {
  return JSON.stringify(Object.entries(element).sort(([a], [b]) => a.localeCompare(b)));
}

/** What the eye sees of a picture: its distinct elements, in any order. */
function view(picture: Picture): string {
  return JSON.stringify([...new Set(picture.map(look))].sort());
}

function coincidences({ kind, where, picture }: Located): readonly Finding[] {
  const looks = picture.map(look);
  const repeated = picture.filter((_element, index) => looks.indexOf(looks[index] ?? '') < index);
  return repeated.map((element) =>
    finding('decomposition', 'error', where, `two layers draw the same ${element.type} on ${element.place ?? 'the middle'}, so the ${kind} splits into its layers in several ways`),
  );
}

function sameLooking(options: readonly Located[]): readonly Finding[] {
  return options.flatMap((option, index) => {
    const twin = options.slice(0, index).find((earlier) => view(earlier.picture) === view(option.picture));
    return twin === undefined ? [] : [finding('decomposition', 'error', option.where, `${twin.where} and ${option.where} look the same`)];
  });
}

export const decomposition: Check = {
  name: 'decomposition',
  dependsOn: 'scene',
  run: (context) => {
    const located = pictures(context);
    return [...located.flatMap(coincidences), ...sameLooking(located.filter(({ kind }) => kind === 'option'))];
  },
};
