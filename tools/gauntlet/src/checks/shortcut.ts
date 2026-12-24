/**
 * #15 No easier rule than the intended one, on the feature or on a view derived from it, is enough, together
 * with the other layers, to pick the solution. Easier means a lower difficulty; rules outside the toolkit
 * (NAND, implications, first, second, empty, full) never count. Otherwise the puzzle is solvable by easier
 * rules, even though the solution is correct.
 *
 * A stroke overlay asks for both layers to be taken apart, so there any rule on their sum that alone leads to the
 * solution is a shortcut, however hard.
 */

import type { View } from '../derived.ts';
import { eliminate } from '../eliminate.ts';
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
  return candidate.rule.difficulty < current.rule.difficulty || (candidate.rule.difficulty === current.rule.difficulty && candidate.descriptionLength < current.descriptionLength);
}

/** The rules of the toolkit that are easier than the intended one and fit the visible fields. */
export function easierCandidates(context: CheckContext, layer: Feature): readonly { readonly view: View; readonly candidate: Candidate }[] {
  const intended = context.intendedRule(layer);
  if (intended === undefined) return [];
  return context.viewsOfFeature(layer).flatMap((view) =>
    context.candidatesOf(view)
      .filter((candidate) => candidate.rule.toolkit && candidate.rule.difficulty < intended.difficulty)
      .filter((candidate) => !(view.extraDescriptionLength === 0 && sameFunction(layer.kind, candidate.rule, intended)))
      .map((candidate) => ({ view, candidate })),
  );
}

/** The easiest, then shortest shortcut per view and set of remaining options. */
function shortcutsFor(context: CheckContext, layer: Feature): readonly Shortcut[] {
  const found = new Map<string, Shortcut>();
  for (const { view, candidate } of easierCandidates(context, layer)) {
    const kept = keptOptions(context, layer, view, candidate);
    const key = `${view.name}:${kept.join()}`;
    if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
  }
  return [...found.values()];
}

/** The layers whose intended rule is as hard as the hardest one of the puzzle. */
function hardestLayers(context: CheckContext): readonly Feature[] {
  const difficulties = context.layers.map((layer) => ({ layer, difficulty: context.intendedRule(layer)?.difficulty }));
  const hardest = Math.max(...difficulties.map(({ difficulty }) => difficulty ?? -Infinity));
  return difficulties.filter(({ difficulty }) => difficulty === hardest).map(({ layer }) => layer);
}

/** The toolkit rules on the sum of a stroke overlay that fit the visible fields, one per view and set of options. */
function unionShortcuts(context: CheckContext): readonly Shortcut[] {
  const found = new Map<string, Shortcut>();
  for (const view of context.unionViews()) {
    for (const candidate of context.candidatesOf(view).filter(({ rule }) => rule.toolkit)) {
      const kept = eliminate(context.puzzle, [{ view, allowed: candidate.solutions }]);
      const key = `${view.name}:${kept.join()}`;
      if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
    }
  }
  return [...found.values()];
}

function report(context: CheckContext, shortcut: Shortcut, stillNeeded: readonly Feature[]): Finding {
  const { view, candidate, kept } = shortcut;
  const rule = `${candidate.rule.key} (difficulty ${candidate.rule.difficulty})`;
  if (kept.length === 1) {
    const leads = `${rule} alone leads to option ${optionLetter(context.puzzle.answer)}`;
    if (stillNeeded.length === 0) return finding('shortcut', 'error', view.name, leads);
    const names = stillNeeded.map((layer) => layer.name).join(' and ');
    return finding('shortcut', 'warning', view.name, `${leads}; ${names} still needs the hardest rule`);
  }
  const blockers = kept.filter((index) => index !== context.puzzle.answer).map(optionLetter);
  const verb = blockers.length === 1 ? 'blocks' : 'block';
  return finding('shortcut', 'info', view.name, `${rule} leaves options ${kept.map(optionLetter).join(', ')}; ${blockers.join(', ')} ${verb} the shortcut`);
}

/**
 * An easier shortcut is an error only when every hardest layer has one that alone leads to the solution:
 * one easy layer is allowed as long as a hardest layer still needs its own rule.
 */
function run(context: CheckContext): readonly Finding[] {
  if (context.unionViews().length > 0) return unionShortcuts(context).map((shortcut) => report(context, shortcut, []));
  const found = context.layers.map((layer) => ({ layer, shortcuts: shortcutsFor(context, layer) }));
  const solvedBelow = new Set(found.filter(({ shortcuts }) => shortcuts.some(({ kept }) => kept.length === 1)).map(({ layer }) => layer));
  const stillNeeded = hardestLayers(context).filter((layer) => !solvedBelow.has(layer));
  return found.flatMap(({ shortcuts }) => shortcuts.map((shortcut) => report(context, shortcut, stillNeeded)));
}

export const shortcut: Check = {
  name: 'shortcut',
  dependsOn: 'options',
  run,
};
