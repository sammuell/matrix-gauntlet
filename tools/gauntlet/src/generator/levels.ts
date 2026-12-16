/**
 * What a level draws: layers, field classes with their weights, hidden field and noise. Levels are only an
 * indication of approximate difficulty; this table is the one place the generator reads them from.
 */

import type { Level } from '../level.ts';
import type { FieldClass } from '../matrix.ts';

const FIELD_CLASSES: readonly FieldClass[] = ['A', 'B', 'C', 'D', 'E'];

/** Weight of each field of a class, per level (docs/question.md, "Weights per field"). */
const FIELD_WEIGHTS: readonly { readonly upTo: Level; readonly weights: Readonly<Record<FieldClass, number>> }[] = [
  { upTo: 3, weights: { A: 1, B: 0, C: 0, D: 0, E: 0 } },
  { upTo: 4, weights: { A: 4, B: 3, C: 2, D: 0, E: 0 } },
  { upTo: 5, weights: { A: 3, B: 3, C: 2, D: 1, E: 1 } },
  { upTo: 7, weights: { A: 2, B: 2, C: 2, D: 2, E: 2 } },
  { upTo: 9, weights: { A: 1, B: 1, C: 2, D: 3, E: 3 } },
  { upTo: 10, weights: { A: 0, B: 0, C: 0, D: 1, E: 1 } },
];

/** Counts are placed as dice up to level III; from IV a count layer may fill its places in a fixed order instead. */
export const FILL_ORDER_FROM_LEVEL: Level = 4;

/** Line styles in the order they become available (docs/drawing.md, "Ordered scales"). */
export function lineStylesAt(level: Level): readonly string[] {
  if (level >= 7) return ['solid', 'longDash', 'dotted', 'shortDash', 'dashDot', 'wavy', 'zigzag'];
  if (level >= 5) return ['solid', 'longDash', 'dotted', 'shortDash', 'dashDot'];
  if (level >= 3) return ['solid', 'longDash', 'dotted'];
  return ['solid'];
}

/** Number of layers a level draws; a three-feature bundle may add one from level VI. */
function layersAt(level: Level): number {
  if (level <= 2) return 1;
  if (level <= 9) return 2;
  return 3;
}

/**
 * Rule levels whose rules count as new on this level. Level III adds no rule, only a second layer of basic rules;
 * level X asks for a packed rule of levels VII to IX.
 */
export function ruleLevelsNamedAt(level: Level): readonly Level[] {
  if (level === 3) return [1, 2, 3];
  if (level === 10) return [7, 8, 9, 10];
  return [level];
}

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
}

export function fieldWeight(level: Level, fieldClass: FieldClass): number {
  const row = FIELD_WEIGHTS.find((candidate) => level <= candidate.upTo);
  return row?.weights[fieldClass] ?? 0;
}

export function levelDraw(level: Level): LevelDraw {
  return {
    layers: layersAt(level),
    fieldClasses: FIELD_CLASSES.filter((fieldClass) => fieldWeight(level, fieldClass) > 0),
    lineStyles: lineStylesAt(level),
    hidden: level === 10 ? 'always' : level >= 6 ? 'maybe' : 'never',
    hiddenPlacement: level === 10 ? 'offLine' : level >= 8 ? 'anywhere' : 'sharesLine',
    noise: level >= 6,
    noiseExcludesHidden: level === 6 || level === 7,
  };
}
