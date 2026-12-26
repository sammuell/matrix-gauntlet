// One case per change of plans/svg-renderer.md for the preview page: `generate` arguments, a fixed seed plus
// pins, and what the case must show. The seeds were searched once; when the generator changes, a case may stop
// showing its change, and the page then says so instead of hiding it.
import { readDefinition } from '../src/definition.ts';
import { run } from '../src/gauntlet.ts';
import { minimumRadius } from '../src/legibility.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import type { Element } from '../src/scene.ts';
import { fakeIo } from '../test/io.ts';
import type { PreviewCase, PreviewSection } from './previewPage.ts';

/** What `generate` prints, as far as the cases look at it. */
export interface Printed {
  readonly scene: { readonly fields: readonly (readonly (readonly Element[] | null)[])[]; readonly options: readonly (readonly Element[])[]; readonly separations: readonly { readonly kind: string; readonly from?: readonly number[]; readonly to?: readonly number[] }[] };
  readonly solution: { readonly noise: string | null };
}

export interface GeneratedCase {
  readonly title: string;
  readonly args: readonly string[];
  /** What the case must show; checked on the generated puzzle. */
  readonly shows: { readonly what: string; readonly holds: (printed: Printed) => boolean };
}

export interface CaseSection {
  readonly title: string;
  readonly cases: readonly GeneratedCase[];
  /** Why part of the change has no generated case. */
  readonly note?: string;
}

/**
 * Generates the case from a fresh state, as a replay does, and draws it. A case whose puzzle no longer shows its
 * change is still drawn, with its title saying so.
 */
export function previewCaseOf({ title, args, shows }: GeneratedCase): PreviewCase {
  const io = fakeIo({});
  if (run(['generate', ...args], io) !== 0) return { title, rendered: io.output.trim() };
  const definition = readDefinition(io.output);
  if (typeof definition === 'string') return { title, rendered: definition };
  const shown = shows.holds(JSON.parse(io.output) as Printed) ? shows.what : `NO LONGER SHOWS ${shows.what}`;
  try {
    return { title: `${title}: ${shown}`, rendered: renderPuzzle(definition) };
  } catch (error) {
    return { title: `${title}: ${shown}`, rendered: (error as Error).message };
  }
}

export function previewSectionOf({ title, cases, note }: CaseSection): PreviewSection {
  return { title, cases: cases.map(previewCaseOf), ...(note === undefined ? {} : { note }) };
}

const pictures = (printed: Printed): (readonly Element[])[] =>
  [...printed.scene.fields.flat(), ...printed.scene.options].flatMap((picture) => (picture === null ? [] : [picture]));
const elementsOf = (printed: Printed): Element[] => pictures(printed).flat();
const some = (what: string, test: (element: Element) => boolean) => ({ what, holds: (printed: Printed) => elementsOf(printed).some(test) });
const all = (what: string, holds: (printed: Printed) => boolean) => ({ what, holds });
const both = (first: ReturnType<typeof some>, second: ReturnType<typeof some>) =>
  all(`${first.what} and ${second.what}`, (printed) => first.holds(printed) && second.holds(printed));

const COUNT_ROW = 'progression(start=free,step=1)/row@count';
const COUNT_RAYS = 'progression(across=1,down=1)/matrix@count:rays';
const ROTATE_RAYS = 'progression(across=1,down=1)/matrix@rayStart';
const FILL_ROW = 'distributeThree/row@fill';
const TYPE_ROW = 'distributeThree/row@type';
const SIDES = 'sideSum/row@sides';
const NOR = 'setOperation(op=nor)/row@places:corners4';
const SPIRAL_ROW = 'progression(start=free,step=1)/row@spiral';
const SECTORS_ROW = 'progression(start=free,step=1)/row@sectors';

const dots = some('count dots', (element) => element.type === 'dot');
const region = (name: string) => some(`the ${name} region`, (element) => element.region === name);
const inner = region('inner');
const outer = region('outer');
const separation = (kind: string) => all(`a separation ${kind}`, (printed) => printed.scene.separations.some((entry) => entry.kind === kind));
const line = (direction: string, test: (from: readonly number[], to: readonly number[]) => boolean) =>
  all(`a dividing line, ${direction}`, (printed) => printed.scene.separations.some((entry) => entry.kind === 'line' && entry.from !== undefined && entry.to !== undefined && test(entry.from, entry.to)));
const noise = (name: string) => all(`${name} noise`, (printed) => printed.solution.noise === name);
const lineStyle = (style: string) => some(`${style} lines`, (element) => element.lineStyle === style);
const countedRays = some('counted rays', (element) => element.place?.startsWith('rays:') ?? false);
const spiral = some('a spiral', (element) => element.strokes !== undefined);
const pieces = (count: number, shape?: string) =>
  some(`${count} pieces${shape === undefined ? '' : ` through the corners of a ${shape}`}`, (element) => element.sectorPieces === count && (shape === undefined || element.type === shape));
