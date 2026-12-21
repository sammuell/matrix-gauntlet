/**
 * The generator version: a hash of the compiled bundle that drew the puzzles. Any change to the code changes it, so
 * records of different generators are never mixed up and nobody has to bump a number by hand.
 */

import { createHash } from 'node:crypto';

export function generatorVersionOf(bundle: Uint8Array): string {
  return createHash('sha256').update(bundle).digest('hex');
}
