/** Place layouts of the skill's place model, with the symmetries derived from their geometry. */

export const LAYOUT_NAMES = ['corners4', 'edges4', 'grid2x2', 'grid3x3', 'ring8', 'halves6'] as const;
export type LayoutName = (typeof LAYOUT_NAMES)[number];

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
  /** Places are visible in every field (a grid anchor), so complements can be seen. */
  readonly placesVisible: boolean;
  /** Named groups of places, for derived counts such as "circles above the line". */
  readonly regions: Readonly<Record<string, readonly number[]>>;
  readonly symmetries: readonly Symmetry[];
}

interface LayoutSpec {
  readonly points: readonly Point[];
  readonly placesVisible: boolean;
  readonly regions: Readonly<Record<string, readonly number[]>>;
}

/** Screen coordinates: x to the right, y downward, centered on the field. */
const SPECS: Readonly<Record<LayoutName, LayoutSpec>> = {
  corners4: { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]], placesVisible: false, regions: {} },
  edges4: { points: [[0, -1], [1, 0], [0, 1], [-1, 0]], placesVisible: false, regions: {} },
  grid2x2: {
    points: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    placesVisible: true,
    regions: { top: [0, 1], bottom: [2, 3], left: [0, 2], right: [1, 3] },
  },
  grid3x3: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
    placesVisible: true,
    regions: {},
  },
  ring8: {
    points: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]],
    placesVisible: false,
    regions: {},
  },
  halves6: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]],
    placesVisible: false,
    regions: { top: [0, 1, 2], bottom: [3, 4, 5] },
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
    placesVisible: spec.placesVisible,
    points: spec.points,
    regions: spec.regions,
    symmetries: symmetriesOf(spec.points),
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
