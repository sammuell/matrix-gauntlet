/** From blueprint to puzzle: field values, options and the model the checks read. */

import { domainOf, type FeatureKind } from '../features.ts';
import { isStrokeFeature, isStrokeOverlay } from '../strokeFigures.ts';
import { drawOverlayValues, overlayValueSets } from './strokeOverlay.ts';
import { strokeValues } from './strokeOptions.ts';
import type { CheckContext } from '../checks/context.ts';
import { twoEndsOf } from '../derived.ts';
import { easierCandidates } from '../checks/shortcut.ts';
import { alternativesFor } from '../checks/uniqueSolution.ts';
import { plausibleWrongValues } from '../checks/distractors.ts';
import { linePatterns, matrixPatterns, singlesOutSolution } from '../checks/noise.ts';
import { markEmptyUse, type Feature, type History, type Option, type Puzzle } from '../model.ts';
import { matrixFrom, valueAt, type Matrix } from '../matrix.ts';
import { parseRuleId } from '../rules/id.ts';
import type { Rule } from '../rules/types.ts';
import { findRule } from '../rules/index.ts';
import { dividesFigure, type Blueprint, type LayerBlueprint } from './blueprint.ts';
import { carrierNamed, ROTATION, SHAPE, type Carrier } from './carriers.ts';
import { figureMates, spiralStylesOfRule } from './room.ts';
import { drawEndValues, isSecondEnd, type EndRule } from './spiralEnds.ts';
import type { Scene } from '../scene.ts';
import { maxSectorPieces, tooFewStrokes } from '../legibility.ts';
import { LINE_STYLE_NOISE, NOISE_KINDS, SECTOR_POSITION_NOISE, type NoiseKind } from './pools.ts';
import type { Random } from './random.ts';
import { drawLayerValues, drawValue } from './values.ts';

export const NOISE_FEATURE = 'noise';
const NOISE_TRIES = 100;
export const MAX_WRONG_VALUES = 3;
const MAX_VARIANTS_BEFORE_NULL = 4;

/** The name of a layer's feature: its carrier, numbered when two layers share one. */
export function featureNames(layers: readonly LayerBlueprint[]): readonly string[] {
  return layers.map((layer, index) => {
    const before = layers.slice(0, index).filter((other) => other.carrier === layer.carrier).length;
    return before === 0 ? layer.carrier : `${layer.carrier}${before + 1}`;
  });
}

/** The values a layer may take: those of its carrier, a spiral's no more strokes than its radius leaves a hole for. */
export function kindOfLayer(lineStyles: readonly string[], layer: LayerBlueprint): FeatureKind {
  const kind = carrierOf(layer).kindOf({ lineStyles, layout: layer.layout, withEmpty: layer.withEmpty });
  // Rotating rays show neither none nor all.
  if (layer.rotatingRays && kind.type === 'ordinal') return { ...kind, min: 1, max: kind.max - 1 };
  // A spiral shows at most the strokes its radius leaves a hole for; a sectors layer fills at most its k pieces, and
  // its start piece cycles through them.
  const pieces = layer.sectorFill?.pieces ?? null;
  if (kind.type === 'cyclic' && pieces !== null) return { ...kind, size: pieces };
  const most = layer.maxStrokes ?? pieces;
  return most === null || kind.type !== 'ordinal' ? kind : { ...kind, max: Math.min(kind.max, most) };
}

export function carrierOf(layer: LayerBlueprint): Carrier {
  const carrier = carrierNamed(layer.carrier);
  if (carrier === undefined) throw new RangeError(`Unknown carrier ${layer.carrier}`);
  return carrier;
}

/** The puzzle with the shapes the scene turns written on its rotation feature, which the difficulty reads. */
export function withTurnedShapes(puzzle: Puzzle, scene: Scene): Puzzle {
  const elements = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()];
  const shapes = [...new Set(elements.filter((element) => element.rotation !== 0).map((element) => element.type))].sort();
  const features = puzzle.features.map((feature) => (feature.attribute === ROTATION && shapes.length > 0 ? { ...feature, shapes } : feature));
  return { ...puzzle, features };
}

/** Layers and noise with their values in the matrix; undefined when a layer finds no values. */
export function drawFeatures(random: Random, blueprint: Blueprint): readonly Feature[] | undefined {
  const names = featureNames(blueprint.layers);
  const ruled = blueprint.layers.map((_layer, index) => ruleOfLayer(blueprint, index));
  const drawn = drawValues(random, blueprint, ruled);
  if (drawn === undefined) return undefined;
  const layers = blueprint.layers.map((layer, index): Feature => {
    const { kind } = ruled[index]!;
    const values = drawn[index]!;
    const variants = domainOf(kind).length < MAX_VARIANTS_BEFORE_NULL ? domainOf(kind).length : null;
    const placement = layer.placement === null ? {} : { placement: layer.placement };
    const sectorFill = layer.sectorFill === null ? {} : { sectorFill: layer.sectorFill };
    const end = layer.end === 'outer' ? { end: layer.end } : {};
    return { name: names[index] ?? layer.carrier, kind: markEmptyUse(kind, values), role: 'layer', rule: parseRuleId(layer.rule), attribute: carrierOf(layer).attribute, variants, values, ...placement, ...sectorFill, ...end };
  });
  const noise = drawNoiseFeature(random, blueprint);
  return noise === undefined ? layers : [...layers, noise];
}

