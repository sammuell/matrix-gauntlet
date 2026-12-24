import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHECKS, runChecks } from '../src/checks/index.ts';
import { createContext } from '../src/checks/context.ts';
import { legibility } from '../src/checks/legibility.ts';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly, withTurnedShapes } from '../src/generator/draft.ts';
import { generate, GenerateFailure, STAGES, type Stage } from '../src/generator/generate.ts';
import { CHECK_NAMES, type CheckName } from '../src/checks/types.ts';
import { levelOfPins, parsePins } from '../src/generator/pins.ts';
import { BASE_SHAPES, DIRECTIONAL_SHAPES } from '../src/generator/pools.ts';
import { drawScene } from '../src/generator/scene.ts';
import { radiusOf } from '../src/generator/fieldGeometry.ts';
import { SPIRAL_STROKE_CAPS, spiralGap, spiralMaxStrokes } from '../src/legibility.ts';
import { randomFrom } from '../src/generator/random.ts';
import { spiralGapOf } from '../src/render/shapes.ts';
import { solutionBlock } from '../src/generator/solution.ts';
import { explanationOf } from '../src/explanation/explanation.ts';
import { formatValue } from '../src/features.ts';
import { optionValue } from '../src/model.ts';
import { isStrokeLayout, STROKE_LAYOUT_NAMES, type StrokeLayoutName } from '../src/layouts.ts';
import { fromPlaces, toPlaces } from '../src/bits.ts';
import { figureCatalog, isStrokeOverlay } from '../src/strokeFigures.ts';
import { parseRuleId } from '../src/rules/id.ts';
import { run } from '../src/gauntlet.ts';
import type { Level } from '../src/level.ts';
import { fakeIo } from './io.ts';
import { WORK_WEIGHTS } from '../src/workMeter.ts';

