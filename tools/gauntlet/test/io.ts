/** An Io that serves files from a map and records what the command prints and writes. */

import type { Io } from '../src/io.ts';

export function fakeIo(files: Readonly<Record<string, string>>): Io & { readonly written: Map<string, string>; output: string } {
  const written = new Map<string, string>();
  const io = {
    written,
    output: '',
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
  };
  return io;
}
