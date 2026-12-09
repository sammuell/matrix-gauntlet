/** Reads untrusted JSON step by step and records every problem with its path instead of stopping at the first. */

export class ProblemList {
  private readonly problems: string[] = [];

  add(path: string, message: string): void {
    this.problems.push(`${path}: ${message}`);
  }

  get all(): readonly string[] {
    return this.problems;
  }
}

export type JsonObject = Readonly<Record<string, unknown>>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readObject(value: unknown, path: string, problems: ProblemList): JsonObject | undefined {
  if (isObject(value)) return value;
  problems.add(path, 'expected an object');
  return undefined;
}

export function readArray(value: unknown, path: string, problems: ProblemList): readonly unknown[] | undefined {
  if (Array.isArray(value)) return value;
  problems.add(path, 'expected a list');
  return undefined;
}

export function readString(value: unknown, path: string, problems: ProblemList): string | undefined {
  if (typeof value === 'string' && value !== '') return value;
  problems.add(path, 'expected a non-empty text');
  return undefined;
}

export function readInteger(value: unknown, path: string, problems: ProblemList): number | undefined {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  problems.add(path, 'expected a whole number');
  return undefined;
}

export function readStringList(value: unknown, path: string, problems: ProblemList): readonly string[] | undefined {
  const list = readArray(value, path, problems);
  if (list === undefined) return undefined;
  const strings = list.map((item, index) => readString(item, `${path}[${index}]`, problems));
  return strings.every((item) => item !== undefined) ? strings : undefined;
}

/** Applies read to every item and returns the list only when every item could be read. */
export function readEach<T>(
  value: unknown,
  path: string,
  problems: ProblemList,
  read: (item: unknown, itemPath: string) => T | undefined,
): readonly T[] | undefined {
  const list = readArray(value, path, problems);
  if (list === undefined) return undefined;
  const items: T[] = [];
  let complete = true;
  list.forEach((item, index) => {
    const result = read(item, `${path}[${index}]`);
    if (result === undefined) complete = false;
    else items.push(result);
  });
  return complete ? items : undefined;
}
