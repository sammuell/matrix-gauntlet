/** The solution block: structured facts for the explanation after an answer, so the skill writes prose and invents no logic. */

import { createContext, type CheckContext } from '../checks/context.ts';
import { explanations, mistakeBudget } from '../checks/distractors.ts';
import { puzzleDifficulty, type PuzzleDifficulty } from '../difficulty.ts';
import { formatValue } from '../features.ts';
import { isOnLine, lineValues, linesOf, samePosition, scopeWord, type Line, type LineScope, type Position } from '../matrix.ts';
import { optionLetter } from '../checks/types.ts';
import { optionValue, type Feature, type Puzzle } from '../model.ts';
import { parseRuleId } from '../rules/id.ts';
import type { Rule } from '../rules/types.ts';
import type { Blueprint } from './blueprint.ts';

export interface LayerFacts {
  readonly feature: string;
  readonly rule: string;
  readonly type: string;
  readonly direction: string;
  readonly carrier: string;
  readonly description: string;
  /** The values of the line with the "?", the solution in its place. */
  readonly solutionLine: readonly string[];
}

export interface HiddenFacts {
  readonly position: Position;
  /** The hidden field's value per layer. */
  readonly content: Readonly<Record<string, string>>;
  /** Lines without the hidden field and the "?" on which each rule still holds. */
  readonly visibleLines: Readonly<Record<string, readonly string[]>>;
}

export interface OptionFacts {
  readonly letter: string;
  readonly correct: readonly string[];
  readonly missed: readonly { readonly layer: string; readonly value: string; readonly error: string }[];
}

export interface SolutionBlock {
  readonly layers: readonly LayerFacts[];
  readonly noise: string | null;
  readonly hidden: HiddenFacts | null;
  readonly options: readonly OptionFacts[];
  readonly difficulty: PuzzleDifficulty;
}

/** "progression(start=free,step=2)/row" as "progression, start free, step 2, by row". */
function describe(rule: string): string {
  const id = parseRuleId(rule);
  const params = Object.entries(id.params).map(([key, value]) => `${key} ${String(value)}`);
  return [id.family, ...params, id.scope === 'matrix' ? 'whole matrix' : `by ${id.scope}`].join(', ');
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

function layerFacts(context: CheckContext, blueprint: Blueprint, layer: Feature, index: number): LayerFacts {
  const spec = blueprint.layers[index];
  const line = lineOfQuestion(context, layer);
  const values = line.map((position) => formatValue(layer.kind, samePosition(position, context.puzzle.question) ? context.solutionValue(layer) : valueOfAt(layer, position)));
  return {
    feature: layer.name,
    rule: spec?.rule ?? '',
    type: spec?.type ?? '',
    direction: spec?.direction ?? '',
    carrier: spec?.carrier ?? '',
    description: describe(spec?.rule ?? ''),
    solutionLine: values,
  };
}

function valueOfAt(layer: Feature, position: Position): number {
  return layer.values[position.row]?.[position.column] ?? Number.NaN;
}

function hiddenFacts(context: CheckContext, position: Position): HiddenFacts {
  const content: Record<string, string> = {};
  const visibleLines: Record<string, string[]> = {};
  for (const layer of context.layers) {
    content[layer.name] = formatValue(layer.kind, valueOfAt(layer, position));
    const rule = context.intendedRule(layer);
    const scope = lineScopeOf(rule);
    visibleLines[layer.name] =
      rule === undefined || scope === undefined
        ? []
        : linesOf(scope).flatMap((line, index) =>
            isOnLine(line, position) || isOnLine(line, context.puzzle.question) || !holdsOnLine(rule, layer, line) ? [] : [`${scopeWord(scope)} ${index + 1}`],
          );
  }
  return { position, content, visibleLines };
}

function missedBy(context: CheckContext, layer: Feature, value: number): string {
  const intended = context.intendedRule(layer);
  const rule = intended === undefined ? undefined : explanations(context, layer, mistakeBudget(context, intended)).get(value);
  if (rule !== undefined) return `follows ${rule.key}`;
  return layer.values.flat().includes(value) ? 'another value from the matrix' : 'one step off';
}

function optionFacts(context: CheckContext, puzzle: Puzzle): readonly OptionFacts[] {
  return puzzle.options.map((option, index) => {
    const correct: string[] = [];
    const missed: { layer: string; value: string; error: string }[] = [];
    for (const layer of context.layers) {
      const value = optionValue(option, layer.name);
      if (value === context.solutionValue(layer)) correct.push(layer.name);
      else missed.push({ layer: layer.name, value: formatValue(layer.kind, value), error: missedBy(context, layer, value) });
    }
    return { letter: optionLetter(index), correct, missed };
  });
}

export function solutionBlock(puzzle: Puzzle, blueprint: Blueprint): SolutionBlock {
  const context = createContext(puzzle, 1);
  const hidden = puzzle.hidden[0];
  return {
    layers: context.layers.map((layer, index) => layerFacts(context, blueprint, layer, index)),
    noise: blueprint.noise,
    hidden: hidden === undefined ? null : hiddenFacts(context, hidden),
    options: optionFacts(context, puzzle),
    difficulty: puzzleDifficulty(puzzle),
  };
}