const FIELD_SIZE = 100;
const LEVELS: readonly Level[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Level X fails some seeds by design (test/gate.ts holds its bar): these seeds succeed; a change to the draw may need others. */
function smokeSeed(level: Level): number {
  return level === 10 ? 0 : 7;
}

describe('generate', () => {
  for (const level of LEVELS) {
    it(`draws a puzzle of level ${level} that the verifier accepts`, () => {
      const { puzzle } = generate({ level, seed: smokeSeed(level) });
      assert.equal(puzzle.level, level);
      assert.deepEqual(runChecks(puzzle, 1).filter((finding) => finding.severity === 'error'), []);
    });
  }

  it('carries the placement of a count layer into the puzzle', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@count'], fillOrder: 'bottomRightByRow' });
    const { puzzle } = generate({ level: 4, seed: 2, pins });
    assert.equal(puzzle.features.find((feature) => feature.name === 'count')?.placement, 'bottomRightByRow');
  });

  it('carries the constant line style into the puzzle', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@count'], lineStyle: 'longDash' });
    assert.equal(generate({ level: 3, seed: 2, pins }).puzzle.lineStyle, 'longDash');
  });

  it('returns a scene the legibility check passes, on every level', () => {
    for (let level = 1; level <= 10; level++) {
      const { puzzle, scene } = generate({ level: level as Level, seed: smokeSeed(level as Level) });
      assert.deepEqual(legibility.run(createContext(puzzle, 1).withScene(scene)), [], `level ${level}`);
    }
  });

  it('draws the same puzzle from the same seed', () => {
    const first = generate({ level: 4, seed: 11 });
    const second = generate({ level: 4, seed: 11 });
    assert.deepEqual(first.puzzle, second.puzzle);
  });

  it('draws a scene without elements on the "?" and the hidden field, and one picture per option', () => {
    const { blueprint, puzzle } = generate({ level: 8, seed: 5 });
    const scene = drawScene(randomFrom(1), blueprint, puzzle);
    assert.equal(scene.fields[puzzle.question.row]?.[puzzle.question.column], null);
    const hidden = puzzle.hidden[0];
    if (hidden !== undefined) assert.equal(scene.fields[hidden.row]?.[hidden.column], null);
    assert.equal(scene.options.length, puzzle.options.length);
  });

  it('draws the 4 size grades from 0.4 to 0.9 of the place, each a fixed ratio larger than the last', () => {
    const place = 1000;
    const radii = [1, 2, 3, 4].map((grade) => radiusOf(grade, place));
    assert.equal(radii[0], 200);
    assert.equal(radii[3], 450);
    const ratios = radii.slice(1).map((radius, index) => radius / (radii[index] ?? 1));
    for (const ratio of ratios) assert.ok(Math.abs(ratio - (ratios[0] ?? 0)) < 0.01, ratios.join(', '));
  });

  it('places every element inside the usable area of its field, with a radius from its size grade', () => {
    for (const level of LEVELS) {
      const { blueprint, puzzle } = generate({ level, seed: smokeSeed(level) });
      const scene = drawScene(randomFrom(1), blueprint, puzzle);
      const elements = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()];
      for (const element of elements) {
        const [x, y] = element.center;
        assert.ok(element.radius > 0, `radius ${element.radius}`);
        assert.ok(x - element.radius >= 0 && x + element.radius <= FIELD_SIZE, `x ${x} r ${element.radius} on level ${level}`);
        assert.ok(y - element.radius >= 0 && y + element.radius <= FIELD_SIZE, `y ${y} r ${element.radius} on level ${level}`);
      }
    }
  });

  /** Every element of the fields of scenes drawn from the blueprint, with `noise` in place of the drawn one. */
  function elementsDrawn(level: Level, layers: readonly string[], noise: string | null): readonly { readonly type: string }[] {
    const pins = parsePins({ layers });
    return Array.from({ length: 30 }, (_unused, seed) => seed).flatMap((seed) => {
      const blueprint = { ...drawBlueprint({ level, seed, pins }, randomFrom(seed)), noise };
      const features = drawFeatures(randomFrom(seed), blueprint);
      assert.ok(features);
      const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      return scene.fields.flat().flatMap((picture) => picture ?? []);
    });
  }

  it('draws rotation noise only on directional shapes', () => {
    for (const element of elementsDrawn(2, ['progression(start=free,step=1)/row@count'], 'rotationPerField')) assert.ok(DIRECTIONAL_SHAPES.includes(element.type), element.type);
  });

  it('draws a rotation progression only on directional shapes', () => {
    const layers = ['progression(start=free,step=1)/row@rotation', 'progression(start=free,step=1)/row@count'];
    // The count layer of the other region is dots, which carry only their count.
    const shapes = elementsDrawn(4, layers, null).filter((element) => element.type !== 'dot');
    assert.ok(shapes.length > 0);
    for (const element of shapes) assert.ok(DIRECTIONAL_SHAPES.includes(element.type), element.type);
  });

  it('writes on rotation noise the directional shapes it turns', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@count'] });
    let seen = 0;
    for (let seed = 0; seed < 10; seed++) {
      const blueprint = { ...drawBlueprint({ level: 2, seed, pins }, randomFrom(seed)), noise: 'rotationPerShape' };
      const features = drawFeatures(randomFrom(seed), blueprint);
      assert.ok(features);
      const puzzle = withSolutionOnly(blueprint, features, null);
      const shapes = withTurnedShapes(puzzle, drawScene(randomFrom(seed), blueprint, puzzle)).features.find((feature) => feature.role === 'noise')?.shapes ?? [];
      for (const shape of shapes) assert.ok(DIRECTIONAL_SHAPES.includes(shape), shape);
      seen += shapes.length;
    }
    assert.ok(seen > 0);
  });

  it('lists the directional shapes by name: polygons with more corners never turn', () => {
    assert.deepEqual([...DIRECTIONAL_SHAPES].sort(), ['arrow', 'dart', 'teardrop', 'triangle']);
    assert.ok(DIRECTIONAL_SHAPES.every((shape) => BASE_SHAPES.includes(shape)));
  });

  it('writes on a rotation feature the shapes the scene turns', () => {
    let seen = 0;
    for (let seed = 0; seed < 6; seed++) {
      const { puzzle, scene } = generate({ level: 5, seed, pins: parsePins({ layers: ['progression(start=free,step=1)/row@rotation'] }), history: null, avoid: {} });
      const turned = [...new Set([...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()].filter((element) => element.rotation % 360 !== 0).map((element) => element.type))].sort();
      const rotation = puzzle.features.find((feature) => feature.attribute === 'rotation');
      assert.deepEqual(rotation?.shapes, turned, `seed ${seed}`);
      seen += turned.length;
    }
    assert.ok(seen > 0);
  });

  it('winds every spiral of a scene on one shape whose stroke cap holds all its strokes', () => {
    const pins = parsePins({ layers: ['progression(across=1,down=1)/matrix@spiral', 'progression(start=free,step=1)/row@count'] });
    for (let seed = 0; seed < 30; seed += 1) {
      const { blueprint, puzzle } = generate({ level: 4, seed, pins });
      const scene = drawScene(randomFrom(seed), blueprint, puzzle);
      const spirals = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()].filter((element) => element.strokes !== undefined);
      assert.equal(new Set(spirals.map((element) => element.type)).size, 1, `seed ${seed}`);
      for (const element of spirals) assert.ok((element.strokes ?? 0) <= (SPIRAL_STROKE_CAPS[element.type] ?? 0), `${element.strokes} strokes on a ${element.type} spiral, seed ${seed}`);
    }
  });

  it('winds no spiral past what its radius leaves a hole for (IV/4)', () => {
    const { scene } = generate({ level: 4, seed: 4 });
    const spirals = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()].filter((element) => element.strokes !== undefined);
    const gap = spiralGap(spirals.map((element) => element.lineStyle));
    for (const element of spirals) assert.ok((element.strokes ?? 0) <= spiralMaxStrokes(element.type, element.radius, gap), `${element.strokes} strokes on a ${element.type} spiral of radius ${element.radius}`);
  });

  it('winds every spiral with the gap render draws it with: 8 px for a wavy spiral', () => {
    const pins = parsePins({ layers: ['progression(across=1,down=1)/matrix@spiral', 'progression(start=free,step=1)/row@count'], lineStyle: 'wavy' });
    for (let seed = 0; seed < 10; seed += 1) {
      const { scene } = generate({ level: 4, seed, pins });
      const spirals = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()].filter((element) => element.strokes !== undefined);
      assert.ok(spirals.length > 0, `seed ${seed}`);
      const gap = spiralGapOf(spirals);
      assert.equal(gap, 8);
      for (const element of spirals) assert.ok((element.strokes ?? 0) <= spiralMaxStrokes(element.type, element.radius, gap), `${element.strokes} strokes on a ${element.type} spiral of radius ${element.radius}, seed ${seed}`);
    }
  });

  it('names for every option the layers it gets correct and the layers it misses', () => {
    const generated = generate({ level: 5, seed: 2 });
    const { puzzle } = generated;
    const block = solutionBlock(generated);
    const layers = block.layers.map((layer) => layer.feature).sort();
    for (const option of block.options) assert.deepEqual([...option.correct, ...option.missed.map((miss) => miss.layer)].sort(), layers);
    assert.deepEqual(block.options[puzzle.answer]?.missed, []);
  });

  it('states for every miss only the layer and the value, never a guessed reasoning error', () => {
    const misses = solutionBlock(generate({ level: 5, seed: 2 })).options.flatMap((option) => option.missed);
    assert.ok(misses.length > 0);
    for (const miss of misses) assert.deepEqual(Object.keys(miss).sort(), ['layer', 'value']);
  });

  it('shows the solution line along the scope of a rule that needs the whole matrix', () => {
    // distributeThree is a matrix-form rule; its column used to be printed as the row of the "?".
    const pins = parsePins({ layers: ['distributeThree/column@size'], question: '1,2', hidden: 'none' });
    const generated = generate({ level: 5, seed: 1, pins });
    const { puzzle } = generated;
    const [layer] = puzzle.features;
    const solution = puzzle.options[puzzle.answer];
    assert.ok(layer && solution);
    const column = [0, 1, 2].map((row) => (row === 1 ? optionValue(solution, layer.name) : layer.values[row]?.[2]));
    assert.deepEqual(solutionBlock(generated).layers[0]?.solutionLine, column.map((value) => formatValue(layer.kind, value ?? Number.NaN)));
  });

  it('lists the visible lines on which a rule that needs the whole matrix still holds', () => {
    const pins = parsePins({ layers: ['distributeThree/column@size'], question: '1,2', hidden: '0,0' });
    assert.deepEqual(solutionBlock(generate({ level: 5, seed: 1, pins })).hidden?.visibleLines['size'], [{ scope: 'column', number: 2 }]);
  });
});

