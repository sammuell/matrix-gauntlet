/**
 * The state file holds only the previous puzzle: enough for the history rules of the next one, for `--after wrong`
 * and for `try`. A missing or unreadable file means no history, never a failure.
 */

import type { FeatureKind } from '../features.ts';
import { isLevel, type Level } from '../levels.ts';
import type { Matrix, Position } from '../matrix.ts';
import type { Feature, History, Option, Puzzle, Role } from '../model.ts';
import { formatRuleId, parseRuleId } from '../rules/id.ts';
import type { Novelty } from './blueprint.ts';

interface StoredFeature {
  readonly name: string;
  readonly kind: FeatureKind;
  readonly role: Role;
  readonly rule: string | null;
  readonly attribute: string | null;
  readonly variants: number | null;
  readonly values: Matrix<number>;
}

interface StoredPuzzle {
  readonly level: Level;
  readonly anchor: string;
  readonly features: readonly StoredFeature[];
  readonly hidden: readonly Position[];
  readonly question: Position;
  readonly options: readonly (readonly (readonly [string, number])[])[];
  readonly answer: number;
}

export interface LastPuzzle {
  readonly puzzle: Puzzle;
  readonly novelty: Novelty | null;
}

export function historyOf(last: LastPuzzle): History {
  const { puzzle } = last;
  return {
    question: puzzle.question,
    rules: puzzle.features.flatMap((feature) => (feature.rule === null ? [] : [formatRuleId(feature.rule)])),
    anchor: puzzle.anchor,
  };
}

export function serialize(last: LastPuzzle): string {
  const { puzzle } = last;
  const stored: StoredPuzzle = {
    level: puzzle.level,
    anchor: puzzle.anchor,
    features: puzzle.features.map((feature) => ({ ...feature, rule: feature.rule === null ? null : formatRuleId(feature.rule) })),
    hidden: puzzle.hidden,
    question: puzzle.question,
    options: puzzle.options.map((option) => [...option]),
    answer: puzzle.answer,
  };
  return JSON.stringify({ puzzle: stored, novelty: last.novelty });
}

/** Null when the text is not a state file this version wrote. */
export function deserialize(text: string): LastPuzzle | null {
  try {
    const raw = JSON.parse(text) as { puzzle: StoredPuzzle; novelty: Novelty | null };
    const stored = raw.puzzle;
    if (!isLevel(stored.level)) return null;
    const features: Feature[] = stored.features.map((feature) => ({ ...feature, rule: feature.rule === null ? null : parseRuleId(feature.rule) }));
    const options: Option[] = stored.options.map((entries) => new Map(entries));
    const puzzle: Puzzle = { level: stored.level, anchor: stored.anchor, features, hidden: stored.hidden, question: stored.question, options, answer: stored.answer, history: null };
    return { puzzle, novelty: raw.novelty };
  } catch {
    return null;
  }
}
