/**
 * A two-ended spiral: two spiral layers, the inner end first and the outer end right after it, drawn into one figure.
 * The glossary counts them as one layer with two features.
 */

import type { FeatureKind } from '../features.ts';
import { tooFewStrokes } from '../legibility.ts';
import type { Level } from '../level.ts';
import { ALL_POSITIONS, valueAt, type Matrix } from '../matrix.ts';
import type { SpiralEnd } from '../model.ts';
import type { Rule } from '../rules/types.ts';
import { stepSize, type Candidate } from './candidates.ts';
import { HARDER_TWO_END_FROM_LEVEL, TWO_END_FROM_LEVEL } from './levels.ts';
import type { Random } from './random.ts';
import { MAX_LAYERS, type Arrangement } from './structures.ts';
import { drawLayerValues } from './values.ts';

/** The parts of a layer that say whether it shares its figure with the layer before it. */
export interface EndLayer {
  readonly carrier: string;
  readonly end?: SpiralEnd | null;
}

/** How often both ends are drawn again until every field has enough strokes between its ends. */
const MAX_END_DRAWS = 100;
/** How often a pair of rules is drawn until it is a variant of the level. */
const MAX_PAIR_DRAWS = 100;
/** Rules of one end only: a two-ended spiral never runs along a diagonal. */
const TWO_END_SCOPES: readonly string[] = ['row', 'column', 'matrix'];
const SHARING_ARRANGEMENTS: readonly Arrangement[] = ['single', 'bundle', 'strokeOverlay'];

export function isSecondEnd(layers: readonly EndLayer[], index: number): boolean {
  return layers[index]?.end === 'outer' && layers[index - 1]?.end === 'inner';
}

/** The figure each layer writes into: all share one in a bundle, else each has its own but for the second end. */
export function figureSlots(arrangement: Arrangement, layers: readonly EndLayer[]): readonly number[] {
  if (SHARING_ARRANGEMENTS.includes(arrangement)) return layers.map(() => 0);
  let slot = -1;
  return layers.map((_layer, index) => (isSecondEnd(layers, index) ? slot : ++slot));
}

export function figureCount(arrangement: Arrangement, layers: readonly EndLayer[]): number {
  return Math.max(...figureSlots(arrangement, layers)) + 1;
}

const endsTooClose = (inner: Matrix<number>, outer: Matrix<number>): boolean =>
  ALL_POSITIONS.some((position) => tooFewStrokes(valueAt(inner, position), valueAt(outer, position)));

export interface EndRule {
  readonly kind: FeatureKind;
  readonly rule: Rule;
}

/** The values of both ends, drawn again together until every field has enough strokes; undefined when the rules never fit. */
export function drawEndValues(random: Random, inner: EndRule, outer: EndRule): readonly [Matrix<number>, Matrix<number>] | undefined {
  for (let draw = 0; draw < MAX_END_DRAWS; draw++) {
    const innerValues = drawLayerValues(random, inner.kind, inner.rule);
    const outerValues = drawLayerValues(random, outer.kind, outer.rule);
    if (innerValues === undefined || outerValues === undefined) return undefined;
    if (!endsTooClose(innerValues, outerValues)) return [innerValues, outerValues];
  }
  return undefined;
}

export type EndKind = SpiralEnd | 'both';

export interface EndRequest {
  readonly level: Level;
  /** The layers as drawn, one of them a spiral; the first is the novelty's where the level draws a new rule. */
  readonly drawn: readonly Candidate[];
  /** The spiral rules the other layers leave open to an end. */
  readonly pool: readonly Candidate[];
  /** Those of the novelty's group when the spiral layer is the novelty, else null. */
  readonly noveltyPool: readonly Candidate[] | null;
}

export interface EndDraw {
  readonly candidates: readonly Candidate[];
  /** The changing end of each candidate; undefined for a layer that is no spiral. */
  readonly ends: readonly (SpiralEnd | undefined)[];
}

export function endKindsAt(level: Level): readonly EndKind[] {
  return level >= TWO_END_FROM_LEVEL ? ['inner', 'outer', 'both'] : ['inner', 'outer'];
}

/** Both directions count as the same direction as any other end. */
function isHarderPair(first: Candidate, second: Candidate): boolean {
  const scopes = [first, second].map((candidate) => candidate.rule.id.scope);
  return [first, second].some((candidate) => stepSize(candidate.rule) > 1) || (scopes.includes('row') && scopes.includes('column'));
}

/** Both rules of a two-ended spiral, the novelty's on one of them; undefined when no pair is a variant of the level. */
function drawPair(random: Random, { level, pool, noveltyPool }: EndRequest): readonly [Candidate, Candidate] | undefined {
  const usable = (candidates: readonly Candidate[]): readonly Candidate[] => candidates.filter((candidate) => TWO_END_SCOPES.includes(candidate.rule.id.scope));
  const every = usable(pool);
  const novel = noveltyPool === null ? null : usable(noveltyPool);
  if (every.length === 0 || novel?.length === 0) return undefined;
  for (let draw = 0; draw < MAX_PAIR_DRAWS; draw++) {
    const novelEnd = novel === null ? null : random.int(2);
    const pick = (end: number): Candidate => random.pick(novel !== null && end === novelEnd ? novel : every);
    const pair = [pick(0), pick(1)] as const;
    if (level >= HARDER_TWO_END_FROM_LEVEL || !isHarderPair(...pair)) return pair;
  }
  return undefined;
}

/** One layer goes where the second end would be a fourth: neither the spiral, the novelty nor the outer figure of a nesting. */
function makeRoom(random: Random, { drawn }: EndRequest, spiral: number): readonly Candidate[] {
  if (drawn.length < MAX_LAYERS) return drawn;
  const spare = drawn.flatMap((_candidate, index) => (index !== spiral && index !== 0 ? [index] : []));
  const dropped = random.pick(spare);
  return drawn.filter((_candidate, index) => index !== dropped);
}

/** The spiral layer drawn again as the end or ends of `kind`; undefined when no rule fits. */
export function drawEnds(random: Random, request: EndRequest, kind: EndKind): EndDraw | undefined {
  const spiralOf = (candidates: readonly Candidate[]): number => candidates.findIndex((candidate) => candidate.carrier.name === request.pool[0]?.carrier.name);
  let rules: readonly Candidate[];
  if (kind === 'both') rules = drawPair(random, request) ?? [];
  else {
    const pool = request.noveltyPool ?? request.pool;
    rules = pool.length === 0 ? [] : [random.pick(pool)];
  }
  if (rules.length === 0) return undefined;
  const kept = kind === 'both' ? makeRoom(random, request, spiralOf(request.drawn)) : request.drawn;
  const spiral = spiralOf(kept);
  const candidates = kept.flatMap((candidate, index) => (index === spiral ? rules : [candidate]));
  const ends = kind === 'both' ? (['inner', 'outer'] as const) : [kind];
  return { candidates, ends: kept.flatMap((_candidate, index): readonly (SpiralEnd | undefined)[] => (index === spiral ? ends : [undefined])) };
}