describe('generate command', () => {
  it('prints the puzzle as JSON and keeps it as the state', () => {
    const io = fakeIo({});
    assert.equal(run(['generate', '--level', '3', '--seed', '5'], io), 0);
    const printed = JSON.parse(io.output) as { seed: number; level: number; scene: unknown; solution: { layers: unknown[] } };
    assert.equal(printed.seed, 5);
    assert.equal(printed.level, 3);
    assert.ok(printed.solution.layers.length > 0);
    assert.ok(io.written.has('last.json'));
  });

  it('writes what it prints to the puzzle file, for render to read without a redirect', () => {
    const io = fakeIo({});
    run(['generate', '--level', '2', '--seed', '3'], io);
    assert.equal(io.written.get('puzzle.json'), io.output);
  });

  it('avoids the question of the previous puzzle, and prints separations instead of an anchor', () => {
    const first = fakeIo({});
    run(['generate', '--level', '6', '--seed', '1'], first);
    const second = fakeIo({ 'last.json': first.written.get('last.json') ?? '' });
    run(['generate', '--level', '6', '--seed', '2'], second);
    const a = JSON.parse(first.output) as { anchor?: string; question: unknown; scene: { separations: unknown[] } };
    const b = JSON.parse(second.output) as { question: unknown };
    assert.equal(a.anchor, undefined);
    assert.ok(Array.isArray(a.scene.separations));
    assert.notDeepEqual(a.question, b.question);
  });

  it('treats an unreadable state file as no history', () => {
    const io = fakeIo({ 'last.json': 'not json' });
    assert.equal(run(['generate', '--level', '2', '--seed', '3'], io), 0);
  });

  it('fails with a message that names an impossible pin', () => {
    const io = fakeIo({});
    assert.equal(run(['generate', '--layer', 'nonsense@count'], io), 1);
    assert.match(io.output, /--layer "nonsense@count"/);
  });

  it('places the count of the printed scene by the pin --fill-order', () => {
    const io = fakeIo({});
    assert.equal(run(['generate', '--layer', 'progression(start=free,step=1)/row@count', '--level', '2', '--fill-order', 'topLeftByRow', '--seed', '4'], io), 0);
    const printed = JSON.parse(io.output) as { scene: { fields: ({ place: string }[] | null)[][] } };
    for (const picture of printed.scene.fields.flat()) {
      if (picture !== null) assert.deepEqual(picture.map((element) => element.place), picture.map((_element, index) => `grid3x3:${index}`));
    }
  });

  it('needs a level unless a pin sets it', () => {
    const io = fakeIo({});
    assert.equal(run(['generate'], io), 1);
    assert.match(io.output, /--level is required/);
  });

  it('draws after a wrong answer without the rule type just explained', () => {
    // Seeds 6 and 7 both draw the novelty "latin" on level III, unless the previous one is avoided.
    const first = fakeIo({});
    run(['generate', '--level', '3', '--seed', '6'], first);
    const next = (...after: string[]) => {
      const io = fakeIo({ 'last.json': first.written.get('last.json') ?? '' });
      assert.equal(run(['generate', '--level', '3', '--seed', '7', ...after], io), 0);
      return JSON.parse(io.output) as { novelty: { kind: string; name: string }; notes: string[] };
    };
    const { novelty: before } = JSON.parse(first.output) as { novelty: { kind: string; name: string } };
    assert.deepEqual(next().novelty, before, 'the seeds no longer draw the same rule type: choose others');
    const after = next('--after', 'wrong');
    assert.deepEqual(after.notes, []);
    assert.notEqual(after.novelty.name, before.name);
  });
});

