import { describe, it } from 'node:test';
import { isStrokeFigure } from '../src/strokeFigures.ts';
import assert from 'node:assert/strict';
import { drawBlueprint, noveltiesAt, type Blueprint } from '../src/generator/blueprint.ts';
import { figureMates, GeometryMemo, roomKey, type MemoRoom } from '../src/generator/room.ts';
import { candidatesAt, inGroup } from '../src/generator/candidates.ts';
import { fieldWeight, levelDraw, lineStylesAt } from '../src/generator/levels.ts';
import { ARROW_SHAPES, BASE_SHAPES, NOISE_KINDS } from '../src/generator/pools.ts';
import { isConfusable, minimumRadius, spiralGap } from '../src/legibility.ts';
import { randomFrom } from '../src/generator/random.ts';
import { DrawError } from '../src/generator/drawError.ts';
import { levelOfPins, parsePins } from '../src/generator/pins.ts';
import { levelFrom, type Level } from '../src/level.ts';
import { isOnLine, lineAt, positionInLine, type Position } from '../src/matrix.ts';
import { findRule } from '../src/rules/index.ts';
import { isStrokeLayout, STROKE_LAYOUT_NAMES } from '../src/layouts.ts';
import { carrierNamed } from '../src/generator/carriers.ts';
import { lineStyleSpoilsCount } from '../src/generator/clashes.ts';
import { drawFeatures } from '../src/generator/draft.ts';
import { FILL_ORDERS } from '../src/countPlaces.ts';
import { isSecondEnd } from '../src/generator/spiralEnds.ts';
import { earlierGroups } from '../src/generator/groups.ts';
import type { Rule } from '../src/rules/types.ts';

