/** What a rule is and how it is evaluated on a complete matrix. */

import { lineValues, linesOf, type LineScope, type Matrix } from '../matrix.ts';
import type { Level } from '../level.ts';
import { inDeclaredOrder, summarize, scopeContribution, type Contribution } from './axes.ts';
import { SCOPE_EXTRA_DESCRIPTION_LENGTH } from './descriptionLength.ts';
import { formatRuleId, type ParamValue, type RuleId, type RuleScope } from './id.ts';

/** Whether field 3 is computed from fields 1 and 2, and whether that can be done backward. */
export type OperationKind = 'none' | 'invertible' | 'forwardOnly';

interface RuleBase {
  readonly id: RuleId;
  /** The formatted id, used as a key. */
  readonly key: string;
  /** Description length: the smaller, the more obvious the rule. */
  readonly descriptionLength: number;
  /** What sets the level: family, axis values, carrier and scope, in declared order. */
  readonly contributions: readonly Contribution[];
  /** The largest level over the contributions: the first level on which this rule appears. */
  readonly level: Level;
  /** The group of the contribution that wins the level: the kind of novelty this rule is. */
  readonly type: string;
  /** The sum of the difficulties of the contributions: hand-tuned, separate from the description length. */
  readonly difficulty: number;
  /** False for a rule that is never the intended one: it counts as a counter-rule, never as a shortcut. */
  readonly toolkit: boolean;
  readonly operation: OperationKind;
  /**
   * True when the rule relates all three fields of a line, so a line with a hidden field gives no example of it:
   * operations, and a constant sum, which needs no order of the fields and so is no operation.
   */
  readonly needsCompleteLine: boolean;
}

/** A rule that holds in each line of its scope on its own. */
export interface LineRule extends RuleBase {
  readonly form: 'line';
  readonly scope: LineScope;
  holds(first: number, second: number, third: number): boolean;
  /** Computes field 3 from fields 1 and 2, so solving needs no search over field 3. */
  readonly third: ((first: number, second: number) => number) | null;
  /** Set for a rule in place-wise form: the solver then searches group by group instead of whole fields. */
  readonly placeWise: PlaceWise | null;
}

/**
 * The place-wise form of a line rule on values over places: each place of field 3 depends on one place of fields
 * 1 and 2. `holds` is true exactly when `holdsAt` is true for every group.
 */
export interface PlaceWise {
  /** Digits per place: 2 for a set of places, 3 for symbol values. */
  readonly base: number;
  readonly places: number;
  /** For each group, the place it reads in fields 1, 2 and 3; each field's places occur in exactly one group. */
  readonly groups: readonly (readonly [number, number, number])[];
  /** The rule on one group's three digits. */
  holdsAt(first: number, second: number, third: number): boolean;
}

/** What a line rule computes, grouped so the builders take at most three arguments. */
export interface LineForm {
  holds(first: number, second: number, third: number): boolean;
  /** Absent when field 3 cannot be computed from fields 1 and 2. */
  readonly third?: (first: number, second: number) => number;
  readonly placeWise?: PlaceWise;
}

/** A rule that needs all nine fields at once, e.g. "every row holds the same three values". */
export interface MatrixRule extends RuleBase {
  readonly form: 'matrix';
  /** Unchanged when values are renamed, so unseen values need only one representative each. */
  readonly symbolic: boolean;
  holds(matrix: Matrix<number>): boolean;
}

export type Rule = LineRule | MatrixRule;

export interface RuleSpec {
  readonly family: string;
  readonly params?: Readonly<Record<string, ParamValue>>;
  readonly descriptionLength: number;
  /** Family and axis contributions; the scope is added when the rule is built, the carrier by `onCarrier`. */
  readonly contributions: readonly Contribution[];
  readonly operation?: OperationKind;
  /** Defaults to true for an operation. */
  readonly needsCompleteLine?: boolean;
}

function identify(spec: RuleSpec, scope: RuleScope): RuleBase {
  const id: RuleId = { family: spec.family, params: spec.params ?? {}, scope };
  const contributions = inDeclaredOrder([...spec.contributions, scopeContribution(scope)]);
  const operation = spec.operation ?? 'none';
  return {
    id,
    key: formatRuleId(id),
    descriptionLength: spec.descriptionLength + SCOPE_EXTRA_DESCRIPTION_LENGTH[scope],
    contributions,
    ...summarize(contributions),
    operation,
    needsCompleteLine: spec.needsCompleteLine ?? operation !== 'none',
  };
}

const DISTRIBUTE_THREE = 'distributeThree';

/**
 * True when the line of the "?" must hide no other field: a rule that needs the complete line, and Distribute Three,
 * which with a second unknown field on that line leaves two values for the "?".
 */
export function needsVisibleSolutionLine(rule: Rule): boolean {
  return rule.needsCompleteLine || rule.id.family === DISTRIBUTE_THREE;
}

/** The same rule on a carrier that adds contributions of its own, e.g. the number of corners. */
export function onCarrier<R extends Rule>(rule: R, added: readonly Contribution[]): R {
  if (added.length === 0) return rule;
  const contributions = inDeclaredOrder([...rule.contributions, ...added]);
  return { ...rule, contributions, ...summarize(contributions) };
}

export function lineRule(spec: RuleSpec, scope: LineScope, form: LineForm): LineRule {
  return { ...identify(spec, scope), form: 'line', scope, holds: form.holds, third: form.third ?? null, placeWise: form.placeWise ?? null };
}

export function matrixRule(spec: RuleSpec, scope: RuleScope, symbolic: boolean, holds: (matrix: Matrix<number>) => boolean): MatrixRule {
  return { ...identify(spec, scope), form: 'matrix', symbolic, holds };
}

/** Builds the same line rule for every line scope. */
export function inEveryScope(spec: RuleSpec, form: LineForm): readonly LineRule[] {
  return LINE_SCOPES.map((scope) => lineRule(spec, scope, form));
}

export const LINE_SCOPES: readonly LineScope[] = ['row', 'column', 'diagonal', 'antiDiagonal'];

export function ruleHolds(rule: Rule, matrix: Matrix<number>): boolean {
  if (rule.form === 'matrix') return rule.holds(matrix);
  return linesOf(rule.scope).every((line) => rule.holds(...lineValues(matrix, line)));
}
