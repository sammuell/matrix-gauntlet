import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { explanationOf } from '../../src/explanation/explanation.ts';
import { blockOf, layerFacts } from './facts.ts';
import type { LayerFacts } from '../../src/generator/solution.ts';
import type { SolutionBlock } from '../../src/generator/solution.ts';

describe('explanationOf', () => {
  it('writes one line per layer and ends with the difficulty', () => {
    const layers = [layerFacts(), layerFacts({ carrier: 'fill', rule: 'constant/row', solutionLine: ['gray', 'gray', 'gray'] })];
    assert.equal(explanationOf(blockOf({ arrangement: 'bundle', layers, difficulty: { parts: [], total: 6.5, unsupported: [] } })), [
      '- Each field combines **two features**, each with its own rule. You can solve them **independently**.',
      '- **Number of elements:** It **goes up by 1** from field to field in each **row**. In the row with the "?": 3, 4, 5.',
      '- **Fill:** It **stays the same** within each **row**. In the row with the "?": gray, gray, gray.',
      'Difficulty: 6.5',
    ].join('\n'));
  });

  it('starts with the arrangement where a field has more than one layer', () => {
    const first = (block: Partial<SolutionBlock>) => explanationOf(blockOf(block)).split('\n')[0]?.replaceAll('**', '');
    const two = [layerFacts(), layerFacts()];
    const three = [...two, layerFacts()];
    const tail = 'You can solve them independently.';
    assert.equal(first({ arrangement: 'separate', regions: 'topToBottom', layers: two }), `- Each field has a top and a bottom figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'separate', regions: 'leftToRight', layers: three }), `- Each field has a left, a middle and a right figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'nesting', layers: two }), `- Each field has an outer and an inner figure, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'nesting', layers: three }), `- Each field has an outer and an inner figure, and a third rule besides. ${tail}`);
    assert.equal(first({ arrangement: 'overlay', layers: two }), `- Each field has two layers on top of each other, each with its own rule. ${tail}`);
    assert.equal(first({ arrangement: 'bundle', layers: three }), `- Each field combines three features, each with its own rule. ${tail}`);
    assert.match(first({}) ?? '', /^- Number of elements:/, 'a single layer needs no arrangement entry');
  });

  it('says which feature is noise', () => {
    assert.match(explanationOf(blockOf({ noise: 'lineStyle' })), /\n- The line style changes randomly and \*\*carries no rule\*\*\.\n/);
  });

  it('says where the rules show without the hidden field', () => {
    const hidden = { position: { row: 0 as const, column: 1 as const }, content: { count: '4' }, visibleLines: { count: [{ scope: 'row' as const, number: 2 }, { scope: 'row' as const, number: 3 }] } };
    assert.match(explanationOf(blockOf({ hidden })), /\n- The hidden field follows the same rules\. Number of elements: the rule also shows in row 2 and row 3\.\n/);
  });

  it('names a diagonal by its three fields', () => {
    const shown = (scope: 'diagonal' | 'antiDiagonal', number: number) =>
      explanationOf(blockOf({ hidden: { position: { row: 0, column: 1 }, content: { count: '4' }, visibleLines: { count: [{ scope, number }] } } }));
    assert.match(shown('diagonal', 1), /the rule also shows in the diagonal from top left to bottom right\./);
    assert.match(shown('diagonal', 2), /in the diagonal through the top middle, middle right and bottom left fields\./);
    assert.match(shown('diagonal', 3), /in the diagonal through the top right, middle left and bottom middle fields\./);
    assert.match(shown('antiDiagonal', 1), /in the diagonal from top right to bottom left\./);
    assert.match(shown('antiDiagonal', 2), /in the diagonal through the top middle, middle left and bottom right fields\./);
    assert.match(shown('antiDiagonal', 3), /in the diagonal through the top left, middle right and bottom middle fields\./);
  });

  it('leaves the hidden line out of a rule no visible line shows', () => {
    const hidden = { position: { row: 0 as const, column: 1 as const }, content: { count: '4' }, visibleLines: { count: [] } };
    assert.match(explanationOf(blockOf({ hidden })), /\n- The hidden field follows the same rules\.\n/);
  });

  it('is kept out of the generator bundle, so a wording fix changes no generator version', async () => {
    // Bundled from the sources, not read from the committed gauntlet.mjs, which may be older than they are.
    const { metafile } = await build({
      absWorkingDir: fileURLToPath(new URL('../../', import.meta.url)),
      entryPoints: ['src/main.ts'], bundle: true, platform: 'node', format: 'esm', write: false, metafile: true, logLevel: 'silent',
    });
    const inputs = Object.keys(metafile.inputs);
    assert.ok(inputs.includes('src/generator/generate.ts'), 'the bundle holds the generator');
    assert.deepEqual(inputs.filter((input) => input.startsWith('src/explanation/')), []);
  });
});

describe('the explanation of a two-ended spiral', () => {
  const figure = (region: 'whole' | 'start' | 'end') => ({ region, shape: 'square', size: null, dots: false });
  const end = (side: 'inner' | 'outer', region: 'whole' | 'start' = 'whole') =>
    layerFacts({ carrier: 'spiral', end: side, figure: figure(region), layout: null, solutionLine: ['3', '4', '5'] });
  const linesOf = (block: Partial<SolutionBlock>) => explanationOf(blockOf(block)).replaceAll('**', '').split('\n');

  it('names each end and sends the reader to the solved matrix, with no arrangement entry', () => {
    const [first, second] = linesOf({ layers: [end('inner'), end('outer')] });
    assert.equal(first, '- Inner end: It gains 1 stroke from field to field in each row. The solved matrix shows the ends.');
    assert.equal(second, '- Outer end: It loses 1 stroke from field to field in each row. The solved matrix shows the ends.');
  });

  it('counts figures, not layers, beside a second figure', () => {
    const layers = [end('inner', 'start'), end('outer', 'start'), layerFacts({ figure: figure('end') })];
    const [first] = linesOf({ arrangement: 'separate', regions: 'leftToRight', layers });
    assert.equal(first, '- Each field has a left and a right figure, each with its own rule. You can solve them independently.');
  });
});

describe('the explanation of a stroke overlay', () => {
  const layer = (rule: string, type: string, direction: string): LayerFacts => layerFacts({
    feature: 'places', carrier: 'places', rule, type, direction, layout: 'rays', solutionLine: ['up', 'none', 'down'],
    figure: { region: 'whole', shape: 'stroke', size: null, dots: false }, matrix: [[1, 0, 2], [0, 2, 1], [2, 1, 0]],
  });
  const layers = [layer('latin(orientation=rising)/matrix', 'latin', 'both'), layer('constant/row', 'constant', 'row')];
  const lines = explanationOf(blockOf({ arrangement: 'strokeOverlay', layers })).split('\n');

  it('starts by saying that each field is the sum of both layers', () => {
    assert.equal(lines[0], '- Each field is the **sum** of two layers of lines, each with its own rule. You can solve them **independently**.');
  });

  it('leaves the figures to the drawn layers, naming none by values or numbers', () => {
    assert.equal(lines.length, 4);
    for (const line of lines.slice(1, 3)) assert.doesNotMatch(line, /row with|diagonal with|up, none, down/);
  });
});
