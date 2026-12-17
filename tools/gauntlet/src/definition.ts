/**
 * The puzzle definition: what `generate` prints and `render` draws, later stored in a database. It carries a format
 * number, so a stored definition is never drawn by code that reads it differently (V1). A breaking change raises it.
 */

import type { Scene } from './scene.ts';

export const DEFINITION_FORMAT = 1;

/** Where the "?" sits: row and column 0–2 of the matrix. */
export interface Position {
  readonly row: number;
  readonly column: number;
}

/** What the picture depends on: the answer and the solution never reach it. */
export interface PuzzleDefinition {
  readonly scene: Scene;
  readonly question: Position;
}

const MATRIX_SIDE = 3;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isIndex = (value: unknown): boolean => Number.isInteger(value) && (value as number) >= 0 && (value as number) < MATRIX_SIDE;

/** The definition in `text`, or a message naming what is wrong with it. Elements are checked as they are drawn. */
/** Only known formats are read (V1, V2): a file of another format would be misread without notice. */
export function formatProblem(format: unknown): string | null {
  if (format === undefined) return `missing format: the definition must carry "format": ${DEFINITION_FORMAT}`;
  return format === DEFINITION_FORMAT ? null : `unknown format ${String(format)}`;
}

export function readDefinition(text: string): PuzzleDefinition | string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return 'The puzzle definition is not JSON';
  }
  if (!isObject(parsed)) return 'The puzzle definition is not a JSON object';
  const { format, scene, question } = parsed;
  const unreadable = formatProblem(format);
  if (unreadable !== null) return unreadable;
  const sceneProblem = problemOfScene(scene);
  if (sceneProblem !== null) return sceneProblem;
  if (!isObject(question) || !isIndex(question['row']) || !isIndex(question['column'])) return 'The question needs a row and a column from 0 to 2';
  return { scene: scene as Scene, question: { row: question['row'] as number, column: question['column'] as number } };
}

function problemOfScene(scene: unknown): string | null {
  if (!isObject(scene)) return 'The definition has no scene';
  const { fields, options, separations } = scene;
  const isPicture = (picture: unknown): boolean => Array.isArray(picture) && picture.every(isObject);
  const isRow = (row: unknown): boolean => Array.isArray(row) && row.length === MATRIX_SIDE && row.every((field) => field === null || isPicture(field));
  if (!Array.isArray(fields) || fields.length !== MATRIX_SIDE || !fields.every(isRow)) return 'The scene needs 3 rows of 3 fields, each a list of elements or null';
  if (!Array.isArray(options) || options.length === 0 || !options.every(isPicture)) return 'The scene needs a list of options, each a list of elements';
  if (!Array.isArray(separations) || !separations.every(isObject)) return 'The scene needs a list of separations';
  return null;
}