/** A fill of one count that turns: every divided element fills as many pieces, starting at more than one piece. */
const turningFill = all('a fill of one count, starting at different pieces', (printed) => {
  const divided = elementsOf(printed).filter((element) => element.sectorStart !== undefined);
  return new Set(divided.map((element) => element.sectors)).size === 1 && new Set(divided.map((element) => element.sectorStart)).size > 1;
});
const sectorCase = (title: string, level: number, count: number, shows: GeneratedCase['shows'], extra: readonly string[] = []): GeneratedCase =>
  generated(title, ['--level', String(level), '--seed', '1', '--layer', SECTORS_ROW, ...extra, '--sector-pieces', String(count)], shows);

/** How far above its minimum radius an element may be and still show that minimum. */
const NEAR_MINIMUM = 3;
const atMinimum = (what: string, limit: number, test: (element: Element) => boolean = () => true) =>
  some(what, (element) => element.type !== 'dot' && test(element) && minimumRadius(element) === limit && element.radius < limit + NEAR_MINIMUM);
/** Two elements of one color on one picture whose shapes overlap: without the halo they merge. */
const sameColorOverlap = (what: string, test: (below: Element, above: Element) => boolean) =>
  all(what, (printed) => pictures(printed).some((picture) => picture.some((below, index) => picture.slice(index + 1).some((above) =>
    test(below, above) && Math.hypot(below.center[0] - above.center[0], below.center[1] - above.center[1]) < below.radius + above.radius))));
const DICE_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const countsOf = (printed: Printed): Set<number> =>
  new Set(pictures(printed).map((picture) => picture.filter((element) => element.place?.startsWith('grid3x3') ?? false).length));
const allDice = all('dice patterns 1–9', (printed) => DICE_COUNTS.every((count) => countsOf(printed).has(count)));

const generated = (title: string, args: readonly string[], shows: GeneratedCase['shows']): GeneratedCase => ({ title, args, shows });

export const SPIRAL_CASE_SECTION: CaseSection = {
  title: 'Spiral from the outer end',
  note: 'Generated spirals whose inner end changes; a changing outer end and two ends have their own sections above.',
  cases: [
    generated('solid', ['--level', '8', '--seed', '1', '--layer', SPIRAL_ROW], spiral),
    generated('wavy, gap 8', ['--level', '8', '--seed', '5', '--layer', SPIRAL_ROW, '--line-style', 'wavy'], both(spiral, lineStyle('wavy'))),
  ],
};

