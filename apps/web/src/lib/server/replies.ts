/** What a form of the daily puzzles or the run gets back when it did not count. */

import { fail } from '@sveltejs/kit';
import { NOTICES } from './pageParts.ts';

const BAD_REQUEST = 400;

export const cookiesBlocked = () => fail(BAD_REQUEST, { notice: NOTICES.cookiesBlocked });
export const refused = () => fail(BAD_REQUEST, { notice: NOTICES.refused });
