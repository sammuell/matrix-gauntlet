/** The fixed lists the generator draws from: styles, widths, fills, shapes, layouts, anchors and noise. */

import type { FeatureKind } from '../features.ts';
import { LAYOUT_NAMES } from '../layouts.ts';
import { SCATTERS } from '../countPlaces.ts';

/** Random places of a count layer: new places in every field and option. */
export const COUNT_PLACES_NOISE = 'countPlaces';
/** One random line style per field and option, in place of the constant style. */
export const LINE_STYLE_NOISE = 'lineStyle';
/** Line style noise needs a choice of styles, or it would be a constant. */
export const MIN_NOISE_LINE_STYLES = 2;

export const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;
/** The stroke width of a figure without a stroke width rule. */
export const BASE_STROKE_WIDTH = STROKE_WIDTHS[1];
export const FILLS = ['black', 'white', 'gray'] as const;
/** The ordered scale of corners; the index is the number of corners: 0 circle, 1 teardrop, 2 lens, 3 triangle … 8 octagon. */
export const CORNER_SHAPES = ['circle', 'teardrop', 'lens', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon'] as const;
/** The shapes of the base figure, of the type carrier and of type noise; a new shape joins here, not on the corner scale. */
export const BASE_SHAPES: readonly string[] = ['circle', 'teardrop', 'lens', 'triangle'];
export const LAYOUTS = LAYOUT_NAMES;
/** Size has 4 grades: more are hard to tell apart (docs/drawing.md, "Dimensions"). */
export const SIZE_GRADES = 4;

/** Rotations in steps of 45°. */
export const ROTATION_STEPS = 8;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * How many of the 8 rotations in steps of 45° look different: a shape with n corners repeats every 360° / n, so
 * it shows 8 / gcd(8, n). The circle looks the same in every rotation; the teardrop has one tip and shows all 8.
 */
export function distinctRotations(type: string): number {
  const corners = CORNER_SHAPES.indexOf(type as (typeof CORNER_SHAPES)[number]);
  if (corners < 0) throw new RangeError(`No rotations known for shape ${type}; a shape off the corner scale needs its own count`);
  if (corners === 0) return 1;
  return ROTATION_STEPS / gcd(ROTATION_STEPS, corners);
}

/** An unchanging element of every field (docs/drawing.md, "Place model"). */
export interface Anchor {
  readonly name: string;
  /** Whether the places of a layer show without an element on them, as NOR, XNOR and complement need. */
  readonly placesVisible: boolean;
}

export const ANCHORS: readonly Anchor[] = [
  { name: 'frame', placesVisible: false },
  { name: 'verticalLine', placesVisible: false },
  { name: 'horizontalLine', placesVisible: false },
  { name: 'circle', placesVisible: false },
  { name: 'square', placesVisible: false },
  { name: 'grid2x2', placesVisible: true },
  { name: 'grid3x3', placesVisible: true },
  { name: 'rayCenter', placesVisible: true },
];

/** A feature that varies at random and carries no rule; `carrier` is the carrier it would conflict with. */
export interface NoiseKind {
  readonly name: string;
  readonly carrier: string | null;
  /** Rotation shows only on shapes that have an orientation, and conflicts with mirroring rules. */
  readonly rotation: boolean;
  /** The carrier a layer must use for the noise to show, e.g. sectors for where the filled sectors start. */
  readonly needs: string | null;
  /** The feature the noise values belong to, for the verifier's noise check. */
  readonly kind: FeatureKind;
  readonly attribute: string | null;
}

export const NOISE_KINDS: readonly NoiseKind[] = [
  { name: 'rotationPerShape', carrier: 'rotation', rotation: true, needs: null, kind: { type: 'cyclic', size: 8 }, attribute: 'rotation' },
  { name: 'rotationPerField', carrier: 'rotation', rotation: true, needs: null, kind: { type: 'cyclic', size: 8 }, attribute: 'rotation' },
  { name: 'size', carrier: 'size', rotation: false, needs: null, kind: { type: 'ordinal', min: 1, max: SIZE_GRADES }, attribute: null },
  { name: 'type', carrier: 'type', rotation: false, needs: null, kind: { type: 'nominal', values: BASE_SHAPES }, attribute: null },
  { name: 'sectorPosition', carrier: null, rotation: false, needs: 'sectors', kind: { type: 'cyclic', size: 8 }, attribute: null },
  // Its values are the styles every element of the puzzle has room for (blueprint.fittingLineStyles), not this list.
  { name: LINE_STYLE_NOISE, carrier: 'lineStyle', rotation: false, needs: null, kind: { type: 'nominal', values: [] }, attribute: null },
  { name: COUNT_PLACES_NOISE, carrier: null, rotation: false, needs: 'count', kind: { type: 'nominal', values: SCATTERS.map((_order, index) => `scatter${index + 1}`) }, attribute: null },
];
