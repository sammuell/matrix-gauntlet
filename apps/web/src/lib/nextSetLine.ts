/** A locale and time zone; in the browser both are left out, so the device's own apply. */
export interface Device {
  readonly locale?: string;
  readonly timeZone?: string;
}

/** When the next daily set comes, on the device's clock (FR-009). */
export function nextSetLine(instant: string, { locale, timeZone }: Device = {}): string {
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(new Date(instant));
  return `New puzzles at ${time}.`;
}
