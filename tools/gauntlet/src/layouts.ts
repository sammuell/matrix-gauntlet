/** Place layouts of the skill's place model, with the symmetries derived from their geometry. */

export const LAYOUT_NAMES = ['corners4', 'edges4', 'grid2x2', 'grid3x3', 'ring8', 'halves6', 'halves8', 'leftRight8', 'diagonal8', 'antiDiagonal8'] as const;
export type LayoutName = (typeof LAYOUT_NAMES)[number];

/** The layouts places and symbols are drawn on; the other four only carry side as sign. */
export const PLACE_LAYOUT_NAMES: readonly LayoutName[] = ['corners4', 'edges4', 'grid2x2', 'grid3x3', 'ring8', 'halves6'];

/** The direction of the dividing line of side as sign. */
export const DIVISIONS = ['horizontal', 'vertical', 'diagonal', 'antiDiagonal'] as const;
export type Division = (typeof DIVISIONS)[number];

/** Four places on the plus side (top, left or upper), then four on the minus side, in rows parallel to the line. */
export const SIDE_LAYOUTS: Readonly<Record<Division, LayoutName>> = {
  horizontal: 'halves8',
  vertical: 'leftRight8',
  diagonal: 'diagonal8',
  antiDiagonal: 'antiDiagonal8',
};

/**
 * How the points of a layout spread over a box: `cells` puts every place in the middle of a cell of an even grid, so
 * ±1 are the outermost cell centers; `box` reads ±1 as the edges of the box.
 */
export type Spread = 'cells' | 'box';

export const SYMMETRY_NAMES = [
  'rotate90',
  'rotate180',
  'rotate270',
  'mirrorLeftRight',
  'mirrorTopBottom',
  'mirrorDiagonal',
  'mirrorAntiDiagonal',
] as const;
export type SymmetryName = (typeof SYMMETRY_NAMES)[number];

type Point = readonly [number, number];

export interface Symmetry {
  readonly name: SymmetryName;
  /** permutation[i] is the place that place i moves to. */
  readonly permutation: readonly number[];
}

export interface Layout {
  readonly name: LayoutName;
  readonly size: number;
  /** Where each place sits: x to the right, y downward, from −1 to 1 around the middle of the field. */
  readonly points: readonly Point[];
  /** Named groups of places, for derived counts such as "circles above the line". */
  readonly regions: Readonly<Record<string, readonly number[]>>;
  readonly symmetries: readonly Symmetry[];
  readonly spread: Spread;
  /** The dividing line of side as sign, from one edge of the box to the other (±1 the edges); null without one. */
  readonly divider: readonly [Point, Point] | null;
}

interface LayoutSpec {
  readonly points: readonly Point[];
  readonly regions: Readonly<Record<string, readonly number[]>>;
  readonly spread?: Spread;
  readonly divider?: readonly [Point, Point];
}

const THIRD = 1 / 3;
/**
 * Diagonal places lie one step apart along the line and one step off it, in box units: 0.37 makes the room to the
 * neighboring place, to the edge and to the line equal in a square, so the places are as large as they get there.
 */
const DIAGONAL_STEP = 0.37;
const D = DIAGONAL_STEP;

/** Screen coordinates: x to the right, y downward, centered on the field. */
const SPECS: Readonly<Record<LayoutName, LayoutSpec>> = {
  corners4: { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]], regions: {} },
  edges4: { points: [[0, -1], [1, 0], [0, 1], [-1, 0]], regions: {} },
  grid2x2: {
    points: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    regions: { top: [0, 1], bottom: [2, 3], left: [0, 2], right: [1, 3] },
  },
  grid3x3: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
    regions: {},
  },
  ring8: {
    points: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]],
    regions: {},
  },
  halves6: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]],
    regions: { top: [0, 1, 2], bottom: [3, 4, 5] },
  },
  halves8: {
    points: [[-1, -1], [-THIRD, -1], [THIRD, -1], [1, -1], [-1, 1], [-THIRD, 1], [THIRD, 1], [1, 1]],
    regions: { top: [0, 1, 2, 3], bottom: [4, 5, 6, 7] },
    divider: [[-1, 0], [1, 0]],
  },
  leftRight8: {
    points: [[-1, -1], [-1, -THIRD], [-1, THIRD], [-1, 1], [1, -1], [1, -THIRD], [1, THIRD], [1, 1]],
    regions: { left: [0, 1, 2, 3], right: [4, 5, 6, 7] },
    divider: [[0, -1], [0, 1]],
  },
  // The line runs from the top left corner of the box to the bottom right one, so in a band it is flatter than 45°.
  diagonal8: {
    points: [[-D, -2 * D], [0, -D], [D, 0], [2 * D, D], [D, 2 * D], [0, D], [-D, 0], [-2 * D, -D]],
    regions: { upper: [0, 1, 2, 3], lower: [4, 5, 6, 7] },
    spread: 'box',
    divider: [[-1, -1], [1, 1]],
  },
  // diagonal8 mirrored left to right.
  antiDiagonal8: {
    points: [[D, -2 * D], [0, -D], [-D, 0], [-2 * D, D], [-D, 2 * D], [0, D], [D, 0], [2 * D, -D]],
    regions: { upper: [0, 1, 2, 3], lower: [4, 5, 6, 7] },
    spread: 'box',
    divider: [[-1, 1], [1, -1]],
  },
};

const TRANSFORMS: Readonly<Record<SymmetryName, (point: Point) => Point>> = {
  rotate90: ([x, y]) => [-y, x],
  rotate180: ([x, y]) => [-x, -y],
  rotate270: ([x, y]) => [y, -x],
  mirrorLeftRight: ([x, y]) => [-x, y],
  mirrorTopBottom: ([x, y]) => [x, -y],
  mirrorDiagonal: ([x, y]) => [y, x],
  mirrorAntiDiagonal: ([x, y]) => [-y, -x],
};

function samePoint(a: Point, b: Point): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/** The permutation a transform induces, or null when it maps a place outside the layout. */
function permutationOf(points: readonly Point[], transform: (point: Point) => Point): readonly number[] | null {
  const images = points.map((point) => points.findIndex((other) => samePoint(other, transform(point))));
  return images.every((image) => image >= 0) ? images : null;
}

function symmetriesOf(points: readonly Point[]): readonly Symmetry[] {
  return SYMMETRY_NAMES.flatMap((name) => {
    const permutation = permutationOf(points, TRANSFORMS[name]);
    return permutation === null ? [] : [{ name, permutation }];
  });
}

function buildLayout(name: LayoutName): Layout {
  const spec = SPECS[name];
  return {
    name,
    size: spec.points.length,
    points: spec.points,
    regions: spec.regions,
    symmetries: symmetriesOf(spec.points),
    spread: spec.spread ?? 'cells',
    divider: spec.divider ?? null,
  };
}

const LAYOUTS: ReadonlyMap<LayoutName, Layout> = new Map(LAYOUT_NAMES.map((name) => [name, buildLayout(name)]));

export function isLayoutName(value: unknown): value is LayoutName {
  return typeof value === 'string' && (LAYOUT_NAMES as readonly string[]).includes(value);
}

export function layoutOf(name: LayoutName): Layout {
  return LAYOUTS.get(name) ?? buildLayout(name);
}

export function symmetryOf(layout: LayoutName, name: SymmetryName): Symmetry {
  const symmetry = layoutOf(layout).symmetries.find((candidate) => candidate.name === name);
  if (symmetry === undefined) throw new RangeError(`Layout ${layout} has no symmetry ${name}`);
  return symmetry;
}
