/** Times shared by the server and the browser: the units, and how a duration reads. */

export const MS_PER_SECOND = 1000;
export const MS_PER_HOUR = 3_600_000;

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

/** `m:ss`, or `h:mm:ss` past an hour. */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = String(totalSeconds % SECONDS_PER_MINUTE).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
