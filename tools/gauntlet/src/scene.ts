/** The scene: the resolved picture of every field and option, read by the verifier's legibility check and the renderer. */

import type { LayoutName } from './layouts.ts';

/** How the regions of separate layers follow each other in a field. */
export const REGION_DIRECTIONS = ['topToBottom', 'leftToRight'] as const;
export type RegionDirection = (typeof REGION_DIRECTIONS)[number];

/** The position of a region along its direction: start is the top or the left one. */
export type RegionPosition = 'start' | 'middle' | 'end';

export type Region = 'whole' | RegionPosition | 'outer' | 'inner';

/** One drawn element. `place` is "<layout>:<index>" or null for the middle of its region. */
export interface Element {
  readonly region: Region;
  readonly place: string | null;
  /** Center of the shape in px of its 100 × 100 field, the same in the matrix and in the options. */
  readonly center: readonly [number, number];
  /** Radius of the circumcircle in px. A spiral's is that of its outermost turn, the full size of its place in every field. */
  readonly radius: number;
  readonly type: string;
  /** Grade 1–4 on the size scale. */
  readonly size: number;
  readonly fill: string;
  readonly lineStyle: string;
  readonly strokeWidth: string;
  /** Degrees, in steps of 45. */
  readonly rotation: number;
  /** Sectors filled, when the figure is divided into sectors. */
  readonly sectors?: number;
  /** The first filled piece, counted clockwise from piece 0. */
  readonly sectorStart?: number;
  /** The division k: the pieces of equal angle the figure is divided into; 8 when absent. */
  readonly sectorPieces?: number;
  /** The way the fill runs from its start piece; clockwise when absent. */
  readonly sectorDirection?: SectorDirection;
  /** Strokes of a spiral that are shown, wound inward from outerStroke. */
  readonly strokes?: number;
  /** The outermost stroke shown, counted from the outer end of the full-size spiral; 1 when absent. */
  readonly outerStroke?: number;
  /** Drawn with a halo in the surface color, because it lies on a filled area of an earlier layer. */
  readonly halo?: boolean;
  /** The two ends of a stroke in px, present on an element of type `stroke` alone. */
  readonly ends?: readonly [Point, Point];
}

export type Picture = readonly Element[];

export type Point = readonly [number, number];

/** How the places of a set operation that fills empty places are shown. */
export const PLACE_DISPLAYS = ['guideLines', 'faintDots'] as const;

/** The way a sector fill runs from its start piece. */
export const SECTOR_DIRECTIONS = ['clockwise', 'counterclockwise'] as const;
export type SectorDirection = (typeof SECTOR_DIRECTIONS)[number];

export function isSectorDirection(value: unknown): value is SectorDirection {
  return SECTOR_DIRECTIONS.some((direction) => direction === value);
}
export type PlaceDisplay = (typeof PLACE_DISPLAYS)[number];

/**
 * What a rule needs drawn besides its elements, the same in every field and option; the field frame needs no entry.
 * Side as sign needs its dividing line; a set operation that fills empty places needs the places shown, by guide
 * lines (horizontal and vertical, through the place centers, from the first place to the last) or by faint dots.
 */
export type Separation =
  | { readonly kind: 'line'; readonly region: Region; readonly from: Point; readonly to: Point }
  | { readonly kind: 'guideLines'; readonly region: Region; readonly layout: LayoutName; readonly lines: readonly (readonly [Point, Point])[] }
  | { readonly kind: 'faintDots'; readonly region: Region; readonly layout: LayoutName; readonly centers: readonly Point[] };

export interface Scene {
  /** Null on the "?" field and on the hidden field, which show nothing. */
  readonly fields: readonly (readonly (Picture | null)[])[];
  readonly options: readonly Picture[];
  readonly separations: readonly Separation[];
}
