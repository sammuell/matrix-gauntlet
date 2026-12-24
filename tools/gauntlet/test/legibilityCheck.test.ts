import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createContext } from '../src/checks/context.ts';
import { readDefinition } from '../src/definition.ts';
import { legibility } from '../src/checks/legibility.ts';
import type { Element, Picture, Scene } from '../src/scene.ts';
import { MIN_ARROW_RADIUS, MIN_DART_RADIUS } from '../src/legibility.ts';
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

  it('rejects a spiral with more strokes than its radius leaves a hole for (IV/4)', () => {
    const definition = readDefinition(readFileSync(join(import.meta.dirname, 'fixtures', 'scenes', 'level-04-seed-4-spiral-strokes.json'), 'utf8'));
    assert.ok(typeof definition !== 'string', String(definition));
    const messages = errorsOn(definition.scene);
    assert.ok(messages.some((message) => /12 strokes on a pentagon spiral of radius 15 leave no hole: at most 5/.test(message)), messages.join('\n'));
  });

  it('rejects a lens or teardrop divided into more than 6 pieces: its pieces across the narrow side are slivers', () => {
    const divided = (type: string, sectorPieces: number): Element => element({ type, sectorPieces, sectors: 1, sectorStart: 0 });
    for (const type of ['lens', 'teardrop']) {
      const [message] = errorsOn(sceneWith([divided(type, 7)]));
      assert.match(message ?? '', new RegExp(`a ${type} divided into 7 pieces: at most 6`));
      assert.deepEqual(errorsOn(sceneWith([divided(type, 6)])), []);
    }
    assert.deepEqual(errorsOn(sceneWith([divided('circle', 8)])), []);
  });

  it('rejects an arrow or a dart below its minimum radius, accepts it at the minimum', () => {
    for (const [type, radius] of [['arrow', MIN_ARROW_RADIUS], ['dart', MIN_DART_RADIUS]] as const) {
      assert.equal(errorsOn(sceneWith([element({ type, radius: radius - 1 })])).length, 1, type);
      assert.deepEqual(errorsOn(sceneWith([element({ type, radius })])), [], type);
    }
  });

  it('accepts a black arrow or dart down to 7 px, rejects a white or gray one below its fill limit', () => {
    for (const type of ['arrow', 'dart']) {
      for (const radius of [7, 11]) assert.deepEqual(errorsOn(sceneWith([element({ type, radius, fill: 'black' })])), [], `black ${type} at ${radius} px`);
      for (const fill of ['white', 'gray']) assert.equal(errorsOn(sceneWith([element({ type, radius: 11, fill })])).length, 1, `${fill} ${type} at 11 px`);
      assert.equal(errorsOn(sceneWith([element({ type, radius: 7 - 1, fill: 'black' })])).length, 1, `black ${type} below 7 px`);
    }
  });

  it('accepts generated VI/7, whose arrows below 12 px are black, and rejects it once they are white', () => {
    const definition = readDefinition(readFileSync(join(import.meta.dirname, 'fixtures', 'scenes', 'level-06-seed-7-black-arrow.json'), 'utf8'));
    assert.ok(typeof definition !== 'string', String(definition));
    const { scene } = definition;
    assert.ok([...scene.fields.flat(), ...scene.options].flat().some((drawn) => drawn !== null && drawn.type === 'arrow' && drawn.radius < MIN_ARROW_RADIUS), 'an arrow below the fill limit');
    assert.deepEqual(errorsOn(scene), []);
    const white = (picture: Picture | null): Picture | null => picture?.map((drawn) => ({ ...drawn, fill: 'white' })) ?? null;
    assert.ok(errorsOn({ ...scene, fields: scene.fields.map((row) => row.map(white)), options: scene.options.map((picture) => white(picture) ?? []) }).length > 0);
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

  it('counts the strokes a later outer stroke leaves out toward the hole', () => {
    const spiral = (outerStroke: number): Element => element({ type: 'pentagon', radius: 15, strokes: 3, outerStroke });
    assert.deepEqual(errorsOn(sceneWith([spiral(3)])), []);
    assert.match(errorsOn(sceneWith([spiral(4)]))[0] ?? '', /leave no hole/);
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
    assert.equal(errorsOn(sceneWith([element({ region: 'outer', type: 'triangle', strokes: 5, radius: 45 }), inner])).length, 1);
    assert.deepEqual(errorsOn(sceneWith([element({ region: 'outer', type: 'square', strokes: 5 }), inner])), []);
  });

  it('rejects a wrong option that differs from the solution only in a confusable shape', () => {
    // orFlipPuzzle's solution is option E.
    const options = (wrong: string, radius: number): readonly Picture[] => [[element({ type: wrong, radius })], [], [], [], [element({ type: 'hexagon', radius })]];
    assert.equal(errorsOn(sceneWith([], options('heptagon', 20))).length, 1);
    assert.deepEqual(errorsOn(sceneWith([], options('heptagon', 30))), []);
    assert.deepEqual(errorsOn(sceneWith([], options('square', 20))), []);
  });

  it('rejects an element on a same-colored filled area of an earlier element without a halo', () => {
    const sectors = element({ radius: 40, type: 'heptagon', sectors: 4, sectorStart: 0 });
    const dot = element({ type: 'dot', radius: 5, fill: 'black', center: [60, 40], strokeWidth: 'thin' });
    const [message] = errorsOn(sceneWith([sectors, dot]));
    assert.match(message ?? '', /field 1,1/);
    assert.match(message ?? '', /halo/);
    assert.deepEqual(errorsOn(sceneWith([sectors, { ...dot, halo: true }])), []);
  });

  it('rejects a black figure on a black figure without a halo, and accepts what lies apart, is white or is on a spiral', () => {
    const black = element({ radius: 20, fill: 'black', center: [30, 50] });
    assert.equal(errorsOn(sceneWith([black, { ...black, type: 'square', center: [50, 50] }])).length, 1);
    assert.deepEqual(errorsOn(sceneWith([black, { ...black, center: [80, 50], radius: 7 }])), []);
    assert.deepEqual(errorsOn(sceneWith([black, { ...black, center: [50, 50], fill: 'white' }])), []);
    assert.deepEqual(errorsOn(sceneWith([element({ radius: 45, strokes: 3, type: 'square', fill: 'black' }), { ...black, center: [50, 50] }])), []);
  });

  it('lets the placed elements of one layer stand close together: only an earlier layer needs a halo between', () => {
    const dot = element({ type: 'dot', radius: 5, fill: 'black', size: 4, place: 'grid3x3:0', center: [20, 20] });
    assert.deepEqual(errorsOn(sceneWith([dot, { ...dot, place: 'grid3x3:1', center: [31, 20] }])), []);
  });

  it('counts strokes and the halo width when telling whether two elements meet', () => {
    // Circumcircles 1 px apart: the medium strokes (1.25 px each side) and the halo width (2 px) close the gap.
    const black = element({ radius: 20, fill: 'black', center: [20, 50], strokeWidth: 'medium' });
    assert.equal(errorsOn(sceneWith([black, { ...black, center: [61, 50] }])).length, 1);
    assert.deepEqual(errorsOn(sceneWith([black, { ...black, center: [70, 50] }])), []);
  });
});

describe('strokes in a picture', () => {
  const stroke = (y: number): Element => element({ type: 'stroke', fill: 'none', strokeWidth: 'medium', center: [50, y], radius: 30, ends: [[20, y], [80, y]] });

  it('rejects two that are too close to tell apart, and takes two that stand apart', () => {
    assert.match(errorsOn(sceneWith([stroke(40), stroke(45)]))[0] ?? '', /strokes too close to tell apart/);
    assert.deepEqual(errorsOn(sceneWith([stroke(40), stroke(60)])), []);
  });
});
