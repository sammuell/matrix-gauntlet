// Which carriers never share a figure, since one would hide or confuse what the other shows.
import { ROTATION, SECTOR_FILL, SHAPE, type Carrier } from './carriers.ts';

/**
 * Rotation shows only on a shape that keeps its type, and never turns a sectors figure: the start piece carries every
 * change of the fill's position.
 */
export function clashesWithRotation(a: Carrier, b: Carrier): boolean {
  const clashes = (carrier: Carrier): boolean => carrier.writes === SHAPE || carrier.writes === SECTOR_FILL;
  return (a.name === ROTATION && clashes(b)) || (b.name === ROTATION && clashes(a));
}

/** The fillings a carrier keeps from showing: a spiral is a line only, a divided shape has black pieces on the page color. */
const HIDDEN_FILLINGS: Readonly<Record<string, readonly string[]>> = {
  spiral: ['fill', 'sectors', 'sectorStart'],
  sectors: ['fill'],
  sectorStart: ['fill'],
};

/** Whether one of two carriers on one figure would keep the other's filling from showing. */
export function hidesFilling(a: Carrier, b: Carrier): boolean {
  const hides = (over: Carrier, filling: Carrier): boolean => HIDDEN_FILLINGS[over.name]?.includes(filling.name) ?? false;
  return hides(a, b) || hides(b, a);
}
