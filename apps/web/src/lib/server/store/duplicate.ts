/** MariaDB's and MySQL's code for a duplicate key. */
const DUPLICATE_ENTRY = 'ER_DUP_ENTRY';

export function isDuplicate(error: unknown): boolean {
  const cause = error instanceof Error && 'cause' in error ? error.cause : error;
  return typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === DUPLICATE_ENTRY;
}
