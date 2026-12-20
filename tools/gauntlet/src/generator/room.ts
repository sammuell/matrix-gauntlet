/**
 * The room of a layer: the space its figure has in a field at its smallest. It sets the base grade, the smallest
 * radius and the strokes of a spiral, so the blueprint avoids layouts its figures cannot fill legibly.
 */

import { layoutOf, SIDE_LAYOUTS, type Division } from '../layouts.ts';
import { MIN_RADIUS, OUTER_GRADE, SPIRAL_STROKE_CAPS, spiralHoldsInnerFigure, spiralHoleRadius, spiralInnerRoom, spiralMaxStrokes } from '../legibility.ts';
import type { Region, RegionDirection } from '../scene.ts';
import type { LayerBlueprint } from './blueprint.ts';
import { COUNT_LAYOUT } from './carriers.ts';
import { BASE_GRADE, boxAround, boxOf, DEFAULT_DIRECTION, figureIndex, gradesFrom, innerBox, isBand, MARGIN, MIDDLE, placesIn, px, radiusOf, regionsOf, SMALLEST_GRADE, USABLE, type Box, type PlaceSet } from './fieldGeometry.ts';
import type { Arrangement } from './structures.ts';

export const SPIRAL_TYPES: readonly string[] = Object.keys(SPIRAL_STROKE_CAPS);
export const SPIRAL_CARRIER = 'spiral';

/** The division of a puzzle without side as sign, so every figure has a sides layout. */
export const NO_DIVISION: Division = 'horizontal';

export const RING_PLACES = 'ring8';
const SIZE_GRADES_FROM_BASE: readonly number[] = gradesFrom(BASE_GRADE);

/** What the room of the elements depends on, of a blueprint still being drawn. */
export interface Room {
  readonly arrangement: Arrangement;
  readonly layers: readonly (Pick<LayerBlueprint, 'carrier' | 'layout'> & Partial<Pick<LayerBlueprint, 'baseGrade'>>)[];
  readonly noise: string | null;
  readonly division: Division | null;
  /** The direction of the regions of separate layers: it turns a band, and so the room along each axis. */
  readonly regions: RegionDirection | null;
  /** One gap for every spiral of the puzzle (GF4): it sets the strokes a spiral can show and the hole it leaves. */
  readonly spiralGap: number;
}

/** The layers that draw into the same figure as `layer`. */
export function figureMates(room: Room, layer: number): Room['layers'] {
  return room.layers.filter((_other, other) => figureIndex(room.arrangement, other) === figureIndex(room.arrangement, layer));
}

export function regionOfLayer(room: Room, layer: number): Region {
  return regionsOf(room.arrangement, room.layers.length)[figureIndex(room.arrangement, layer)] ?? 'whole';
}

/** The figure's smallest size grade: the lowest grade if a size rule or size noise varies it, else the fixed base grade. */
function smallestGrade(room: Room, layer: number): number {
  if (regionOfLayer(room, layer) === 'outer') return OUTER_GRADE;
  return sizeVaries(room, layer) ? SMALLEST_GRADE : (room.layers[layer]?.baseGrade ?? BASE_GRADE);
}

/** Size noise leaves the outer figure alone and never reaches an inner count (blueprint.ts, drawNoise). */
function sizeVaries(room: Room, layer: number): boolean {
  return figureMates(room, layer).some(({ carrier }) => carrier === 'size') || room.noise === 'size';
}

/**
 * The grade a figure starts at so its smallest element reaches the minimum radius (src/legibility.ts): the base
 * grade, or a larger one in a small region or inner figure. Null when no grade reaches it, or when a size rule or size
 * noise needs the lowest grade and it falls short: the blueprint then avoids the layout.
 */
export function legibleBaseGrade(room: Room, layer: number, minimum = MIN_RADIUS): number | null {
  const place = placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size;
  const fits = (grade: number): boolean => radiusOf(grade, place) >= minimum;
  if (regionOfLayer(room, layer) === 'outer') return BASE_GRADE;
  if (sizeVaries(room, layer)) return fits(SMALLEST_GRADE) ? BASE_GRADE : null;
  return SIZE_GRADES_FROM_BASE.find(fits) ?? null;
}

/** The places the figure of `layer` sits on: the layout of the layer of its figure that places it, else the middle. */
function placesOfFigure(room: Room, layer: number): PlaceSet {
  for (const { carrier, layout } of figureMates(room, layer)) {
    if (carrier === 'count') return layoutOf(layout ?? COUNT_LAYOUT);
    if (carrier === 'position') return layoutOf(RING_PLACES);
    if (carrier === 'sides') return layoutOf(SIDE_LAYOUTS[room.division ?? NO_DIVISION]);
    if (layout !== null) return layoutOf(layout);
  }
  return MIDDLE;
}

/** The box a layer's figure is drawn in, at its smallest: an inner figure in the smallest outer figure. */
function smallestBoxOf(room: Room, layer: number): Box {
  const region = regionOfLayer(room, layer);
  if (region !== 'inner') return boxOf(region, regionsOf(room.arrangement, room.layers.length).filter(isBand).length, room.regions ?? DEFAULT_DIRECTION);
  const center = [MARGIN + USABLE / 2, MARGIN + USABLE / 2] as const;
  if (room.layers[0]?.carrier === SPIRAL_CARRIER) return boxAround(center, 2 * spiralInnerRoom(smallestSpiralHole(USABLE / 2, room.spiralGap)));
  return innerBox([{ center, radius: radiusOf(OUTER_GRADE, USABLE), type: '' }], 0, room.spiralGap);
}

/** The worst case before the strokes are drawn: every shape that holds an inner figure, at its most strokes. */
function smallestSpiralHole(outerRadius: number, gap: number): number {
  const holes = SPIRAL_TYPES.filter(spiralHoldsInnerFigure).map((type) => spiralHoleRadius(type, outerRadius, spiralMaxStrokes(type, outerRadius, gap), gap));
  return Math.min(...holes);
}

/** A spiral counts its strokes from the outer end, so it fills its place: half the side of its smallest place. */
export function spiralRadius(room: Room, layer: number): number {
  return px(placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size / 2);
}

/** The most strokes the spiral of `layer` can show on any shape it may be wound on (GF1). */
export function spiralStrokesAt(room: Room, layer: number): number {
  const radius = spiralRadius(room, layer);
  return Math.max(...SPIRAL_TYPES.map((type) => spiralMaxStrokes(type, radius, room.spiralGap)));
}

/** The smallest radius an element of the figure of `layer` could take in any field or option. */
export function smallestRadius(room: Room, layer: number): number {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}
