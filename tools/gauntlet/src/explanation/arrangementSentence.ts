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
  separate: (block) => `Each field has ${REGION_FIGURES[block.regions ?? 'leftToRight'][figureCount(block)] ?? ''}, each with its own rule.`,
  // A nesting has two figures; a third layer runs on top of them.
  nesting: (block) => `Each field has an **outer** and an **inner** figure, ${figureCount(block) > 2 ? 'and a third rule besides' : 'each with its own rule'}.`,
  strokeOverlay: () => 'Each field is the **sum** of two layers of lines, each with its own rule.',
  overlay: ({ layers }) => fill('Each field has {count} layers **on top of each other**, each with its own rule.', { count: NUMBER_WORDS[layers.length] ?? layers.length }),
  bundle: ({ layers }) => fill('Each field combines **{count} features**, each with its own rule.', { count: NUMBER_WORDS[layers.length] ?? layers.length }),
};

/** The two ends of a spiral are two layers of one figure. */
export function hasTwoEnds({ layers }: SolutionBlock): boolean {
  return layers.some((layer) => layer.end === 'inner') && layers.some((layer) => layer.end === 'outer');
}

const figureCount = (block: SolutionBlock): number => block.layers.length - (hasTwoEnds(block) ? 1 : 0);

/** None for a field with one figure. */
export function arrangementSentence(block: SolutionBlock): string | null {
  return block.arrangement === 'single' ? null : `${ARRANGEMENT_TEMPLATES[block.arrangement](block)} ${INDEPENDENTLY}`;
}
