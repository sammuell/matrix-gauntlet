/** The features that can carry a rule, with the families and step sizes each allows (docs/rules.md). */

import type { FeatureKind } from '../features.ts';
import { LAYOUT_NAMES, layoutOf, STROKE_LAYOUT_NAMES, type LayoutName } from '../layouts.ts';

import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import { BASE_SHAPES, FILLS, LAYOUTS, SIZE_GRADES, STROKE_WIDTHS } from './pools.ts';

export interface Carrier {
  readonly name: string;
  /** The kind of feature, given the style list of the level and the layout of the places. */
  kindOf(context: { readonly lineStyles: readonly string[]; readonly layout: LayoutName | null; readonly withEmpty: boolean }): FeatureKind;
  /** Whether one of the three values may be an empty field (Latin and Distribute Three only, from level V). */
  readonly canBeEmpty: boolean;
  /** The attribute the verifier knows this carrier by. */
  readonly attribute: string | null;
  readonly families: readonly string[];
  /** The largest step a progression on this carrier may take. */
  readonly maxStep: number;
  /** A feature of the shape itself, as opposed to the places, symbols or sides of a layer. */
  readonly shapeFeature: boolean;
  /** Counted features stay solid, so they cannot share a figure with a line style rule. */
  readonly counted: boolean;
  /** A counted feature that stays countable when a rule varies the line style: spiral strokes, not corners. */
  readonly countsThroughLineStyles: boolean;
  /** Needs this many line styles to carry a rule, so from level III. */
  readonly minLineStyles: number;
  /** The property of the figure this carrier draws; two carriers that draw the same one cannot share a figure. */
  readonly writes: string;
}

const UNORDERED = ['constant', 'latin', 'distributeThree', 'allDifferent'];
const PROGRESSION = ['progression', 'variableStep', 'stepByLine', 'sequence'];
const ARITHMETIC = ['linear', 'absoluteDifference', 'constantSum'];
const PLACE_FAMILIES = ['constant', 'setOperation', 'inversion', 'symmetryStep'];

const NO_STYLE_LIMIT = 0;
/** Type, number of corners and spiral all choose the shape that is drawn. */
export const SHAPE = 'shape';
/** The carrier of a rotation rule. */
export const ROTATION = 'rotation';
/** Count and start piece both draw the sector fill: one figure carries a rule on only one of them. */
export const SECTOR_FILL = 'sectorFill';
/** Count spreads the figure across a band; position puts it on one place of a ring. */
export const PLACEMENT = 'placement';
/** The carrier that rotates counted rays by their start ray; it shares a figure with a count of rays alone. */
export const RAY_START = 'rayStart';
const MIN_STYLES_FOR_RULE = 3;
/** Count sits on the 3×3 grid of its box: places twice as large as a band across, so the elements stay readable. */
export const COUNT_LAYOUT: LayoutName = 'grid3x3';
/** An inner figure has room for a 2×2 grid only: its 3×3 places would fall below 7 px (src/legibility.ts). */
export const INNER_COUNT_LAYOUT: LayoutName = 'grid2x2';
/** A count may run on the rays around the center instead of on a grid, from 0, since the center dot stays. */
export const RAY_LAYOUT: LayoutName = 'rays';
const COUNT_LAYOUTS: readonly LayoutName[] = [COUNT_LAYOUT, INNER_COUNT_LAYOUT];
/** Side as sign holds up to 4 elements on a side: its layouts have 4 places on each (SIDE_LAYOUTS). */
const SIDE_CAPACITY = 4;

type Optional = 'minLineStyles' | 'counted' | 'countsThroughLineStyles' | 'shapeFeature' | 'canBeEmpty' | 'writes';

function carrier(fields: Omit<Carrier, Optional> & Partial<Pick<Carrier, Optional>>): Carrier {
  return { minLineStyles: NO_STYLE_LIMIT, counted: false, countsThroughLineStyles: false, shapeFeature: true, canBeEmpty: false, writes: fields.name, ...fields };
}

const ordinal = (min: number, max: number) => (): FeatureKind => ({ type: 'ordinal', min, max });
const nominal = (values: readonly string[]) => ({ withEmpty }: { readonly withEmpty: boolean }): FeatureKind => ({
  type: 'nominal',
  values: withEmpty ? [...values.slice(0, 2), EMPTY_VALUE] : values,
});

