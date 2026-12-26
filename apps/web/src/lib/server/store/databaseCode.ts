/** The database's code for what went wrong, which Drizzle keeps on the cause of its own error. */
export function databaseCode(error: unknown): string | undefined {
  const cause = error instanceof Error && 'cause' in error ? error.cause : error;
  return typeof cause === 'object' && cause !== null && 'code' in cause ? String(cause.code) : undefined;
}