const LEVELS: readonly Level[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(levelFrom);
const SEEDS = 60;

function draw(level: Level, seed: number, extra: Partial<Parameters<typeof drawBlueprint>[0]> = {}): Blueprint {
  return drawBlueprint({ level, seed, ...extra }, randomFrom(seed));
}

function blueprints(level: Level, count = SEEDS): readonly Blueprint[] {
  return Array.from({ length: count }, (_unused, seed) => draw(level, seed));
}

function rulesOf(blueprint: Blueprint): readonly Rule[] {
  return blueprint.layers.map((layer) => {
    const carrier = carrierNamed(layer.carrier);
    assert.ok(carrier);
    const kind = carrier.kindOf({ lineStyles: blueprint.lineStyles, layout: layer.layout, withEmpty: layer.withEmpty });
    const rule = findRule(kind, layer.rule, carrier.attribute);
    assert.ok(rule, layer.rule);
    return rule;
  });
}

/** The layers as the level counts them: the two ends of a spiral are one layer. */
const countedLayers = (blueprint: Blueprint): Blueprint['layers'] => blueprint.layers.filter((_layer, index) => !isSecondEnd(blueprint.layers, index));

const same = (a: Position, b: Position): boolean => a.row === b.row && a.column === b.column;

describe('arrow and dart as types', () => {
  it('lets a type layer and type noise draw arrow and dart', () => {
    const kind = carrierNamed('type')?.kindOf({ lineStyles: ['solid'], layout: null, withEmpty: false });
    const noise = NOISE_KINDS.find((candidate) => candidate.name === 'type')?.kind;
    for (const shape of ARROW_SHAPES) {
      assert.ok(kind?.type === 'nominal' && kind.values.includes(shape), `type layer ${shape}`);
      assert.ok(noise?.type === 'nominal' && noise.values.includes(shape), `type noise ${shape}`);
    }
  });

  it('mixes arrow and dart with every other base shape: no pair is confusable', () => {
    for (const shape of ARROW_SHAPES) {
      for (const other of BASE_SHAPES) {
        for (const lineStyle of ['solid', 'dotted', 'wavy']) {
          const radius = Math.max(minimumRadius({ type: shape, lineStyle, strokeWidth: 'thin' }), minimumRadius({ type: other, lineStyle, strokeWidth: 'thin' }));
          assert.equal(isConfusable(shape, other, { lineStyle, radius }), false, `${shape} ${other} ${lineStyle}`);
        }
      }
    }
  });
});

describe('draw per level', () => {
  for (const level of LEVELS) {
    describe(`level ${level}`, () => {
      const drawn = blueprints(level);
      const parameters = levelDraw(level);

      it('draws the layer count of the level; a feature bundle from VI may carry three features', () => {
        for (const blueprint of drawn) {
          const layers = countedLayers(blueprint).length;
          const bundleOfThree = blueprint.arrangement === 'bundle' && level >= 6 && level < 10 && blueprint.layers.length === 3;
          // Where two ends would be a fourth feature, one other layer makes room.
          const madeRoom = layers < blueprint.layers.length && layers === parameters.layers - 1;
          const strokeFigure = layers === 1 && isStrokeLayout(blueprint.layers[0]?.layout ?? null);
          assert.ok(layers === parameters.layers || bundleOfThree || madeRoom || strokeFigure, `${layers} layers`);
        }
      });

      it('uses rules of the level or below, from the toolkit', () => {
        for (const blueprint of drawn) for (const rule of rulesOf(blueprint)) assert.ok(rule.level <= Math.min(level, 9) && rule.toolkit, rule.key);
      });

      it('puts the "?" on a field class of the level, where every layer can be solved', () => {
        for (const blueprint of drawn) {
          assert.ok(parameters.fieldClasses.includes(blueprint.fieldClass), blueprint.fieldClass);
          for (const rule of rulesOf(blueprint)) {
            if (rule.form === 'matrix' || rule.operation === 'none') continue;
            const atEnd = positionInLine(rule.scope, blueprint.question) === 2;
            assert.ok(atEnd || (rule.operation === 'invertible' && level >= 7), `${rule.key} at ${blueprint.fieldClass}`);
          }
        }
      });

      it('draws the hidden field and noise as the level allows', () => {
        for (const blueprint of drawn) {
          const { hidden, noise, question } = blueprint;
          if (parameters.hidden === 'never') assert.equal(hidden, null);
          if (!parameters.noise) assert.equal(noise, null);
          if (hidden !== null) {
            assert.ok(!same(hidden, question));
            const shares = hidden.row === question.row || hidden.column === question.column;
            if (parameters.hiddenPlacement === 'sharesLine') assert.ok(shares, 'shares a line');
            if (parameters.hiddenPlacement === 'offLine') assert.ok(!shares, 'off the lines');
            for (const rule of rulesOf(blueprint)) {
              if (rule.form === 'matrix' || rule.operation === 'none') continue;
              const index = rule.scope === 'row' ? question.row : rule.scope === 'column' ? question.column : 0;
              assert.ok(!isOnLine(lineAt(rule.scope, index), hidden), `${rule.key} keeps its line complete`);
            }
          }
          if (parameters.noiseExcludesHidden) assert.ok(hidden === null || noise === null);
          const noiseCarrier = NOISE_KINDS.find((kind) => kind.name === noise)?.carrier;
          if (noiseCarrier !== undefined) for (const layer of blueprint.layers) assert.notEqual(layer.carrier, noiseCarrier);
          if (noise === 'sectorPosition') assert.ok(blueprint.layers.some((layer) => layer.carrier === 'sectors'), 'sector position shows only on sectors');
          const carriers = blueprint.layers.map((layer) => layer.carrier);
          if (noise?.startsWith('rotation')) assert.ok(!carriers.some((name) => carrierNamed(name)?.writes === 'shape'), `rotation noise on ${carriers.join(' + ')}`);
          if (noise === 'type') assert.ok(!carriers.includes('rotation'), 'type noise next to a rotation layer');
          if (noise === 'type') assert.ok(!carriers.some((name) => carrierNamed(name)?.writes === 'shape'), `type noise on ${carriers.join(' + ')}`);
        }
      });

      it('shows a hidden field on level X every time, and on VI to IX in some puzzles but not in all', () => {
        const withHidden = drawn.filter((blueprint) => blueprint.hidden !== null).length;
        if (parameters.hidden === 'always') assert.equal(withHidden, drawn.length);
        if (parameters.hidden === 'maybe') assert.ok(withHidden > 0 && withHidden < drawn.length, String(withHidden));
        const withNoise = drawn.filter((blueprint) => blueprint.noise !== null).length;
        if (parameters.noise) assert.ok(withNoise > 0, 'noise appears');
      });

      it('names a novelty the level has, as a rule type or a structure', () => {
        const names = noveltiesAt(level, (group) => candidatesAt(level, lineStylesAt(level)).some((candidate) => inGroup(candidate.rule, group)));
        assert.ok(names.length > 0);
        for (const blueprint of drawn) {
          assert.ok(blueprint.novelty !== null && names.some((n) => n.name === blueprint.novelty?.name && n.kind === blueprint.novelty.kind), String(blueprint.novelty?.name));
        }
      });

    });
  }
});

describe('novelty', () => {
  it('can be any of the novelties of the level, over many seeds', () => {
    for (const level of [3, 4, 5, 6, 7].map(levelFrom)) {
      const seen = new Set(blueprints(level, 300).map((blueprint) => `${blueprint.novelty?.kind}:${blueprint.novelty?.name}`));
      const expected = noveltiesAt(level, (group) => candidatesAt(level, lineStylesAt(level)).some((candidate) => inGroup(candidate.rule, group)));
      for (const novelty of expected) assert.ok(seen.has(`${novelty.kind}:${novelty.name}`), `level ${level} never drew ${novelty.name}`);
    }
  });

  it('lists as earlier the groups of every level below, as the layers without the novelty draw them', () => {
    assert.ok(earlierGroups(levelFrom(10)).includes('nor'));
    assert.ok(earlierGroups(levelFrom(3)).includes('latin'));
    assert.ok(!earlierGroups(levelFrom(3)).includes('distributeThree'));
  });

  it('runs the two layers of level III in the same direction', () => {
    for (const blueprint of blueprints(3, 200)) {
      const [first, second] = rulesOf(blueprint);
      assert.equal(first?.id.scope, second?.id.scope);
    }
  });

  it('runs the layers in different directions when that is the novelty of level IV', () => {
    const chosen = blueprints(4, 400).filter((blueprint) => blueprint.novelty?.name === 'differentDirections');
    assert.ok(chosen.length > 0);
    for (const blueprint of chosen) {
      const [first, second] = countedLayers(blueprint);
      assert.notEqual(first?.direction, second?.direction);
    }
  });

  it('puts a rule of the level into the novelty layer', () => {
    for (const blueprint of blueprints(5, 200)) {
      if (blueprint.novelty?.kind !== 'rule') continue;
      const [first] = rulesOf(blueprint);
      assert.ok(first && inGroup(first, blueprint.novelty.name));
    }
  });
});

describe('arrangement', () => {
  it('draws only arrangements the level has unlocked, and a structure novelty forces its own', () => {
    for (const blueprint of blueprints(4, 200)) {
      assert.ok(['separate', 'bundle'].includes(blueprint.arrangement));
      if (blueprint.novelty?.name === 'featureBundle') assert.equal(blueprint.arrangement, 'bundle');
    }
    for (const blueprint of blueprints(1)) assert.equal(blueprint.arrangement, 'single');
    assert.ok(blueprints(7, 300).some((blueprint) => blueprint.arrangement === 'overlay'));
  });

  it('overlays only places and sides: symbols tell their values by fill, which an overlay has none of', () => {
    const overlays = [...blueprints(7, 300), ...blueprints(10, 300)].filter((blueprint) => blueprint.arrangement === 'overlay');
    assert.ok(overlays.length > 20);
    for (const blueprint of overlays) for (const layer of blueprint.layers) assert.ok(['places', 'sides'].includes(layer.carrier), layer.carrier);
  });

  it('keeps the features of a bundle apart and gives a bundle of three from level VI', () => {
    for (const blueprint of blueprints(6, 300)) {
      if (blueprint.arrangement !== 'bundle') continue;
      assert.equal(new Set(countedLayers(blueprint).map((layer) => layer.carrier)).size, countedLayers(blueprint).length);
    }
    assert.ok(blueprints(6, 300).some((blueprint) => blueprint.arrangement === 'bundle' && blueprint.layers.length === 3));
  });

  it('never bundles a rotation with a carrier that changes the shape', () => {
    for (const level of [4, 6, 9] as const) {
      for (const blueprint of blueprints(level, 500)) {
        if (blueprint.arrangement !== 'bundle') continue;
        const carriers = blueprint.layers.map((layer) => layer.carrier);
        if (carriers.includes('rotation')) assert.ok(!carriers.some((name) => carrierNamed(name)?.writes === 'shape'), carriers.join(' + '));
      }
    }
  });

  it('never bundles two carriers that write the same property of the figure', () => {
    const writes = (name: string): string => carrierNamed(name)?.writes ?? name;
    for (const level of [4, 6, 9] as const) {
      for (const blueprint of blueprints(level, 500)) {
        if (blueprint.arrangement !== 'bundle') continue;
        const written = countedLayers(blueprint).map((layer) => writes(layer.carrier));
        assert.equal(new Set(written).size, written.length, blueprint.layers.map((layer) => layer.carrier).join(' + '));
      }
    }
  });
});

describe('nesting', () => {
  it('puts no placement, fill, size, type or corners rule on the outer figure', () => {
    let seen = 0;
    for (const blueprint of [...blueprints(6, 300), ...blueprints(9, 200)]) {
      if (blueprint.arrangement !== 'nesting') continue;
      seen++;
      assert.ok(!['count', 'position', 'fill', 'size', 'type', 'corners'].includes(blueprint.layers[0]?.carrier ?? ''), blueprint.layers[0]?.carrier);
    }
    assert.ok(seen > 0);
  });

  it('counts 1 to 4 on a 2×2 grid inside, by a fill order, in steps of 1; on the 3×3 grid everywhere else', () => {
    let seen = 0;
    for (const blueprint of [...blueprints(6, 400), ...blueprints(9, 300)]) {
      for (const [index, layer] of blueprint.layers.entries()) {
        if (layer.carrier !== 'count') continue;
        const inner = blueprint.arrangement === 'nesting' && index === 1;
        assert.ok(inner ? layer.layout === 'grid2x2' : layer.layout === 'grid3x3' || layer.layout === 'rays', `${layer.layout}`);
        if (!inner) continue;
        seen++;
        assert.ok(FILL_ORDERS.includes(layer.placement as (typeof FILL_ORDERS)[number]), layer.placement ?? 'none');
        assert.ok(!/step=[23]/.test(layer.rule), layer.rule);
        assert.notEqual(blueprint.noise, 'size');
      }
    }
    assert.ok(seen > 0);
    assert.deepEqual(carrierNamed('count')?.kindOf({ lineStyles: [], layout: 'grid2x2', withEmpty: false }), { type: 'ordinal', min: 1, max: 4 });
  });

  it('puts no position rule on the inner figure, whose ring places would fall below 7 px', () => {
    for (const blueprint of [...blueprints(6, 300), ...blueprints(9, 200)]) {
      if (blueprint.arrangement === 'nesting') assert.notEqual(blueprint.layers[1]?.carrier, 'position');
    }
  });
});

describe('constant line style', () => {
  it('draws one style from the level pool when no layer carries the line style, solid otherwise', () => {
    for (const level of [1, 3, 7] as const) {
      for (const blueprint of blueprints(level, 100)) {
        if (blueprint.layers.some((layer) => layer.carrier === 'lineStyle')) assert.equal(blueprint.lineStyle, 'solid');
        else assert.ok(lineStylesAt(level).includes(blueprint.lineStyle), blueprint.lineStyle);
      }
    }
  });

  it('takes the style from the pin --line-style', () => {
    assert.equal(draw(1, 1, { pins: parsePins({ layers: [], lineStyle: 'zigzag' }) }).lineStyle, 'zigzag');
    assert.throws(() => parsePins({ layers: [], lineStyle: 'braided' }), /--line-style "braided"/);
  });
});

describe('line style noise', () => {
  it('draws per field one of the styles every element has room for, in place of the constant style', () => {
    let seen = 0;
    for (const level of [7, 9] as const) {
      for (const blueprint of blueprints(level, 300)) {
        if (blueprint.noise !== 'lineStyle') continue;
        seen++;
        assert.equal(blueprint.lineStyle, 'solid');
        assert.ok(blueprint.fittingLineStyles.length >= 2, blueprint.fittingLineStyles.join(', '));
        assert.ok(!blueprint.layers.some((layer) => layer.carrier === 'lineStyle' || carrierNamed(layer.carrier)?.counted));
        const features = drawFeatures(randomFrom(blueprint.seed), blueprint);
        const noise = features?.find((feature) => feature.role === 'noise');
        if (noise !== undefined) assert.deepEqual(noise.kind, { type: 'nominal', values: blueprint.fittingLineStyles });
      }
    }
    assert.ok(seen > 0);
  });

  it('is never drawn below level VI', () => {
    for (const blueprint of blueprints(5, 200)) assert.notEqual(blueprint.noise, 'lineStyle');
  });
});

describe('places shown', () => {
  it('shows the places by guide lines or faint dots only where a rule needs them', () => {
    for (const blueprint of blueprints(8, 200)) {
      const needs = blueprint.layers.some((layer) => /op=(nor|xnor)|post=complement|^inversion/.test(layer.rule));
      if (needs) assert.ok(['guideLines', 'faintDots'].includes(blueprint.placesShownBy ?? ''), blueprint.layers.map((layer) => layer.rule).join());
      else assert.equal(blueprint.placesShownBy, null);
    }
  });

  it('takes the way from the pin --separation', () => {
    const pins = parsePins({ layers: ['setOperation(op=nor)/row@places:corners4'], separation: 'guideLines' });
    assert.equal(draw(7, 1, { pins }).placesShownBy, 'guideLines');
    assert.throws(() => parsePins({ layers: [], separation: 'rays' }), /--separation "rays": unknown/);
  });
});

describe('divisions', () => {
  it('draws a division only for side as sign', () => {
    for (const blueprint of blueprints(8, 200)) {
      if (blueprint.layers.some((layer) => layer.carrier === 'sides')) assert.ok(['horizontal', 'vertical', 'diagonal', 'antiDiagonal'].includes(blueprint.division ?? ''));
      else assert.equal(blueprint.division, null);
    }
  });

  it('divides diagonally only where side as sign has the whole field', () => {
    let diagonal = 0;
    // Side as sign rarely gets the whole field: it is overlaid only on IX and X.
    for (const level of [8, 9, 10] as const) {
      for (const blueprint of blueprints(level, 300)) {
        if (blueprint.division !== 'diagonal' && blueprint.division !== 'antiDiagonal') continue;
        diagonal++;
        assert.ok(['single', 'overlay'].includes(blueprint.arrangement), `${blueprint.division} in a ${blueprint.arrangement} puzzle`);
      }
    }
    assert.ok(diagonal > 0);
  });

  it('refuses a pinned diagonal division in a band', () => {
    const pins = parsePins({ layers: ['sideSum/row@sides', 'distributeThree/row@fill'], division: 'diagonal' });
    assert.throws(() => draw(8, 1, { pins }), /--division diagonal: a diagonal division needs the whole field/);
  });

  it('takes the division from the pin --division', () => {
    assert.equal(draw(8, 1, { pins: parsePins({ layers: ['sideSum/row@sides'], division: 'vertical' }) }).division, 'vertical');
    assert.throws(() => parsePins({ layers: [], division: 'spiral' }), /--division "spiral": unknown/);
  });
});

describe('spiral', () => {
  const RULE = 'progression(across=1,down=1)/matrix';
  const endsOf = (pin: string): readonly (string | null)[] => draw(2, 1, { pins: parsePins({ layers: [pin] }) }).layers.map((layer) => layer.end);

  it('pins the changing end of a spiral, the inner one unless told otherwise', () => {
    assert.deepEqual(endsOf(`${RULE}@spiral`), ['inner']);
    assert.deepEqual(endsOf(`${RULE}@spiral:inner`), ['inner']);
    assert.deepEqual(endsOf(`${RULE}@spiral:outer`), ['outer']);
    assert.deepEqual(endsOf(`${RULE}@count`), [null]);
  });

  it('has no end to pin on another carrier', () => {
    assert.throws(() => parsePins({ layers: [`${RULE}@size:outer`] }), /unknown option "outer" for carrier size/);
  });

  it('gives an outer end the same strokes to choose from as an inner end', () => {
    const strokes = (end: string): number | null | undefined => draw(2, 1, { pins: parsePins({ layers: [`${RULE}@spiral:${end}`] }) }).layers[0]?.maxStrokes;
    assert.ok((strokes('outer') ?? 0) > 0);
    assert.equal(strokes('outer'), strokes('inner'));
  });

  it('leaves the size of a spiral alone: it is always as large as its region', () => {
    for (const level of [6, 9, 10] as const) {
      for (const blueprint of blueprints(level, 300)) {
        if (!blueprint.layers.some((layer) => layer.carrier === 'spiral')) continue;
        assert.notEqual(blueprint.noise, 'size');
        if (blueprint.arrangement === 'bundle') assert.ok(!blueprint.layers.some((layer) => layer.carrier === 'size'));
      }
    }
  });
});

describe('regions', () => {
  it('runs the regions of separate layers top to bottom or left to right, and has none otherwise', () => {
    for (const blueprint of blueprints(4, 100)) {
      if (blueprint.arrangement === 'separate') assert.ok(['topToBottom', 'leftToRight'].includes(blueprint.regions ?? ''), String(blueprint.regions));
      else assert.equal(blueprint.regions, null);
    }
  });

  it('takes the direction from the pin --regions', () => {
    const pins = (regions: string) => parsePins({ layers: ['progression(start=free,step=1)/row@count', 'distributeThree/row@fill'], regions });
    assert.equal(draw(4, 1, { pins: pins('leftToRight') }).regions, 'leftToRight');
    assert.throws(() => pins('diagonal'), /--regions "diagonal"/);
  });
});

describe('what the previous puzzle rules out', () => {
  it('leaves out a rule type and the field of the "?"', () => {
    for (let seed = 0; seed < 60; seed++) {
      const first = draw(5, seed);
      const avoid = { types: new Set(first.layers.map((layer) => layer.type)), question: first.question };
      const next = draw(5, seed + 1000, { avoid });
      for (const layer of next.layers) assert.ok(!avoid.types.has(layer.type), layer.type);
      assert.ok(!same(next.question, first.question));
    }
  });
});

describe('seed', () => {
  it('draws the same blueprint twice', () => {
    assert.deepEqual(draw(6, 123), draw(6, 123));
    assert.notDeepEqual(draw(6, 123), draw(6, 124));
  });
});

describe('pins', () => {
  it('fix a rule on a carrier, and the level follows from the pins', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=2)/row@count'] });
    assert.equal(levelOfPins(pins), 5);
    const blueprint = draw(5, 1, { pins });
    assert.equal(blueprint.layers[0]?.rule, 'progression(start=free,step=2)/row');
    assert.equal(blueprint.layers[0]?.carrier, 'count');
    assert.equal(blueprint.layers.length, 2);
    assert.equal(blueprint.arrangement, 'separate', 'a drawn second layer gets its own figure');
  });

  it('override the gates of the level', () => {
    const pins = parsePins({ layers: ['symbolSum/row@symbols:grid2x2'], question: '2,2', hidden: 'none' });
    const blueprint = draw(2, 1, { pins });
    assert.equal(blueprint.layers[0]?.family, 'symbolSum');
    assert.equal(blueprint.layers[0]?.layout, 'grid2x2');
    assert.deepEqual(blueprint.question, { row: 2, column: 2 });
    assert.equal(blueprint.hidden, null);
  });

  it('name the pin that cannot work', () => {
    assert.throws(() => parsePins({ layers: ['constant/row'] }), /--layer "constant\/row": expected "<rule id>@<carrier>"/);
    assert.throws(() => parsePins({ layers: ['constant/row@banana'] }), /unknown carrier "banana"/);
    assert.throws(() => parsePins({ layers: ['progression(start=free,step=2)/row@fill'] }), /no rule progression\(start=free,step=2\)\/row on carrier fill/);
    assert.throws(() => parsePins({ layers: ['setOperation(op=or)/row@count'] }), /no rule setOperation\(op=or\)\/row on carrier count/);
    assert.throws(() => parsePins({ layers: ['constant/row@size', 'latin(orientation=rising)/matrix@size'] , question: '9,9' }), /--question "9,9"/);
    const operation = parsePins({ layers: ['setOperation(op=or)/row@places:corners4'], question: '0,0' });
    assert.throws(() => draw(5, 1, { pins: operation }), (error) => error instanceof DrawError && /--question 0,0: setOperation\(op=or\)\/row cannot be solved/.test(error.message));
    assert.throws(() => parsePins({ layers: ['constant/row@size', 'constant/column@size'] }).layers.length && draw(3, 1, { pins: parsePins({ layers: ['constant/row@size', 'constant/column@size'] }) }), /carrier size is pinned twice/);
  });

  it('keep the "?" off a pinned hidden field', () => {
    const hidden = parsePins({ layers: [], hidden: '2,2' });
    for (let seed = 0; seed < 20; seed++) {
      const blueprint = draw(5, seed, { pins: hidden });
      assert.notDeepEqual(blueprint.question, { row: 2, column: 2 });
    }
    assert.throws(() => draw(2, 1, { pins: hidden }), DrawError);
  });
});

