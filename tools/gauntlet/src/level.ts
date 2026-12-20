/**
 * The levels I–X as a scale: rules carry the first level they appear on, and puzzles say which level they were drawn for.
 * What a level draws lives with the generator (src/generator/levels.ts); levels are only an indication of difficulty.
 */

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const MIN_LEVEL: Level = 1;
export const MAX_LEVEL: Level = 10;

const ROMAN: readonly string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function isLevel(value: unknown): value is Level {
  return typeof value === 'number' && Number.isInteger(value) && value >= MIN_LEVEL && value <= MAX_LEVEL;
}

export function levelFrom(value: number): Level {
  if (isLevel(value)) return value;
  throw new RangeError(`Not a level: ${value}`);
}

export function toRoman(level: Level): string {
  return ROMAN[level - 1] ?? String(level);
}
