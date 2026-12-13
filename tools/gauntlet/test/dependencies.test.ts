import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(import.meta.dirname, '..', 'src');

function filesIn(folder: string): readonly string[] {
  return readdirSync(join(SRC, folder)).filter((name) => name.endsWith('.ts')).map((name) => join(SRC, folder, name));
}

function importsOf(file: string): readonly string[] {
  return [...readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)].map((match) => match[1] ?? '');
}

describe('dependencies point one way: generator → checks and solver → rules', () => {
  it('keeps the rules free of the checks, the solver and the generator', () => {
    for (const file of filesIn('rules')) {
      for (const target of importsOf(file)) assert.doesNotMatch(target, /generator|checks|inspect|solve|eliminate|derived/, `${file} imports ${target}`);
    }
  });

  it('keeps the checks free of the generator', () => {
    for (const file of filesIn('checks')) {
      for (const target of importsOf(file)) assert.doesNotMatch(target, /generator/, `${file} imports ${target}`);
    }
  });
});