describe('size', () => {
  const context = { lineStyles: [], layout: null, withEmpty: false };

  it('carries a rule on 4 grades, in steps of ±1', () => {
    const size = carrierNamed('size');
    assert.ok(size);
    assert.deepEqual(size.kindOf(context), { type: 'ordinal', min: 1, max: 4 });
    assert.equal(size.maxStep, 1);
  });

  it('draws size noise on the same 4 grades', () => {
    assert.deepEqual(NOISE_KINDS.find((kind) => kind.name === 'size')?.kind, { type: 'ordinal', min: 1, max: 4 });
  });
});

describe('count', () => {
  it('counts 1 to 9, one per place of the 3×3 grid', () => {
    assert.deepEqual(carrierNamed('count')?.kindOf({ lineStyles: [], layout: null, withEmpty: false }), { type: 'ordinal', min: 1, max: 9 });
  });

  it('decides dots or shapes per layer, by the smallest radius any field could give a count element', () => {
    for (const blueprint of [...blueprints(4, 200), ...blueprints(6, 200)]) {
      for (const layer of blueprint.layers) {
        if (layer.carrier !== 'count' || layer.layout === 'rays') assert.equal(layer.dots, false);
        else if (blueprint.arrangement === 'separate') assert.equal(layer.dots, true);
      }
    }
  });

  it('lets a dot layer carry only count: no bundle with it, and noise only where another figure shows it', () => {
    for (const blueprint of [...blueprints(4, 300), ...blueprints(6, 300), ...blueprints(9, 200)]) {
      if (!blueprint.layers.some((layer) => layer.dots)) continue;
      assert.notEqual(blueprint.arrangement, 'bundle', blueprint.layers.map((layer) => layer.carrier).join(' + '));
      if (blueprint.noise !== null) assert.ok(blueprint.layers.some((layer) => !layer.dots), blueprint.noise);
    }
  });
});

