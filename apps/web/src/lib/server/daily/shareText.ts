/** The result as a short text to share (FR-020, research 10): no picture and nothing about any solution. */

import type { Day } from '../clock.ts';
import { formatDuration } from '../../duration.ts';
import { markRow } from '../shareMarks.ts';
import { SITE_NAME } from '../site.ts';
import type { Result } from './play.ts';

export function shareText({ day, correct, total, seconds, marks }: Result & { readonly day: Day }, siteOrigin: string): string {
  return [
    `${SITE_NAME} ${day}`,
    `${correct}/${total} in ${formatDuration(seconds)}`,
    markRow(marks),
    siteOrigin,
  ].join('\n');
}
