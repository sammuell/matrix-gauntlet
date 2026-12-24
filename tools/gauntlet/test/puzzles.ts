/** Example puzzles shared by several tests. */

import { BOTTOM_RIGHT, nominal, ordinal, placeset, type RawMatrix, type RawPuzzle } from './helpers.ts';

const COLORS = ['outline', 'gray', 'white'];

/**
 * The puzzle from 2026-12-09 (level VII): three places above and three below a line.
 * Field 3 = field 1 ∪ field 2, then top and bottom swapped; the color is Latin.
 * Places: 0-2 top left/middle/right, 3-5 bottom left/middle/right.
 * The number of circles also follows c = a + b - 1, because the two fields always share one place.
 * Options as in the picture: A 3 gray at the wrong places, E the solution.
 */
export function orFlipPuzzle(options: RawPuzzle['options'] = OR_FLIP_OPTIONS): RawPuzzle {
  return {
    level: 7,
    features: [
      placeset('circles', 'halves6', 'setOperation(op=or,post=mirrorTopBottom)/row', [
        [[0, 4], [1, 4, 5], [1, 2, 3, 4]],
        [[2, 3], [0, 3], [0, 3, 5]],
        [[1, 5], [0, 1], [2, 3, 4]],
      ]),
      nominal('color', COLORS, 'latin(orientation=rising)/matrix', [
        ['outline', 'gray', 'white'],
        ['gray', 'white', 'outline'],
        ['white', 'outline', 'gray'],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options,
    answer: 4,
  };
}

export const OR_FLIP_OPTIONS: RawPuzzle['options'] = [
  { circles: [0, 1, 5], color: 'gray' },
  { circles: [2, 3, 4], color: 'outline' },
  { circles: [2, 3], color: 'gray' },
  { circles: [2, 3], color: 'outline' },
  { circles: [2, 3, 4], color: 'gray' },
  { circles: [0, 1, 5], color: 'outline' },
];

/** The same puzzle without option A, so counting and color alone find the solution. */
export const OR_FLIP_OPTIONS_WITHOUT_BLOCKER: RawPuzzle['options'] = [
  { circles: [0, 5], color: 'gray' },
  ...OR_FLIP_OPTIONS.slice(1),
];

/**
 * A valid level IV puzzle that passes every check: count + 1 per row from a free start (4 values in
 * the options, it has the higher rule level), fill Latin per column (2 values). Solution: 3, white.
 */
export function validLevel4(): RawPuzzle {
  const counts = [3, 2, 4, 1];
  const fills = ['gray', 'white'];
  return {
    level: 4,
    features: [
      ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
        [2, 3, 4],
        [5, 6, 7],
        [1, 2, 3],
      ]),
      nominal('fill', ['black', 'white', 'gray'], 'latin(orientation=rising)/matrix', [
        ['black', 'white', 'gray'],
        ['white', 'gray', 'black'],
        ['gray', 'black', 'white'],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: fills.flatMap((fill) => counts.map((count) => ({ count, fill }))),
    answer: 4,
  };
}

/** Count + 1 in every row, from a free start (level IV). */
export function countPuzzle(): RawPuzzle {
  return {
    level: 4,
    features: [
      ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
        [1, 2, 3],
        [4, 5, 6],
        [2, 3, 4],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: [{ count: 3 }, { count: 5 }, { count: 4 }, { count: 6 }],
    answer: 2,
  };
}

type Figures = readonly (readonly number[])[];

/**
 * A stroke overlay of constant rows and constant columns at level IX, the "?" at the bottom right: `rows` holds the
 * first layer's figure of each row, `columns` the second's of each column. Its one option is the solution.
 */
export function overlayPuzzle(layout: string, rows: Figures, columns: Figures): RawPuzzle {
  const matrix = (at: (row: number, column: number) => readonly number[]): RawMatrix =>
    [0, 1, 2].map((row) => [0, 1, 2].map((column) => at(row, column))) as unknown as RawMatrix;
  return {
    level: 9,
    features: [
      placeset('lines', layout, 'constant/row', matrix((row) => rows[row] ?? [])),
      placeset('lines2', layout, 'constant/column', matrix((_row, column) => columns[column] ?? [])),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: [{ lines: rows[2] ?? [], lines2: columns[2] ?? [] }],
    answer: 0,
  };
}