describe('count placement', () => {
  const countPins = (fillOrder?: string) => parsePins({ layers: ['progression(start=free,step=1)/row@count'], ...(fillOrder === undefined ? {} : { fillOrder }) });

  it('places counts as dice on levels I–III, and draws dice or a fill order from IV', () => {
    for (let seed = 0; seed < 20; seed++) {
      assert.equal(draw(3, seed, { pins: countPins() }).layers[0]?.placement, 'dice');
      assert.ok(['dice', ...FILL_ORDERS].includes(draw(4, seed, { pins: countPins() }).layers[0]?.placement ?? ''));
    }
    const counted = (layer: { readonly carrier: string; readonly layout: string | null }) => layer.carrier === 'count' || layer.layout === 'rays' && layer.carrier !== 'places';
    for (const blueprint of blueprints(4)) for (const layer of blueprint.layers) assert.equal(layer.placement === null, !counted(layer));
  });

  it('takes the placement from the pin --fill-order', () => {
    assert.equal(draw(2, 1, { pins: countPins('bottomLeftByColumn') }).layers[0]?.placement, 'bottomLeftByColumn');
    assert.equal(draw(8, 1, { pins: countPins('dice') }).layers[0]?.placement, 'dice');
    assert.throws(() => countPins('sideways'), /--fill-order "sideways"/);
  });

  it('rejects a dice pin on a count in the 2×2 grid with a DrawError, since dice need the 3×3 grid', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@count:grid2x2'], fillOrder: 'dice' });
    assert.throws(() => draw(6, 1, { pins }), DrawError);
  });
});

