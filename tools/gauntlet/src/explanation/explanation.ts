/**
 * The explanation of a puzzle, written from its solution block alone. Not part of the generator bundle, so a wording
 * fix reaches every stored puzzle without a new generator version.
 */

import type { HiddenFacts, LayerFacts, SolutionBlock, VisibleLine } from '../generator/solution.ts';
import { arrangementSentence, hasTwoEnds } from './arrangementSentence.ts';
import { layerLabels } from './layerName.ts';
import { ruleSentence, valuesSentence } from './ruleSentences.ts';
import { DIAGONAL_WORDS, NOISE_SENTENCES } from './words.ts';

const LIST_MARK = '- ';
const HIDDEN_SENTENCE = 'The hidden field follows the same rules.';

/** Neither end of a two-ended spiral shows its values alone: only the drawn spiral tells both. */
const ENDS_SENTENCE = 'The solved matrix shows the ends.';

function shownValues(layer: LayerFacts, block: SolutionBlock): string {
  // A stroke overlay draws each layer's figures instead.
  if (layer.matrix !== undefined) return '';
  return layer.end !== undefined && hasTwoEnds(block) ? ENDS_SENTENCE : valuesSentence(layer);
}

export function explanationOf(block: SolutionBlock): string {
  const labels = layerLabels(block);
  const entries = block.layers.map((layer, index) => [`**${labels[index]}:**`, ruleSentence(layer, block), shownValues(layer, block)].filter(Boolean).join(' '));
  const arrangement = arrangementSentence(block);
  if (arrangement !== null) entries.unshift(arrangement);
  if (block.noise !== null) entries.push(NOISE_SENTENCES[block.noise] ?? '');
  if (block.hidden !== null) entries.push(hiddenEntry(block.hidden, block, labels));
  return [...entries.map((entry) => `${LIST_MARK}${entry}`), `Difficulty: ${difficultyText(block.difficulty.total)}`].join('\n');
}

function hiddenEntry(hidden: HiddenFacts, block: SolutionBlock, labels: readonly string[]): string {
  const sentences = block.layers.flatMap((layer, index) => {
    const lines = hidden.visibleLines[layer.feature] ?? [];
    return lines.length === 0 ? [] : [`${labels[index]}: the rule also shows in ${listed(lines.map(lineName))}.`];
  });
  return [HIDDEN_SENTENCE, ...sentences].join(' ');
}

const lineName = ({ scope, number }: VisibleLine): string =>
  scope === 'row' || scope === 'column' ? `${scope} ${number}` : (DIAGONAL_WORDS[scope][number - 1] ?? '');

/** "row 1", "row 1 and row 2". */
function listed(names: readonly string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

function difficultyText(total: number): string {
  return Number.isInteger(total) ? String(total) : total.toFixed(1);
}
