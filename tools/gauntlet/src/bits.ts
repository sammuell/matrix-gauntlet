/** Sets of places as bit masks: bit i is set when place i is occupied. */

export function fromPlaces(places: readonly number[]): number {
  return places.reduce((mask, place) => mask | (1 << place), 0);
}

export function toPlaces(mask: number): readonly number[] {
  const places: number[] = [];
  for (let place = 0; mask >> place !== 0; place++) {
    if (hasPlace(mask, place)) places.push(place);
  }
  return places;
}

export function hasPlace(mask: number, place: number): boolean {
  return ((mask >> place) & 1) === 1;
}

export function popcount(mask: number): number {
  return toPlaces(mask).length;
}

export function fullMask(size: number): number {
  return (1 << size) - 1;
}

export function complement(mask: number, size: number): number {
  return ~mask & fullMask(size);
}

/** Moves place i to place permutation[i]. */
export function permute(mask: number, permutation: readonly number[]): number {
  return fromPlaces(toPlaces(mask).map((place) => imageOf(permutation, place)));
}

function imageOf(permutation: readonly number[], place: number): number {
  const image = permutation[place];
  if (image === undefined) throw new RangeError(`Place ${place} outside the permutation`);
  return image;
}
