/** What a maintainer command prints: its lines, and whether it succeeded (exit 0) or refused its input (exit 1). */
export interface Report {
  readonly ok: boolean;
  readonly lines: readonly string[];
}

export function refused(line: string): Report {
  return { ok: false, lines: [line] };
}
