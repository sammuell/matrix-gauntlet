/** What a request of the daily puzzles or the run asks for, checked. */

/** The answered puzzle whose feedback the address asks for (`?puzzle=n`), if any. */
export function requestedPosition(url: URL): number | undefined {
  const position = Number(url.searchParams.get('puzzle'));
  return Number.isInteger(position) && position > 0 ? position : undefined;
}

export function numberField(form: FormData, name: string): number {
  return Number(form.get(name));
}

export function isOptionIndex(option: number, optionCount: number): boolean {
  return Number.isInteger(option) && option >= 0 && option < optionCount;
}
