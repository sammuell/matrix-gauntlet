import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, previewPage } from '../../scripts/previewPage.ts';

const RENDERED = { matrix: '<svg id="matrix"/>', options: [{ letter: 'A', svg: '<svg id="a"/>' }, { letter: 'B', svg: '<svg id="b"/>' }] };
const count = (text: string, part: string): number => text.split(part).length - 1;
/** A part as it stands inside a panel's srcdoc attribute. */
const framed = (part: string): string => part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

describe('preview page', () => {
  const page = previewPage('Golden puzzles', [{ title: 'Level <1>', cases: [{ title: 'seed 1', rendered: RENDERED }] }]);

  it('shows every SVG unchanged, once in every theme', () => {
    for (const svg of ['<svg id="matrix"/>', '<svg id="a"/>', '<svg id="b"/>']) assert.equal(count(page, framed(svg)), THEMES.length);
  });

  it('sets the variables of each theme, light and dark, so the fallbacks are not what is checked', () => {
    assert.deepEqual(THEMES.map((theme) => theme.name), ['light', 'dark']);
    for (const theme of THEMES) for (const [name, value] of Object.entries(theme.variables)) assert.ok(page.includes(`${name}:${value}`));
  });

  it('labels every option with its letter and escapes titles', () => {
    assert.ok(page.includes('Level &lt;1&gt;'));
    assert.equal(count(page, framed('>A<')), THEMES.length);
    assert.equal(count(page, framed('>B<')), THEMES.length);
  });

  it('leaves no room for options a case does not have, so its frame needs no scrollbar', () => {
    const matrixOnly = previewPage('Cases', [{ title: 'Solved', cases: [{ title: 'seed 1', rendered: { ...RENDERED, options: [] } }] }]);
    assert.ok(!matrixOnly.includes(framed('class="options"')));
  });

  it('shows the message of a case that could not be drawn', () => {
    const failed = previewPage('Cases', [{ title: 'Spirals', cases: [{ title: 'two ends', rendered: 'No puzzle for level 9' }] }]);
    assert.ok(failed.includes('No puzzle for level 9'));
  });

  it('puts every theme panel in its own sandboxed frame, so the ids of a puzzle resolve within its theme', () => {
    assert.equal(count(page, '<iframe sandbox="" srcdoc="'), THEMES.length);
  });

  it('shows the note of a section', () => {
    const noted = previewPage('Cases', [{ title: 'Spirals', note: 'Two ends have no case.', cases: [] }]);
    assert.ok(noted.includes('Two ends have no case.'));
  });

  it('lists the sections at the top, each linked to its heading', () => {
    const two = previewPage('Cases', [{ title: 'Shapes', cases: [] }, { title: 'Ends <2>', cases: [] }]);
    const toc = '<nav><ul><li><a href="#section-1">Shapes</a></li><li><a href="#section-2">Ends &lt;2&gt;</a></li></ul></nav>';
    assert.ok(two.includes(`<h1>Cases</h1>${toc}<h2 id="section-1">Shapes</h2>`));
    assert.ok(two.includes('<h2 id="section-2">Ends &lt;2&gt;</h2>'));
  });

  it('runs no script', () => {
    assert.doesNotMatch(page, /<script/);
  });
});
