/** What a form of the daily puzzles or the run gets back when it did not count. */

import { fail } from '@sveltejs/kit';
import type { CommentOutcome } from './comments.ts';
import { NOTICES } from './pageParts.ts';

const BAD_REQUEST = 400;

const refusal = (notice: string) => fail(BAD_REQUEST, { notice });

export const cookiesBlocked = () => refusal(NOTICES.cookiesBlocked);
export const refused = () => refusal(NOTICES.refused);
/** The answer counted, but its rating step is not the player's to close any more, e.g. in a set too old. */
export const ratingRefused = () => refusal(NOTICES.ratingRefused);
export const commentReply = (outcome: CommentOutcome) =>
  outcome.kind === 'saved' ? { comment: outcome.text } : refusal(NOTICES.commentRefused);
