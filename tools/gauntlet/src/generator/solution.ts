/** The solution block: structured facts for the explanation after an answer, so the skill writes prose and invents no logic. */

import { createContext, type CheckContext } from '../checks/context.ts';
import { puzzleDifficulty, type PuzzleDifficulty } from '../difficulty.ts';
import { formatValue } from '../features.ts';
import type { Division, LayoutName } from '../layouts.ts';
import { isOnLine, lineValues, linesOf, samePosition, type Line, type LineScope, type Position } from '../matrix.ts';
import { optionLetter } from '../checks/types.ts';
import { playerValueOf } from '../derived.ts';
import { optionValue, type Feature, type Puzzle, type SpiralEnd } from '../model.ts';
import { definedOnly } from '../optional.ts';
import type { Rule } from '../rules/types.ts';
import type { RegionDirection, SectorDirection } from '../scene.ts';
import type { Blueprint, LayerBlueprint } from './blueprint.ts';
import { DEFAULT_DIRECTION } from './fieldGeometry.ts';
import type { Generated } from './generate.ts';
import { NO_DIVISION } from './room.ts';
import type { LayerFigure } from './scene.ts';
import type { Arrangement } from './structures.ts';

/** Changes only when the facts change, never for wording. */
export const SOLUTION_BLOCK_VERSION = 1;

export interface LayerFacts {
  readonly feature: string;
  readonly rule: string;
  readonly type: string;
  readonly direction: string;
  readonly carrier: string;
  readonly figure: LayerFigure;
  readonly layout: LayoutName | null;
  /** The changing end of a spiral layer; absent on every other layer, and in blocks stored before spirals named it. */
  readonly end?: SpiralEnd;
  /** How a sectors layer divides its figure. */
  readonly sectors: { readonly pieces: number; readonly direction: SectorDirection } | null;
  /** The values of the line with the "?", the solution in its place. */
  readonly solutionLine: readonly string[];
  /**
   * The layer's figure in all nine fields, the solution included; only on the layers of a stroke overlay, whose
   * figures no field shows alone and no word names.
   */
  readonly matrix?: readonly (readonly number[])[];
}

export interface VisibleLine {
  readonly scope: LineScope;
  /** 1 to 3. */
  readonly number: number;
}

export interface HiddenFacts {
  readonly position: Position;
  /** The hidden field's value per layer. */
  readonly content: Readonly<Record<string, string>>;
  /** Lines without the hidden field and the "?" on which each rule still holds. */
  readonly visibleLines: Readonly<Record<string, readonly VisibleLine[]>>;
}

export interface OptionFacts {
  readonly letter: string;
  readonly correct: readonly string[];
  readonly missed: readonly { readonly layer: string; readonly value: string }[];
}

export interface SolutionBlock {
  readonly version: typeof SOLUTION_BLOCK_VERSION;
  readonly arrangement: Arrangement;
  /** The direction of the regions of separate layers. */
  readonly regions: RegionDirection | null;
  /** The dividing line of side as sign. */
  readonly division: Division | null;
  readonly layers: readonly LayerFacts[];
  /** The "?", which the layer matrices mark; only beside layers that hold their figures. */
  readonly question?: Position;
  readonly noise: string | null;
  readonly hidden: HiddenFacts | null;
  readonly options: readonly OptionFacts[];
  readonly difficulty: PuzzleDifficulty;
}

/** The lines a rule runs along, also for a rule that needs the whole matrix, e.g. distributeThree by column; none for a whole-matrix scope. */
function lineScopeOf(rule: Rule | undefined): LineScope | undefined {
  const scope = rule?.id.scope;
  return scope === 'matrix' ? undefined : scope;
}

/** On a rule that needs the whole matrix a single line proves nothing, so every line without the hidden field and the "?" counts. */
function holdsOnLine(rule: Rule, layer: Feature, line: Line): boolean {
  return rule.form === 'matrix' || rule.holds(...lineValues(layer.values, line));
}

