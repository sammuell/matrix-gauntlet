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

export function dicePlaces(count: number): readonly number[] {
  const places = DICE[count];
  if (places === undefined) throw new RangeError(`No dice pattern for a count of ${count}`);
  return places;
}