describe('random count places', () => {
  it('is a noise kind that needs a count layer, drawn as shapes or as dots', () => {
    assert.equal(NOISE_KINDS.find((kind) => kind.name === 'countPlaces')?.needs, 'count');
    const counts = blueprints(6, 300).filter((blueprint) => blueprint.noise === 'countPlaces').map((blueprint) => blueprint.layers.find((layer) => layer.carrier === 'count'));
    assert.ok(counts.every((layer) => layer !== undefined));
    assert.ok(counts.some((layer) => layer?.dots === true));
    assert.ok(counts.some((layer) => layer?.dots === false));
  });
});

describe('step limits', () => {
  it('keeps every step of a variable step or step by line within the carrier', () => {
    for (const candidate of candidatesAt(9, lineStylesAt(9))) {
      const { family, params } = candidate.rule.id;
      if (family !== 'variableStep' && family !== 'stepByLine') continue;
      const first = Number(params['first']);
      const change = Number(params['change']);
      const steps = family === 'variableStep' ? [first, first + change] : [first, first + change, first + 2 * change];
      for (const step of steps) assert.ok(Math.abs(step) <= candidate.carrier.maxStep, `${candidate.rule.key} on ${candidate.carrier.name}`);
    }
  });
});

describe('level draw', () => {
  it('allows a hidden field from level VI and requires one at level X', () => {
    assert.equal(levelDraw(5).hidden, 'never');
    assert.equal(levelDraw(6).hidden, 'maybe');
    assert.equal(levelDraw(9).hidden, 'maybe');
    assert.equal(levelDraw(10).hidden, 'always');
  });

  it('draws the "?" only on field classes with a weight', () => {
    for (const level of LEVELS) {
      const draw = levelDraw(level);
      for (const fieldClass of ['A', 'B', 'C', 'D', 'E'] as const) assert.equal(draw.fieldClasses.includes(fieldClass), fieldWeight(level, fieldClass) > 0);
    }
    assert.deepEqual(levelDraw(3).fieldClasses, ['A']);
    assert.deepEqual(levelDraw(10).fieldClasses, ['D', 'E']);
  });
});

