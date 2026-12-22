/** How each layer is called, so a player can find it in the matrix and no two are called alike. */

import type { LayerFacts, SolutionBlock } from '../generator/solution.ts';
import type { RegionDirection, RegionPosition } from '../scene.ts';
import { DOT_COUNT_WORDS, PROPERTY_WORDS, SHAPE_PLURALS, SIZE_WORDS } from './words.ts';

const REGION_WORDS: Readonly<Record<RegionDirection, Readonly<Record<RegionPosition, string>>>> = {
  topToBottom: { start: 'top figure', middle: 'middle figure', end: 'bottom figure' },
  leftToRight: { start: 'left figure', middle: 'middle figure', end: 'right figure' },
};
const NESTING_WORDS = { outer: 'outer figure', inner: 'inner figure' } as const;

export function layerLabels(block: SolutionBlock): readonly string[] {
  const labels = block.layers.map((layer) => labelOf(layer, block));
  return labels.map((label, index) => (labels.indexOf(label) === labels.lastIndexOf(label) ? label : `${label} (layer ${index + 1})`));
}

function labelOf(layer: LayerFacts, block: SolutionBlock): string {
  const property = layer.carrier === 'count' && layer.figure.dots ? DOT_COUNT_WORDS : (PROPERTY_WORDS[layer.carrier] ?? '');
  const figure = figureWords(layer, block);
  return capitalized(figure === null ? property : `${figure}, ${property}`);
}

/** Null where the layers share the whole field and nothing but the property tells them apart. */
function figureWords({ figure }: LayerFacts, block: SolutionBlock): string | null {
  const { region, shape } = figure;
  if (region === 'outer' || region === 'inner') return NESTING_WORDS[region];
  if (region !== 'whole') return REGION_WORDS[block.regions ?? 'leftToRight'][region];
  return block.arrangement === 'overlay' && shape !== null ? lookWords(shape, figure.size, block) : null;
}

/** "squares", with the size only where another layer draws the same shape. */
function lookWords(shape: string, size: number | null, block: SolutionBlock): string {
  const plural = SHAPE_PLURALS[shape] ?? '';
  const shared = block.layers.filter((layer) => layer.figure.shape === shape).length > 1;
  return shared && size !== null ? `${SIZE_WORDS[size - 1] ?? ''} ${plural}` : plural;
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
