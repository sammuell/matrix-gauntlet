/** The fixed lists the generator draws from: styles, widths, fills, shapes, layouts, anchors and noise. */

import type { FeatureKind } from '../features.ts';
import { LAYOUT_NAMES } from '../layouts.ts';

export const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;
export const FILLS = ['black', 'white', 'gray'] as const;
/** Number of corners: 0 circle, 1 teardrop, 2 lens, 3 triangle … 8 octagon. */
export const SHAPE_TYPES = ['circle', 'teardrop', 'lens', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon'] as const;
export const LAYOUTS = LAYOUT_NAMES;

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
  { name: 'size', carrier: 'size', rotation: false, needs: null, kind: { type: 'ordinal', min: 1, max: 6 }, attribute: null },
  { name: 'type', carrier: 'type', rotation: false, needs: null, kind: { type: 'nominal', values: SHAPE_TYPES.slice(0, 4) }, attribute: null },
  { name: 'sectorPosition', carrier: null, rotation: false, needs: 'sectors', kind: { type: 'cyclic', size: 8 }, attribute: null },
];
