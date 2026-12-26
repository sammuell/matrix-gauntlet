/**
 * The room of a layer: the space its figure has in a field at its smallest. It sets the base grade, the smallest
 * radius and the strokes of a spiral, so the blueprint avoids layouts its figures cannot fill legibly.
 */

import { isStrokeLayout, layoutOf, SIDE_LAYOUTS, type Division } from '../layouts.ts';
import { MIN_RADIUS, MIN_RAY_LENGTH, OUTER_GRADE, SPIRAL_STROKE_CAPS, spiralHoldsInnerFigure, spiralHoleRadius, spiralInnerRoom, spiralMaxStrokes, spiralRuleStyles } from '../legibility.ts';
import type { Region, RegionDirection } from '../scene.ts';
import type { LayerBlueprint } from './blueprint.ts';
import { COUNT_LAYOUT } from './carriers.ts';
import { figureCount, figureSlots } from './spiralEnds.ts';
import { strokeSide } from './strokeElements.ts';
import { BASE_GRADE, boxAround, boxOf, DEFAULT_DIRECTION, gradesFrom, innerBox, isBand, MARGIN, MIDDLE, placesIn, px, radiusOf, regionsOf, SMALLEST_GRADE, USABLE, type Box, type PlaceSet } from './fieldGeometry.ts';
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
  readonly layers: readonly (Pick<LayerBlueprint, 'carrier' | 'layout'> & Partial<Pick<LayerBlueprint, 'baseGrade' | 'end'>>)[];
  readonly noise: string | null;
  readonly division: Division | null;
  /** The direction of the regions of separate layers: it turns a band, and so the room along each axis. */
  readonly regions: RegionDirection | null;
  /** One gap for every spiral of the puzzle: it sets the strokes a spiral can show and the hole it leaves. */
  readonly spiralGap: number;
}

/** The layers that draw into the same figure as `layer`. */
export function figureMates(room: Pick<Room, 'arrangement' | 'layers'>, layer: number): Room['layers'] {
  const slots = figureSlots(room.arrangement, room.layers);
  return room.layers.filter((_other, other) => slots[other] === slots[layer]);
}

/** The styles a line style rule on the spiral's figure may draw; null when the puzzle has no such rule. */
export function spiralStylesOfRule(pool: readonly string[], room: Pick<Room, 'arrangement' | 'layers'>): readonly string[] | null {
  const spiral = room.layers.findIndex((layer) => layer.carrier === SPIRAL_CARRIER);
  const carriers = spiral < 0 ? [] : figureMates(room, spiral).map((mate) => mate.carrier);
  return carriers.includes('lineStyle') ? spiralRuleStyles(pool, carriers.includes('strokeWidth')) : null;
}

export function regionOfLayer(room: Room, layer: number): Region {
  return figureRegions(room)[figureSlots(room.arrangement, room.layers)[layer] ?? 0] ?? 'whole';
}

function figureRegions(room: Room): readonly Region[] {
  return regionsOf(room.arrangement, figureCount(room.arrangement, room.layers));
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
    // A stroke figure takes the whole field, whatever room its places would leave a shape.
    if (layout !== null && !isStrokeLayout(layout)) return layoutOf(layout);
  }
  return MIDDLE;
}

/** The box a layer's figure is drawn in, at its smallest: an inner figure in the smallest outer figure. */
function smallestBoxOf(room: Room, layer: number): Box {
  const region = regionOfLayer(room, layer);
  if (region !== 'inner') return boxOf(region, figureRegions(room).filter(isBand).length, room.regions ?? DEFAULT_DIRECTION);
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

/** The most strokes the spiral of `layer` can show on any shape it may be wound on. */
export function spiralStrokesAt(room: Room, layer: number): number {
  const radius = spiralRadius(room, layer);
  return Math.max(...SPIRAL_TYPES.map((type) => spiralMaxStrokes(type, radius, room.spiralGap)));
}

/** Whether the region of `layer` leaves rays long enough to count: each is half the side of their square. */
export function raysFit(room: Room, layer: number): boolean {
  return strokeSide(smallestBoxOf(room, layer), 'rays') / 2 >= MIN_RAY_LENGTH;
}

/** The smallest radius an element of the figure of `layer` could take in any field or option. */
export function smallestRadius(room: Room, layer: number): number {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}

/** A room as the blueprint holds it: each layer may also be drawn as dots, which sizes it differently. */
export interface MemoRoom extends Room {
  readonly layers: readonly (Room['layers'][number] & { readonly dots?: boolean })[];
}

/** Everything the geometry of a room reads, as one key: rooms with the same key have the same geometry. */
export function roomKey(room: MemoRoom): string {
  const layers = room.layers.map(({ carrier, layout, dots, baseGrade, end }) => [carrier, layout, dots ?? false, baseGrade ?? null, end ?? null]);
  return JSON.stringify([room.arrangement, room.regions, room.division, room.noise, room.spiralGap, layers]);
}

/**
 * The base grades and smallest radii of one blueprint attempt: the generator asks for them again and again while it
 * tries regions, dots and grades on the same rooms, and each costs a walk over the places of the figure.
 */
export class GeometryMemo {
  private readonly baseGrades = new Map<string, number | null>();
  private readonly smallestRadii = new Map<string, number>();

  baseGrade(room: MemoRoom, layer: number, compute: () => number | null): number | null {
    return remembered(this.baseGrades, `${roomKey(room)}:${layer}`, compute);
  }

  smallestRadius(room: MemoRoom, layer: number, compute: () => number): number {
    return remembered(this.smallestRadii, `${roomKey(room)}:${layer}`, compute);
  }
}

function remembered<T>(values: Map<string, T>, key: string, compute: () => T): T {
  if (values.has(key)) return values.get(key) as T;
  const value = compute();
  values.set(key, value);
  return value;
}