describe('try command', () => {
  it('says to run generate first when there is no state', () => {
    const io = fakeIo({});
    assert.equal(run(['try', 'constant/row@count'], io), 1);
    assert.match(io.output, /no previous puzzle; run `generate` first/);
  });

  it('judges an idea about a layer of the previous puzzle', () => {
    const first = fakeIo({});
    run(['generate', '--level', '3', '--seed', '16'], first);
    const printed = JSON.parse(first.output) as { solution: { layers: { feature: string; rule: string }[] } };
    const layer = printed.solution.layers.find((candidate) => !candidate.rule.endsWith('/matrix'));
    if (layer === undefined) throw new Error('the puzzle of this seed changed: it needs a layer with a rule by line');
    const io = fakeIo({ 'last.json': first.written.get('last.json') ?? '' });
    assert.equal(run(['try', `${layer.rule}@${layer.feature}`], io), 0);
    assert.match(io.output, /holds: yes/);
    assert.match(io.output, /counter-rule: no/);
  });

  it('reports an idea outside the rule set as not verifiable', () => {
    const first = fakeIo({});
    run(['generate', '--level', '3', '--seed', '16'], first);
    const printed = JSON.parse(first.output) as { solution: { layers: { feature: string }[] } };
    const io = fakeIo({ 'last.json': first.written.get('last.json') ?? '' });
    run(['try', `nonsense/row@${printed.solution.layers[0]?.feature ?? ''}`], io);
    assert.match(io.output, /not verifiable/);
  });
});

describe('a failed generation', () => {
  /** Level X seed 16 fails stages and checks before it has used this much work, on every machine. */
  function drawFailure(): GenerateFailure {
    try {
      generate({ level: 10, seed: 16, workBudget: 2_000_000 });
    } catch (error) {
      if (error instanceof GenerateFailure) return error;
      throw error;
    }
    throw new Error('expected a GenerateFailure');
  }
  const failure = drawFailure();

  it('keeps stage failures and check failures apart', () => {
    const { stageFailures, checkFailures } = failure;
    assert.ok([...stageFailures.keys()].every((key) => (STAGES as readonly string[]).includes(key)));
    assert.ok([...checkFailures.keys()].every((key) => (CHECK_NAMES as readonly string[]).includes(key)));
  });

  it('counts stages and checks of the same name together', () => {
    const counts = failure.failureCounts();
    for (const [key, count] of counts) {
      const parts = (failure.stageFailures.get(key as Stage) ?? 0) + (failure.checkFailures.get(key as CheckName) ?? 0);
      assert.equal(count, parts, key);
    }
    assert.equal(counts.size, new Set([...failure.stageFailures.keys(), ...failure.checkFailures.keys()]).size);
  });

  it('names the most frequent failure over stages and checks together', () => {
    const counts = failure.failureCounts();
    assert.equal(counts.get(failure.mostFrequentFailure ?? 'values'), Math.max(...counts.values()));
  });
});

