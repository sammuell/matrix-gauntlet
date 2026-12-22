/** A finished run as a short text to share (FR-020): no picture and nothing about any solution. */

import { zurichDay } from '../clock.ts';
import { romanOf } from '../pageParts.ts';
import { formatDuration } from '../../duration.ts';
import { markRow } from '../shareMarks.ts';
import { SITE_NAME } from '../site.ts';

export interface RunSummary {
  readonly endedAt: Date;
  readonly won: boolean;
  readonly level: number;
  readonly lives: number;
  readonly seconds: number;
  /** Correct or not, in puzzle order. */
  readonly marks: readonly boolean[];
}

export function runShareText({ endedAt, won, level, lives, seconds, marks }: RunSummary, siteOrigin: string): string {
  return [
    `${SITE_NAME} ${zurichDay(endedAt)}`,
    // A failed run has no life left to tell of.
    `${won ? `Beaten · ${livesText(lives)} left` : `Level ${romanOf(level)}`} · ${formatDuration(seconds)}`,
    markRow(marks),
    siteOrigin,
  ].join('\n');
}

export function livesText(lives: number): string {
  return `${lives} ${lives === 1 ? 'life' : 'lives'}`;
}
