import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINITION_FORMAT, readDefinition } from '../src/definition.ts';
import { run } from '../src/gauntlet.ts';
import { fakeIo } from './io.ts';

const generated = (): Record<string, unknown> => {
  const io = fakeIo({});
  run(['generate', '--level', '2', '--seed', '3'], io);
  return JSON.parse(io.output) as Record<string, unknown>;
};

describe('puzzle definition format', () => {
  it('is printed by generate, first', () => {
    const printed = generated();
    assert.equal(printed['format'], DEFINITION_FORMAT);
    assert.equal(Object.keys(printed)[0], 'format');
  });

  it('reads what generate prints', () => {
    const printed = generated();
    const definition = readDefinition(JSON.stringify(printed));
    assert.notEqual(typeof definition, 'string');
    assert.deepEqual(definition, { scene: printed['scene'], question: printed['question'] });
  });

  it('refuses a definition without a format, since nothing is stored without one', () => {
    const { format: _format, ...rest } = generated();
    assert.equal(readDefinition(JSON.stringify(rest)), 'missing format: the definition must carry "format": 1');
  });

  it('refuses a format it does not know', () => {
    assert.equal(readDefinition(JSON.stringify({ ...generated(), format: 2 })), 'unknown format 2');
  });

  it('refuses text that is no JSON, or lacks the scene or the question', () => {
    assert.match(String(readDefinition('{')), /not JSON/);
    const { scene: _scene, ...noScene } = generated();
    assert.match(String(readDefinition(JSON.stringify(noScene))), /scene/);
    const { question: _question, ...noQuestion } = generated();
    assert.match(String(readDefinition(JSON.stringify(noQuestion))), /question/);
  });
});
