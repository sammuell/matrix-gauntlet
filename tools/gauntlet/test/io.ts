/** An Io that serves files from a map and records what the command prints and writes. */

import type { Io } from '../src/io.ts';

/** A version of 64 hex digits, as a real bundle hash has. */
export const FAKE_VERSION = 'ab'.repeat(32);

export function fakeIo(files: Readonly<Record<string, string>>): Io & { readonly written: Map<string, string>; output: string; clock: number } {
  const written = new Map<string, string>();
  const io = {
    written,
    output: '',
    /** The time `now` returns; a test advances it to see durations in a report. */
    clock: 0,
    readFile(path: string): string {
      const content = files[path];
      if (content === undefined) throw new Error(`ENOENT: ${path}`);
      return content;
    },
    writeFile(path: string, content: string): void {
      written.set(path, content);
    },
    print(text: string): void {
      io.output += `${text}\n`;
    },
    stateFile: 'last.json',
    puzzleFile: 'puzzle.json',
    svgFolder: 'svg',
    newSeed: () => 1,
    generatorVersion: () => FAKE_VERSION,
    now: () => io.clock,
    poolFolder: 'pool',
  };
  return io;
}
