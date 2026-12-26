/** The templates of the rules: one entry per family, set operation and post-processing step. */

import type { LayerFacts, SolutionBlock } from '../generator/solution.ts';
import type { Division, SymmetryName } from '../layouts.ts';
import type { LineScope } from '../matrix.ts';
import type { SpiralEnd } from '../model.ts';
import type { FAMILIES } from '../rules/axes.ts';
import { parseRuleId, type RuleId, type RuleScope } from '../rules/id.ts';
import type { SetOperationName } from '../rules/sets.ts';
import { fill } from './fill.ts';
import { setSentence, shapeNouns } from './setSentences.ts';
import { DIRECTION_WORDS, EMPTY_WORD, FILL_WORDS, LINE_STYLE_WORDS, PLACE_WORDS, SHAPE_WORDS, SIZE_WORDS, STROKE_WIDTH_WORDS } from './words.ts';

export type Family = keyof typeof FAMILIES | 'setOperation';

interface Rule {
  readonly id: RuleId;
  readonly layer: LayerFacts;
  readonly block: SolutionBlock;
  /** "row", "column", …; a whole-matrix rule reads along the rows. */
  readonly line: string;
}

const LINE_WORDS: Readonly<Record<LineScope, string>> = { row: 'row', column: 'column', diagonal: 'diagonal', antiDiagonal: 'anti-diagonal' };

const DEGREES_PER_STEP = 45;

/** A progression along one direction; {where} is a whole phrase such as "in each row". */
interface StepTemplates {
  readonly up: (size: number) => string;
  readonly down: (size: number) => string;
}

const PLAIN_STEP: StepTemplates = {
  up: () => 'It **goes up by {step}** from field to field {where}.',
  down: () => 'It **goes down by {step}** from field to field {where}.',
};

/** Carriers with a wrap-around turn or move instead of going up and down. */
const WRAPPING_STEPS: Readonly<Record<string, StepTemplates>> = {
  rotation: {
    up: () => 'It **turns {degrees}° clockwise** from field to field {where}.',
    down: () => 'It **turns {degrees}° counterclockwise** from field to field {where}.',
  },
  position: {
    up: (size) => `It **moves {step} ${size === 1 ? 'position' : 'positions'} clockwise** from field to field {where}.`,
    down: (size) => `It **moves {step} ${size === 1 ? 'position' : 'positions'} counterclockwise** from field to field {where}.`,
  },
  sectorStart: {
    up: (size) => `It **moves {step} ${size === 1 ? 'sector' : 'sectors'} clockwise** from field to field {where}.`,
    down: (size) => `It **moves {step} ${size === 1 ? 'sector' : 'sectors'} counterclockwise** from field to field {where}.`,
  },
  rayStart: {
    up: () => 'The rays **rotate {degrees}° clockwise** from field to field {where}.',
    down: () => 'The rays **rotate {degrees}° counterclockwise** from field to field {where}.',
  },
};

const strokes = (size: number): string => (size === 1 ? 'stroke' : 'strokes');

/** A step counts stroke indices from the outer end, so it adds strokes at the inner end and takes them at the outer one. */
const END_STEPS: Readonly<Record<SpiralEnd, StepTemplates>> = {
  inner: {
    up: (size) => `It **gains {step} ${strokes(size)}** from field to field {where}.`,
    down: (size) => `It **loses {step} ${strokes(size)}** from field to field {where}.`,
  },
  outer: {
    up: (size) => `It **loses {step} ${strokes(size)}** from field to field {where}.`,
    down: (size) => `It **gains {step} ${strokes(size)}** from field to field {where}.`,
  },
};

function stepTemplates({ carrier, end }: LayerFacts): StepTemplates {
  return end === undefined ? (WRAPPING_STEPS[carrier] ?? PLAIN_STEP) : END_STEPS[end];
}

function stepSentence(layer: LayerFacts, step: number, where: string): string {
  const templates = stepTemplates(layer);
  const size = Math.abs(step);
  const template = step > 0 ? templates.up(size) : templates.down(size);
  return fill(template, { step: size, degrees: size * DEGREES_PER_STEP, where });
}

const signed = (value: number): string => (value > 0 ? `+${value}` : String(value).replace('-', '−'));
const numberOf = ({ id }: Rule, name: string): number => Number(id.params[name]);
const textOf = ({ id }: Rule, name: string): string => String(id.params[name] ?? '');

