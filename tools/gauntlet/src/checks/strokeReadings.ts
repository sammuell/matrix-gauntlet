/**
 * #16 A field of a stroke overlay shows only the sum of its layers, so a player may take it apart in any of the three
 * combinations. Every such reading of the eight given fields must give the same sum in the "?" (research §4).
 */

import { isStrokeLayout, type StrokeLayoutName } from '../layouts.ts';
import { ALL_POSITIONS, samePosition, valueAt, type Position } from '../matrix.ts';
import { parseRuleId } from '../rules/id.ts';
import { figureCatalog, figureIndexOf, isStrokeOverlay } from '../strokeFigures.ts';
import type { WorkMeter } from '../workMeter.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check } from './types.ts';

/** Which of a layer's three figures a field shows. */
type Arrangement = (position: Position) => number;

const [byRow, byColumn, rising, falling] = ['constant/row', 'constant/column', 'latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix']
  .map((id) => figureIndexOf(parseRuleId(id))) as [Arrangement, Arrangement, Arrangement, Arrangement];

/** Every way two layers may be laid out: the three combinations, with every diagonal and direction of each. */
const LAYER_PAIRS: readonly (readonly [Arrangement, Arrangement])[] = [
  [rising, falling],
  [byRow, byColumn],
  ...[rising, falling].flatMap((latin) => [byRow, byColumn].map((constant) => [latin, constant] as const)),
];

interface Given {
  readonly position: Position;
  readonly union: number;
}

export interface Reading {
  readonly layout: StrokeLayoutName;
  readonly given: readonly Given[];
  readonly question: Position;
}

const FIGURES = [0, 1, 2] as const;

const within = (figure: number, strokes: number): boolean => (figure & ~strokes) === 0;

/** Whether three different figures can be picked, one from each list. */
function canDiffer([first, second, third]: readonly (readonly number[])[]): boolean {
  return (first ?? []).some((a) => (second ?? []).some((b) => b !== a && (third ?? []).some((c) => c !== a && c !== b)));
}

/** One way to lay two layers over the given fields, with the figures a layer may take. */
interface Search {
  readonly reading: Reading;
  readonly pair: readonly [Arrangement, Arrangement];
  readonly figures: readonly number[];
}

/** The figures each class of the second layer may take beside the first layer's figures; null when one has none. */
function secondFigures({ reading, pair: [first, second], figures }: Search, chosen: readonly number[]): readonly (readonly number[])[] | null {
  const lower = [0, 0, 0];
  const upper = [-1, -1, -1];
  for (const { position, union } of reading.given) {
    const own = second(position);
    lower[own]! |= union & ~chosen[first(position)]!;
    upper[own]! &= union;
  }
  const found = FIGURES.map((index) => figures.filter((figure) => within(lower[index]!, figure) && within(figure, upper[index]!)));
  return found.every((list) => list.length > 0) ? found : null;
}

/** The sums in the "?" this pair of arrangements allows, added to `sums` until it holds two. */
function addSums(search: Search, sums: Set<number>, meter: WorkMeter): void {
  const { reading, pair: [first, second], figures } = search;
  // A figure of the first layer lies within every field that shows it.
  const [one = [], two = [], three = []] = FIGURES.map((index) => {
    const shared = reading.given.filter(({ position }) => first(position) === index).reduce((strokes, { union }) => strokes & union, -1);
    return figures.filter((figure) => within(figure, shared));
  });
  for (const a of one) {
    for (const b of two) {
      if (b === a) continue;
      meter.charge('matrix', three.length);
      for (const c of three) {
        if (c === a || c === b) continue;
        const chosen = [a, b, c];
        const others = secondFigures(search, chosen);
        if (others === null) continue;
        const asked = second(reading.question);
        for (const figure of others[asked]!) {
          const sum = chosen[first(reading.question)]! | figure;
          if (sums.has(sum) || !canDiffer(others.map((list, index) => (index === asked ? [figure] : list)))) continue;
          sums.add(sum);
          if (sums.size > 1) return;
        }
      }
    }
  }
}

/** The sums the readings give for the "?": one when the matrix can be read only one way, else the first two found. */
export function readingSums(reading: Reading, meter: WorkMeter): readonly number[] {
  const sums = new Set<number>();
  const figures = figureCatalog(reading.layout).flat();
  for (const pair of LAYER_PAIRS) {
    addSums({ reading, pair, figures }, sums, meter);
    if (sums.size > 1) break;
  }
  return [...sums];
}

/** The eight fields of a stroke overlay as a player sees them; null for any other puzzle. */
export function readingOf({ puzzle, layers }: CheckContext): Reading | null {
  const [layer] = layers;
  if (!isStrokeOverlay(puzzle.features) || layer?.kind.type !== 'placeset' || !isStrokeLayout(layer.kind.layout)) return null;
  const given = ALL_POSITIONS.filter((position) => !samePosition(position, puzzle.question)).map((position) => ({
    position,
    union: layers.reduce((strokes, feature) => strokes | valueAt(feature.values, position), 0),
  }));
  return { layout: layer.kind.layout, given, question: puzzle.question };
}

export const strokeReadings: Check = {
  name: 'strokeReadings',
  dependsOn: 'matrix',
  run: (context) => {
    const reading = readingOf(context);
    if (reading === null || readingSums(reading, context.meter).length === 1) return [];
    return [finding('strokeReadings', 'error', null, 'the fields can be taken apart in ways that give different answers')];
  },
};