describe('the geometry memo of a blueprint attempt', () => {
  const room: MemoRoom = {
    arrangement: 'separate',
    layers: [
      { carrier: 'count', layout: 'grid3x3', dots: false },
      { carrier: 'size', layout: null, dots: false },
    ],
    noise: null,
    division: null,
    regions: 'topToBottom',
    spiralGap: 4,
  };

  it('computes each value of a layer in one room once, however often it is asked', () => {
    const memo = new GeometryMemo();
    let computed = 0;
    const compute = (): number => ++computed;
    for (let ask = 0; ask < 3; ask++) {
      memo.baseGrade(room, 0, compute);
      memo.smallestRadius(room, 0, compute);
    }
    assert.equal(computed, 2);
  });

  it('keeps rooms that differ in any part of the room key apart', () => {
    const variants: readonly MemoRoom[] = [
      room,
      { ...room, regions: 'leftToRight' },
      { ...room, arrangement: 'overlay' },
      { ...room, division: 'diagonal' },
      { ...room, noise: 'size' },
      { ...room, spiralGap: 5 },
      { ...room, layers: [{ ...room.layers[0]!, carrier: 'type' }, room.layers[1]!] },
      { ...room, layers: [{ ...room.layers[0]!, layout: 'grid2x2' }, room.layers[1]!] },
      { ...room, layers: [{ ...room.layers[0]!, dots: true }, room.layers[1]!] },
      { ...room, layers: [{ ...room.layers[0]!, baseGrade: 3 }, room.layers[1]!] },
    ];
    assert.equal(new Set(variants.map(roomKey)).size, variants.length);
    const memo = new GeometryMemo();
    let computed = 0;
    for (const variant of variants) memo.baseGrade(variant, 0, () => ++computed);
    assert.equal(computed, variants.length);
  });

  it('shares nothing with the memo of another attempt', () => {
    let computed = 0;
    const [first, second] = [new GeometryMemo(), new GeometryMemo()];
    for (const memo of [first, first, second]) memo.baseGrade(room, 0, () => ++computed);
    assert.equal(computed, 2);
  });
});

