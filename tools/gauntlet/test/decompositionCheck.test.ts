import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readDefinition } from '../src/definition.ts';
import { describe, it } from 'node:test';
import { createContext } from '../src/checks/context.ts';
import { decomposition } from '../src/checks/decomposition.ts';
import type { Element, Picture, Scene } from '../src/scene.ts';
import { build } from './helpers.ts';
import { orFlipPuzzle } from './puzzles.ts';

function element(place: number, overrides: Partial<Element> = {}): Element {
  const centers: readonly (readonly [number, number])[] = [[27.5, 27.5], [72.5, 27.5], [72.5, 72.5], [27.5, 72.5]];
  return { region: 'whole', place: `corners4:${place}`, center: centers[place] ?? [0, 0], radius: 15.5, type: 'teardrop', size: 3, fill: 'white', lineStyle: 'solid', strokeWidth: 'medium', rotation: 0, ...overrides };
}

function sceneWith(picture: Picture, options: readonly Picture[] = []): Scene {
  return { fields: [[picture, [], []], [[], [], []], [[], [], null]], options, separations: [] };
}

function errorsOn(scene: Scene | null): readonly string[] {
  const context = createContext(build(orFlipPuzzle()), 1);
  return decomposition.run(scene === null ? context : context.withScene(scene)).filter((finding) => finding.severity === 'error').map((finding) => finding.message);
}

const small = { size: 1, radius: 9.5 };

describe('decomposition check', () => {
  it('skips a puzzle without a scene', () => {
    assert.deepEqual(errorsOn(null), []);
  });

  it('accepts overlaid layers told apart by size, and options that look different', () => {
    const field = [element(0), element(1), element(0, small)];
    assert.deepEqual(errorsOn(sceneWith(field, [[element(0)], [element(0, small)], [element(1), element(1, small)]])), []);
  });

  it('rejects a field where two layers draw the same element on one place, since the field splits into its layers in several ways', () => {
    const [message] = errorsOn(sceneWith([element(2), element(3), element(2)]));
    assert.match(message ?? '', /field 1,1/);
    assert.match(message ?? '', /corners4:2/);
  });

  it('rejects options whose drawn pictures look the same, naming both (VII/1)', () => {
    const b = [0, 1, 2].map((place) => element(place)).concat([3].map((place) => element(place, small)));
    const d = [1, 0, 2].map((place) => element(place)).concat([element(3, small)]);
    const messages = errorsOn(sceneWith([], [b, [element(0)], d]));
    assert.ok(messages.some((message) => /option A/.test(message) && /option C/.test(message)), messages.join('\n'));
  });

  it('rejects golden VII/1 as it was drawn before overlaid layers had their own looks: two overlaid layers of equal teardrops, options B to F alike', () => {
    const definition = readDefinition(readFileSync(join(import.meta.dirname, 'fixtures', 'scenes', 'level-07-seed-1-overlay.json'), 'utf8'));
    assert.ok(typeof definition !== 'string', String(definition));
    const messages = errorsOn(definition.scene);
    assert.ok(messages.some((message) => /option B and option C look the same/.test(message)), messages.join('\n'));
  });
});
