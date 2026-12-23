/**
 * What a level draws: layers, field classes with their weights, hidden field and noise. Levels are only an
 * indication of approximate difficulty; this table is the one place the generator reads them from.
 */

import type { Level } from '../level.ts';
import type { FieldClass } from '../matrix.ts';

const FIELD_CLASSES: readonly FieldClass[] = ['A', 'B', 'C', 'D', 'E'];

/** Counts are placed as dice up to level III; from IV a count layer may fill its places in a fixed order instead. */
export const FILL_ORDER_FROM_LEVEL: Level = 4;

/** A two-ended spiral is drawn from this level; an outer end has the levels of the same inner-end rule. */
export const TWO_END_FROM_LEVEL: Level = 4;
/** From this level a two-ended spiral may take a step of ±2, or run one end by row and the other by column. */
export const HARDER_TWO_END_FROM_LEVEL: Level = 5;

/** Line styles in the order they become available (docs/drawing.md, "Ordered scales"); each list extends the last. */
const SOLID_ONLY: readonly string[] = ['solid'];
const BASIC_LINE_STYLES: readonly string[] = [...SOLID_ONLY, 'longDash', 'dotted'];
const MORE_LINE_STYLES: readonly string[] = [...BASIC_LINE_STYLES, 'shortDash', 'dashDot'];
const ALL_LINE_STYLES: readonly string[] = [...MORE_LINE_STYLES, 'wavy', 'zigzag'];

type FieldWeights = Readonly<Record<FieldClass, number>>;

/** Weight of each field of a class (docs/question.md, "Weights per field"). */
const CLASS_A_ONLY: FieldWeights = { A: 1, B: 0, C: 0, D: 0, E: 0 };
const EVEN_WEIGHTS: FieldWeights = { A: 2, B: 2, C: 2, D: 2, E: 2 };
const HARDER_WEIGHTS: FieldWeights = { A: 1, B: 1, C: 2, D: 3, E: 3 };

/** The chance of noise and of a hidden field where they are possible: "in about 40% of puzzles". */
export const OPTIONAL_FEATURE_CHANCE = 0.4;

/** How the hidden field may sit relative to the "?" (docs/rules.md, "Incomplete information"). */
export type HiddenPlacement = 'sharesLine' | 'anywhere' | 'offLine';

export interface LevelDraw {
  readonly layers: number;
  readonly fieldClasses: readonly FieldClass[];
  readonly lineStyles: readonly string[];
  /** Whether a hidden field may appear, and whether it always does. */
  readonly hidden: 'never' | 'maybe' | 'always';
  readonly hiddenPlacement: HiddenPlacement;
  readonly noise: boolean;
  /** On levels VI–VII noise and hidden field exclude each other. */
  readonly noiseExcludesHidden: boolean;
  /** Layers of level III run in the same direction. */
  readonly sameDirection: boolean;
}

/** What one level allows; `levelDraw` hands it to the blueprint. */
interface LevelEntry {
  /** Number of layers; a three-feature bundle may add one from level VI. */
  readonly layers: number;
  readonly fieldWeights: FieldWeights;
  readonly lineStyles: readonly string[];
  readonly hidden: LevelDraw['hidden'];
  readonly hiddenPlacement: HiddenPlacement;
  readonly noise: boolean;
  readonly noiseExcludesHidden: boolean;
  /**
   * Rule levels whose rules count as new on this level. Level III adds no rule, only a second layer of basic rules;
   * level X asks for a packed rule of levels VII to IX.
   */
  readonly ruleLevelsNamed: readonly Level[];
  readonly sameDirection: boolean;
}

const LEVELS: Readonly<Record<Level, LevelEntry>> = {
  1: { layers: 1, fieldWeights: CLASS_A_ONLY, lineStyles: SOLID_ONLY, hidden: 'never', hiddenPlacement: 'sharesLine', noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [1], sameDirection: false },
  2: { layers: 1, fieldWeights: CLASS_A_ONLY, lineStyles: SOLID_ONLY, hidden: 'never', hiddenPlacement: 'sharesLine', noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [2], sameDirection: false },
  3: { layers: 2, fieldWeights: CLASS_A_ONLY, lineStyles: BASIC_LINE_STYLES, hidden: 'never', hiddenPlacement: 'sharesLine', noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [1, 2, 3], sameDirection: true },
  4: { layers: 2, fieldWeights: { A: 4, B: 3, C: 2, D: 0, E: 0 }, lineStyles: BASIC_LINE_STYLES, hidden: 'never', hiddenPlacement: 'sharesLine', noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [4], sameDirection: false },
  5: { layers: 2, fieldWeights: { A: 3, B: 3, C: 2, D: 1, E: 1 }, lineStyles: MORE_LINE_STYLES, hidden: 'never', hiddenPlacement: 'sharesLine', noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [5], sameDirection: false },
  6: { layers: 2, fieldWeights: EVEN_WEIGHTS, lineStyles: MORE_LINE_STYLES, hidden: 'maybe', hiddenPlacement: 'sharesLine', noise: true, noiseExcludesHidden: true, ruleLevelsNamed: [6], sameDirection: false },
  7: { layers: 2, fieldWeights: EVEN_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: 'maybe', hiddenPlacement: 'sharesLine', noise: true, noiseExcludesHidden: true, ruleLevelsNamed: [7], sameDirection: false },
  8: { layers: 2, fieldWeights: HARDER_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: 'maybe', hiddenPlacement: 'anywhere', noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [8], sameDirection: false },
  9: { layers: 2, fieldWeights: HARDER_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: 'maybe', hiddenPlacement: 'anywhere', noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [9], sameDirection: false },
  10: { layers: 3, fieldWeights: { A: 0, B: 0, C: 0, D: 1, E: 1 }, lineStyles: ALL_LINE_STYLES, hidden: 'always', hiddenPlacement: 'offLine', noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [7, 8, 9, 10], sameDirection: false },
};

/** Line styles a level allows, in their order on the scale. */
export function lineStylesAt(level: Level): readonly string[] {
  return LEVELS[level].lineStyles;
}

export function ruleLevelsNamedAt(level: Level): readonly Level[] {
  return LEVELS[level].ruleLevelsNamed;
}

export function fieldWeight(level: Level, fieldClass: FieldClass): number {
  return LEVELS[level].fieldWeights[fieldClass];
}

export function levelDraw(level: Level): LevelDraw {
  const { layers, lineStyles, hidden, hiddenPlacement, noise, noiseExcludesHidden, sameDirection } = LEVELS[level];
  return {
    layers,
    fieldClasses: FIELD_CLASSES.filter((fieldClass) => fieldWeight(level, fieldClass) > 0),
    lineStyles,
    hidden,
    hiddenPlacement,
    noise,
    noiseExcludesHidden,
    sameDirection,
  };
}
