// Directional shapes for the preview page, drawn from hand-made scenes rather than generated puzzles: every shape in
// all 8 rotations at its minimum radius, per line style, with its fills and stroke widths in the options. A check by
// eye that the direction reads at the smallest size the generator may draw (testing scope: legibility by eye).
import { FILLS, STROKE_WIDTHS } from '../src/generator/pools.ts';
import { isLegibleSize, minimumRadius, SMALL_SHAPE_FILL, SPIRAL_FULL_RADIUS, SPIRAL_STROKE_CAPS, spiralGap, spiralLineStyleAllowed, spiralMaxStrokes } from '../src/legibility.ts';
import { boxOf, MIDDLE, placesIn, placesInField, radiusOf } from '../src/generator/fieldGeometry.ts';
import { SIZE_GRADES } from '../src/generator/pools.ts';
import type { LayoutName } from '../src/layouts.ts';
import { LINE_STYLES } from '../test/render/shapeCases.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import { cornersOf, type ShapeType } from '../src/render/shapes.ts';
import type { Element, Picture, Region, Scene } from '../src/scene.ts';
import type { PreviewCase, PreviewSection } from './previewPage.ts';

/** The directional shapes, the new ones first; the triangle and the teardrop to compare the dart with. */
const SHAPES = ['arrow', 'dart', 'triangle', 'teardrop'] as const;
const DEGREES_PER_STEP = 45;
const FIELD_CENTER = [50, 50] as const;
/** The question sits on the last field; the other 8 show the 8 rotations. */
const QUESTION = { row: 2, column: 2 } as const;

interface Look {
  readonly type: string;
  readonly lineStyle: string;
  readonly strokeWidth: string;
  readonly fill: string;
}

/** At the minimum radius of the look's line style and stroke width, for any fill. */
function element({ type, lineStyle, strokeWidth, fill }: Look, rotation: number, radius = minimumRadius({ type, lineStyle, strokeWidth })): Element {
  return { region: 'whole', place: null, center: FIELD_CENTER, radius, type, size: 1, fill, lineStyle, strokeWidth, rotation };
}

/** The 8 rotations of one look in the matrix, the given options below. */
function sceneOf(rotated: (rotation: number) => Element, options: readonly Element[]): Scene {
  const fields = [0, 1, 2].map((row) => [0, 1, 2].map((column): Picture | null => {
    const step = row * 3 + column;
    return row === QUESTION.row && column === QUESTION.column ? null : [rotated(step * DEGREES_PER_STEP)];
  }));
  return { fields, options: options.map((option) => [option]), separations: [] } as unknown as Scene;
}

/** Options: its fills, then its stroke widths, each at rotation 0. */
function lookScene(look: Look): Scene {
  const options = [...FILLS.map((fill) => element({ ...look, fill }, 0)), ...STROKE_WIDTHS.map((strokeWidth) => element({ ...look, strokeWidth }, 0))];
  return sceneOf((rotation) => element(look, rotation), options);
}

/** A small arrow or dart is drawn black: at the black minimum, thin and medium outline in the options. */
const BLACK_STROKE_WIDTHS = ['thin', 'medium'] as const;
const BLACK_SHAPES = ['arrow', 'dart'] as const;

function blackScene(type: string): Scene {
  const look = { type, lineStyle: 'solid', strokeWidth: 'medium', fill: SMALL_SHAPE_FILL };
  const radius = minimumRadius(look);
  return sceneOf((rotation) => element(look, rotation, radius), BLACK_STROKE_WIDTHS.map((strokeWidth) => element({ ...look, strokeWidth }, 0, radius)));
}

const GRADES = Array.from({ length: SIZE_GRADES }, (_unused, index) => index + 1);
/** One grade per place: the 4 places of a 2×2 grid, the corners of a 3×3 grid. */
const GRADE_PLACES: Readonly<Record<LayoutName & ('grid2x2' | 'grid3x3'), readonly number[]>> = { grid2x2: [0, 1, 2, 3], grid3x3: [0, 2, 6, 8] };
const SOLID_MEDIUM = { lineStyle: 'solid', strokeWidth: 'medium' } as const;
const WHITE = 'white';