export const CASE_SECTIONS: readonly CaseSection[] = [
  {
    title: 'Minimum radii',
    cases: [
      generated('7 px', ['--level', '3', '--seed', '10'], atMinimum('a shape near 7 px', 7)),
      generated('dashed, 16 px', ['--level', '5', '--seed', '11', '--line-style', 'shortDash'], atMinimum('a dashed shape near 16 px', 16, (element) => element.lineStyle === 'shortDash')),
      generated('dotted, 16 px', ['--level', '4', '--seed', '11', '--line-style', 'dotted'], atMinimum('a dotted shape near 16 px', 16, (element) => element.lineStyle === 'dotted')),
      generated('thick, 16 px', ['--level', '9', '--seed', '3'], atMinimum('a thick shape near 16 px', 16, (element) => element.strokeWidth === 'thick')),
      generated('wavy, 26 px', ['--level', '3', '--seed', '2', '--line-style', 'wavy'], atMinimum('a wavy shape near 26 px', 26, (element) => element.lineStyle === 'wavy')),
      generated('zigzag, 26 px', ['--level', '3', '--seed', '2', '--line-style', 'zigzag'], atMinimum('a zigzag shape near 26 px', 26, (element) => element.lineStyle === 'zigzag')),
      generated('heptagon or octagon, 20 px', ['--level', '3', '--seed', '2'], atMinimum('a heptagon or octagon near 20 px', 20, (element) => element.type === 'heptagon' || element.type === 'octagon')),
      generated('sectors, 20 px', ['--level', '3', '--seed', '7'], atMinimum('sectors near 20 px', 20, (element) => (element.sectors ?? 0) > 0)),
    ],
  },
  {
    title: 'Count dots',
    cases: [
      generated('two regions', ['--level', '4', '--seed', '1', '--layer', COUNT_ROW, '--layer', FILL_ROW], both(dots, region('end'))),
      generated('three regions', ['--level', '6', '--seed', '1', '--layer', COUNT_ROW, '--layer', FILL_ROW, '--layer', TYPE_ROW], both(dots, region('middle'))),
    ],
  },
  {
    title: 'Count placement: dice and the 8 fill orders',
    cases: ['topLeftByRow', 'topLeftByColumn', 'topRightByRow', 'topRightByColumn', 'bottomLeftByRow', 'bottomLeftByColumn', 'bottomRightByRow', 'bottomRightByColumn']
      .map((order) => generated(order, ['--level', '4', '--seed', '1', '--layer', COUNT_ROW, '--fill-order', order], some('a count', (element) => element.place?.startsWith('grid3x3') ?? false)))
      .concat(generated('dice', ['--level', '4', '--seed', '1', '--layer', COUNT_ROW, '--fill-order', 'dice'], allDice)),
  },
  {
    title: 'Random count places',
    cases: [generated('count places as noise', ['--level', '9', '--seed', '14'], noise('countPlaces'))],
  },
  {
    title: 'Nesting',
    note: 'An inner figure in a spiral has no case: in 600 puzzles of levels VIII–X (seeds 1–200), no outer figure was a spiral.',
    cases: [
      generated('outer grade 4, one inner figure', ['--level', '6', '--seed', '3'], both(outer, inner)),
      generated('inner count on 2×2', ['--level', '9', '--seed', '11'], both(outer, some('an inner count', (element) => element.region === 'inner' && (element.place?.startsWith('grid2x2') ?? false)))),
    ],
  },
  {
    title: 'Line style',
    cases: [
      generated('constant dash-dot', ['--level', '3', '--seed', '1', '--line-style', 'dashDot'], lineStyle('dashDot')),
      generated('constant wavy', ['--level', '3', '--seed', '2', '--line-style', 'wavy'], lineStyle('wavy')),
      generated('line style as noise', ['--level', '6', '--seed', '170'], noise('lineStyle')),
    ],
  },
  {
    title: 'Regions',
    cases: [
      generated('top to bottom, start and end', ['--level', '4', '--seed', '1', '--layer', COUNT_ROW, '--layer', FILL_ROW, '--regions', 'topToBottom'], region('start')),
      generated('left to right, start and end', ['--level', '4', '--seed', '1', '--layer', COUNT_ROW, '--layer', FILL_ROW, '--regions', 'leftToRight'], region('start')),
      generated('left to right, three regions', ['--level', '6', '--seed', '1', '--layer', COUNT_ROW, '--layer', FILL_ROW, '--layer', TYPE_ROW, '--regions', 'leftToRight'], region('middle')),
    ],
  },
  {
    title: 'Separations',
    note: 'The diagonal divisions are drawn on level I: with a second layer in its region, side as sign never draws them.',
    cases: [
      generated('dividing line, horizontal', ['--level', '8', '--seed', '1', '--layer', SIDES, '--division', 'horizontal'], line('horizontal', (from, to) => from[1] === to[1])),
      generated('dividing line, vertical', ['--level', '8', '--seed', '1', '--layer', SIDES, '--division', 'vertical'], line('vertical', (from, to) => from[0] === to[0])),
      generated('dividing line, diagonal', ['--level', '1', '--seed', '1', '--layer', SIDES, '--division', 'diagonal'], line('diagonal', (from, to) => from[0] !== to[0] && from[1] !== to[1])),
      generated('dividing line, anti-diagonal', ['--level', '1', '--seed', '1', '--layer', SIDES, '--division', 'antiDiagonal'], line('anti-diagonal', (from, to) => from[0] !== to[0] && from[1] !== to[1])),
      generated('guide lines', ['--level', '7', '--seed', '1', '--layer', NOR, '--separation', 'guideLines'], separation('guideLines')),
      generated('faint dots', ['--level', '7', '--seed', '1', '--layer', NOR, '--separation', 'faintDots'], separation('faintDots')),
    ],
  },
  {
    title: '"?" and hidden field',
    cases: [generated('"?" and hatching', ['--level', '5', '--seed', '1', '--question', '2,2', '--hidden', '0,0'], all('a hidden field', (printed) => printed.scene.fields.flat().filter((field) => field === null).length === 2))],
  },
  {
    title: 'Halo',
    note: 'An element on a filled area of an earlier layer has a halo in the surface color, so it stays apart from that area; a plain nesting, separate regions, white figures, separations, dividing lines and frames have none.',
    cases: [
      generated('black count dots on a black sector fill', ['--level', '9', '--seed', '5'], sameColorOverlap('haloed black dots on black sectors', (below, above) => (below.sectors ?? 0) > 0 && above.region === 'inner' && above.fill === 'black' && above.halo === true)),
      generated('inner figure and spiral on a sector-filled outer figure', ['--level', '10', '--seed', '2'], sameColorOverlap('a haloed figure on a sector fill', (below, above) => below.sectors !== undefined && above.halo === true)),
    ],
  },
  {
    title: 'Sector division',
    note: 'Below level IV a polygon is divided through its corners, any other shape into halves, quarters or eighths; from level IV into any 2–8 pieces. The pieces turn with the shape; piece 0 starts at its top, or at its first corner clockwise from the top. The triangle runs 3 pieces through its corners and 6 also through the middles of its sides.',
    cases: [
      sectorCase('triangle, level II', 2, 3, pieces(3, 'triangle')),
      // Halves leave 3 values, too few for the wrong values of a single layer: a count layer gives the options theirs.
      sectorCase('halves, level III, with a count layer', 3, 2, pieces(2), ['--layer', COUNT_ROW]),
      sectorCase('quarters, level II', 2, 4, pieces(4)),
      sectorCase('5 pieces, level V', 5, 5, pieces(5)),
      sectorCase('7 pieces, level V', 5, 7, pieces(7)),
    ],
  },
  {
    title: 'Start piece',
    note: 'A start-piece rule keeps the count of filled pieces (1 to k − 1) and moves where the fill starts; a step is at most half the pieces.',
    cases: [
      generated('turning, level II', ['--level', '2', '--seed', '1', '--layer', 'progression(across=1,down=1)/matrix@sectorStart'], turningFill),
      generated('Distribute Three on 6 pieces, level V', ['--level', '5', '--seed', '1', '--layer', 'distributeThree/row@sectorStart', '--sector-pieces', '6'], both(turningFill, pieces(6))),
    ],
  },
  {
    title: 'Counted rays',
    note: 'The rays around the center are counted, 0–8, next to each other from one start ray. A rule may rotate them by the start ray. As noise they stand on random places.',
    cases: [
      generated('number of rays, level II', ['--level', '2', '--seed', '1', '--layer', COUNT_RAYS], countedRays),
      generated('rotating rays, level II', ['--level', '2', '--seed', '1', '--layer', ROTATE_RAYS], countedRays),
      generated('number and rotation, level II', ['--level', '2', '--seed', '1', '--layer', COUNT_RAYS, '--layer', ROTATE_RAYS], countedRays),
      generated('beside another layer, level V', ['--level', '5', '--seed', '1', '--layer', COUNT_RAYS], countedRays),
      generated('random places, level VI', ['--level', '6', '--seed', '7', '--layer', COUNT_RAYS], noise('countPlaces')),
    ],
  },
  {
    title: 'Fill direction',
    note: 'Clockwise only below level IV; from level IV either way, the same way in every field of the layer.',
    cases: (['clockwise', 'counterclockwise'] as const).map((direction) =>
      generated(`${direction}, level IV`, ['--level', '4', '--seed', '1', '--layer', SECTORS_ROW, '--sector-pieces', '8', '--sector-direction', direction],
        some(`a ${direction} fill`, (element) => (element.sectorDirection ?? 'clockwise') === direction && (element.sectors ?? 0) > 1))),
  },
  {
    title: 'Arrow and dart',
    note: 'Directional shapes: arrow and dart as types next to the other base shapes, turned by a rotation rule and as rotation noise. Rotation 0 points up, each step turns 45° clockwise.',
    cases: [
      generated('type layer, level IV', ['--level', '4', '--seed', '4', '--layer', 'distributeThree/row@type'], both(some('an arrow', (element) => element.type === 'arrow'), some('a dart', (element) => element.type === 'dart'))),
      generated('turning arrow, level V', ['--level', '5', '--seed', '2', '--layer', 'progression(start=free,step=1)/row@rotation'], some('a turning arrow', (element) => element.type === 'arrow' && element.rotation !== 0)),
      generated('turning dart, level V', ['--level', '5', '--seed', '3', '--layer', 'progression(start=free,step=1)/row@rotation'], some('a turning dart', (element) => element.type === 'dart' && element.rotation !== 0)),
      generated('rotation noise, level VII', ['--level', '7', '--seed', '92'], some('an arrow or dart turned by noise', (element) => ['arrow', 'dart'].includes(element.type) && element.rotation !== 0)),
    ],
  },
  {
    title: 'Visual checks: fresh state per seed',
    cases: [[4, 7], [6, 2], [9, 2], [9, 3], [9, 7], [9, 18], [10, 7]].map(([level, seed]) =>
      generated(`level ${level}, seed ${seed}`, ['--level', String(level), '--seed', String(seed)], all('a puzzle', () => true))),
  },
];
