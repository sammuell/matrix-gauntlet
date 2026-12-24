/**
 * The difficulty of a puzzle: a plain sum of parts, each from a hand-tuned weight. The parts are the layers
 * (rule difficulty, see rules/axes.ts) and the puzzle-level parts below. The weights are educated guesses; they are
 * not derived from the levels and are meant to be tuned by play.
 */

import { popcount } from './bits.ts';
import { twoEndsOf } from './derived.ts';
import { ALL_POSITIONS, fieldClass, valueAt, type FieldClass } from './matrix.ts';
import type { Puzzle } from './model.ts';
import { isStrokeFeature, isStrokeOverlay } from './strokeFigures.ts';
import { findRule } from './rules/index.ts';
import { startsAtBottom } from './countPlaces.ts';
import { EVEN_SECTOR_PIECES } from './legibility.ts';

/** Where the "?" sits: A (bottom right, the easiest) to E (the first field, an inverse problem). */
export const FIELD_CLASS_DIFFICULTY: Readonly<Record<FieldClass, number>> = { A: 0, B: 1, C: 2, D: 3, E: 4 };

/** A hidden field removes information the player would otherwise use. */
export const HIDDEN_FIELD_DIFFICULTY = 3;

/**
 * A hidden field with a rule that needs the complete line, e.g. an operation: the hidden field's row shows no
 * example of the rule, so only one complete example row is left. Rules within a row still check the partly visible row.
 */
export const HIDDEN_FIELD_OPERATION_DIFFICULTY = 6;

/** A count that fills from a bottom corner is read against the reading direction. */
export const BOTTOM_UP_FILL_DIFFICULTY = 0.5;

/**
 * A division neither into halves, quarters or eighths nor through the corners of the figure: its pieces have
 * no symmetry to count by.
 */
export const UNEVEN_DIVISION_DIFFICULTY = 0.5;

/**
 * A count that fills counterclockwise runs against the usual turn. Only a count layer shows it: a start-piece
 * layer keeps its count, so its fill looks the same either way.
 */
export const COUNTERCLOCKWISE_FILL_DIFFICULTY = 0.5;

/** A triangle's tip differs only a little from its other corners: its direction is read with some effort. */
export const TRIANGLE_DIRECTION_DIFFICULTY = 0.5;
const TRIANGLE = 'triangle';

/** A constant line style other than solid makes every shape a little harder to recognize. */
export const LINE_STYLE_DIFFICULTY = 0.5;
const SOLID = 'solid';

/** The second end of a spiral is read the same way as the first, so it adds only this share of its weight. */
export const LIGHTER_END_SHARE = 0.5;

/** Every noise feature is one more thing that changes without a rule. */
export const NOISE_FEATURE_DIFFICULTY = 1;

/**
 * Two stroke figures shown as their sum: the layers' own rules are easy, taking them apart is not. A Latin layer
 * changes along both directions, so it is harder to take out than a constant one.
 */
export const OVERLAY_LAYER_DIFFICULTY: Readonly<Record<string, number>> = { latin: 10, constant: 5 };
/** Each stroke a field of an overlay shows on average: any of them may belong to either layer. */
export const OVERLAY_STROKE_DIFFICULTY = 3;
/** Each stroke a field of a single set operation shows on average: one more to compare. */
export const SINGLE_FIGURE_STROKE_DIFFICULTY = 1;

export interface DifficultyPart {
  readonly name: string;
  readonly value: number;
}

export interface PuzzleDifficulty {
  readonly parts: readonly DifficultyPart[];
  readonly total: number;
  /** Names of the layers whose rule is not supported; the total leaves them out. */
  readonly unsupported: readonly string[];
}

/** The layers with a rule, rated; `unsupported` names those whose rule is not in the catalogue and so are not counted. */
function layerParts(puzzle: Puzzle): { readonly parts: readonly DifficultyPart[]; readonly unsupported: readonly string[] } {
  const rated = puzzle.features
    .filter((feature) => feature.role === 'layer' && feature.rule !== null)
    .map((feature) => ({ feature, rule: findRule(feature.kind, feature.rule ?? '', feature.attribute) }));
  return {
    parts: withLighterEndShared(puzzle, rated.flatMap(({ feature, rule }) => (rule === undefined ? [] : [{ name: `layer:${feature.name}`, value: rule.difficulty }]))),
    unsupported: rated.filter(({ rule }) => rule === undefined).map(({ feature }) => feature.name),
  };
}

