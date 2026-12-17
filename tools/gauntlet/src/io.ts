/** What the commands need from the outside world; tests replace it. */
export interface Io {
  readFile(path: string): string;
  writeFile(path: string, content: string): void;
  print(text: string): void;
  /** Where `generate` keeps the previous puzzle and `try` finds it. */
  readonly stateFile: string;
  /** Where `generate` also writes the puzzle it prints and `render` reads it by default: the skill never redirects output. */
  readonly puzzleFile: string;
  /** Where `render` writes the SVGs it prints, for preview and debugging. */
  readonly svgFolder: string;
  /** A fresh seed from the system's random source. */
  newSeed(): number;
}
