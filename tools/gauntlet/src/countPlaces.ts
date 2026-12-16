/** Where the elements of a count sit on the 3×3 grid (places 0–8 in reading order, 4 the middle). */

/**
 * Dice patterns: 1–6 as on a die, 7 an H, 8 all but the middle, 9 all. A familiar pattern is read at a glance, so the
 * count is seen rather than counted one by one.
 */
const DICE: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
  7: [0, 2, 3, 4, 5, 6, 8],
  8: [0, 1, 2, 3, 5, 6, 7, 8],
  9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
};

/**
 * A fill order: from a start corner along its row or column, then the next one. The places fill in a fixed sequence,
 * so the count reads as how far the fill has come. Starting at a bottom corner runs against the reading direction.
 */
export const FILL_ORDERS = [
  'topLeftByRow',
  'topLeftByColumn',
  'topRightByRow',
  'topRightByColumn',
  'bottomLeftByRow',
  'bottomLeftByColumn',
  'bottomRightByRow',
  'bottomRightByColumn',
] as const;
export type FillOrder = (typeof FILL_ORDERS)[number];

export const DICE_PLACEMENT = 'dice';
/** How a count layer places its elements, the same in every field and option. */
export type CountPlacement = typeof DICE_PLACEMENT | FillOrder;
export const COUNT_PLACEMENTS: readonly CountPlacement[] = [DICE_PLACEMENT, ...FILL_ORDERS];

/** Places across a grid: 3 for the 3×3 grid of a count, 2 for the 2×2 grid of an inner count. */
const GRID_SIDE = 3;

export function isCountPlacement(value: unknown): value is CountPlacement {
  return (COUNT_PLACEMENTS as readonly unknown[]).includes(value);
}

/** A fill from a bottom corner runs against the reading direction, so the count is read backward. */
export function startsAtBottom(placement: CountPlacement): boolean {
  return placement.startsWith('bottom');
}

function fillSequence(order: FillOrder, side: number): readonly number[] {
  const line = Array.from({ length: side }, (_unused, index) => index);
  const rows = order.startsWith('top') ? line : [...line].reverse();
  const columns = order.includes('Left') ? line : [...line].reverse();
  const byRow = order.endsWith('ByRow');
  return (byRow ? rows : columns).flatMap((outer) => (byRow ? columns : rows).map((inner) => (byRow ? outer * side + inner : inner * side + outer)));
}

/** The places `count` elements take under `placement` on a grid `side` places across; dice only on the 3×3 grid. */
export function placesOf(placement: CountPlacement, count: number, side = GRID_SIDE): readonly number[] {
  if (placement !== DICE_PLACEMENT) return fillSequence(placement, side).slice(0, count);
  if (side !== GRID_SIDE) throw new RangeError('Dice patterns need the 3×3 grid');
  const places = DICE[count];
  if (places === undefined) throw new RangeError(`No dice pattern for a count of ${count}`);
  return places;
}

/**
 * Scattered orders of the 9 places, for random count places (noise): each field takes the first places of one of them.
 * Fixed orders rather than fresh shuffles, so a noise value names its places and the noise check can test the values.
 * None of them begins like a dice pattern or a fill order.
 */
export const SCATTERS: readonly (readonly number[])[] = [
  [4, 0, 7, 2, 5, 6, 1, 8, 3],
  [1, 6, 5, 0, 8, 3, 4, 2, 7],
  [3, 2, 8, 7, 0, 4, 6, 5, 1],
  [5, 7, 0, 1, 6, 2, 8, 3, 4],
  [6, 1, 3, 8, 2, 5, 0, 4, 7],
  [8, 3, 1, 4, 7, 0, 2, 6, 5],
  [2, 4, 6, 0, 3, 8, 7, 1, 5],
  [7, 5, 2, 6, 1, 4, 3, 0, 8],
];

/** The same for the 2×2 grid of an inner count, one order per scattered order of the 3×3 grid. */
const SMALL_SCATTERS: readonly (readonly number[])[] = [
  [3, 0, 2, 1],
  [1, 2, 0, 3],
  [2, 1, 3, 0],
  [0, 3, 1, 2],
  [3, 1, 0, 2],
  [1, 3, 2, 0],
  [2, 0, 1, 3],
  [0, 2, 3, 1],
];

export function scatteredPlaces(scatter: number, count: number, side = GRID_SIDE): readonly number[] {
  const order = (side === GRID_SIDE ? SCATTERS : SMALL_SCATTERS)[scatter];
  if (order === undefined) throw new RangeError(`No scattered order ${scatter}`);
  return order.slice(0, count);
}