function withLighterEndShared(puzzle: Puzzle, parts: readonly DifficultyPart[]): readonly DifficultyPart[] {
  const ends = twoEndsOf(puzzle.features);
  if (ends === undefined) return parts;
  const names = [ends.inner, ends.outer].map((end) => `layer:${end.name}`);
  const [lighter] = parts.filter((part) => names.includes(part.name)).sort((a, b) => a.value - b.value);
  return parts.map((part) => (part === lighter ? { ...part, value: part.value * LIGHTER_END_SHARE } : part));
}

function overlayDifficulty(puzzle: Puzzle): number {
  if (!isStrokeOverlay(puzzle.features)) return 0;
  return puzzle.features.reduce((sum, { role, rule }) => sum + (role === 'layer' ? (OVERLAY_LAYER_DIFFICULTY[rule?.family ?? ''] ?? 0) : 0), 0);
}

/** The strokes a field shows on average, the layers of a field as their sum, weighed and rounded to halves. */
function strokeDifficulty(puzzle: Puzzle): number {
  const figures = puzzle.features.filter((feature) => feature.role === 'layer' && isStrokeFeature(feature.kind));
  if (figures.length === 0) return 0;
  const shown = ALL_POSITIONS.map((position) => popcount(figures.reduce((strokes, layer) => strokes | valueAt(layer.values, position), 0)));
  const average = shown.reduce((sum, count) => sum + count, 0) / shown.length;
  const weight = isStrokeOverlay(puzzle.features) ? OVERLAY_STROKE_DIFFICULTY : SINGLE_FIGURE_STROKE_DIFFICULTY;
  return Math.round(2 * average * weight) / 2;
}

function needsCompleteLine(puzzle: Puzzle): boolean {
  return puzzle.features.some(
    (feature) => feature.role === 'layer' && feature.rule !== null && (findRule(feature.kind, feature.rule, feature.attribute)?.needsCompleteLine ?? false),
  );
}

function hiddenFieldDifficulty(puzzle: Puzzle): number {
  if (puzzle.hidden.length === 0) return 0;
  return needsCompleteLine(puzzle) ? HIDDEN_FIELD_OPERATION_DIFFICULTY : HIDDEN_FIELD_DIFFICULTY;
}

function unevenDivisions(puzzle: Puzzle): number {
  return puzzle.features.filter(({ sectorFill }) => sectorFill !== undefined && !sectorFill.throughCorners && !EVEN_SECTOR_PIECES.includes(sectorFill.pieces)).length;
}

function turnsTriangle(puzzle: Puzzle): boolean {
  return puzzle.features.some(({ shapes }) => shapes?.includes(TRIANGLE) === true);
}

function counterclockwiseCounts(puzzle: Puzzle): number {
  return puzzle.features.filter(({ sectorFill }) => sectorFill !== undefined && sectorFill.filled === undefined && sectorFill.direction === 'counterclockwise').length;
}

function bottomUpFills(puzzle: Puzzle): number {
  return puzzle.features.filter((feature) => feature.placement !== undefined && startsAtBottom(feature.placement)).length;
}

export function puzzleDifficulty(puzzle: Puzzle): PuzzleDifficulty {
  const noise = puzzle.features.filter((feature) => feature.role === 'noise').length;
  const layers = layerParts(puzzle);
  const parts: DifficultyPart[] = [
    ...layers.parts,
    { name: 'fieldClass', value: FIELD_CLASS_DIFFICULTY[fieldClass(puzzle.question)] },
    { name: 'hiddenField', value: hiddenFieldDifficulty(puzzle) },
    { name: 'noise', value: noise * NOISE_FEATURE_DIFFICULTY },
    { name: 'strokeOverlay', value: overlayDifficulty(puzzle) },
    { name: 'strokes', value: strokeDifficulty(puzzle) },
    { name: 'fillOrder', value: bottomUpFills(puzzle) * BOTTOM_UP_FILL_DIFFICULTY },
    { name: 'sectorDivision', value: unevenDivisions(puzzle) * UNEVEN_DIVISION_DIFFICULTY },
    { name: 'sectorDirection', value: counterclockwiseCounts(puzzle) * COUNTERCLOCKWISE_FILL_DIFFICULTY },
    { name: 'triangleDirection', value: turnsTriangle(puzzle) ? TRIANGLE_DIRECTION_DIFFICULTY : 0 },
    { name: 'lineStyle', value: (puzzle.lineStyle ?? SOLID) === SOLID ? 0 : LINE_STYLE_DIFFICULTY },
  ];
  return { parts, total: parts.reduce((sum, part) => sum + part.value, 0), unsupported: layers.unsupported };
}