describe('a draft whose matrix fails a check', () => {
  // The hidden field on the line of the "?" fails a check of the matrix on every draft of values.
  const pins = parsePins({ layers: ['setOperation(op=xor)/row@places'], question: '2,2', hidden: '2,0' });
  function failure(): GenerateFailure {
    try {
      generate({ level: 6, seed: 1, pins });
    } catch (error) {
      if (error instanceof GenerateFailure) return error;
      throw error;
    }
    throw new Error('expected a GenerateFailure');
  }
  const failed = failure();
  const matrixChecks = new Set(CHECKS.filter((check) => check.dependsOn === 'matrix').map((check) => check.name));

  it('draws no options: only checks of the matrix fail, and no option stage', () => {
    assert.equal(failed.stageFailures.get('options') ?? 0, 0);
    assert.equal(failed.stageFailures.get('search') ?? 0, 0);
    assert.ok([...failed.checkFailures.keys()].every((name) => matrixChecks.has(name)), [...failed.checkFailures.keys()].join(', '));
  });

  it('counts only the first check that blocks each draft', () => {
    assert.equal(failed.checkFailures.size, 1, [...failed.checkFailures.keys()].join(', '));
  });
});

describe('what ends a generation', () => {
  function failureOf(request: Parameters<typeof generate>[0]): GenerateFailure {
    try {
      generate(request);
    } catch (error) {
      if (error instanceof GenerateFailure) return error;
      throw error;
    }
    throw new Error('expected a GenerateFailure');
  }

  it('is the work budget once the solver has used it up, the same on every machine', () => {
    const failure = failureOf({ level: 10, seed: 4, workBudget: 1000 });
    assert.equal(failure.endedBy, 'work');
    assert.ok(failure.workUsed > 1000);
    assert.equal(failureOf({ level: 10, seed: 4, workBudget: 1000 }).workUsed, failure.workUsed);
  });

  it('is the cutoff once the time limit has passed, which a limit of 0 ms forces on every machine', () => {
    assert.equal(failureOf({ level: 1, seed: 1, timeLimitMs: 0 }).endedBy, 'cutoff');
  });

  it('is the attempts when every loop runs out first', () => {
    // No option draw succeeds for a pinned type at level I, so the loops run out within milliseconds.
    const failure = failureOf({ level: 1, seed: 1, pins: parsePins({ layers: ['constant/row@type'] }) });
    assert.equal(failure.endedBy, 'attempts');
  });

  it('reports the assignments of each kind behind the work, on success and on failure', () => {
    const success = generate({ level: 1, seed: 1 });
    assert.equal(success.workUsed, success.assignments.line * WORK_WEIGHTS.line + success.assignments.matrix * WORK_WEIGHTS.matrix);
    assert.ok(success.assignments.line > 0);
    const failure = failureOf({ level: 10, seed: 4, workBudget: 1000 });
    assert.equal(failure.workUsed, failure.assignments.line * WORK_WEIGHTS.line + failure.assignments.matrix * WORK_WEIGHTS.matrix);
  });

  it('reports the work of a success, the same for the same request', () => {
    const first = generate({ level: 1, seed: 1 });
    const second = generate({ level: 1, seed: 1 });
    assert.ok(first.workUsed > 0);
    assert.equal(second.workUsed, first.workUsed);
    assert.deepEqual(second.puzzle, first.puzzle);
  });
});

describe('a pinned outer end', () => {
  const PINS = parsePins({ layers: ['progression(across=1,down=1)/matrix@spiral:outer'] });

  it('gives a puzzle that names the end and that its number of strokes does not undermine', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const { puzzle, findings } = generate({ level: 2, seed, pins: PINS });
      assert.equal(puzzle.features[0]?.end, 'outer', `seed ${seed}`);
      const onStrokes = findings.filter((finding) => finding.subject === 'spiral.strokes' && finding.severity === 'error');
      assert.deepEqual(onStrokes, [], `seed ${seed}`);
    }
  });
});

