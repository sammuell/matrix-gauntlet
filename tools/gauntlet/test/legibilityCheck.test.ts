import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createContext } from '../src/checks/context.ts';
import { legibility } from '../src/checks/legibility.ts';
import type { Element, Picture, Scene } from '../src/scene.ts';
import { build } from './helpers.ts';
import { orFlipPuzzle } from './puzzles.ts';

function element(overrides: Partial<Element> = {}): Element {
  return { region: 'whole', place: null, center: [50, 50], radius: 30, type: 'circle', size: 3, fill: 'white', lineStyle: 'solid', strokeWidth: 'thin', rotation: 0, ...overrides };
}

/** A scene with `picture` in the top left field and `options` as the options. */
function sceneWith(picture: Picture, options: readonly Picture[] = []): Scene {
  return { fields: [[picture, [], []], [[], [], []], [[], [], null]], options, separations: [] };
}

function errorsOn(scene: Scene | null): readonly string[] {
  const context = createContext(build(orFlipPuzzle()), 1);
  return legibility.run(scene === null ? context : context.withScene(scene)).filter((finding) => finding.severity === 'error').map((finding) => finding.message);
}

describe('legibility check', () => {
  it('skips a puzzle without a scene', () => {
    assert.deepEqual(errorsOn(null), []);
  });

  it('accepts a scene whose elements reach their minimum radius', () => {
    assert.deepEqual(errorsOn(sceneWith([element({ radius: 8 }), element({ radius: 16, lineStyle: 'dotted' })])), []);
  });

  it('rejects an element below its minimum radius, naming field, shape and limit', () => {
    const [message] = errorsOn(sceneWith([element({ radius: 15.9, lineStyle: 'dotted', type: 'triangle' })]));
    assert.match(message ?? '', /field 1,1/);
    assert.match(message ?? '', /triangle/);
    assert.match(message ?? '', /15\.9 px/);
    assert.match(message ?? '', /16 px/);
  });

  it('rejects an element of an option below its minimum radius', () => {
    const [message] = errorsOn(sceneWith([], [[], [element({ radius: 6.9 })]]));
    assert.match(message ?? '', /option B/);
  });

  it('lets a dot go down to 3 px', () => {
    assert.deepEqual(errorsOn(sceneWith([element({ type: 'dot', radius: 3 })])), []);
    assert.equal(errorsOn(sceneWith([element({ type: 'dot', radius: 2.9 })])).length, 1);
  });

  it('rejects a spiral line style and width the strokes cannot be counted in', () => {
    const spiral = (lineStyle: string, strokeWidth = 'thin'): Element => element({ type: 'pentagon', strokes: 4, lineStyle, strokeWidth });
    assert.deepEqual(errorsOn(sceneWith([spiral('longDash')])), []);
    assert.equal(errorsOn(sceneWith([spiral('shortDash')])).length, 1);
    assert.equal(errorsOn(sceneWith([spiral('dotted')])).length, 1);
    assert.equal(errorsOn(sceneWith([spiral('wavy', 'thick')])).length, 1);
  });

  it('rejects an outer figure that hides or crowds the inner one', () => {
    const inner = element({ region: 'inner', radius: 10 });
    const outer = (overrides: Partial<Element>): Element => element({ region: 'outer', radius: 40.5, ...overrides });
    assert.deepEqual(errorsOn(sceneWith([outer({}), inner])), []);
    assert.equal(errorsOn(sceneWith([outer({ type: 'triangle' }), inner])).length, 1);
    assert.equal(errorsOn(sceneWith([outer({ fill: 'black' }), inner])).length, 1);
    assert.equal(errorsOn(sceneWith([outer({ center: [30, 50] }), outer({ center: [70, 50] }), inner])).length, 1);
  });

  it('rejects a triangle spiral with an inner figure in its hole', () => {
    const inner = element({ region: 'inner', radius: 8 });
    assert.equal(errorsOn(sceneWith([element({ region: 'outer', type: 'triangle', strokes: 5 }), inner])).length, 1);
    assert.deepEqual(errorsOn(sceneWith([element({ region: 'outer', type: 'square', strokes: 5 }), inner])), []);
  });

  it('rejects a wrong option that differs from the solution only in a confusable shape', () => {
    // orFlipPuzzle's solution is option E.
    const options = (wrong: string, radius: number): readonly Picture[] => [[element({ type: wrong, radius })], [], [], [], [element({ type: 'hexagon', radius })]];
    assert.equal(errorsOn(sceneWith([], options('heptagon', 20))).length, 1);
    assert.deepEqual(errorsOn(sceneWith([], options('heptagon', 30))), []);
    assert.deepEqual(errorsOn(sceneWith([], options('square', 20))), []);
  });
});
