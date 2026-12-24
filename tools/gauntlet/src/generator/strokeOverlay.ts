/**
 * A stroke overlay: two layers on one stroke layout, each three figures under a Latin or constant rule. A field shows
 * their sum (docs/rules.md, "Structures").
 */

import { popcount } from '../bits.ts';
import type { CheckContext } from '../checks/context.ts';
import { STROKE_LAYOUT_NAMES, isStrokeLayout, type StrokeLayoutName } from '../layouts.ts';
import { matrixFrom, valueAt, type Matrix } from '../matrix.ts';
import type { Feature } from '../model.ts';
import { findRule } from '../rules/index.ts';
import { parseRuleId } from '../rules/id.ts';
import { drawFigures, figureCatalog, figureIndexOf } from '../strokeFigures.ts';
import type { Candidate } from './candidates.ts';
import { carrierNamed } from './carriers.ts';
import type { Random } from './random.ts';

const LATIN = ['latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix'];
const CONSTANT = ['constant/row', 'constant/column'];
/** The three combinations, each with every way to direct its two layers. */
const COMBINATIONS: readonly (readonly (readonly [string, string])[])[] = [
  [[LATIN[0]!, LATIN[1]!], [LATIN[1]!, LATIN[0]!]],
  LATIN.flatMap((latin) => CONSTANT.map((constant) => [latin, constant] as const)),
  [[CONSTANT[0]!, CONSTANT[1]!], [CONSTANT[1]!, CONSTANT[0]!]],
];
const PLACES_CARRIER = 'places';

function candidateOf(layout: StrokeLayoutName, id: string): Candidate {
  const carrier = carrierNamed(PLACES_CARRIER)!;
  const rule = findRule(carrier.kindOf({ lineStyles: [], layout, withEmpty: false }), id, carrier.attribute)!;
  return { carrier, layout, withEmpty: false, rule };
}

/** Layout, combination and directions, each uniform; none of an avoided rule type. */
export function drawOverlayLayers(random: Random, avoided: ReadonlySet<string> | undefined): readonly Candidate[] | undefined {
  const layout = random.pick(STROKE_LAYOUT_NAMES);
  const open = COMBINATIONS.map((directions) => directions.map((rules) => rules.map((id) => candidateOf(layout, id))).filter((pair) => pair.every(({ rule }) => !avoided?.has(rule.type))))
    .filter((directions) => directions.length > 0);
  return open.length === 0 ? undefined : random.pick(random.pick(open));
}

/** The values of both layers: three figures each, laid out by the layer's rule. */
export function drawOverlayValues(random: Random, layers: readonly { readonly rule: string; readonly layout: string | null }[]): readonly Matrix<number>[] {
  return layers.map(({ rule, layout }) => {
    if (!isStrokeLayout(layout as StrokeLayoutName)) throw new RangeError(`No stroke layout: ${layout}`);
    const figures = drawFigures(random, layout as StrokeLayoutName);
    const indexOf = figureIndexOf(parseRuleId(rule));
    return matrixFrom((position) => figures[indexOf(position)]!);
  });
}

/** The values a layer's wrong options may take: its other two figures and catalog figures one stroke away. */
function wrongFigures(layer: Feature, solution: number): readonly number[] {
  if (layer.kind.type !== 'placeset' || !isStrokeLayout(layer.kind.layout)) return [];
  const near = figureCatalog(layer.kind.layout as StrokeLayoutName).flat().filter((figure) => popcount(figure ^ solution) === 1);
  return [...new Set([...layer.values.flat(), ...near])].filter((figure) => figure !== solution);
}

/** How often the wrong figures are drawn again until the eight sums differ. */
const SUM_TRIES = 50;

function distinctSums([first, second]: readonly (readonly number[])[]): boolean {
  const sums = first!.flatMap((a) => second!.map((b) => a | b));
  return new Set(sums).size === sums.length;
}

function sample(random: Random, items: readonly number[], count: number): readonly number[] {
  const rest = [...items];
  return Array.from({ length: Math.min(count, rest.length) }, () => rest.splice(random.int(rest.length), 1)[0]!);
}

/**
 * The values of each layer in the options, its correct one first: `counts` wrong figures each, such that no two
 * options add up to the same picture; undefined when no such figures turn up.
 */
export function overlayValueSets(random: Random, context: CheckContext, counts: readonly number[]): readonly (readonly number[])[] | undefined {
  const pools = context.layers.map((layer) => {
    const solution = valueAt(layer.values, context.puzzle.question);
    return { solution, wrong: wrongFigures(layer, solution) };
  });
  for (let attempt = 0; attempt < SUM_TRIES; attempt++) {
    const sets = pools.map(({ solution, wrong }, index) => [solution, ...sample(random, wrong, counts[index]!)]);
    if (distinctSums(sets)) return sets;
  }
  return undefined;
}