/** The spiral has at most 12 strokes, the pentagon's cap; the scene winds it on a shape whose cap holds them (docs/drawing.md, "Spiral"). */
export const CARRIERS: readonly Carrier[] = [
  carrier({ name: 'type', writes: SHAPE, kindOf: nominal(BASE_SHAPES), attribute: null, families: UNORDERED, maxStep: 0, canBeEmpty: true }),
  carrier({ name: 'fill', kindOf: nominal(FILLS), attribute: null, families: UNORDERED, maxStep: 0, canBeEmpty: true }),
  carrier({
    name: 'lineStyle',
    kindOf: ({ lineStyles }) => ({ type: 'nominal', values: lineStyles }),
    attribute: null,
    families: UNORDERED,
    maxStep: 0,
    minLineStyles: MIN_STYLES_FOR_RULE,
  }),
  carrier({ name: 'strokeWidth', kindOf: ordinal(1, STROKE_WIDTHS.length), attribute: null, families: ['constant', 'latin', 'distributeThree', 'progression'], maxStep: 1 }),
  carrier({ name: 'size', kindOf: ordinal(1, SIZE_GRADES), attribute: null, families: [...UNORDERED, ...PROGRESSION], maxStep: 1 }),
  carrier({ name: 'count', writes: PLACEMENT, kindOf: ({ layout }) => ({ type: 'ordinal', min: layout === RAY_LAYOUT ? 0 : 1, max: layoutOf(layout ?? COUNT_LAYOUT).size }), attribute: null, families: [...UNORDERED, ...PROGRESSION, ...ARITHMETIC], maxStep: 3 }),
  carrier({ name: 'sectors', writes: SECTOR_FILL, kindOf: ordinal(0, 8), attribute: null, families: [...UNORDERED, ...PROGRESSION, ...ARITHMETIC], maxStep: 3 }),
  // The first filled piece on a cycle of k pieces; a turning fill is a rotation. Both kinds narrow to the layer's k (draft.ts, kindOfLayer).
  carrier({ name: 'sectorStart', writes: SECTOR_FILL, kindOf: () => ({ type: 'cyclic', size: 8 }), attribute: 'sectorStart', families: [...UNORDERED, 'progression'], maxStep: 3 }),
  carrier({ name: RAY_START, kindOf: () => ({ type: 'cyclic', size: 8 }), attribute: RAY_START, families: [...UNORDERED, 'progression'], maxStep: 3 }),
  carrier({ name: 'corners', writes: SHAPE, kindOf: ordinal(0, 8), attribute: 'corners', families: ['constant', ...PROGRESSION], maxStep: 3, counted: true }),
  carrier({ name: ROTATION, kindOf: () => ({ type: 'cyclic', size: 8 }), attribute: 'rotation', families: ['constant', 'progression'], maxStep: 3 }),
  carrier({ name: 'position', writes: PLACEMENT, kindOf: () => ({ type: 'cyclic', size: 8 }), attribute: null, families: [...UNORDERED, ...PROGRESSION], maxStep: 3 }),
  carrier({ name: 'spiral', writes: SHAPE, kindOf: ordinal(1, 12), attribute: 'spiral', families: ['progression'], maxStep: 2, counted: true, countsThroughLineStyles: true }),
  carrier({
    name: 'places',
    kindOf: ({ layout }) => ({ type: 'placeset', layout: layout ?? LAYOUT_NAMES[0] }),
    attribute: null,
    families: PLACE_FAMILIES,
    maxStep: 0,
    shapeFeature: false,
  }),
  carrier({
    name: 'symbols',
    kindOf: ({ layout }) => ({ type: 'symbols', layout: layout ?? LAYOUT_NAMES[0] }),
    attribute: null,
    families: ['symbolSum', 'symbolDifference'],
    maxStep: 0,
    shapeFeature: false,
  }),
  carrier({ name: 'sides', kindOf: () => ({ type: 'sides', capacity: SIDE_CAPACITY }), attribute: null, families: ['sideSum', 'sideDifference'], maxStep: 0, shapeFeature: false }),
];

/** Carriers that use a layout of places. */
const LAYOUT_CARRIERS: readonly string[] = ['places', 'symbols'];

/**
 * The layouts a carrier may use, one candidate each: places and symbols on every layout of points, places on every
 * stroke layout too, count on its two grids.
 */
export function layoutsOf(carrier: Carrier): readonly (LayoutName | null)[] {
  if (carrier.name === 'places') return [...LAYOUTS, ...STROKE_LAYOUT_NAMES];
  if (LAYOUT_CARRIERS.includes(carrier.name)) return LAYOUTS;
  if (carrier.name === RAY_START) return [RAY_LAYOUT];
  return carrier.name === 'count' ? COUNT_LAYOUTS : [null];
}

/**
 * The layouts a pin may name. A count is drawn on rays only as one more thing to count beside the shapes (blueprint.ts),
 * so rays are not among the layouts it is drawn with.
 */
export function pinnableLayoutsOf(carrier: Carrier): readonly (LayoutName | null)[] {
  return carrier.name === 'count' ? [...layoutsOf(carrier), RAY_LAYOUT] : layoutsOf(carrier);
}

/** A layer that counts rays, unlike a stroke figure, whose rays a set operation chooses. */
export function isRayLayer({ carrier, layout }: { readonly carrier: string; readonly layout: LayoutName | null }): boolean {
  return carrier !== 'places' && layout === RAY_LAYOUT;
}

export function carrierNamed(name: string): Carrier | undefined {
  return CARRIERS.find((candidate) => candidate.name === name);
}

