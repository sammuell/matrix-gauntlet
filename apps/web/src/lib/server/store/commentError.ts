import { databaseCode } from './databaseCode.ts';

/**
 * What a failed write of a comment throws instead of the original error, which holds the text in its message, its
 * parameters and its cause and would end up in the server's log (FR-015, specs/016-puzzle-comments/research.md 5).
 */
export function commentError(error: unknown): Error {
  return new Error(`A comment could not be written: ${databaseCode(error) ?? 'unknown cause'}.`);
}
