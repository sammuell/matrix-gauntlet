import { databaseCode } from './databaseCode.ts';

/** MariaDB's and MySQL's code for a duplicate key. */
const DUPLICATE_ENTRY = 'ER_DUP_ENTRY';

export function isDuplicate(error: unknown): boolean {
  return databaseCode(error) === DUPLICATE_ENTRY;
}
