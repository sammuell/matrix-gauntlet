/**
 * The privacy page (FR-027): the cookie, what is logged and why, how long, where. The cookie's name and lifetime
 * come from session.ts, the contact from the configuration, so the text cannot drift from what the site does.
 */

import { SITE_NAME } from './site.ts';
import { SESSION_COOKIE } from './session.ts';

export interface PrivacySection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly items?: readonly string[];
}

export function privacyText(contact: string): readonly PrivacySection[] {
  return [
    {
      heading: 'The cookie',
      paragraphs: [
        `${SITE_NAME} sets one cookie, ${SESSION_COOKIE}. It holds a random token that ties your browser to an anonymous player, so your progress through the day's puzzles and your run is kept. It lasts one year and is renewed on every visit. It is technically necessary, so no consent is asked. There are no other cookies, no tracking and no advertising.`,
      ],
    },
    {
      heading: 'What is logged',
      paragraphs: ['For the anonymous player behind the cookie: no name, no email and no IP address. A comment holds whatever you write in it, so only you decide whether it says who you are.'],
      items: ['the days you visit', 'the puzzles served to you, your answers and their times', 'the ratings you give, asked before you see the solution', 'the comments you write, with their times', 'the explanations you open', 'your runs: when they start and end and how they end, their puzzles, your answers and timeouts'],
    },
    {
      heading: 'Why',
      paragraphs: ['To keep your progress, to count how many players come back, and to learn how hard each puzzle really is, so later puzzles can be tuned. Comments help to find unclear or faulty puzzles and to improve the site.'],
    },
    {
      heading: 'How long',
      paragraphs: ['There is no fixed period: the data is kept as long as it helps to analyze the difficulty of the puzzles and, for comments, to improve the site.'],
    },
    {
      heading: 'Where',
      paragraphs: [`The site and its data are hosted in Switzerland by Infomaniak. Fonts and icons are served by the site itself. Questions: ${contact}.`],
    },
  ];
}
