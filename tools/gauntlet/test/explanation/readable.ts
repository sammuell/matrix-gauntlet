/** The check of one generated puzzle's explanation, shared by the tests and the gate. */

import { hasTwoEnds } from '../../src/explanation/arrangementSentence.ts';
import assert from 'node:assert/strict';
import { explanationOf } from '../../src/explanation/explanation.ts';
import { generate, type Generated } from '../../src/generator/generate.ts';
import { solutionBlock } from '../../src/generator/solution.ts';
import type { Level } from '../../src/level.ts';

/** A placeholder, a value code, a rule id or a camel-case identifier. */
const INTERNAL = /[{}[\]]|undefined|null|NaN|=|\/(row|column|matrix)\b|\b[a-z]+[A-Z][a-z]*\b|\b(count|type|fill|corners|sides|places)\d/;

export function assertReadableSeed(level: Level, seed: number): void {
  assertReadable(generate({ level, seed }));
}

export function assertReadable(generated: Generated): void {
  const { level, seed } = generated.blueprint;
  const block = solutionBlock(generated);
  const text = explanationOf(block);
  // Formulas such as "field 3 = field 1 + field 2" are wanted; a "=" inside parentheses is a rule id.
  assert.doesNotMatch(text.replaceAll('field 3 = ', 'field 3 is '), INTERNAL, `level ${level}, seed ${seed}:\n${text}`);
  assert.doesNotMatch(text, /\bplaces?\b/i, `level ${level}, seed ${seed}:\n${text}`);
  assert.equal(text.split('\n').filter((line) => line.startsWith('- ')).length, Number(block.layers.length - (hasTwoEnds(block) ? 1 : 0) > 1) + block.layers.length + Number(block.noise !== null) + Number(block.hidden !== null));
}
