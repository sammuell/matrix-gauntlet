/** Which rays a ray count shows (rays 0–7, clockwise from the top; layouts.ts). */

export const RAY_COUNT = 8;
export const RAY_DIRECTIONS = ['Clockwise', 'Counterclockwise'] as const;
type RayDirection = (typeof RAY_DIRECTIONS)[number];

/** A fill order: the start ray and the direction the rays follow from it, the same in every field and option. */
export type RayFillOrder = `rays${number}${RayDirection}`;

const STARTS: readonly number[] = Array.from({ length: RAY_COUNT }, (_unused, index) => index);
export const RAY_FILL_ORDERS: readonly RayFillOrder[] = STARTS.flatMap((start) => RAY_DIRECTIONS.map((direction): RayFillOrder => `rays${start}${direction}`));

export function isRayFillOrder(value: unknown): value is RayFillOrder {
  return (RAY_FILL_ORDERS as readonly unknown[]).includes(value);
}

/** The first `count` rays of a fill order; `start` overrides its start ray, for a rule that rotates the rays. */
export function raysShown(order: RayFillOrder, count: number, start = Number(order.charAt('rays'.length))): readonly number[] {
  const step = order.endsWith('Counterclockwise') ? -1 : 1;
  return STARTS.slice(0, count).map((index) => (start + step * index + RAY_COUNT) % RAY_COUNT);
}

/**
 * Scattered orders of the 8 rays, for random ray places (noise), as many as the scattered orders of the grid so both
 * are one kind of noise. None of them begins like a fill order.
 */
export const RAY_SCATTERS: readonly (readonly number[])[] = [
  [0, 3, 6, 1, 4, 7, 2, 5],
  [5, 1, 3, 7, 0, 2, 6, 4],
  [2, 7, 4, 0, 6, 3, 5, 1],
  [6, 4, 1, 3, 7, 5, 0, 2],
  [3, 0, 5, 2, 1, 6, 4, 7],
  [7, 2, 0, 5, 3, 1, 4, 6],
  [1, 6, 3, 5, 2, 4, 7, 0],
  [4, 2, 7, 5, 0, 6, 1, 3],
];

export function scatteredRays(scatter: number, count: number): readonly number[] {
  const order = RAY_SCATTERS[scatter];
  if (order === undefined) throw new RangeError(`No scattered order ${scatter}`);
  return order.slice(0, count);
}
