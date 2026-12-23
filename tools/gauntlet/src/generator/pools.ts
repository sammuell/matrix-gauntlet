/** The fixed lists the generator draws from: styles, widths, fills, shapes, layouts and noise. */

import type { FeatureKind } from '../features.ts';
import { PLACE_LAYOUT_NAMES } from '../layouts.ts';
import { SCATTERS } from '../countPlaces.ts';

/** Random places of a count layer: new places in every field and option. */
export const COUNT_PLACES_NOISE = 'countPlaces';
/** One random line style per field and option, in place of the constant style. */
export const LINE_STYLE_NOISE = 'lineStyle';
/** Where the filled pieces of a sectors layer start, at random; its cycle is the layer's division k. */
export const SECTOR_POSITION_NOISE = 'sectorPosition';
/** Line style noise needs a choice of styles, or it would be a constant. */
export const MIN_NOISE_LINE_STYLES = 2;

export const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;
/** The stroke width of a figure without a stroke width rule. */
export const BASE_STROKE_WIDTH = STROKE_WIDTHS[1];
export const FILLS = ['black', 'white', 'gray'] as const;
/** The ordered scale of corners; the index is the number of corners: 0 circle, 1 teardrop, 2 lens, 3 triangle … 8 octagon. */
export const CORNER_SHAPES = ['circle', 'teardrop', 'lens', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon'] as const;
/** Shapes that point one way and are off the corner scale: their corners say nothing a rule could count. */
export const ARROW_SHAPES = ['arrow', 'dart'] as const;
/** Every shape the renderer draws. */
export const SHAPES: readonly string[] = [...CORNER_SHAPES, ...ARROW_SHAPES];
/** The shapes of the base figure, of the type carrier and of type noise; a new shape joins here, not on the corner scale. */
export const BASE_SHAPES: readonly string[] = ['circle', 'teardrop', 'lens', 'triangle', ...ARROW_SHAPES];
export const LAYOUTS = PLACE_LAYOUT_NAMES;
/** Size has 4 grades: more are hard to tell apart (docs/drawing.md, "Dimensions"). */
export const SIZE_GRADES = 4;

/**
 * The shapes a rotation (rule or noise) may turn: those whose 8 steps of 45° look different and whose direction can
 * be read. A list, not derived from the corners: the pentagon and the heptagon show 8 different rotations too, but
 * their direction cannot be read. The isosceles triangle can, with some effort.
 */
export const DIRECTIONAL_SHAPES: readonly string[] = ['teardrop', 'triangle', ...ARROW_SHAPES];

/** A feature that varies at random and carries no rule; `carrier` is the carrier it would conflict with. */
export interface NoiseKind {
  readonly name: string;
  readonly carrier: string | null;
  /** Rotation shows only on directional shapes, and conflicts with mirroring rules. */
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
  { name: SECTOR_POSITION_NOISE, carrier: 'sectorStart', rotation: false, needs: 'sectors', kind: { type: 'cyclic', size: 8 }, attribute: null },
  // Its values are the styles every element of the puzzle has room for (blueprint.fittingLineStyles), not this list.
  { name: LINE_STYLE_NOISE, carrier: 'lineStyle', rotation: false, needs: null, kind: { type: 'nominal', values: [] }, attribute: null },
  { name: COUNT_PLACES_NOISE, carrier: null, rotation: false, needs: 'count', kind: { type: 'nominal', values: SCATTERS.map((_order, index) => `scatter${index + 1}`) }, attribute: null },
];
