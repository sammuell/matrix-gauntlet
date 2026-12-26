/** The comment a player sends with a form: read, checked and stored on its attempt (specs/016-puzzle-comments). */

import { COMMENT_MAX_LENGTH } from '../comment.ts';
import type { AttemptBase } from './store/runStore.ts';
import type { Store } from './store/store.ts';

/** The comment of a feedback page. */
export interface SentComment {
  /** Empty: the comment is to be removed. */
  readonly text: string;
  /** Against the comment the page showed, so an untouched older tab keeps a newer comment (research 7). */
  readonly isChanged: boolean;
}

/** saved: `text` is the comment as stored now, empty when there is none. */
export type CommentOutcome = { readonly kind: 'saved'; readonly text: string } | { readonly kind: 'tooLong' | 'notAccepted' };

export interface CommentAt {
  readonly comment: SentComment;
  readonly at: Date;
}

export function sentComment(form: FormData): SentComment {
  const text = sentText(form);
  return { text, isChanged: form.has('comment') && text !== textField(form, 'shown') };
}

/** The text of the box, as written; empty when there is none. */
export function sentText(form: FormData): string {
  return textField(form, 'comment');
}

/** Browsers send a line break as two characters but count it as one; only white space counts as empty (FR-009). */
function textField(form: FormData, name: string): string {
  const text = String(form.get(name) ?? '').replaceAll('\r\n', '\n');
  return text.trim() === '' ? '' : text;
}

export function isTooLong(text: string): boolean {
  return text.length > COMMENT_MAX_LENGTH;
}

/** Saves the comment of a feedback page; without an attempt the player may not see that feedback (FR-011). */
export async function saveComment(store: Store, attempt: AttemptBase | undefined, { comment, at }: CommentAt): Promise<CommentOutcome> {
  if (attempt === undefined) return { kind: 'notAccepted' };
  if (comment.isChanged) {
    if (isTooLong(comment.text)) return { kind: 'tooLong' };
    await writeOrRemove(store, attempt.id, { text: comment.text, at });
  }
  return { kind: 'saved', text: (await store.commentOf(attempt.id)) ?? '' };
}

async function writeOrRemove(store: Store, attemptId: number, { text, at }: { readonly text: string; readonly at: Date }): Promise<void> {
  if (text === '') await store.removeComment(attemptId);
  else await store.writeComment({ attemptId, text, at });
}

/** Whether "Next puzzle" and "See result" go on: only a text the player can still shorten holds them (FR-022). */
export function goesOn(outcome: CommentOutcome): boolean {
  return outcome.kind !== 'tooLong';
}