/** The values of every layer, in order; the two ends of a spiral are drawn together. */
function drawValues(random: Random, blueprint: Blueprint, ruled: readonly (EndRule | undefined)[]): readonly Matrix<number>[] | undefined {
  if (blueprint.arrangement === 'strokeOverlay') return drawOverlayValues(random, blueprint.layers);
  const drawn: Matrix<number>[] = [];
  for (let index = 0; index < ruled.length; index++) {
    const first = ruled[index];
    const second = isSecondEnd(blueprint.layers, index + 1) ? ruled[index + 1] : undefined;
    if (first === undefined) return undefined;
    if (second === undefined) {
      const values = drawLayerValues(random, first.kind, first.rule);
      if (values === undefined) return undefined;
      drawn.push(values);
    } else {
      const both = drawEndValues(random, first, second);
      if (both === undefined) return undefined;
      drawn.push(...both);
      index++;
    }
  }
  return drawn;
}

/** The values a layer may take and its rule on them; undefined when the carrier has no such rule. */
function ruleOfLayer(blueprint: Blueprint, index: number): EndRule | undefined {
  const layer = blueprint.layers[index]!;
  const drawnKind = kindOfLayer(blueprint.lineStyles, layer);
  const fitting = layer.carrier === 'lineStyle' ? onSpiral(blueprint, drawnKind) : drawnKind;
  const kind = carrierOf(layer).writes === SHAPE && figureMates(blueprint, index).some(dividesFigure) ? divisible(fitting) : fitting;
  const rule = findRule(kind, layer.rule, carrierOf(layer).attribute);
  return rule === undefined ? undefined : { kind, rule };
}

/** A line style rule on a spiral draws only the styles that keep its strokes countable. */
function onSpiral(blueprint: Blueprint, kind: FeatureKind): FeatureKind {
  const styles = spiralStylesOfRule(blueprint.lineStyles, blueprint);
  return styles === null || kind.type !== 'nominal' ? kind : { ...kind, values: styles };
}

/** A divided figure never takes a shape that cannot be divided (legibility.ts, maxSectorPieces). */
function divisible(kind: FeatureKind): FeatureKind {
  return kind.type === 'nominal' ? { ...kind, values: kind.values.filter((value) => maxSectorPieces(value) > 0) } : kind;
}

/**
 * Line style noise draws from the styles every element has room for; sector position noise from the pieces of the sectors
 * layer; every other noise from its own list.
 */
function noiseKindOf(blueprint: Blueprint, kind: NoiseKind): FeatureKind {
  if (kind.name === LINE_STYLE_NOISE) return { type: 'nominal', values: blueprint.fittingLineStyles };
  const pieces = blueprint.layers.find((layer) => layer.sectorFill !== null)?.sectorFill?.pieces;
  if (kind.name === SECTOR_POSITION_NOISE && pieces !== undefined) return { type: 'cyclic', size: pieces };
  return kind.carrier === 'type' && blueprint.layers.some(dividesFigure) ? divisible(kind.kind) : kind.kind;
}

function drawNoiseFeature(random: Random, blueprint: Blueprint): Feature | undefined {
  const kind = NOISE_KINDS.find((candidate) => candidate.name === blueprint.noise);
  if (kind === undefined) return undefined;
  for (let attempt = 0; attempt < NOISE_TRIES; attempt++) {
    const values: Matrix<number> = matrixFrom(() => drawValue(random, noiseKindOf(blueprint, kind)));
    const feature: Feature = { name: NOISE_FEATURE, kind: noiseKindOf(blueprint, kind), role: 'noise', rule: null, attribute: kind.attribute, variants: null, values };
    if (linePatterns(feature).length === 0 && matrixPatterns(feature).length === 0) return feature;
  }
  return undefined;
}

function noiseValues(random: Random, feature: Feature, count: number, answer: number): readonly number[] | undefined {
  for (let attempt = 0; attempt < NOISE_TRIES; attempt++) {
    const values = Array.from({ length: count }, () => random.pick(domainOf(feature.kind)));
    if (singlesOutSolution(feature.kind, values, answer) === null) return values;
  }
  return undefined;
}

