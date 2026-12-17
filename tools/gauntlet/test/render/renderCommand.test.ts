import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run } from '../../src/gauntlet.ts';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import { readDefinition, type PuzzleDefinition } from '../../src/definition.ts';
import { fakeIo } from '../io.ts';

interface Printed {
  matrix: { file: string; svg: string };
  options: { letter: string; file: string; svg: string }[];
}

const generatedText = (() => {
  const io = fakeIo({});
  run(['generate', '--level', '4', '--seed', '2'], io);
  return io.output;
})();
const definition = readDefinition(generatedText) as PuzzleDefinition;

describe('render command', () => {
  it('draws the last generated puzzle when no file is given, and prints SVG text and files', () => {
    const io = fakeIo({ 'puzzle.json': generatedText });
    assert.equal(run(['render'], io), 0);
    const printed = JSON.parse(io.output) as Printed;
    const rendered = renderPuzzle(definition);
    assert.deepEqual(printed.matrix, { file: join('svg', 'matrix.svg'), svg: rendered.matrix });
    assert.deepEqual(printed.options, rendered.options.map(({ letter, svg }) => ({ letter, file: join('svg', `option-${letter}.svg`), svg })));
  });

  it('writes every SVG to its file, for preview and debugging', () => {
    const io = fakeIo({ 'puzzle.json': generatedText });
    run(['render'], io);
    const printed = JSON.parse(io.output) as Printed;
    for (const { file, svg } of [printed.matrix, ...printed.options]) assert.equal(io.written.get(file), svg);
  });

  it('draws the definition in a given file', () => {
    const io = fakeIo({ 'stored.json': generatedText });
    assert.equal(run(['render', 'stored.json'], io), 0);
    assert.equal((JSON.parse(io.output) as Printed).matrix.svg, renderPuzzle(definition).matrix);
  });

  it('exits 1 with a message on a missing file, a bad definition or an element it cannot draw', () => {
    const cases: Array<[Record<string, string>, string[], RegExp]> = [
      [{}, ['render'], /Cannot read puzzle\.json/],
      [{ 'p.json': '{"format":2}' }, ['render', 'p.json'], /unknown format 2/],
      [{ 'p.json': generatedText.replace(/"type":"[a-z]+"/, '"type":"star"') }, ['render', 'p.json'], /Unknown shape star/],
      [{}, ['render', 'a.json', 'b.json'], /Usage/],
    ];
    for (const [files, argv, message] of cases) {
      const io = fakeIo(files);
      assert.equal(run(argv, io), 1, argv.join(' '));
      assert.match(io.output, message);
      assert.equal(io.written.size, 0);
    }
  });
});
