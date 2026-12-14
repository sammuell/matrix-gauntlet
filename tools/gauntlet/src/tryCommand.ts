/** `gauntlet try <rule id>@<feature>`: would this idea of the player have solved the previous puzzle? */

import { createContext } from './checks/context.ts';
import { alternativesFor } from './checks/uniqueSolution.ts';
import { formatValue } from './features.ts';
import { isOnLine, lineValues, linesOf, scopeWord } from './matrix.ts';
import { optionValue } from './model.ts';
import { findRule } from './rules/index.ts';
import { optionLetter } from './checks/types.ts';
import { ALL_POSITIONS } from './matrix.ts';
import { solveRule } from './solve.ts';
import type { Io } from './io.ts';
import type { ExitCode } from './report.ts';
import { deserialize } from './generator/state.ts';

const USAGE = 'Usage: node gauntlet.mjs try <rule id>@<feature> [--state <file>]';
const MARGIN = 1;

export function tryCommand(argv: readonly string[], io: Io): ExitCode {
  const [idea, flag, stateArgument, ...extra] = argv;
  if (idea === undefined || extra.length > 0 || (flag !== undefined && (flag !== '--state' || stateArgument === undefined))) {
    io.print(USAGE);
    return 1;
  }
  let text: string;
  try {
    text = io.readFile(stateArgument ?? io.stateFile);
  } catch {
    io.print('no previous puzzle; run `generate` first');
    return 1;
  }
  const last = deserialize(text);
  if (last === null) {
    io.print('no previous puzzle; run `generate` first');
    return 1;
  }
  const at = idea.lastIndexOf('@');
  const context = createContext(last.puzzle, MARGIN);
  const feature = at < 0 ? undefined : context.puzzle.features.find((candidate) => candidate.name === idea.slice(at + 1));
  if (feature === undefined) {
    io.print(`${USAGE}\nfeatures of the previous puzzle: ${context.puzzle.features.map((candidate) => candidate.name).join(', ')}`);
    return 1;
  }
  let rule;
  try {
    rule = findRule(feature.kind, idea.slice(0, at), feature.attribute);
  } catch {
    rule = undefined;
  }
  if (rule === undefined) {
    io.print(`not verifiable: "${idea.slice(0, at)}" is not a rule of this tool for feature ${feature.name}`);
    return 0;
  }
  const lines: string[] = [];
  if (rule.form === 'line') {
    const { hidden, question } = context.puzzle;
    const visible = linesOf(rule.scope).flatMap((line, index) => (isOnLine(line, question) || hidden.some((position) => isOnLine(line, position)) ? [] : [{ line, index }]));
    const broken = visible.find(({ line }) => !rule.holds(...lineValues(feature.values, line)));
    lines.push(broken === undefined ? `holds: yes, on every visible line` : `holds: no, breaks on ${scopeWord(rule.scope)} ${broken.index + 1}`);
  } else {
    lines.push('holds: judged on the whole matrix by the value below');
  }
  const unknownLine = rule.form === 'line' ? ALL_POSITIONS.filter((position) => !linesOf(rule.scope).some((line) => isOnLine(line, context.puzzle.question) && isOnLine(line, position))) : [];
  const solutions = solveRule(context.puzzle, context.baseView(feature), rule, rule.form === 'line' ? { unknown: unknownLine } : {});
  if (solutions === null) {
    lines.push('value for "?": none, the rule contradicts the visible fields');
  } else {
    lines.push(`value for "?": ${[...solutions].map((value) => formatValue(feature.kind, value)).join(', ')}`);
    const others = context.layers.filter((layer) => layer.name !== feature.name);
    const left = context.puzzle.options.flatMap((option, index) =>
      solutions.has(optionValue(option, feature.name)) && others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [optionLetter(index)] : [],
    );
    lines.push(`options left with the other layers correct: ${left.length === 0 ? 'none' : left.join(', ')}`);
    const intended = context.intendedRule(feature);
    const truth = context.solutionValue(feature);
    if (intended !== undefined && rule.key !== intended.key && !solutions.has(truth)) {
      const known = alternativesFor(context, feature, intended.key, intended.descriptionLength + MARGIN).some((alternative) => alternative.candidate.rule.key === rule.key);
      lines.push(known ? 'counter-rule: yes, a known one' : 'counter-rule: it leads away from the solution, but is less obvious than the budget');
    } else lines.push('counter-rule: no');
  }
  io.print(lines.join('\n'));
  return 0;
}