function shuffledIndices(random: Random, count: number): readonly number[] {
  const rest = [...Array(count).keys()];
  const out: number[] = [];
  while (rest.length > 0) out.push(...rest.splice(random.int(rest.length), 1));
  return out;
}

/** How many values beyond the typical wrong ones are tried as blockers of an easier rule; the judging is the slow part. */
const EXTRA_BLOCKERS_TRIED = 40;

/** What the checks hold against a wrong value of one layer, and what it can do for the shortcut check. */
export interface Judgement {
  /** An alternative rule of the unique-solution budget would lead to this value's option. */
  readonly forbidden: boolean;
  /** Which easier rules this value's option keeps open, so that they cannot lead to the solution alone. */
  readonly blocks: readonly number[];
}

function judge(context: CheckContext, layer: Feature, intended: Rule): Judging {
  const alternatives = alternativesFor(context, layer, intended.key, intended.descriptionLength + context.margin);
  const easier = easierCandidates(context, layer);
  return {
    easier: easier.length,
    of(value) {
      const option: Option = new Map([[layer.name, value]]);
      return {
        forbidden: alternatives.some((alternative) => alternative.view.valueOfOption(option) === alternative.value),
        blocks: easier.flatMap(({ view, candidate }, index) => (candidate.solutions.has(view.valueOfOption(option)) ? [index] : [])),
      };
    },
  };
}

export interface Judging {
  readonly easier: number;
  readonly of: (value: number) => Judgement;
}

interface Wanted {
  readonly count: number;
  readonly allowed: (value: number) => boolean;
}

/**
 * The values a layer's wrong options may take beside the layers already picked: the ends of a two-ended spiral
 * keep their strokes between them. The inner end is picked first, so the outer one keeps clear of every value of it.
 */
function allowedBeside(context: CheckContext, layer: Feature, picked: ReadonlyMap<string, readonly number[]>): (value: number) => boolean {
  const ends = twoEndsOf(context.puzzle.features);
  if (ends === undefined) return () => true;
  const truthOf = (feature: Feature): number => valueAt(feature.values, context.puzzle.question);
  if (layer.name === ends.inner.name) return (value) => !tooFewStrokes(value, truthOf(ends.outer));
  if (layer.name !== ends.outer.name) return () => true;
  const earliestEnd = Math.min(...(picked.get(ends.inner.name) ?? [truthOf(ends.inner)]));
  return (value) => !tooFewStrokes(earliestEnd, value);
}

/** Wrong values that avoid the alternatives and cover as many easier rules as possible; undefined when too few exist. */
function pickWrong(random: Random, context: CheckContext, layer: Feature, intended: Rule, { count, allowed }: Wanted): readonly number[] | undefined {
  const judging = judge(context, layer, intended);
  const typical = plausibleWrongValues(context, layer, intended).filter(allowed);
  const domain = domainOf(layer.kind).filter(allowed);
  const truth = valueAt(layer.values, context.puzzle.question);
  const others = judging.easier > 0 ? domain.filter((value) => value !== truth && !typical.includes(value)) : [];
  const extra = Array.from({ length: Math.min(EXTRA_BLOCKERS_TRIED, others.length) }, () => others.splice(random.int(others.length), 1)[0] ?? truth);
  const pool = [...typical, ...extra].map((value) => ({ value, ...judging.of(value) })).filter((entry) => !entry.forbidden);
  const typicalValues = new Set(typical);
  const uncovered = new Set(Array.from({ length: judging.easier }, (_unused, index) => index));
  const picked: number[] = [];
  while (picked.length < count) {
    const left = pool.filter((entry) => !picked.includes(entry.value) && (typicalValues.has(entry.value) || entry.blocks.some((index) => uncovered.has(index))));
    if (left.length === 0) return undefined;
    const gain = (entry: (typeof left)[number]): number => entry.blocks.filter((index) => uncovered.has(index)).length;
    const best = Math.max(...left.map(gain));
    const chosen = random.pick(left.filter((entry) => gain(entry) === best));
    picked.push(chosen.value);
    chosen.blocks.forEach((index) => uncovered.delete(index));
  }
  return picked;
}

/** On equal difficulty either layer may get the 4 values, with the same chance. */
const EQUAL_DIFFICULTY_TIE_CHANCE = 0.5;

