/** What a form of the daily puzzles or the run gets back when it did not count. */

import { fail } from '@sveltejs/kit';
import type { CommentOutcome } from './comments.ts';
import { NOTICES } from './pageParts.ts';

const BAD_REQUEST = 400;

export const cookiesBlocked = () => fail(BAD_REQUEST, { notice: NOTICES.cookiesBlocked });
export const refused = () => fail(BAD_REQUEST, { notice: NOTICES.refused });
export const commentReply = (outcome: CommentOutcome) =>
  outcome.kind === 'saved' ? { comment: outcome.text } : fail(BAD_REQUEST, { notice: NOTICES.commentRefused });
