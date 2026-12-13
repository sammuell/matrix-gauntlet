/** What a rule is and how it is evaluated on a complete matrix. */

import { lineValues, linesOf, type LineScope, type Matrix } from '../matrix.ts';
import { levelFrom, type Level } from '../levels.ts';
import { SCOPE_EXTRA_DESCRIPTION_LENGTH, SCOPE_MIN_LEVEL } from './descriptionLength.ts';
import { formatRuleId, type ParamValue, type RuleId, type RuleScope } from './id.ts';

/** Whether field 3 is computed from fields 1 and 2, and whether that can be done backward. */
export type OperationKind = 'none' | 'invertible' | 'forwardOnly';

interface RuleBase {
  readonly id: RuleId;
  /** The formatted id, used as a key. */
  readonly key: string;
  /** Description length: the smaller, the more obvious the rule. */
  readonly descriptionLength: number;
  /** First level of the skill on which this rule appears. */
  readonly level: Level;
  readonly operation: OperationKind;
}

/** A rule that holds in each line of its scope on its own. */
export interface LineRule extends RuleBase {
  readonly form: 'line';
  readonly scope: LineScope;
  holds(first: number, second: number, third: number): boolean;
  /** Computes field 3 from fields 1 and 2, so solving needs no search over field 3. */
  readonly third: ((first: number, second: number) => number) | null;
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
  readonly level: Level;
  readonly operation?: OperationKind;
}

function identify(spec: RuleSpec, scope: RuleScope): Pick<RuleBase, 'id' | 'key' | 'descriptionLength' | 'level' | 'operation'> {
  const id: RuleId = { family: spec.family, params: spec.params ?? {}, scope };
  const level = Math.max(spec.level, SCOPE_MIN_LEVEL[scope]);
  return {
    id,
    key: formatRuleId(id),
    descriptionLength: spec.descriptionLength + SCOPE_EXTRA_DESCRIPTION_LENGTH[scope],
    level: levelFrom(level),
    operation: spec.operation ?? 'none',
  };
}

export function lineRule(
  spec: RuleSpec,
  scope: LineScope,
  holds: (first: number, second: number, third: number) => boolean,
  third: ((first: number, second: number) => number) | null = null,
): LineRule {
  return { ...identify(spec, scope), form: 'line', scope, holds, third };
}

export function matrixRule(spec: RuleSpec, scope: RuleScope, symbolic: boolean, holds: (matrix: Matrix<number>) => boolean): MatrixRule {
  return { ...identify(spec, scope), form: 'matrix', symbolic, holds };
}

/** Builds the same line rule for every line scope. */
export function inEveryScope(
  spec: RuleSpec,
  holds: (first: number, second: number, third: number) => boolean,
  third: ((first: number, second: number) => number) | null = null,
): readonly LineRule[] {
  return LINE_SCOPES.map((scope) => lineRule(spec, scope, holds, third));
}

export const LINE_SCOPES: readonly LineScope[] = ['row', 'column', 'diagonal', 'antiDiagonal'];

export function ruleHolds(rule: Rule, matrix: Matrix<number>): boolean {
  if (rule.form === 'matrix') return rule.holds(matrix);
  return linesOf(rule.scope).every((line) => rule.holds(...lineValues(matrix, line)));
}
