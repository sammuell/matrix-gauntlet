/**
 * Symbol values per place, as in "arithmetic with symbol values": 0 is empty, 1 and 2 are two clearly
 * different symbols. A field is stored as a number in base 3, place i being digit i.
 */

export const SYMBOL_BASE = 3;

export function fromDigits(digits: readonly number[]): number {
  return digits.reduceRight((value, digit) => value * SYMBOL_BASE + digit, 0);
}

export function toDigits(value: number, places: number): readonly number[] {
  return Array.from({ length: places }, (_unused, place) => Math.floor(value / SYMBOL_BASE ** place) % SYMBOL_BASE);
}

export function symbolDomainSize(places: number): number {
  return SYMBOL_BASE ** places;
}

/** Applies a function place by place to two fields. */
export function combineDigits(first: number, second: number, places: number, combine: (a: number, b: number) => number): number {
  const a = toDigits(first, places);
  const b = toDigits(second, places);
  return fromDigits(a.map((digit, place) => combine(digit, b[place] ?? 0)));
}

/** Moves the digit of place i to place permutation[i]. */
export function permuteDigits(value: number, permutation: readonly number[]): number {
  const digits = toDigits(value, permutation.length);
  const moved = new Array<number>(permutation.length).fill(0);
  digits.forEach((digit, place) => {
    const target = permutation[place];
    if (target !== undefined) moved[target] = digit;
  });
  return fromDigits(moved);
}

/** The places that hold one digit, as a bit mask. */
export function placesWith(value: number, places: number, accept: (digit: number) => boolean): number {
  return toDigits(value, places).reduce((mask, digit, place) => (accept(digit) ? mask | (1 << place) : mask), 0);
}
