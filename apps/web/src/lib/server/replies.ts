/** What a form of the daily puzzles or the run gets back when it did not count. */

import { fail } from '@sveltejs/kit';
import type { Unfolded } from '../explanationBlocks.ts';
import type { CommentOutcome } from './comments.ts';
import { NOTICES } from './pageParts.ts';

const BAD_REQUEST = 400;

const refusal = (notice: string) => fail(BAD_REQUEST, { notice });

export const cookiesBlocked = () => refusal(NOTICES.cookiesBlocked);
export const refused = () => refusal(NOTICES.refused);
/** The answer counted, but the site shows the player its rating step or feedback no more, e.g. in a set too old. */
export const notOpen = () => refusal(NOTICES.notOpen);
export const explanationReply = (explanation: Unfolded | undefined, puzzleId: number) => (explanation === undefined ? notOpen() : { explanation, puzzleId });
export const commentReply = (outcome: CommentOutcome) =>
  outcome.kind === 'saved' ? { comment: outcome.text } : refusal(NOTICES.commentRefused);