/** White where its fill reads, else black where the outline still does, else nothing: the generator never draws it. */
function gradedElement(type: string, grade: number, center: readonly [number, number], radius: number, rotation: number): readonly Element[] {
  const look = { type, ...SOLID_MEDIUM, radius };
  const fill = [WHITE, SMALL_SHAPE_FILL].find((candidate) => isLegibleSize({ ...look, fill: candidate }));
  return fill === undefined ? [] : [{ region: 'whole', place: null, center, radius, type, size: grade, fill, ...SOLID_MEDIUM, rotation } as Element];
}

function wholeField(type: string, grade: number, rotation: number): Picture {
  return gradedElement(type, grade, FIELD_CENTER, radiusOf(grade, placesInField(null).size), rotation);
}

function gradesOn(type: string, layout: keyof typeof GRADE_PLACES, rotation: number): Picture {
  const { centers, size } = placesInField(layout);
  return GRADES.flatMap((grade, index) => {
    const center = centers[GRADE_PLACES[layout][index] ?? 0] ?? FIELD_CENTER;
    return gradedElement(type, grade, [center[0], center[1]], radiusOf(grade, size), rotation);
  });
}

/** Grades 1–4 on the whole field (first 4 fields), on a 2×2 and on a 3×3 grid, then both grids turned by 45°. */
function sizeScene(type: string): Scene {
  const fields: (Picture | null)[][] = [
    [wholeField(type, 1, 0), wholeField(type, 2, 0), wholeField(type, 3, 0)],
    [wholeField(type, 4, 0), gradesOn(type, 'grid2x2', 0), gradesOn(type, 'grid3x3', 0)],
    [gradesOn(type, 'grid2x2', DEGREES_PER_STEP), gradesOn(type, 'grid3x3', DEGREES_PER_STEP), null],
  ];
  return { fields, options: [], separations: [] } as unknown as Scene;
}

function previewCase(title: string, scene: Scene): PreviewCase {
  try {
    return { title, rendered: renderPuzzle({ scene, question: QUESTION }) };
  } catch (error) {
    return { title, rendered: (error as Error).message };
  }
}

export function directionalShapesSection(): PreviewSection {
  return {
    title: 'Directional shapes at their minimum radius',
    note: 'Each shape in all 8 rotations of 45°, one case per line style, at the minimum radius of that style. Options: black, white and gray fill, then thin, medium and thick stroke. Every direction must read; no dart may pass for a triangle or a teardrop. Then arrow and dart in black at their black minimum, thin and medium outline in the options. Last: every size grade on the whole field (fields 1–4), on a 2×2 and a 3×3 grid (one grade per place, then turned 45°), white where the fill reads, black where only the outline does, left out where the generator never draws it.',
    cases: SHAPES.flatMap((type) => LINE_STYLES.map((lineStyle) => {
      const look = { type, lineStyle, strokeWidth: 'medium', fill: 'white' };
      return previewCase(`${type}, ${lineStyle}`, lookScene(look));
    })).concat(
      BLACK_SHAPES.map((type) => previewCase(`${type}, black when small`, blackScene(type))),
      SHAPES.map((type) => previewCase(`${type}, size grades 1–4: whole field, 2×2 and 3×3 grid`, sizeScene(type))),
    ),
  };
}

/** Darts and triangles by turns, each at its own minimum radius, so only the notch and the form tell them apart. */
const MIXED: readonly (readonly [string, number])[] = [['dart', 2], ['triangle', 5], ['triangle', 0], ['dart', 7], ['triangle', 4], ['dart', 1], ['dart', 6], ['triangle', 3]];

function mixedScene(fill: string): Scene {
  return sceneOf((rotation) => {
    const [type, step] = MIXED[rotation / DEGREES_PER_STEP] ?? MIXED[0]!;
    const look = { type, ...SOLID_MEDIUM, fill };
    return element(look, step * DEGREES_PER_STEP, minimumRadius(look));
  }, []);
}

