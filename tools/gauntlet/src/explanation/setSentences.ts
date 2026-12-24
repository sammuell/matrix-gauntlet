/** The templates of the set operations: each named, then told with the shape a player sees in the places. */

import type { LayerFacts } from '../generator/solution.ts';
import type { SetOperationName } from '../rules/sets.ts';
import { fill } from './fill.ts';
import { SHAPE_PLURALS, SHAPE_WORDS } from './words.ts';

const VOWEL_SOUND = /^[aeiou]/;

/** "a triangle" and "triangles"; "shape" where a rule or noise changes it. */
export function shapeNouns({ figure }: LayerFacts): { readonly one: string; readonly many: string } {
  const word = SHAPE_WORDS[figure.shape ?? ''] ?? 'shape';
  return { one: `${VOWEL_SOUND.test(word) ? 'an' : 'a'} ${word}`, many: SHAPE_PLURALS[figure.shape ?? ''] ?? 'shapes' };
}

const SET_TEMPLATES: Readonly<Record<SetOperationName, string>> = {
  and: 'the **AND** of fields 1 and 2: it has {one} only where both have one.',
  or: 'the **OR** of fields 1 and 2: it has {one} wherever at least one has one.',
  xor: 'the **XOR** of fields 1 and 2: it has {one} wherever exactly one of them has one.',
  nor: 'the **NOR** of fields 1 and 2: it has {one} only where neither has one.',
  nand: 'the **NAND** of fields 1 and 2: it has {one} everywhere except where both have one.',
  xnor: 'the **XNOR** of fields 1 and 2: it has {one} wherever they agree: both have one, or neither has.',
  firstErasedBySecond: "the **erasure** of field 1 by field 2: it has field 1's {many}, minus those that field 2 also has.",
  secondErasedByFirst: "the **erasure** of field 2 by field 1: it has field 2's {many}, minus those that field 1 also has.",
  notFirst: '**NOT** field 1: it has {one} wherever field 1 has none.',
  notSecond: '**NOT** field 2: it has {one} wherever field 2 has none.',
  firstImpliesSecond: "the **implication** from field 1 to field 2: it has {one} everywhere except where field 1 has one and field 2 doesn't.",
  secondImpliesFirst: "the **implication** from field 2 to field 1: it has {one} everywhere except where field 2 has one and field 1 doesn't.",
  // These read without "is": the verb is their own.
  first: 'repeats field 1.',
  second: 'repeats field 2.',
  empty: 'is empty.',
  full: 'has {one} in every position.',
};

const OWN_VERB: readonly SetOperationName[] = ['first', 'second', 'empty', 'full'];

export function setSentence(operation: SetOperationName, layer: LayerFacts, line: string): string {
  const verb = OWN_VERB.includes(operation) ? '' : 'is ';
  return `In each **${line}**, field 3 ${verb}${fill(SET_TEMPLATES[operation], shapeNouns(layer))}`;
}
