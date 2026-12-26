/** The comment of a player: its limit and wording, for the server and the browser alike (specs/016-puzzle-comments). */

/** A few sentences, typed on a phone. */
export const COMMENT_MAX_LENGTH = 1000;

/** The same for every puzzle and player, so nothing hints at the solution (FR-006). */
export const COMMENT_TEXTS = {
  leave: 'Leave a comment',
  edit: 'Edit',
  editName: 'Edit comment',
  label: 'Your comment',
  placeholder: 'Unclear, unfair, fun? Any ideas?',
  save: 'Save comment',
  cancel: 'Cancel',
  saved: 'Comment saved.',
  removed: 'Comment removed.',
  notSaved: "Your comment couldn't be saved. Please try again.",
} as const;

/** What the feedback page confirms after saving; empty when there was nothing to save or remove. */
export function confirmationOf({ before, after }: { readonly before: string; readonly after: string }): string {
  if (after !== '') return COMMENT_TEXTS.saved;
  return before === '' ? '' : COMMENT_TEXTS.removed;
}

/** For a form that fails without a comment to lose. */
export const NOT_SENT = "That couldn't be sent. Please try again.";
