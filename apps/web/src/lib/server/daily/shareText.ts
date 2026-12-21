/** The result as a short text to share (FR-020, research 10): no picture and nothing about any solution. */

import type { Day } from '../clock.ts';
import { SITE_NAME } from '../site.ts';
import type { Result } from './play.ts';

const CORRECT_MARK = '🟩';
const WRONG_MARK = '🟥';
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function shareText({ day, correct, total, seconds, marks }: Result & { readonly day: Day }, siteOrigin: string): string {
  return [
    `${SITE_NAME} ${day}`,
    `${correct}/${total} in ${formatDuration(seconds)}`,
    marks.map((mark) => (mark ? CORRECT_MARK : WRONG_MARK)).join(''),
    siteOrigin,
  ].join('\n');
}

/** `m:ss`, or `h:mm:ss` past an hour. */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = String(totalSeconds % SECONDS_PER_MINUTE).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
