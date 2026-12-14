/** What the commands need from the outside world; tests replace it. */
export interface Io {
  readFile(path: string): string;
  writeFile(path: string, content: string): void;
  print(text: string): void;
  /** Where `generate` keeps the previous puzzle and `try` finds it. */
  readonly stateFile: string;
  /** A fresh seed from the system's random source. */
  newSeed(): number;
}
