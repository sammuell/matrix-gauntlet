import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from '../src/gauntlet.ts';
import { matrixTable } from '../src/inspect/matrixCommand.ts';
import { fakeIo } from './io.ts';
import { validLevel4 } from './puzzles.ts';

function output(argv: readonly string[], files: Readonly<Record<string, string>> = {}): { readonly code: number; readonly text: string } {
  const io = fakeIo(files);
  const code = run(argv, io);
  return { code, text: io.output };
}

describe('gauntlet level', () => {
  it('lists the parameters and the novelties of a level', () => {
    const { code, text } = output(['level', '4']);
    assert.equal(code, 0);
    assert.match(text, /^Level IV/);
    assert.match(text, /Layers: 2/);
    assert.match(text, /Field classes: A, B, C/);
    assert.match(text, /Line styles: solid, longDash, dotted$/m);
    assert.match(text, /New: .*distributeThree/);
    assert.match(text, /New: .*freeStart/);
  });

  it('rejects a level outside I to X', () => {
    const { code, text } = output(['level', '11']);
    assert.equal(code, 1);
    assert.match(text, /Not a level: 11/);
  });
});

describe('gauntlet diff', () => {
  it('shows what changes from one level to another', () => {
    const { code, text } = output(['diff', '4', '5']);
    assert.equal(code, 0);
    assert.match(text, /Field classes: A, B, C → A, B, C, D, E/);
    assert.match(text, /Line styles: solid, longDash, dotted → solid, longDash, dotted, shortDash, dashDot/);
    assert.match(text, /New: .*simpleSet/);
    assert.doesNotMatch(text, /New: .*freeStart/);
  });

  it('needs two levels', () => {
    assert.equal(output(['diff', '4']).code, 1);
  });
});

describe('gauntlet explain', () => {
  it('prints every contribution, the winner and the rule type', () => {
    const { code, text } = output(['explain', 'progression(start=free,step=2)/row', '--carrier', 'corners']);
    assert.equal(code, 0);
    assert.match(text, /^progression\(start=free,step=2\)\/row/);
    assert.match(text, /axis +start = free +level IV +group freeStart +difficulty 3/);
    assert.match(text, /carrier +carrier = corners +level II/);
    assert.match(text, /Winner: axis step = 2 \(level V\)/);
    assert.match(text, /Rule type: stepTwo/);
    assert.match(text, /Rule level: V/);
  });

  it('works without a carrier and says when the rule is unknown', () => {
    assert.equal(output(['explain', 'setOperation(op=xor)/column']).code, 0);
    const unknown = output(['explain', 'nonsense/row']);
    assert.equal(unknown.code, 1);
    assert.match(unknown.text, /No rule nonsense\/row/);
    assert.equal(output(['explain']).code, 1);
  });

  it('knows the empty value as a carrier of Latin', () => {
    const { text } = output(['explain', 'latin(orientation=rising)/matrix', '--carrier', 'empty']);
    assert.match(text, /Rule level: V/);
  });
});

describe('gauntlet matrix', () => {
  it('prints every weight of the specs and of the puzzle', () => {
    const { code, text } = output(['matrix']);
    assert.equal(code, 0);
    assert.equal(text.trimEnd(), matrixTable());
    assert.match(text, /\| axis \| step = 3 \| VI \| stepThree \| 5 \| yes \|/);
    assert.match(text, /\| puzzle \| hidden field \|/);
    assert.match(text, /\| puzzle \| triangle direction \|  \|  \| 0.5 \|/);
  });

  it('is the table in the README, so the weights can be reviewed there', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(readme.includes(matrixTable()), 'README.md holds the output of `gauntlet.mjs matrix`; paste it again after changing a weight');
  });
});

describe('gauntlet difficulty', () => {
  it('prints the breakdown and the sum of a puzzle', () => {
    const { code, text } = output(['difficulty', 'p.json'], { 'p.json': JSON.stringify(validLevel4()) });
    assert.equal(code, 0);
    assert.match(text, /layer count +\d+/);
    assert.match(text, /field class +\d+/);
    assert.match(text, /Total +\d+/);
  });

  it('exits 2 and computes no difficulty when a layer has an unsupported rule', () => {
    const unsupported = readFileSync(new URL('./fixtures/unsupported/spiral.json', import.meta.url), 'utf8');
    const { code, text } = output(['difficulty', 'p.json'], { 'p.json': unsupported });
    assert.equal(code, 2);
    assert.match(text, /rule of count is not supported/);
    assert.doesNotMatch(text, /Total/);
  });

  it('says what is wrong with a missing or broken file', () => {
    assert.equal(output(['difficulty', 'missing.json']).code, 1);
    assert.equal(output(['difficulty']).code, 1);
  });
});