describe('line style rules on a spiral', () => {
  const SPIRAL_BUNDLE_SEEDS = 6000;
  const BUNDLE_LEVELS: readonly Level[] = [6, 7, 8].map(levelFrom);
  const drawn = BUNDLE_LEVELS.flatMap((level) => blueprints(level, SPIRAL_BUNDLE_SEEDS).map((blueprint, seed) => ({ blueprint, seed })));
  const carriersOfFigure = (blueprint: Blueprint, layer: number): readonly string[] => figureMates(blueprint, layer).map((mate) => mate.carrier);
  const styled = drawn.filter(({ blueprint }) =>
    blueprint.layers.some((layer, index) => layer.carrier === 'spiral' && carriersOfFigure(blueprint, index).includes('lineStyle')));
  const figureOf = (blueprint: Blueprint): readonly string[] =>
    carriersOfFigure(blueprint, blueprint.layers.findIndex((layer) => layer.carrier === 'spiral'));

  it('shares the figure of a spiral, also beside a stroke width rule', () => {
    // Rare enough that the sample above may hold none; this seed does.
    const figure = figureOf(draw(levelFrom(6), 4437));
    assert.ok(['spiral', 'lineStyle', 'strokeWidth'].every((carrier) => figure.includes(carrier)), figure.join());
  });

  it('never shares one with a rule that fixes the shape or shrinks the spiral', () => {
    for (const { blueprint } of styled) {
      for (const carrier of ['corners', 'type', 'position', 'count']) assert.ok(!figureOf(blueprint).includes(carrier), figureOf(blueprint).join());
    }
  });

  it('draws only styles that every spiral shape and every drawn stroke width keep countable', () => {
    for (const { blueprint, seed } of styled) {
      const features = drawFeatures(randomFrom(seed), blueprint);
      const style = features?.find((feature) => feature.name === 'lineStyle');
      if (style?.kind.type !== 'nominal') continue;
      const forbidden = ['shortDash', 'dotted', ...(figureOf(blueprint).includes('strokeWidth') ? ['wavy', 'zigzag'] : [])];
      for (const value of style.kind.values) assert.ok(!forbidden.includes(value), value);
      assert.ok(blueprint.spiralGap >= spiralGap(style.kind.values), 'the gap fits the widest style the rule may draw');
    }
  });

  it('keeps a line style rule off a figure whose corners are counted', () => {
    for (const { blueprint } of drawn) {
      blueprint.layers.forEach((layer, index) => {
        if (layer.carrier === 'corners') assert.ok(!carriersOfFigure(blueprint, index).includes('lineStyle'), blueprint.arrangement);
      });
    }
  });
});

