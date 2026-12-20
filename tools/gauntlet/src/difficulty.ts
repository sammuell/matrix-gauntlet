/**
 * The difficulty of a puzzle: a plain sum of parts, each from a hand-tuned weight. The parts are the layers
 * (rule difficulty, see rules/axes.ts) and the puzzle-level parts below. The weights are educated guesses; they are
 * not derived from the levels and are meant to be tuned by play.
 */

import { fieldClass, type FieldClass } from './matrix.ts';
import type { Puzzle } from './model.ts';
import { findRule } from './rules/index.ts';
import { startsAtBottom } from './countPlaces.ts';
import { EVEN_SECTOR_PIECES } from './legibility.ts';

/** Where the "?" sits: A (bottom right, the easiest) to E (the first field, an inverse problem). */
export const FIELD_CLASS_DIFFICULTY: Readonly<Record<FieldClass, number>> = { A: 0, B: 1, C: 2, D: 3, E: 4 };

/** A hidden field removes information the player would otherwise use. */
export const HIDDEN_FIELD_DIFFICULTY = 3;

/**
 * A hidden field with a rule that needs the complete line, e.g. an operation (HF1, HF3): the hidden field's row shows no
 * example of the rule, so only one complete example row is left. Rules within a row still check the partly visible row.
 */
export const HIDDEN_FIELD_OPERATION_DIFFICULTY = 6;

/** A count that fills from a bottom corner is read against the reading direction. */
export const BOTTOM_UP_FILL_DIFFICULTY = 0.5;

/**
 * A division neither into halves, quarters or eighths nor through the corners of the figure (SF11): its pieces have
 * no symmetry to count by.
 */
export const UNEVEN_DIVISION_DIFFICULTY = 0.5;

/**
 * A count that fills counterclockwise runs against the usual turn (SF10). Only a count layer shows it: a start-piece
 * layer keeps its count, so its fill looks the same either way.
 */
export const COUNTERCLOCKWISE_FILL_DIFFICULTY = 0.5;

/** A triangle does not point one way: its direction is read from the one corner opposite an edge, with effort. */
export const TRIANGLE_DIRECTION_DIFFICULTY = 0.5;
const TRIANGLE = 'triangle';

/** A constant line style other than solid makes every shape a little harder to recognize. */
export const LINE_STYLE_DIFFICULTY = 0.5;
const SOLID = 'solid';

/** Every noise feature is one more thing that changes without a rule. */
export const NOISE_FEATURE_DIFFICULTY = 1;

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
    parts: rated.flatMap(({ feature, rule }) => (rule === undefined ? [] : [{ name: `layer ${feature.name}`, value: rule.difficulty }])),
    unsupported: rated.filter(({ rule }) => rule === undefined).map(({ feature }) => feature.name),
  };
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
    { name: 'field class', value: FIELD_CLASS_DIFFICULTY[fieldClass(puzzle.question)] },
    { name: 'hidden field', value: hiddenFieldDifficulty(puzzle) },
    { name: 'noise', value: noise * NOISE_FEATURE_DIFFICULTY },
    { name: 'fill order', value: bottomUpFills(puzzle) * BOTTOM_UP_FILL_DIFFICULTY },
    { name: 'sector division', value: unevenDivisions(puzzle) * UNEVEN_DIVISION_DIFFICULTY },
    { name: 'sector direction', value: counterclockwiseCounts(puzzle) * COUNTERCLOCKWISE_FILL_DIFFICULTY },
    { name: 'triangle direction', value: turnsTriangle(puzzle) ? TRIANGLE_DIRECTION_DIFFICULTY : 0 },
    { name: 'line style', value: (puzzle.lineStyle ?? SOLID) === SOLID ? 0 : LINE_STYLE_DIFFICULTY },
  ];
  return { parts, total: parts.reduce((sum, part) => sum + part.value, 0), unsupported: layers.unsupported };
}
