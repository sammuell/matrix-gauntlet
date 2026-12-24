/**
 * Legibility: every element of the scene can be seen and told apart at the size it is drawn (src/legibility.ts).
 * A runtime guard: the generator draws again on a violation; a puzzle file without a scene is skipped.
 */

import { DOT, HALO_WIDTH, isConfusable, isLegibleSize, strokesTellApart, maxSectorPieces, minimumRadius, NO_FILL, outerShapeAllowed, OUTER_FILL, spiralHoldsInnerFigure, spiralLineStyleAllowed, spiralMaxStrokes, spiralStrokeWidthAllowed, SPIRAL_MIN_STROKES_BETWEEN_ENDS, tooFewStrokes } from '../legibility.ts';
import { spiralGapOf, STROKE_WIDTH } from '../render/shapes.ts';
import type { Element, Picture } from '../scene.ts';
import { twoEndsOf } from '../derived.ts';
import { ALL_POSITIONS, valueAt } from '../matrix.ts';
import { optionValue, type Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';
import { pictures, type Located } from './pictures.ts';

/** Sector pieces are filled black (src/render/sectors.ts). */
const SECTOR_COLOR = 'black';

function describe(element: Element): string {
  return `${element.lineStyle} ${element.strokeWidth} ${element.type}`;
}

function isSpiral(element: Element): boolean {
  return element.strokes !== undefined;
}

/** A spiral's size follows from its strokes, not its radius; its strokes must stay countable. */
function spiralProblem(element: Element, gap: number): string | null {
  if (!spiralLineStyleAllowed(element.type, element.lineStyle)) return `${element.lineStyle} hides the strokes of a ${element.type} spiral`;
  if (!spiralStrokeWidthAllowed(element.lineStyle, element.strokeWidth)) return `${element.strokeWidth} ${element.lineStyle} turns of a spiral touch`;
  const most = spiralMaxStrokes(element.type, element.radius, gap);
  const innermost = (element.outerStroke ?? 1) - 1 + (element.strokes ?? 0);
  if (innermost > most) return `${innermost} strokes on a ${element.type} spiral of radius ${element.radius} leave no hole: at most ${most}`;
  return null;
}

function elementProblem(element: Element, gap: number): string | null {
  if (isSpiral(element)) return spiralProblem(element, gap);
  const most = maxSectorPieces(element.type);
  if (element.sectorPieces !== undefined && element.sectorPieces > most) return `a ${element.type} divided into ${element.sectorPieces} pieces: at most ${most}, or its pieces are slivers`;
  if (isLegibleSize(element)) return null;
  return `${describe(element)} at ${element.radius} px is below its minimum of ${minimumRadius(element)} px`;
}

/** Two strokes of a stroke figure that read as one. */
function strokeProblems(picture: Picture): readonly (string | null)[] {
  const strokes = picture.flatMap(({ ends }) => (ends === undefined ? [] : [ends]));
  const crowded = strokes.some((first, index) => strokes.slice(index + 1).some((second) => !strokesTellApart(first, second)));
  return crowded ? ['strokes too close to tell apart'] : [];
}

/** The inner figure shows only inside a single white outer figure with room in the middle. */
function nestingProblem(picture: Picture): string | null {
  if (!picture.some((element) => element.region === 'inner')) return null;
  const outer = picture.filter((element) => element.region === 'outer');
  if (outer.length > 1) return `${outer.length} outer figures: the inner figure sits in only one`;
  const [shape] = outer;
  if (shape === undefined) return null;
  if (isSpiral(shape)) return spiralHoldsInnerFigure(shape.type) ? null : `the hole of a ${shape.type} spiral has no room for an inner figure`;
  if (!outerShapeAllowed(shape.type)) return `a ${shape.type} leaves no room for an inner figure`;
  if (shape.fill !== OUTER_FILL) return `a ${shape.fill} outer figure hides the inner figure`;
  return null;
}

/** The color of the element's filled area, if it has one: sector pieces are filled black, a spiral is lines only. */
function filledColor(element: Element): string | null {
  if (isSpiral(element)) return null;
  if ((element.sectors ?? 0) > 0) return SECTOR_COLOR;
  return element.fill === OUTER_FILL || element.fill === NO_FILL ? null : element.fill;
}

/** How far an element's ink reaches past its circumcircle: half its outline, none for a dot. */
function strokeReach(element: Element): number {
  if (element.type === DOT) return 0;
  return (STROKE_WIDTH[element.strokeWidth as keyof typeof STROKE_WIDTH] ?? 0) / 2;
}

/**
 * Whether two elements are places of one layer's figure: the scene does not say which layer an element belongs to,
 * but a layer places copies of one figure, and those stand apart by the layout's spacing, not by a halo.
 */
function sameFigure(a: Element, b: Element): boolean {
  return a.place !== null && b.place !== null && a.region === b.region && a.type === b.type && a.size === b.size;
}

function meet(lower: Element, upper: Element): boolean {
  const distance = Math.hypot(lower.center[0] - upper.center[0], lower.center[1] - upper.center[1]);
  return distance < lower.radius + strokeReach(lower) + upper.radius + strokeReach(upper) + HALO_WIDTH;
}

/**
 * A safety net for the generator's halo rule: an element on a filled area of an earlier element in
 * the color of that area merges into it unless it has a halo.
 */
function haloProblems(picture: Picture): readonly (string | null)[] {
  return picture.map((upper, index) => {
    if (upper.halo === true) return null;
    const lower = picture.slice(0, index).find((below) => filledColor(below) === upper.fill && !sameFigure(below, upper) && meet(below, upper));
    return lower === undefined ? null : `a ${upper.fill} ${upper.type} on the ${upper.fill} ${lower.type} below it has no halo and merges into it`;
  });
}

function problemsIn({ where, picture }: Located, gap: number): readonly Finding[] {
  const problems = [...picture.map((element) => elementProblem(element, gap)), nestingProblem(picture), ...haloProblems(picture), ...strokeProblems(picture)];
  return problems.flatMap((problem) => (problem === null ? [] : [finding('legibility', 'error', where, problem)]));
}

/** The pairs of types in which two pictures differ, or null when they differ in anything else. */
function typeDifferences(a: Picture, b: Picture): readonly (readonly [Element, Element])[] | null {
  if (a.length !== b.length) return null;
  const pairs = a.map((element, index) => [element, b[index]] as const);
  const differs = (x: Element, y: Element | undefined): boolean => y === undefined || JSON.stringify({ ...x, type: '' }) !== JSON.stringify({ ...y, type: '' });
  if (pairs.some(([x, y]) => differs(x, y))) return null;
  return pairs.flatMap(([x, y]) => (y === undefined || x.type === y.type ? [] : [[x, y] as const]));
}

/** A wrong option that differs from the solution only in a shape that looks like the solution's makes the answer a guess. */
function confusions(context: CheckContext): readonly Finding[] {
  const options = context.scene?.options ?? [];
  const solution = options[context.puzzle.answer];
  if (solution === undefined) return [];
  return options.flatMap((picture, index) => {
    if (index === context.puzzle.answer) return [];
    const pair = typeDifferences(solution, picture)?.find(([x, y]) => isConfusable(x.type, y.type, x));
    return pair === undefined ? [] : [finding('legibility', 'error', `option ${optionLetter(index)}`, `its ${pair[1].type} is hard to tell from the solution's ${pair[0].type}`)];
  });
}

/** Read off the features, so a puzzle file without a scene is checked too. */
function shortEnds(context: CheckContext): readonly Finding[] {
  const ends = twoEndsOf(context.puzzle.features);
  if (ends === undefined) return [];
  const { inner, outer } = ends;
  const short = (where: string, valueOf: (feature: Feature) => number): readonly Finding[] =>
    tooFewStrokes(valueOf(inner), valueOf(outer)) ? [finding('legibility', 'error', where, `its spiral has fewer than ${SPIRAL_MIN_STROKES_BETWEEN_ENDS} strokes`)] : [];
  return [
    ...ALL_POSITIONS.flatMap((position) => short(`field ${position.row},${position.column}`, (feature) => valueAt(feature.values, position))),
    ...context.puzzle.options.flatMap((option, index) => short(`option ${optionLetter(index)}`, (feature) => optionValue(option, feature.name))),
  ];
}

export const legibility: Check = {
  name: 'legibility',
  dependsOn: 'scene',
  run: (context) => {
    const located = pictures(context);
    // Every spiral of a puzzle is drawn with one gap, as render derives it.
    const gap = spiralGapOf(located.flatMap(({ picture }) => picture));
    return [...shortEnds(context), ...located.flatMap((entry) => problemsIn(entry, gap)), ...confusions(context)];
  },
};
