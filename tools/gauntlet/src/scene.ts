/** The scene: the resolved picture of every field and option, read by the verifier's legibility check and the renderer. */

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
  /** Radius of the circumcircle in px. An inner spiral is scaled to fit it, so it stays inside its outer figure. */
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
  /** Where the filled sectors start, in eighths of a cycle. */
  readonly sectorStart?: number;
  /** Strokes of a spiral. */
  readonly strokes?: number;
}

export type Picture = readonly Element[];

export interface Scene {
  /** Null on the "?" field and on the hidden field, which show nothing. */
  readonly fields: readonly (readonly (Picture | null)[])[];
  readonly options: readonly Picture[];
}
