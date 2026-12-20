/** Optional fields under `exactOptionalPropertyTypes`, where a field may be missing but never set to undefined. */

/** The fields that have a value: an undefined one is left out instead of being set. */
export function definedOnly<T extends object>(fields: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as { [K in keyof T]?: Exclude<T[K], undefined> };
}

/** Applies `convert` to a value that is there, and keeps a missing one missing. */
export function mapDefined<T, R>(value: T | undefined, convert: (present: T) => R): R | undefined {
  return value === undefined ? undefined : convert(value);
}
