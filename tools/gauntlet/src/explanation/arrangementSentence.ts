/** How the layers share the field, said first so a player knows that each rule can be solved on its own. */

import type { SolutionBlock } from '../generator/solution.ts';
import type { Arrangement } from '../generator/structures.ts';
import type { RegionDirection } from '../scene.ts';
import { fill } from './fill.ts';

const INDEPENDENTLY = 'You can solve them **independently**.';
const NUMBER_WORDS: Readonly<Record<number, string>> = { 2: 'two', 3: 'three' };

const REGION_FIGURES: Readonly<Record<RegionDirection, Readonly<Record<number, string>>>> = {
  topToBottom: { 2: 'a **top** and a **bottom** figure', 3: 'a **top**, a **middle** and a **bottom** figure' },
  leftToRight: { 2: 'a **left** and a **right** figure', 3: 'a **left**, a **middle** and a **right** figure' },
};

const ARRANGEMENT_TEMPLATES: Readonly<Record<Exclude<Arrangement, 'single'>, (block: SolutionBlock) => string>> = {
  separate: ({ regions, layers }) => `Each field has ${REGION_FIGURES[regions ?? 'leftToRight'][layers.length] ?? ''}, each with its own rule.`,
  // A nesting has two figures; a third layer runs on top of them.
  nesting: ({ layers }) => `Each field has an **outer** and an **inner** figure, ${layers.length > 2 ? 'and a third rule besides' : 'each with its own rule'}.`,
  overlay: ({ layers }) => fill('Each field has {count} layers **on top of each other**, each with its own rule.', { count: NUMBER_WORDS[layers.length] ?? layers.length }),
  bundle: ({ layers }) => fill('Each field combines **{count} features**, each with its own rule.', { count: NUMBER_WORDS[layers.length] ?? layers.length }),
};

/** None for a field with one layer. */
export function arrangementSentence(block: SolutionBlock): string | null {
  return block.arrangement === 'single' ? null : `${ARRANGEMENT_TEMPLATES[block.arrangement](block)} ${INDEPENDENTLY}`;
}
