import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = (path: string) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('lives', () => {
  it('draws the hearts in the life color', async () => {
    assert.match(await source('lib/components/Lives.svelte'), /<span class="lives"/);
    assert.match(await source('app.css'), /\.lives\s*\{\s*color: var\(--life\);/);
  });
});
