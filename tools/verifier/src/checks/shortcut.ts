/**
 * #15 No rule of a lower level than the intended one, on the feature or on a view derived from it,
 * picks the answer on its own together with the other layers. Otherwise the puzzle is solvable below
 * its level, even though the answer is right.
 */

import type { View } from '../derived.ts';
import { eliminate } from '../eliminate.ts';
import { toRoman } from '../levels.ts';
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
    .map((other) => ({ view: context.baseView(other), allowed: new Set([context.answerValue(other)]) }));
  return eliminate(context.puzzle, [{ view, allowed: candidate.answers }, ...others]);
}

function isBetter(candidate: Candidate, known: Shortcut | undefined): boolean {
  if (known === undefined) return true;
  const current = known.candidate;
  return candidate.rule.level < current.rule.level || (candidate.rule.level === current.rule.level && candidate.cost < current.cost);
}

/** The lowest, then cheapest shortcut per view and set of remaining options. */
function shortcutsFor(context: CheckContext, layer: Feature): readonly Shortcut[] {
  const intended = context.intendedRule(layer);
  if (intended === undefined) return [];
  const found = new Map<string, Shortcut>();
  for (const view of context.viewsOfFeature(layer)) {
    for (const candidate of context.candidatesOf(view)) {
      if (candidate.rule.level >= intended.level) continue;
      if (view.extraCost === 0 && sameFunction(layer.kind, candidate.rule, intended)) continue;
      const kept = keptOptions(context, layer, view, candidate);
      const key = `${view.name}:${kept.join()}`;
      if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
    }
  }
  return [...found.values()];
}

function report(context: CheckContext, shortcut: Shortcut): Finding {
  const { view, candidate, kept } = shortcut;
  const rule = `${candidate.rule.key} (level ${toRoman(candidate.rule.level)})`;
  if (kept.length === 1) return finding('shortcut', 'error', view.name, `${rule} alone leads to option ${optionLetter(context.puzzle.answer)}`);
  const blockers = kept.filter((index) => index !== context.puzzle.answer).map(optionLetter);
  const verb = blockers.length === 1 ? 'blocks' : 'block';
  return finding('shortcut', 'info', view.name, `${rule} leaves options ${kept.map(optionLetter).join(', ')}; ${blockers.join(', ')} ${verb} the shortcut`);
}

export const shortcut: Check = {
  name: 'shortcut',
  run: (context) => context.layers.flatMap((layer) => shortcutsFor(context, layer).map((found) => report(context, found))),
};