const WHOLE_MATRIX = 'Across the whole **matrix**';
const uncapitalized = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function progression(rule: Rule): string {
  const { layer } = rule;
  if (rule.id.params['across'] === undefined) return stepSentence(layer, numberOf(rule, 'step'), `in each **${rule.line}**`);
  const [acrossStep, downStep] = [numberOf(rule, 'across'), numberOf(rule, 'down')];
  if (acrossStep === downStep) return stepSentence(layer, acrossStep, 'along each **row** and down each **column**');
  const across = stepSentence(layer, acrossStep, 'along each **row**');
  return `${WHOLE_MATRIX}: ${uncapitalized(across)} ${stepSentence(layer, downStep, 'down each **column**')}`;
}

const LATIN_TEMPLATE = 'Each of three values appears **once in every row and every column** of the **matrix**; equal values lie on the diagonals from {from} to {to}.';
const LATIN_DIAGONALS: Readonly<Record<string, { readonly from: string; readonly to: string }>> = {
  rising: { from: 'bottom left', to: 'top right' },
  falling: { from: 'top left', to: 'bottom right' },
};

const SEQUENCE_TEMPLATES: Readonly<Record<string, string>> = {
  reading: 'It **runs on through all nine fields** of the **matrix**, row by row from left to right, by {step} from field to field.',
  snake: 'It **runs on through all nine fields** of the **matrix** as a snake, with the middle row from right to left, by {step} from field to field.',
};

/** "field 1 − field 2 + 1" from the coefficients of a linear rule. */
function formula(rule: Rule): string {
  const terms = [
    { coefficient: numberOf(rule, 'a'), name: 'field 1' },
    { coefficient: numberOf(rule, 'b'), name: 'field 2' },
    { coefficient: Math.sign(numberOf(rule, 'offset')), name: String(Math.abs(numberOf(rule, 'offset'))) },
  ].filter(({ coefficient }) => coefficient !== 0);
  // A term to add comes first, so the formula starts with a minus only when every term is taken away.
  const ordered = [...terms].sort((x, y) => y.coefficient - x.coefficient);
  return ordered.map(({ coefficient, name }, index) => {
    if (index === 0) return coefficient > 0 ? name : `−${name}`;
    return `${coefficient > 0 ? '+' : '−'} ${name}`;
  }).join(' ');
}

const DIFFERENCE_FORMULAS: Readonly<Record<string, string>> = { firstMinusSecond: 'field 1 − field 2', secondMinusFirst: 'field 2 − field 1' };

const SIDE_TEMPLATES: Readonly<Record<Division, string>> = {
  horizontal: 'Elements above the line count as **plus**, elements below it as **minus**.',
  vertical: 'Elements left of the line count as **plus**, elements right of it as **minus**.',
  diagonal: 'Elements on the upper side of the line count as **plus**, elements on the lower side as **minus**.',
  antiDiagonal: 'Elements on the upper side of the line count as **plus**, elements on the lower side as **minus**.',
};

function sides(rule: Rule, result: string): string {
  const swap = rule.id.params['post'] === 'swap' ? ' Then the two sides **swap**.' : '';
  return `${SIDE_TEMPLATES[rule.block.division ?? 'horizontal']} In each **${rule.line}**, **field 3 = ${result}**.${swap}`;
}

const SYMBOL_INTRO = 'Position by position, empty counts 0, a black symbol 1 and a white one 2, and counting wraps around after 2.';

/** Where the result of an operation goes, as "turned by …" or "mirrored …". */
const MOVES: Readonly<Record<SymmetryName, string>> = {
  rotate90: 'turned by 90° clockwise',
  rotate180: 'turned by 180°',
  rotate270: 'turned by 90° counterclockwise',
  mirrorLeftRight: 'mirrored left to right',
  mirrorTopBottom: 'mirrored top to bottom',
  mirrorDiagonal: 'mirrored along the diagonal from top left to bottom right',
  mirrorAntiDiagonal: 'mirrored along the diagonal from bottom left to top right',
};

function postSentence(rule: Rule): string {
  const post = rule.id.params['post'];
  if (post === undefined) return '';
  if (post === 'swap') return ' Then black and white **swap**.';
  if (post === 'complement') return ` Then the result is **inverted**: ${shapeNouns(rule.layer).many} and gaps swap.`;
  return ` Then the result is **${MOVES[post as SymmetryName]}**.`;
}

function symbols(rule: Rule, result: string): string {
  return `${SYMBOL_INTRO} In each **${rule.line}**, **field 3 = ${result}**.${postSentence(rule)}`;
}

