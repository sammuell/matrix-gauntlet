/**
 * #15 No rule of a lower level than the intended one, on the feature or on a view derived from it,
 * is enough, together with the other layers, to pick the solution. Otherwise the puzzle is solvable
 * below its level, even though the solution is correct.
 */

import type { View } from '../derived.ts';
import { eliminate } from '../eliminate.ts';
import { ruleLevelsNamedAt, toRoman } from '../levels.ts';
import type { Feature } from '../model.ts';
import { sameFunction } from '../rules/equivalence.ts';
import type { Candidate } from '../solve.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

interface Shortcut {
  readonly view: View;
  readonly candidate: Candidate;
  readonly kept: readonly number[];
}

function keptOptions(context: CheckContext, layer: Feature, view: View, candidate: Candidate): readonly number[] {
  const others = context.layers
    .filter((other) => other !== layer)
    .map((other) => ({ view: context.baseView(other), allowed: new Set([context.solutionValue(other)]) }));
  return eliminate(context.puzzle, [{ view, allowed: candidate.solutions }, ...others]);
}

function isBetter(candidate: Candidate, known: Shortcut | undefined): boolean {
  if (known === undefined) return true;
  const current = known.candidate;
  return candidate.rule.level < current.rule.level || (candidate.rule.level === current.rule.level && candidate.descriptionLength < current.descriptionLength);
}

/** The lowest, then cheapest shortcut per view and set of remaining options. */
function shortcutsFor(context: CheckContext, layer: Feature): readonly Shortcut[] {
  const intended = context.intendedRule(layer);
  if (intended === undefined) return [];
  const found = new Map<string, Shortcut>();
  for (const view of context.viewsOfFeature(layer)) {
    for (const candidate of context.candidatesOf(view)) {
      if (candidate.rule.level >= intended.level) continue;
      if (view.extraDescriptionLength === 0 && sameFunction(layer.kind, candidate.rule, intended)) continue;
      const kept = keptOptions(context, layer, view, candidate);
      const key = `${view.name}:${kept.join()}`;
      if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
    }
  }
  return [...found.values()];
}

/** Layers whose intended rule is one of the rules named on the puzzle's level. */
function carriesLevel(context: CheckContext, layer: Feature): boolean {
  const intended = context.intendedRule(layer);
  return intended !== undefined && ruleLevelsNamedAt(context.puzzle.level).includes(intended.level);
}

function report(context: CheckContext, shortcut: Shortcut, stillNeeded: readonly Feature[]): Finding {
  const { view, candidate, kept } = shortcut;
  const rule = `${candidate.rule.key} (level ${toRoman(candidate.rule.level)})`;
  if (kept.length === 1) {
    const leads = `${rule} alone leads to option ${optionLetter(context.puzzle.answer)}`;
    if (stillNeeded.length === 0) return finding('shortcut', 'error', view.name, leads);
    const names = stillNeeded.map((layer) => layer.name).join(' and ');
    return finding('shortcut', 'warning', view.name, `${leads}; ${names} still needs level ${toRoman(context.puzzle.level)}`);
  }
  const blockers = kept.filter((index) => index !== context.puzzle.answer).map(optionLetter);
  const verb = blockers.length === 1 ? 'blocks' : 'block';
  return finding('shortcut', 'info', view.name, `${rule} leaves options ${kept.map(optionLetter).join(', ')}; ${blockers.join(', ')} ${verb} the shortcut`);
}

/**
 * A layer solvable below its level is an error only when no layer that carries the puzzle's level is
 * left: one easier layer is allowed as long as another still needs the level.
 */
function run(context: CheckContext): readonly Finding[] {
  const found = context.layers.map((layer) => ({ layer, shortcuts: shortcutsFor(context, layer) }));
  const solvedBelow = new Set(found.filter(({ shortcuts }) => shortcuts.some(({ kept }) => kept.length === 1)).map(({ layer }) => layer));
  const stillNeeded = context.layers.filter((layer) => carriesLevel(context, layer) && !solvedBelow.has(layer));
  return found.flatMap(({ shortcuts }) => shortcuts.map((shortcut) => report(context, shortcut, stillNeeded)));
}

export const shortcut: Check = {
  name: 'shortcut',
  run,
};
