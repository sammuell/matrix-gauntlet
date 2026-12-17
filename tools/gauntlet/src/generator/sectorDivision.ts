/** The division k of a sectors layer: drawn once per layer in the blueprint, never a value (D-02, SF2, SF11, SF12). */

import { EVEN_SECTOR_PIECES, SECTOR_PIECES } from '../legibility.ts';
import type { Level } from '../level.ts';
import { CORNER_SHAPES } from './pools.ts';

/** From level IV a shape may be divided into any 2–8 pieces; below, only by symmetry or through its corners (SF11). */
export const ANY_DIVISION_FROM_LEVEL: Level = 4;
/** From level IV a sectors layer may fill counterclockwise; below, only clockwise (SF10). */
export const EITHER_DIRECTION_FROM_LEVEL: Level = 4;
/** From level IV the two directions are equally likely. */
export const COUNTERCLOCKWISE_CHANCE = 0.5;

/** On the corner scale a shape's index is its number of corners; polygons start at the triangle. */
const FIRST_POLYGON = 3;
/** Every division a shape may take, 2 to 8 pieces. */
export const ALL_SECTOR_PIECES: readonly number[] = Array.from({ length: SECTOR_PIECES.max - SECTOR_PIECES.min + 1 }, (_unused, index) => SECTOR_PIECES.min + index);

/** The corners of a polygon, null for a shape without corners to divide through (circle, teardrop, lens). */
export function polygonCorners(shape: string): number | null {
  const corners = CORNER_SHAPES.findIndex((type) => type === shape);
  return corners >= FIRST_POLYGON ? corners : null;
}

/**
 * The divisions a layer may take on `level`; `shape` is the figure's shape when it stays the same in every field, else
 * null. Below level IV a constant polygon is divided through its corners, any other shape into halves, quarters or
 * eighths, which read by symmetry (SF12).
 */
export function divisionsFor(level: Level, shape: string | null): readonly number[] {
  if (level >= ANY_DIVISION_FROM_LEVEL) return ALL_SECTOR_PIECES;
  const corners = shape === null ? null : polygonCorners(shape);
  return corners === null ? EVEN_SECTOR_PIECES : [corners];
}

/** Whether k pieces run their dividing lines through the corners of a constant shape (SF12). */
export function runsThroughCorners(pieces: number, shape: string | null): boolean {
  return shape !== null && polygonCorners(shape) === pieces;
}

/** Whether a pinned division can be drawn at all on `level` with these shapes. */
export function divisionPossible(level: Level, pieces: number, shapes: readonly string[]): boolean {
  return shapes.some((shape) => divisionsFor(level, shape).includes(pieces)) || divisionsFor(level, null).includes(pieces);
}