describe('pinned two-ended spirals', () => {
  const PINS = ['progression(across=1,down=1)/matrix@spiral:inner', 'progression(start=free,step=-1)/row@spiral:outer'];

  it('give verified puzzles whose options never cross the ends', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { puzzle } = generate({ level: 4, seed, pins: parsePins({ layers: PINS }) });
      assert.deepEqual(puzzle.features.map((feature) => feature.name), ['spiral', 'spiral2']);
      for (const option of puzzle.options) assert.ok((option.get('spiral2') ?? 0) <= (option.get('spiral') ?? 0), `seed ${seed}`);
    }
  });
});

describe('drawn puzzles with a line style rule on the spiral', () => {
  /** Seeds whose blueprint puts a line style rule on the spiral; the second also has a stroke width rule there. */
  const DRAWN: readonly { readonly level: Level; readonly seed: number; readonly width: boolean }[] = [
    { level: 5, seed: 349, width: false },
    { level: 6, seed: 4437, width: true },
  ];

  for (const { level, seed, width } of DRAWN) {
    it(`level ${level} seed ${seed} verifies and draws one spiral shape`, () => {
      const { blueprint, scene } = generate({ level, seed });
      const carriers = blueprint.layers.map((layer) => layer.carrier);
      assert.ok(carriers.includes('spiral') && carriers.includes('lineStyle'), carriers.join());
      assert.equal(carriers.includes('strokeWidth'), width);
      const pictures = [...scene.fields.flat().filter((picture) => picture !== null), ...scene.options];
      const spirals = pictures.map((picture) => picture.filter((element) => element.strokes !== undefined));
      for (const spiral of spirals) assert.equal(spiral.length, 1);
      assert.equal(new Set(spirals.map(([spiral]) => spiral?.type)).size, 1);
    });
  }
});

describe('drawn puzzles with spiral ends', () => {
  it('verify with inner, outer and both ends, and never have more than 3 features', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100 && seen.size < 3; seed++) {
      const { blueprint, puzzle } = generate({ level: 5, seed });
      assert.ok(puzzle.features.filter((feature) => feature.role === 'layer').length <= 3);
      const ends = blueprint.layers.flatMap((layer) => (layer.end === null ? [] : [layer.end])).join('+');
      if (ends !== '') seen.add(ends);
    }
    assert.deepEqual([...seen].sort(), ['inner', 'inner+outer', 'outer']);
  });
});

const operationOnRays = (op: string, direction = 'row'): string => `setOperation(op=${op})/${direction}@places:rays`;
/** The operators with the level each appears on. */
const OPERATORS: readonly (readonly [string, Level])[] = [['or', 5], ['and', 5], ['xor', 6], ['firstErasedBySecond', 6], ['secondErasedByFirst', 6]];

describe('a drawn set operation on strokes', () => {
  const drawn = ([5, 6, 7, 8, 9, 10] as const).flatMap((level) =>
    Array.from({ length: 300 }, (_unused, seed) => drawBlueprint({ level, seed }, randomFrom(seed))),
  );
  const onStrokes = drawn.filter((blueprint) => blueprint.arrangement !== 'strokeOverlay' && blueprint.layers.some((layer) => isStrokeLayout(layer.layout)));

  it('is the single layer of its puzzle, with solid lines and no noise, and only as the novelty', () => {
    for (const { level, novelty, arrangement, layers, noise, lineStyle } of onStrokes) {
      const [layer] = layers;
      assert.equal(layers.length, 1, `level ${level}`);
      assert.deepEqual([arrangement, noise, lineStyle], ['single', null, 'solid']);
      assert.equal(novelty?.kind, 'rule');
      assert.equal(parseRuleId(layer?.rule ?? '').family, 'setOperation');
    }
  });

  it('is drawn on the levels of its operators alone, on each layout', () => {
    assert.deepEqual([...new Set(onStrokes.map((blueprint) => blueprint.level))], [5, 6]);
    assert.deepEqual(new Set(onStrokes.map((blueprint) => blueprint.layers[0]?.layout)), new Set(STROKE_LAYOUT_NAMES));
  });
});

