/**
 * Legibility: every element of the scene can be seen and told apart at the size it is drawn (src/legibility.ts).
 * A runtime guard: the generator draws again on a violation; a puzzle file without a scene is skipped.
 */

import { isConfusable, isLegibleSize, minimumRadius, outerShapeAllowed, OUTER_FILL, spiralHoldsInnerFigure, spiralLineStyleAllowed, spiralStrokeWidthAllowed } from '../legibility.ts';
import type { Element, Picture } from '../scene.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

interface Located {
  /** "field 1,2" or "option B". */
  readonly where: string;
  readonly picture: Picture;
}

function pictures(context: CheckContext): readonly Located[] {
  const scene = context.scene;
  if (scene === null) return [];
  const fields = scene.fields.flatMap((row, rowIndex) =>
    row.flatMap((picture, column) => (picture === null ? [] : [{ where: `field ${rowIndex + 1},${column + 1}`, picture }])),
  );
  return [...fields, ...scene.options.map((picture, index) => ({ where: `option ${optionLetter(index)}`, picture }))];
}

function describe(element: Element): string {
  return `${element.lineStyle} ${element.strokeWidth} ${element.type}`;
}

function isSpiral(element: Element): boolean {
  return element.strokes !== undefined;
}

/** A spiral's size follows from its strokes, not its radius; its strokes must stay countable. */
function spiralProblem(element: Element): string | null {
  if (!spiralLineStyleAllowed(element.type, element.lineStyle)) return `${element.lineStyle} hides the strokes of a ${element.type} spiral`;
  if (!spiralStrokeWidthAllowed(element.lineStyle, element.strokeWidth)) return `${element.strokeWidth} ${element.lineStyle} turns of a spiral touch`;
  return null;
}

function elementProblem(element: Element): string | null {
  if (isSpiral(element)) return spiralProblem(element);
  if (isLegibleSize(element)) return null;
  return `${describe(element)} at ${element.radius} px is below its minimum of ${minimumRadius(element)} px`;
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

function problemsIn({ where, picture }: Located): readonly Finding[] {
  const problems = [...picture.map(elementProblem), nestingProblem(picture)];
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

export const legibility: Check = {
  name: 'legibility',
  run: (context) => [...pictures(context).flatMap(problemsIn), ...confusions(context)],
};