/** Typed by family, so a new family without a template fails the type check. */
const RULE_TEMPLATES: Readonly<Record<Family, (rule: Rule) => string>> = {
  constant: (rule) => `It **stays the same** within each **${rule.line}**.`,
  latin: (rule) => fill(LATIN_TEMPLATE, LATIN_DIAGONALS[textOf(rule, 'orientation')] ?? {}),
  distributeThree: (rule) => `Each **${rule.line}** holds the **same three values, each once**.`,
  allDifferent: () => 'All nine fields of the matrix have **different values**.',
  progression,
  variableStep: (rule) =>
    `In each **${rule.line}** the **step changes**: it is ${signed(numberOf(rule, 'first'))} from field 1 to field 2 and ${signed(numberOf(rule, 'first') + numberOf(rule, 'change'))} from field 2 to field 3.`,
  stepByLine: (rule) => {
    const [a, b, c] = [0, 1, 2].map((index) => signed(numberOf(rule, 'first') + index * numberOf(rule, 'change')));
    return `Each **${rule.line}** has a **step of its own**: ${a}, then ${b}, then ${c}.`;
  },
  sequence: (rule) => fill(SEQUENCE_TEMPLATES[textOf(rule, 'order')] ?? '', { step: signed(numberOf(rule, 'step')) }),
  linear: (rule) => `In each **${rule.line}**, **field 3 = ${formula(rule)}**.`,
  absoluteDifference: (rule) => {
    const offset = numberOf(rule, 'offset');
    const more = offset === 0 ? '' : `, ${offset > 0 ? 'plus' : 'minus'} ${Math.abs(offset)}`;
    return `In each **${rule.line}**, field 3 is the **difference** of fields 1 and 2, the larger minus the smaller${more}.`;
  },
  constantSum: (rule) => `The three fields of each **${rule.line}** **add up to ${numberOf(rule, 'sum')}**.`,
  setOperation: (rule) => `${setSentence(textOf(rule, 'op') as SetOperationName, rule.layer, rule.line)}${postSentence(rule)}`,
  inversion: (rule) => `Each field is the **inversion** of the field before it in its **${rule.line}**: ${shapeNouns(rule.layer).many} and gaps swap.`,
  symmetryStep: (rule) => `Each field is the field before it in its **${rule.line}**, **${MOVES[textOf(rule, 'by') as SymmetryName]}**.`,
  sideSum: (rule) => sides(rule, 'field 1 + field 2'),
  sideDifference: (rule) => sides(rule, DIFFERENCE_FORMULAS[textOf(rule, 'order')] ?? ''),
  symbolSum: (rule) => symbols(rule, 'field 1 + field 2'),
  symbolDifference: (rule) => symbols(rule, DIFFERENCE_FORMULAS[textOf(rule, 'order')] ?? ''),
};

const lineWord = (scope: RuleScope): string => LINE_WORDS[scope === 'matrix' ? 'row' : scope];

export function ruleSentence(layer: LayerFacts, block: SolutionBlock): string {
  const id = parseRuleId(layer.rule);
  return RULE_TEMPLATES[id.family as Family]({ id, layer, block, line: lineWord(id.scope) });
}

const named = (words: Readonly<Record<string, string>>) => (value: string): string => words[value] ?? (value === 'empty' ? EMPTY_WORD : value);
const graded = (words: readonly string[]) => (value: string): string => words[Number(value) - 1] ?? value;
const stepped = (words: readonly string[]) => (value: string): string => words[Number(value)] ?? value;

/** Carriers whose values are identifiers or codes; every other value is a number and reads as it is. */
const VALUE_WORDS: Readonly<Record<string, (value: string) => string>> = {
  type: named(SHAPE_WORDS),
  fill: named(FILL_WORDS),
  lineStyle: named(LINE_STYLE_WORDS),
  size: graded(SIZE_WORDS),
  strokeWidth: graded(STROKE_WIDTH_WORDS),
  rotation: stepped(DIRECTION_WORDS),
  position: stepped(PLACE_WORDS),
  sides: (value) => value.replace('-', '−'),
};

/** Words would be clumsy for these values; the sentence sends the reader to the solved matrix instead. */
const UNLISTED_SENTENCES: Readonly<Record<string, string>> = {
  places: 'The solved matrix shows where they sit.',
  symbols: 'The solved matrix shows the symbols.',
  sectorStart: 'The solved matrix shows where the sectors start.',
  rayStart: 'The solved matrix shows where the rays start.',
};

export function valuesSentence({ carrier, rule, solutionLine }: LayerFacts): string {
  const unlisted = UNLISTED_SENTENCES[carrier];
  if (unlisted !== undefined) return unlisted;
  const word = VALUE_WORDS[carrier] ?? ((value: string) => value);
  const { scope } = parseRuleId(rule);
  const line = scope === 'matrix' ? 'row of the matrix' : LINE_WORDS[scope];
  return `In the ${line} with the "?": ${solutionLine.map(word).join(', ')}.`;
}
