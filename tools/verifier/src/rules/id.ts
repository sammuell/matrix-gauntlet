/** Stable rule ids such as "progression(start=free,step=2)/row", used in puzzle files and reports. */

import type { LineScope } from '../matrix.ts';

/** Line rules run along a scope; "matrix" rules look at all nine fields at once. */
export type RuleScope = LineScope | 'matrix';

export const RULE_SCOPES: readonly RuleScope[] = ['row', 'column', 'diagonal', 'antiDiagonal', 'matrix'];

export type ParamValue = number | string;

export interface RuleId {
  readonly family: string;
  readonly params: Readonly<Record<string, ParamValue>>;
  readonly scope: RuleScope;
}

const ID_PATTERN = /^([A-Za-z]+)(?:\(([^()]*)\))?\/([A-Za-z]+)$/;
const INTEGER_PATTERN = /^-?\d+$/;

export function formatRuleId(id: RuleId): string {
  const params = Object.keys(id.params)
    .sort()
    .map((key) => `${key}=${String(id.params[key])}`)
    .join(',');
  return params === '' ? `${id.family}/${id.scope}` : `${id.family}(${params})/${id.scope}`;
}

export function parseRuleId(text: string): RuleId {
  const match = ID_PATTERN.exec(text);
  if (match === null) throw new SyntaxError(`Malformed rule id "${text}"`);
  const [, family = '', params = '', scope = ''] = match;
  return { family, params: parseParams(params, text), scope: parseScope(scope, text) };
}

function parseScope(scope: string, text: string): RuleScope {
  const found = RULE_SCOPES.find((candidate) => candidate === scope);
  if (found === undefined) throw new SyntaxError(`Unknown scope "${scope}" in rule id "${text}"`);
  return found;
}

function parseParams(params: string, text: string): Readonly<Record<string, ParamValue>> {
  if (params === '') return {};
  return Object.fromEntries(params.split(',').map((pair) => parseParam(pair, text)));
}

function parseParam(pair: string, text: string): readonly [string, ParamValue] {
  const [key, value, ...rest] = pair.split('=');
  if (key === undefined || key === '' || value === undefined || value === '' || rest.length > 0) {
    throw new SyntaxError(`Malformed parameter "${pair}" in rule id "${text}"`);
  }
  return [key, INTEGER_PATTERN.test(value) ? Number(value) : value];
}