/** Sectors need 20 px (src/legibility.ts). */
const SECTOR_RADIUS = minimumRadius({ type: 'triangle', ...SOLID_MEDIUM, sectors: 1 });
const DIVISIONS = [2, 3, 4, 5, 6, 7, 8];

/** The triangle in k pieces, half of them filled, in all 8 rotations. */
function sectorScene(pieces: number): Scene {
  const look = { type: 'triangle', ...SOLID_MEDIUM, fill: WHITE };
  return sceneOf((rotation) => ({ ...element(look, rotation, SECTOR_RADIUS), sectors: Math.floor(pieces / 2), sectorStart: 0, sectorPieces: pieces }), []);
}

const SPIRAL_LINE_STYLES = ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const;
const TRIANGLE_STROKES = SPIRAL_STROKE_CAPS['triangle'] ?? 0;

/** The triangle spiral with 1 stroke in the first field up to all strokes, then all strokes once more. */
function spiralScene(lineStyle: string): Scene {
  const look = { type: 'triangle', lineStyle, strokeWidth: 'medium', fill: WHITE };
  return sceneOf((rotation) => ({ ...element(look, 0, SPIRAL_FULL_RADIUS), strokes: Math.min(rotation / DEGREES_PER_STEP + 1, TRIANGLE_STROKES) }), []);
}

export function triangleSection(): PreviewSection {
  return {
    title: 'Triangle and dart',
    note: 'Darts and triangles mixed at their minimum radius: each must be named at once. The triangle divided into 2–8 pieces at the least radius for sectors: every piece countable.',
    cases: [
      ...[WHITE, 'gray', SMALL_SHAPE_FILL].map((fill) => previewCase(`darts and triangles mixed, ${fill}`, mixedScene(fill))),
      ...DIVISIONS.map((pieces) => previewCase(`triangle in ${pieces} pieces`, sectorScene(pieces))),
    ],
  };
}

export function triangleSpiralSection(): PreviewSection {
  return {
    title: 'Triangle spirals',
    note: 'The triangle spiral in every line style: every stroke countable.',
    cases: SPIRAL_LINE_STYLES.map((lineStyle) => previewCase(`triangle spiral, ${lineStyle}`, spiralScene(lineStyle))),
  };
}

/** 1 or 2 figures per field, one below the other, the spiral on top. Level X's 3 side by side are to be removed. */
const FIGURE_COUNTS = [1, 2] as const;
/** The figures that share a field with the spiral, so its size is judged among them. */
const COMPANIONS = ['circle'] as const;
const COMPANION_GRADE = 3;

interface Slot {
  readonly region: Region;
  readonly center: readonly [number, number];
  /** The side of the place a figure sits in. */
  readonly size: number;
}

function slotsOf(figures: number): readonly Slot[] {
  const regions: readonly Region[] = figures === 1 ? ['whole'] : ['start', 'end'];
  return regions.map((region) => {
    const { centers, size } = placesIn(boxOf(region, figures, 'topToBottom'), MIDDLE);
    return { region, center: [centers[0]![0], centers[0]![1]], size };
  });
}

const spiralRadiusIn = (figures: number): number => slotsOf(figures)[0]!.size / 2;

function companions(figures: number): Picture {
  return slotsOf(figures).slice(1).map(({ region, center, size }, index) => {
    const look = { type: COMPANIONS[index]!, ...SOLID_MEDIUM, fill: WHITE };
    return { ...element(look, 0, radiusOf(COMPANION_GRADE, size)), region, center, size: COMPANION_GRADE };
  });
}

/** A spiral from one stroke of the full spiral to another, among the other figures of its field. */
function spiralPicture(type: string, lineStyle: string, figures: number): (outerStroke: number, innerStroke: number) => Picture {
  const { region, center } = slotsOf(figures)[0]!;
  const spiral = { ...element({ type, lineStyle, strokeWidth: 'medium', fill: WHITE }, 0, spiralRadiusIn(figures)), region, center };
  // Ends that have passed each other leave no spiral, so no stroke count repeats.
  return (outerStroke, innerStroke) => [...(outerStroke > innerStroke ? [] : [{ ...spiral, strokes: innerStroke - outerStroke + 1, outerStroke }]), ...companions(figures)];
}

