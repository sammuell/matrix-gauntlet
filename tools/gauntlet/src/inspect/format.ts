/** Plain-text layout shared by the inspection commands. */

/** Pads every column to its widest cell, two spaces between columns, and trims the end of each line. */
export function columns(rows: readonly (readonly string[])[]): string {
  const widths = rows.reduce<number[]>((found, row) => row.map((cell, index) => Math.max(found[index] ?? 0, cell.length)), []);
  return rows.map((row) => row.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join('  ').trimEnd()).join('\n');
}

export function markdownTable(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (cells: readonly string[]): string => `| ${cells.join(' | ')} |`;
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n');
}

/** JSON with one line per leaf object: a scene of hundreds of elements stays short enough to read. */
export function leafJson(value: unknown, indent = ''): string {
  const isPrimitive = (item: unknown): boolean => item === null || typeof item !== 'object';
  // A leaf holds primitives and lists of primitives, so an element with an [x, y] center stays on one line.
  const isLeaf = (item: unknown): boolean =>
    isPrimitive(item) || (!Array.isArray(item) && Object.values(item as object).every((child) => isPrimitive(child) || (Array.isArray(child) && child.every(isPrimitive))));
  if (isLeaf(value)) return JSON.stringify(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((item) => `${inner}${leafJson(item, inner)}`).join(',\n')}\n${indent}]`;
  const entries = Object.entries(value as Record<string, unknown>).map(([key, child]) => `${inner}${JSON.stringify(key)}: ${leafJson(child, inner)}`);
  return `{\n${entries.join(',\n')}\n${indent}}`;
}