describe('drawn spiral ends', () => {
  const endsOf = (blueprint: Blueprint): string => blueprint.layers.flatMap((layer) => (layer.end === null ? [] : [layer.end])).join('+');

  it('draws inner, outer and both ends from level IV, never more than 3 layers', () => {
    for (const level of [5, 6, 10] as const) {
      const drawnBlueprints = blueprints(level, 400);
      assert.ok(drawnBlueprints.every((blueprint) => blueprint.layers.length <= 3));
      const kinds = new Set(drawnBlueprints.map(endsOf));
      for (const kind of ['inner', 'outer', 'inner+outer']) assert.ok(kinds.has(kind), `level ${level}: ${kind}`);
    }
  });

  it('draws a single end below level IV', () => {
    assert.ok(blueprints(3, 400).every((blueprint) => endsOf(blueprint) !== 'inner+outer'));
  });
});

describe('two pinned spiral ends', () => {
  const INNER = 'progression(across=1,down=1)/matrix@spiral:inner';
  const OUTER = 'progression(start=free,step=-1)/row@spiral:outer';
  const pinnedAt = (layers: readonly string[], seed: number): Blueprint => draw(levelFrom(4), seed, { pins: parsePins({ layers }) });

  it('accepts different ends in any order, the inner end first', () => {
    for (const layers of [[INNER, OUTER], [OUTER, INNER]]) {
      assert.deepEqual(parsePins({ layers }).layers.map((layer) => layer.end ?? 'inner'), ['inner', 'outer']);
    }
  });

  it('rejects the same end twice', () => {
    assert.throws(() => pinnedAt([INNER, 'progression(start=free,step=1)/row@spiral'], 1), /carrier spiral is pinned twice/);
  });

  it('makes two ends alone a single figure, both over every stroke', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const blueprint = pinnedAt([INNER, OUTER], seed);
      assert.equal(blueprint.arrangement, 'single');
      const [first, second] = blueprint.layers;
      assert.equal(first?.maxStrokes, second?.maxStrokes);
      const features = drawFeatures(randomFrom(seed), blueprint);
      assert.ok(features, `seed ${seed}`);
      const [ends, starts] = features.map((feature) => feature.values.flat());
      ends?.forEach((end, field) => assert.ok(end - (starts?.[field] ?? 0) + 1 >= 2, `seed ${seed}: a single stroke or none`));
    }
  });

  it('puts a second layer in a figure of its own', () => {
    const blueprint = pinnedAt([INNER, OUTER, 'distributeThree/row@fill'], 1);
    assert.equal(blueprint.arrangement, 'separate');
    assert.equal(blueprint.layers.length, 3);
  });
});

describe('a line style rule beside both ends of a spiral', () => {
  // Level 6 seed 11860: a line style and a stroke width rule share the spiral's figure; the width makes way for the end.
  const bundle = draw(levelFrom(6), 4437);
  const spiral = bundle.layers.find((layer) => layer.carrier === 'spiral')!;
  const beside = bundle.layers.filter((layer) => layer !== spiral);

  for (const other of beside) {
    it(`keeps ${other.carrier} on the shared figure, with 3 features`, () => {
      const layers = [spiral, { ...spiral, end: 'outer' as const }, other];
      const blueprint: Blueprint = { ...bundle, arrangement: 'bundle', layers };
      assert.equal(lineStyleSpoilsCount(layers.map((layer) => carrierNamed(layer.carrier)!)), false);
      assert.deepEqual(figureMates(blueprint, 2), layers);
      const features = drawFeatures(randomFrom(1), blueprint);
      assert.equal(features?.length, 3);
    });
  }
});

describe('set operations on strokes', () => {
  const OPERATIONS = ['and', 'firstErasedBySecond', 'or', 'secondErasedByFirst', 'xor'];

  it('offers exactly OR, AND, XOR and both erasures on a stroke layout, by row and column, without post-processing', () => {
    const onStrokes = candidatesAt(10, lineStylesAt(10)).filter((candidate) => isStrokeFigure(candidate.carrier.name, candidate.layout));
    for (const layout of STROKE_LAYOUT_NAMES) {
      const here = onStrokes.filter((candidate) => candidate.layout === layout);
      const found = here.map(({ rule }) => `${String(rule.id.params['op'])}/${rule.id.scope}`).sort();
      assert.deepEqual(found, OPERATIONS.flatMap((op) => [`${op}/column`, `${op}/row`]).sort(), layout);
      for (const { carrier, rule } of here) assert.deepEqual([carrier.name, rule.id.family, rule.id.params['post']], ['places', 'setOperation', undefined]);
    }
  });
});

describe('the chance of a stroke layout', () => {
  it('offers each operation as the same number of candidates on every layout that offers it', () => {
    const offered = new Map<string, Map<string, number>>();
    for (const { carrier, layout, rule } of candidatesAt(6, lineStylesAt(6))) {
      if (carrier.name !== 'places' || rule.id.family !== 'setOperation') continue;
      const op = String(rule.id.params['op']);
      const byLayout = offered.get(op) ?? new Map<string, number>();
      byLayout.set(layout ?? '', (byLayout.get(layout ?? '') ?? 0) + 1);
      offered.set(op, byLayout);
    }
    for (const op of ['and', 'or', 'xor', 'firstErasedBySecond', 'secondErasedByFirst']) {
      const byLayout = offered.get(op);
      assert.ok(byLayout && STROKE_LAYOUT_NAMES.every((layout) => byLayout.has(layout)), op);
      assert.equal(new Set(byLayout.values()).size, 1, `${op}: ${JSON.stringify([...byLayout])}`);
    }
  });
});
