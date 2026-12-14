/**
 * The design notes in docs/ explain why the rules are as they are. What a level draws lives only in the generator
 * (src/generator/levels.ts) and in the rule specs; a level table or a level number in the notes would drift from it.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const DOCS = join(import.meta.dirname, '..', 'docs');
const SKILL_DRAWING = join(import.meta.dirname, '..', '..', '..', '.claude', 'skills', 'matrix-gauntlet', 'references', 'drawing.md');

const FORBIDDEN: readonly { readonly pattern: RegExp; readonly why: string }[] = [
  { pattern: /\blevels?\s+(?:[IVX]+\b|\d)/i, why: 'names a level' },
  { pattern: /rule level/i, why: 'names a rule level' },
  { pattern: /per level/i, why: 'refers to a level table' },
  { pattern: /SKILL\.md/, why: 'points into the skill, which no longer draws puzzles' },
];

function notes(): readonly string[] {
  return [...readdirSync(DOCS).filter((name) => name.endsWith('.md')).map((name) => join(DOCS, name)), SKILL_DRAWING];
}

describe('design notes stay free of level tables', () => {
  for (const file of notes()) {
    it(`${file.split(/[\\/]/).slice(-2).join('/')} names no level`, () => {
      const lines = readFileSync(file, 'utf8').split('\n');
      const hits = lines.flatMap((line, index) => FORBIDDEN.filter(({ pattern }) => pattern.test(line)).map(({ why }) => `line ${index + 1} ${why}: ${line.slice(0, 80)}`));
      assert.deepEqual(hits, []);
    });
  }
});