describe('a pinned set operation on rays', () => {
  for (const [op, level] of OPERATORS) {
    it(`gives a puzzle of ${op} on each of 20 seeds, with 8 options and one layer`, () => {
      for (let seed = 0; seed < 20; seed++) {
        const { puzzle } = generate({ level, seed, pins: parsePins({ layers: [operationOnRays(op, seed % 2 === 0 ? 'row' : 'column')] }) });
        assert.equal(puzzle.features.length, 1, `seed ${seed}`);
        assert.equal(puzzle.options.length, 8, `seed ${seed}`);
        assert.deepEqual(runChecks(puzzle, 1).filter((finding) => finding.severity === 'error'), []);
      }
    });
  }

  it('is explained with lines', () => {
    const generated = generate({ level: 6, seed: 3, pins: parsePins({ layers: [operationOnRays('xor')] }) });
    const explained = explanationOf(solutionBlock(generated));
    assert.match(explained, /\*\*Lines:\*\* .*it has a line wherever exactly one of them has one/);
  });

  it('leaves every other puzzle of one layer at 4 options', () => {
    assert.equal(generate({ level: 4, seed: 2, pins: parsePins({ layers: ['progression(start=free,step=1)/row@count'] }) }).puzzle.options.length >= 4, true);
    assert.equal(generate({ level: 1, seed: 7 }).puzzle.options.length, 4);
  });

  it('rejects any other rule on a stroke layout, naming the pin', () => {
    for (const layer of ['setOperation(op=nor)/row@places:rays', 'setOperation(op=or,post=mirrorTopBottom)/row@places:squareBlock', 'latin(orientation=rising)/matrix@places:diagonalBox', 'constant/diagonal@places:rays']) {
      assert.throws(() => parsePins({ layers: [layer] }), (error: Error) => error.message.includes(`--layer "${layer}"`), layer);
    }
    assert.throws(() => parsePins({ layers: ['setOperation(op=or)/row@symbols:rays'] }), /--layer/);
  });

  it('rejects a layer beside a stroke figure, naming the pin', () => {
    const layers = [operationOnRays('xor'), 'progression(start=free,step=1)/row@count'];
    assert.throws(() => generate({ level: 6, seed: 1, pins: parsePins({ layers }) }), (error: Error) => error.message.includes(`--layer "${operationOnRays('xor')}"`));
  });
});

/** The strokes each field and each option draws, to tell whether two look alike. */
const drawnStrokes = (pictures: readonly (readonly { readonly place: string | null }[])[]): readonly string[] =>
  pictures.map((picture) => picture.map((element) => element.place).filter((place) => place !== null).join());

describe('a pinned set operation on the box layouts', () => {
  for (const layout of ['squareBlock', 'diagonalBox'] as const) {
    for (const [op, level] of OPERATORS) {
      it(`gives a puzzle of ${op} on ${layout} on each of 20 seeds, with 8 options that all look different`, () => {
        for (let seed = 0; seed < 20; seed++) {
          const layer = `setOperation(op=${op})/${seed % 2 === 0 ? 'row' : 'column'}@places:${layout}`;
          const { puzzle, scene } = generate({ level, seed, pins: parsePins({ layers: [layer] }) });
          assert.equal(puzzle.options.length, 8, `seed ${seed}`);
          assert.equal(new Set(drawnStrokes(scene.options)).size, 8, `seed ${seed}`);
          assert.deepEqual(runChecks(puzzle, 1).filter((finding) => finding.severity === 'error'), []);
        }
      });
    }
  }
});

/** The three combinations of a stroke overlay, in pin form without the layout. */
const COMBINATIONS: Readonly<Record<string, readonly [string, string]>> = {
  latinLatin: ['latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix'],
  latinConstant: ['latin(orientation=falling)/matrix', 'constant/row'],
  constants: ['constant/row', 'constant/column'],
};
const overlayPins = (rules: readonly string[], layout: StrokeLayoutName): readonly string[] => rules.map((rule) => `${rule}@places:${layout}`);

describe('a drawn stroke overlay', () => {
  const drawn = ([3, 4, 5, 6, 7, 8, 9, 10] as const).flatMap((level) =>
    Array.from({ length: 300 }, (_unused, seed) => drawBlueprint({ level, seed }, randomFrom(seed))),
  );
  const overlays = drawn.filter((blueprint) => blueprint.arrangement === 'strokeOverlay');

  it('is drawn on level IX alone and only as the novelty, plain and with nothing hidden', () => {
    assert.ok(overlays.length > 0);
    for (const { level, novelty, layers, noise, hidden, lineStyle } of overlays) {
      assert.equal(level, 9);
      assert.deepEqual(novelty, { kind: 'structure', name: 'strokeOverlay' });
      assert.deepEqual([layers.length, noise, hidden, lineStyle], [2, null, null, 'solid']);
      assert.ok(layers.every((layer) => isStrokeLayout(layer.layout) && layer.layout === layers[0]?.layout));
    }
  });

  it('takes each layout and each combination', () => {
    assert.deepEqual(new Set(overlays.map((blueprint) => blueprint.layers[0]?.layout)), new Set(STROKE_LAYOUT_NAMES));
    assert.deepEqual(new Set(overlays.map((blueprint) => blueprint.layers.map((layer) => layer.family).sort().join())), new Set(['latin,latin', 'constant,latin', 'constant,constant']));
  });
});

