import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, previewPage } from '../../scripts/previewPage.ts';

const RENDERED = { matrix: '<svg id="matrix"/>', options: [{ letter: 'A', svg: '<svg id="a"/>' }, { letter: 'B', svg: '<svg id="b"/>' }] };
const count = (text: string, part: string): number => text.split(part).length - 1;

describe('preview page', () => {
  const page = previewPage('Golden puzzles', [{ title: 'Level <1>', cases: [{ title: 'seed 1', rendered: RENDERED }] }]);

  it('shows every SVG unchanged, once in every theme', () => {
    for (const svg of ['<svg id="matrix"/>', '<svg id="a"/>', '<svg id="b"/>']) assert.equal(count(page, svg), THEMES.length);
  });

  it('sets the variables of each theme, light and dark, so the fallbacks are not what is checked', () => {
    assert.deepEqual(THEMES.map((theme) => theme.name), ['light', 'dark']);
    for (const theme of THEMES) for (const [name, value] of Object.entries(theme.variables)) assert.ok(page.includes(`${name}:${value}`));
  });

  it('labels every option with its letter and escapes titles', () => {
    assert.ok(page.includes('Level &lt;1&gt;'));
    assert.equal(count(page, '>A<'), THEMES.length);
    assert.equal(count(page, '>B<'), THEMES.length);
  });

  it('shows the message of a case that could not be drawn', () => {
    const failed = previewPage('Cases', [{ title: 'Spirals', cases: [{ title: 'two ends', rendered: 'No puzzle for level 9' }] }]);
    assert.ok(failed.includes('No puzzle for level 9'));
  });

  it('shows the note of a section', () => {
    const noted = previewPage('Cases', [{ title: 'Spirals', note: 'Two ends have no case.', cases: [] }]);
    assert.ok(noted.includes('Two ends have no case.'));
  });

  it('runs no script', () => {
    assert.doesNotMatch(page, /<script/);
  });
});