const mostStrokesIn = (type: string, lineStyle: string, figures: number): number => spiralMaxStrokes(type, spiralRadiusIn(figures), spiralGap([lineStyle]));

function fieldsOf(pictureAt: (row: number, column: number) => Picture): readonly (readonly (Picture | null)[])[] {
  return [0, 1, 2].map((row) => [0, 1, 2].map((column) => (row === QUESTION.row && column === QUESTION.column ? null : pictureAt(row, column))));
}

/**
 * A spiral whose outer end moves: the first 8 fields start at stroke 1 to 8 and end at the innermost stroke. Options:
 * two outer ends one turn apart, then the last stroke alone.
 */
function outerEndScene(type: string, lineStyle: string, figures: number): Scene {
  const most = mostStrokesIn(type, lineStyle, figures);
  const spiral = spiralPicture(type, lineStyle, figures);
  const from = (outerStroke: number): Picture => spiral(outerStroke, most);
  const fields = fieldsOf((row, column) => from(row * 3 + column + 1));
  return { fields, options: [1, 1 + cornersOf(type as ShapeType), most].map(from), separations: [] } as unknown as Scene;
}

/** The outer and inner stroke of each field: one row shrinks, one grows and one slides, a stroke per field. */
function endsOf(most: number): readonly ((column: number) => readonly [number, number])[] {
  const shrinking = (column: number): readonly [number, number] => [1 + column, most - column];
  return [shrinking, (column) => shrinking(2 - column), (column) => [1 + column, most - 2 + column]];
}

/** Options: the field with the "?", then the outermost and the innermost stroke alone. */
function twoEndScene(type: string, lineStyle: string, figures: number): Scene {
  const most = mostStrokesIn(type, lineStyle, figures);
  const spiral = spiralPicture(type, lineStyle, figures);
  const rows = endsOf(most);
  const picture = ([outer, inner]: readonly [number, number]): Picture => spiral(outer, inner);
  const fields = fieldsOf((row, column) => picture(rows[row]!(column)));
  return { fields, options: [rows[2]!(2), [1, 1] as const, [most, most] as const].map(picture), separations: [] } as unknown as Scene;
}

/** A case per spiral shape, line style and size; a spiral of less than a full turn and a stroke is left out. */
function spiralCases(scene: (type: string, lineStyle: string, figures: number) => Scene): readonly PreviewCase[] {
  return Object.keys(SPIRAL_STROKE_CAPS).flatMap((type) => SPIRAL_LINE_STYLES
    .filter((lineStyle) => spiralLineStyleAllowed(type, lineStyle))
    .flatMap((lineStyle) => FIGURE_COUNTS
      .filter((figures) => mostStrokesIn(type, lineStyle, figures) > cornersOf(type as ShapeType))
      .map((figures) => previewCase(`${type}, ${lineStyle}, ${figures} ${figures === 1 ? 'figure' : 'figures'} per field`, scene(type, lineStyle, figures)))));
}

export function twoEndSection(): PreviewSection {
  return {
    title: 'Two-ended spirals',
    note: 'Each spiral shape, line style and size as above. Row 1 shrinks and row 2 grows by both ends at once; row 3 slides with the same number of strokes. A field whose ends have passed each other shows no spiral. Every stroke must lie where the full spiral has it, and both ends must be readable, also at phone width. Option A continues row 3, B is the outermost stroke alone, C the innermost.',
    cases: spiralCases(twoEndScene),
  };
}

export function outerEndSection(): PreviewSection {
  return {
    title: 'Spirals whose outer end changes',
    note: 'Each spiral shape, line style and size: the spiral is as small as it gets when the field holds 1 or 2 figures, the other figure below it. The fields start at stroke 1 to 8 of the full spiral (as far as it has strokes; later fields show no spiral) and all end at its innermost stroke. Every stroke a field shows must lie where the full spiral has it, and the number of strokes must be countable. Options A and B are one turn apart: they must be told apart at once. Option C is the innermost stroke alone. A shape too small to hold a spiral is left out.',
    cases: spiralCases(outerEndScene),
  };
}