describe('a pinned stroke overlay', () => {
  for (const layout of STROKE_LAYOUT_NAMES) {
    for (const [name, rules] of Object.entries(COMBINATIONS)) {
      it(`gives a puzzle of ${name} on ${layout} on each of 20 seeds`, () => {
        const catalog = new Set(figureCatalog(layout).flat());
        for (let seed = 0; seed < 20; seed++) {
          const { puzzle, scene } = generate({ level: 9, seed, pins: parsePins({ layers: overlayPins(rules, layout) }) });
          assert.equal(isStrokeOverlay(puzzle.features), true, `seed ${seed}`);
          assert.deepEqual(puzzle.hidden, []);
          for (const layer of puzzle.features) {
            const figures = new Set(layer.values.flat());
            assert.equal(figures.size, 3, `seed ${seed}`);
            for (const figure of figures) assert.ok(catalog.has(figure), `seed ${seed}: ${toPlaces(figure).join()}`);
          }
          const union = (option: ReadonlyMap<string, number>): number => [...option.values()].reduce((all, value) => all | value, 0);
          assert.equal(puzzle.options.length, 8, `seed ${seed}`);
          assert.equal(new Set(puzzle.options.map(union)).size, 8, `seed ${seed}`);
          for (const [index, option] of puzzle.options.entries()) {
            const strokes = scene.options[index]!.flatMap((element) => (element.place === null ? [] : [Number(element.place.split(':')[1])]));
            assert.equal(fromPlaces(strokes), union(option), `seed ${seed}, option ${index}`);
            assert.equal(new Set(strokes).size, strokes.length, `seed ${seed}: a stroke is drawn twice`);
          }
          assert.deepEqual(runChecks(puzzle, 1).filter((finding) => finding.severity === 'error'), []);
        }
      });
    }
  }

  it('takes level IX from its pins', () => {
    assert.equal(generate({ level: levelOfPins(parsePins({ layers: overlayPins(COMBINATIONS['constants']!, 'rays') }))!, seed: 1, pins: parsePins({ layers: overlayPins(COMBINATIONS['constants']!, 'rays') }) }).puzzle.level, 9);
  });

  it('rejects two layers that are no stroke overlay, naming the pin', () => {
    const [rising, falling] = COMBINATIONS['latinLatin']!;
    const rejected = [
      overlayPins([rising, rising], 'rays'),
      overlayPins(['constant/row', 'constant/row'], 'rays'),
      overlayPins([rising, 'setOperation(op=or)/row'], 'rays'),
      [`${rising}@places:rays`, `${falling}@places:squareBlock`],
      [`${rising}@places:rays`, 'progression(start=free,step=1)/row@count'],
      overlayPins([rising], 'rays'),
    ];
    for (const layers of rejected) {
      assert.throws(() => generate({ level: 9, seed: 1, pins: parsePins({ layers }) }), (error: Error) => error.message.includes(`--layer "${layers[0]}"`), layers.join(' + '));
    }
  });

  it('rejects a hidden field, naming the pin', () => {
    const pins = { layers: overlayPins(COMBINATIONS['constants']!, 'rays'), hidden: '0,0' };
    assert.throws(() => generate({ level: 9, seed: 1, pins: parsePins(pins) }), /--hidden 0,0/);
  });
});

describe('the novelty of a puzzle', () => {
  const noveltyOf = (seed: number, stream: number) => drawBlueprint({ level: 9, seed }, randomFrom(stream)).novelty;

  it('is drawn once per seed, so a blueprint drawn again keeps it and no novelty wins by failing less', () => {
    for (let seed = 0; seed < 8; seed++) {
      for (let stream = 100; stream < 110; stream++) assert.deepEqual(noveltyOf(seed, stream), noveltyOf(seed, seed), `seed ${seed}`);
      assert.deepEqual(generate({ level: 9, seed }).blueprint.novelty, noveltyOf(seed, seed), `seed ${seed}`);
    }
  });

  it('gives way to another one where it cannot be built', () => {
    for (let seed = 0; seed < 60; seed++) assert.doesNotThrow(() => drawBlueprint({ level: 10, seed }, randomFrom(seed)), `seed ${seed}`);
  });

  it('gives each novelty of a level its share of the seeds', () => {
    const tally = new Map<string, number>();
    for (let seed = 0; seed < 400; seed++) {
      const name = noveltyOf(seed, seed)?.name ?? '';
      tally.set(name, (tally.get(name) ?? 0) + 1);
    }
    assert.equal(tally.size, 4);
    for (const [name, count] of tally) assert.ok(count > 70 && count < 130, `${name}: ${count} of 400`);
  });
});
