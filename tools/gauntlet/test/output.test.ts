import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../src/gauntlet.ts';
import { fakeIo } from './io.ts';
import { runChecks } from '../src/checks/index.ts';
import { exitCodeOf, formatJson, formatText } from '../src/report.ts';
import { widgetData } from '../src/widget.ts';
import { finding } from '../src/checks/types.ts';
import { build, type RawPuzzle } from './helpers.ts';
import { orFlipPuzzle, validLevel4 } from './puzzles.ts';
import { DEFINITION_FORMAT } from '../src/definition.ts';
import { failureReport } from '../src/generateCommand.ts';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';

/** A puzzle file as verify reads it: the puzzle with the format of the definition. */
function file(raw: RawPuzzle): string {
  return JSON.stringify({ format: DEFINITION_FORMAT, ...raw });
}

describe('report', () => {
  it('exits with 0 without errors, 1 with errors and 2 with unsupported rules only', () => {
    assert.equal(exitCodeOf([finding('distractors', 'info', null, 'fine')]), 0);
    assert.equal(exitCodeOf([finding('noise', 'warning', null, 'hm')]), 0);
    assert.equal(exitCodeOf([finding('intendedRule', 'unsupported', null, 'by hand')]), 2);
    assert.equal(exitCodeOf([finding('intendedRule', 'unsupported', null, 'by hand'), finding('options', 'error', null, 'bad')]), 1);
  });

  it('lists errors first and says when the puzzle passed', () => {
    const text = formatText(runChecks(build(validLevel4()), 1));
    assert.match(text, /^Puzzle passed all checks/);
    const failing = formatText([finding('noise', 'warning', null, 'second'), finding('options', 'error', null, 'first')]);
    assert.match(failing, /^1 error, 1 warning\n\nerror +options +first\nwarning +noise +second/);
  });

  it('writes the findings as JSON', () => {
    const parsed: unknown = JSON.parse(formatJson([finding('options', 'error', 'count', 'bad')]));
    assert.deepEqual(parsed, { exitCode: 1, findings: [{ check: 'options', severity: 'error', subject: 'count', message: 'count: bad' }] });
  });
});

describe('widget data', () => {
  it('leaves out the hidden field, the "?" and the solution', () => {
    const raw: RawPuzzle = { ...orFlipPuzzle(), hidden: [{ row: 0, column: 1 }] };
    const data = widgetData(build(raw));
    const text = JSON.stringify(data);
    assert.equal(text.includes('answer'), false);
    assert.equal(text.includes('rule'), false);
    const circles = data.features[0];
    assert.equal(circles?.values[0]?.[1], null);
    assert.equal(circles?.values[2]?.[2], null);
    assert.deepEqual(circles?.values[0]?.[0], [0, 4]);
    assert.deepEqual(data.hidden, [{ row: 0, column: 1 }]);
  });

  it('writes values the way puzzle files do: names and lists of places', () => {
    const data = widgetData(build(orFlipPuzzle()));
    assert.deepEqual(data.options[4], { circles: [2, 3, 4], color: 'gray' });
  });
});