/** The layer with the higher difficulty gets the 4 values, unless it has fewer than 4 to give (docs/options.md). */
function wideLayerOf(random: Random, context: CheckContext, pools: readonly (readonly number[])[]): number | undefined {
  const [first = 0, second = 0] = context.layers.map((layer) => context.intendedRule(layer)?.difficulty ?? 0);
  const preferred = first === second ? (random.chance(EQUAL_DIFFICULTY_TIE_CHANCE) ? 0 : 1) : first > second ? 0 : 1;
  const fits = (index: number): boolean => (pools[index]?.length ?? 0) >= MAX_WRONG_VALUES;
  if (fits(preferred)) return preferred;
  const layer = context.layers[preferred];
  const variants = layer === undefined ? 0 : (layer.variants ?? domainOf(layer.kind).length);
  const other = 1 - preferred;
  return first !== second && variants >= MAX_VARIANTS_BEFORE_NULL ? undefined : fits(other) ? other : undefined;
}

/** How many wrong values each layer gets: 3 for one layer; 3 and 1 for two; 1 each for three. */
function wrongCounts(random: Random, context: CheckContext, pools: readonly (readonly number[])[]): readonly number[] | undefined {
  const { layers } = context;
  if (layers.length === 1) return [MAX_WRONG_VALUES];
  if (layers.length === 2) {
    const wide = wideLayerOf(random, context, pools);
    return wide === undefined ? undefined : [wide === 0 ? MAX_WRONG_VALUES : 1, wide === 1 ? MAX_WRONG_VALUES : 1];
  }
  return layers.map(() => 1);
}

/** The values of each layer in the options, its correct one first; undefined when a layer has too few wrong ones. */
function layerValueSets(random: Random, context: CheckContext): readonly (readonly number[])[] | undefined {
  const [figure] = context.layers;
  if (isStrokeOverlay(context.puzzle.features)) {
    const counts = wrongCounts(random, context, context.layers.map(() => Array.from({ length: MAX_WRONG_VALUES }, () => 0)));
    return counts === undefined ? undefined : overlayValueSets(random, context, counts);
  }
  if (figure !== undefined && isStrokeFeature(figure.kind)) {
    const intended = context.intendedRule(figure);
    const values = intended === undefined ? undefined : strokeValues(random, context, { layer: figure, judging: judge(context, figure, intended), intended });
    return values === undefined ? undefined : [values];
  }
  const pools = context.layers.map((layer) => {
    const intended = context.intendedRule(layer);
    return intended === undefined ? [] : plausibleWrongValues(context, layer, intended).filter(allowedBeside(context, layer, new Map()));
  });
  const counts = wrongCounts(random, context, pools);
  if (counts === undefined) return undefined;
  const sets: (readonly number[])[] = [];
  const picked = new Map<string, readonly number[]>();
  for (const [index, layer] of context.layers.entries()) {
    const intended = context.intendedRule(layer);
    const wanted = { count: counts[index] ?? 1, allowed: allowedBeside(context, layer, picked) };
    const wrong = intended === undefined ? undefined : pickWrong(random, context, layer, intended, wanted);
    if (wrong === undefined) return undefined;
    const set = [valueAt(layer.values, context.puzzle.question), ...wrong];
    picked.set(layer.name, set);
    sets.push(set);
  }
  return sets;
}

/** Options as the full combinations of each layer's correct and wrong values; the solution sits at a random place. */
export function drawOptions(random: Random, context: CheckContext): { readonly options: readonly Option[]; readonly answer: number } | undefined {
  const { puzzle } = context;
  const sets = layerValueSets(random, context);
  if (sets === undefined) return undefined;
  const combinations = sets.reduce<readonly (readonly number[])[]>((all, set) => all.flatMap((prefix) => set.map((value) => [...prefix, value])), [[]]);
  const shuffled = shuffledIndices(random, combinations.length);
  const answer = shuffled.findIndex((index) => (combinations[index] ?? []).every((value, layer) => value === sets[layer]?.[0]));
  const noise = puzzle.features.find((feature) => feature.role === 'noise');
  const noiseOfOptions = noise === undefined ? undefined : noiseValues(random, noise, shuffled.length, answer);
  if (noise !== undefined && noiseOfOptions === undefined) return undefined;
  const options = shuffled.map((index, position): Option => {
    const entries = context.layers.map((layer, layerIndex): [string, number] => [layer.name, combinations[index]?.[layerIndex] ?? 0]);
    return new Map(noise === undefined ? entries : [...entries, [noise.name, noiseOfOptions?.[position] ?? 0]]);
  });
  return { options, answer };
}

/** A puzzle with only the solution as option: enough for the solver to read the layers and the "?". */
export function withSolutionOnly(blueprint: Blueprint, features: readonly Feature[], previous: History | null): Puzzle {
  const solution: Option = new Map(features.map((feature): [string, number] => [feature.name, feature.role === 'noise' ? 0 : valueAt(feature.values, blueprint.question)]));
  return {
    level: blueprint.level,
    features,
    hidden: blueprint.hidden === null ? [] : [blueprint.hidden],
    question: blueprint.question,
    options: [solution],
    answer: 0,
    history: previous,
    lineStyle: blueprint.lineStyle,
  };
}

