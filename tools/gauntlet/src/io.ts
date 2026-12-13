/** What the commands need from the outside world; tests replace it. */
export interface Io {
  readFile(path: string): string;
  writeFile(path: string, content: string): void;
  print(text: string): void;
}
