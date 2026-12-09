/** Level table of the skill (section "Schwierigkeit" and "Unvollständige Information"). */

import type { FieldClass } from './grid.ts';

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const MAX_LAYERS = 3;
export const NOISE_FROM_LEVEL: Level = 6;
export const INVERSE_TASKS_FROM_LEVEL: Level = 7;
/** On levels VI and VII a puzzle has noise or a hidden field, not both. */
export const NOISE_OR_HIDDEN_UNTIL_LEVEL: Level = 7;
export const MAX_NOISE_FEATURES = 1;

const ROMAN: readonly string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function isLevel(value: unknown): value is Level {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10;
}

export function levelFrom(value: number): Level {
  if (isLevel(value)) return value;
  throw new RangeError(`Not a level: ${value}`);
}

export function toRoman(level: Level): string {
  return ROMAN[level - 1] ?? String(level);
}

export function maxHiddenAt(level: Level): number {
  if (level >= 8) return 2;
  if (level >= 6) return 1;
  return 0;
}

export function minHiddenAt(level: Level): number {
  return level === 10 ? 1 : 0;
}

/** Line styles in the order they become available (section "Geordnete Skalen"). */
export function lineStylesAt(level: Level): readonly string[] {
  if (level >= 7) return ['solid', 'longDash', 'dotted', 'shortDash', 'dashDot', 'wavy', 'zigzag'];
  if (level >= 5) return ['solid', 'longDash', 'dotted', 'shortDash', 'dashDot'];
  if (level >= 3) return ['solid', 'longDash', 'dotted'];
  return ['solid'];
}

/** Field classes with a weight above zero in the skill's table "Gewichte pro Feld". */
export function fieldClassesAt(level: Level): readonly FieldClass[] {
  if (level <= 3) return ['A'];
  if (level === 4) return ['A', 'B', 'C', 'D'];
  if (level === 10) return ['D', 'E'];
  return ['A', 'B', 'C', 'D', 'E'];
}

/**
 * Rule levels that count as "a rule named on this level". Level III adds no rule, only a second layer of
 * basic rules; level X asks for a packed rule (levels VII to IX).
 */
export function ruleLevelsNamedAt(level: Level): readonly Level[] {
  if (level === 3) return [1, 2, 3];
  if (level === 10) return [7, 8, 9, 10];
  return [level];
}

/** Number of layers a level prescribes, or null when the skill leaves it open. */
export function layersAt(level: Level): number | null {
  if (level <= 2) return 1;
  if (level <= 6) return 2;
  if (level === 10) return 3;
  return null;
}