function lineOfQuestion(context: CheckContext, layer: Feature): readonly Position[] {
  const scope = lineScopeOf(context.intendedRule(layer)) ?? 'row';
  return (linesOf(scope).find((line) => isOnLine(line, context.puzzle.question)) ?? linesOf('row')[0] ?? []) as readonly Position[];
}

function sectorsOf(spec: LayerBlueprint | undefined): LayerFacts['sectors'] {
  const setup = spec?.sectorFill;
  return setup === null || setup === undefined ? null : { pieces: setup.pieces, direction: setup.direction };
}

function layerFacts(context: CheckContext, { blueprint, figures }: Generated, layer: Feature, index: number): LayerFacts {
  const spec = blueprint.layers[index];
  const figure = figures[index];
  if (figure === undefined) throw new RangeError(`Layer ${layer.name} has no figure`);
  const line = lineOfQuestion(context, layer);
  const values = line.map((position) => shown(layer, samePosition(position, context.puzzle.question) ? context.solutionValue(layer) : valueOfAt(layer, position)));
  return {
    feature: layer.name,
    rule: spec?.rule ?? '',
    type: spec?.type ?? '',
    direction: spec?.direction ?? '',
    carrier: spec?.carrier ?? '',
    figure,
    layout: spec?.layout ?? null,
    ...definedOnly({ end: spec?.end ?? undefined }),
    sectors: sectorsOf(spec),
    solutionLine: values,
    ...(blueprint.arrangement === 'strokeOverlay' ? { matrix: layer.values } : {}),
  };
}

const shown = (layer: Feature, value: number): string => formatValue(layer.kind, playerValueOf(layer, value));

function valueOfAt(layer: Feature, position: Position): number {
  return layer.values[position.row]?.[position.column] ?? Number.NaN;
}

function hiddenFacts(context: CheckContext, position: Position): HiddenFacts {
  const content: Record<string, string> = {};
  const visibleLines: Record<string, VisibleLine[]> = {};
  for (const layer of context.layers) {
    content[layer.name] = shown(layer, valueOfAt(layer, position));
    const rule = context.intendedRule(layer);
    const scope = lineScopeOf(rule);
    visibleLines[layer.name] =
      rule === undefined || scope === undefined
        ? []
        : linesOf(scope).flatMap((line, index) =>
            isOnLine(line, position) || isOnLine(line, context.puzzle.question) || !holdsOnLine(rule, layer, line) ? [] : [{ scope, number: index + 1 }],
          );
  }
  return { position, content, visibleLines };
}

function optionFacts(context: CheckContext, puzzle: Puzzle): readonly OptionFacts[] {
  return puzzle.options.map((option, index) => {
    const correct: string[] = [];
    const missed: { layer: string; value: string }[] = [];
    for (const layer of context.layers) {
      const value = optionValue(option, layer.name);
      if (value === context.solutionValue(layer)) correct.push(layer.name);
      else missed.push({ layer: layer.name, value: shown(layer, value) });
    }
    return { letter: optionLetter(index), correct, missed };
  });
}

function divisionOf(blueprint: Blueprint): Division | null {
  return blueprint.layers.some((layer) => layer.carrier === 'sides') ? (blueprint.division ?? NO_DIVISION) : null;
}

export function solutionBlock(generated: Generated): SolutionBlock {
  const { puzzle, blueprint } = generated;
  const context = createContext(puzzle, 1);
  const hidden = puzzle.hidden[0];
  return {
    version: SOLUTION_BLOCK_VERSION,
    arrangement: blueprint.arrangement,
    regions: blueprint.arrangement === 'separate' ? (blueprint.regions ?? DEFAULT_DIRECTION) : null,
    division: divisionOf(blueprint),
    ...(blueprint.arrangement === 'strokeOverlay' ? { question: puzzle.question } : {}),
    layers: context.layers.map((layer, index) => layerFacts(context, generated, layer, index)),
    noise: blueprint.noise,
    hidden: hidden === undefined ? null : hiddenFacts(context, hidden),
    options: optionFacts(context, puzzle),
    difficulty: puzzleDifficulty(puzzle),
  };
}
