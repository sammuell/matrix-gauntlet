/** The skill renders with `gauntlet.mjs render` and inlines its SVGs; it no longer draws shapes itself. */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const SKILL = join(import.meta.dirname, '..', '..', '..', '.claude', 'skills', 'matrix-gauntlet');
const read = (file: string): string => readFileSync(join(SKILL, file), 'utf8');

describe('skill rendering', () => {
  it('runs render after generate and inlines the SVGs unchanged', () => {
    const rendering = read('SKILL.md').split('## Rendering')[1]?.split('\n## ')[0] ?? '';
    assert.match(rendering, /gauntlet\.mjs render/);
    assert.match(rendering, /unchanged/);
  });
});