describe('command line', () => {
  it('lists the subcommands for no or an unknown subcommand and exits with 1', () => {
    const io = fakeIo({});
    assert.equal(run([], io), 1);
    assert.match(io.output, /Usage: node gauntlet\.mjs <command>/);
    assert.match(io.output, /verify <puzzle\.json>/);
    assert.equal(run(['dance'], fakeIo({})), 1);
  });

  it('prints the report and exits with 0 for a valid puzzle', () => {
    const io = fakeIo({ 'p.json': file(validLevel4()) });
    assert.equal(run(['verify', 'p.json'], io), 0);
    assert.match(io.output, /Puzzle passed all checks/);
  });

  it('exits with 1 and names the problems of an invalid file', () => {
    const io = fakeIo({ 'p.json': '{"format": 1, "level": 0}' });
    assert.equal(run(['verify', 'p.json'], io), 1);
    assert.match(io.output, /level: expected a level from 1 to 10/);
    assert.equal(run(['verify', 'p.json'], fakeIo({ 'p.json': 'not json' })), 1);
  });

  it('rejects a puzzle file without a format or with an unknown one', () => {
    const missing = fakeIo({ 'p.json': JSON.stringify(validLevel4()) });
    assert.equal(run(['verify', 'p.json'], missing), 1);
    assert.match(missing.output, /missing format: the definition must carry "format": 1/);
    const unknown = fakeIo({ 'p.json': JSON.stringify({ format: 2, ...validLevel4() }) });
    assert.equal(run(['verify', 'p.json'], unknown), 1);
    assert.match(unknown.output, /unknown format 2/);
  });

  it('writes the widget data only when no check fails', () => {
    const passing = fakeIo({ 'p.json': file(validLevel4()) });
    run(['verify', 'p.json', '--widget-out', 'w.json'], passing);
    assert.equal(passing.written.has('w.json'), true);
    const failing = fakeIo({ 'p.json': file({ ...validLevel4(), answer: 0 }) });
    assert.equal(run(['verify', 'p.json', '--widget-out', 'w.json'], failing), 1);
    assert.equal(failing.written.has('w.json'), false);
  });

  it('prints JSON with --json and accepts a margin', () => {
    const io = fakeIo({ 'p.json': file(validLevel4()) });
    assert.equal(run(['verify', 'p.json', '--json', '--margin', '0'], io), 0);
    const parsed: unknown = JSON.parse(io.output);
    assert.ok(typeof parsed === 'object' && parsed !== null && 'findings' in parsed);
  });

  it('explains its usage for missing or unknown arguments', () => {
    const io = fakeIo({});
    assert.equal(run(['verify'], io), 1);
    assert.match(io.output, /Usage: node gauntlet\.mjs verify <puzzle\.json>/);
    assert.equal(run(['verify', 'p.json', '--color'], fakeIo({ 'p.json': '{}' })), 1);
    assert.equal(run(['verify', 'p.json', '--margin', 'x'], fakeIo({ 'p.json': '{}' })), 1);
  });
});

describe('the report of a failed generation', () => {
  function failure(): GenerateFailure {
    try {
      // Every loop runs out within milliseconds: no option draw succeeds for a pinned type at level I.
      generate({ level: 1, seed: 1, pins: parsePins({ layers: ['constant/row@type'] }) });
    } catch (error) {
      if (error instanceof GenerateFailure) return error;
      throw error;
    }
    throw new Error('expected a GenerateFailure');
  }

  it('says what ended the run and how much work it used, not a time limit', () => {
    const report = failureReport(failure());
    assert.match(report, /^No puzzle for level 1: every attempt failed$/m);
    assert.match(report, /^ended by: attempts \(\d+ work\)$/m);
    assert.match(report, /^seed 1$/m);
    assert.doesNotMatch(report, /limit/);
  });
});

describe('layers', () => {
  const lastPuzzle = (layers: readonly string[], level: 4 | 9) => {
    const io = fakeIo({});
    const argv = ['generate', '--level', String(level), '--seed', '1', ...layers.flatMap((layer) => ['--layer', layer])];
    assert.equal(run(argv, io), 0);
    return fakeIo({ 'puzzle.json': io.written.get('puzzle.json') ?? '' });
  };

  it('prints one small matrix per layer of the last stroke overlay', () => {
    const io = lastPuzzle(['constant/row@places:rays', 'constant/column@places:rays'], 9);
    assert.equal(run(['layers'], io), 0);
    assert.equal(io.output.match(/^<svg /gm)?.length, 2);
  });

  it('prints nothing for any other puzzle', () => {
    const io = lastPuzzle([], 4);
    assert.equal(run(['layers'], io), 0);
    assert.equal(io.output, '');
  });

  it('says so without a generated puzzle', () => {
    const io = fakeIo({});
    assert.equal(run(['layers'], io), 1);
    assert.match(io.output, /run generate first/);
  });
});
