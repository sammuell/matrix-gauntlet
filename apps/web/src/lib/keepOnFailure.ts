/**
 * For `enhance`: a form that keeps the page, and the text typed on it, when sending fails (FR-010). The page data is
 * read again only by following a redirect, or where a success asks for it: a reload could show another page
 * (specs/016-puzzle-comments/research.md 9).
 */

import type { SubmitFunction } from '@sveltejs/kit';

/** What an action may return to the page. */
type Data = Record<string, unknown> | undefined;

export interface KeptForm {
  readonly setSending: (sending: boolean) => void;
  readonly setFailure: (message: string | undefined) => void;
  /** For a lost connection or a server error; a refusal brings its own notice. */
  readonly failureMessage: () => string;
  /** `update` shows the result as `enhance` does by itself, which reads the page data again. */
  readonly onSuccess?: (data: Data, update: () => Promise<void>) => void | Promise<void>;
}

export function keepOnFailure({ setSending, setFailure, failureMessage, onSuccess }: KeptForm): SubmitFunction<Data, Data> {
  return () => {
    setSending(true);
    setFailure(undefined);
    return async ({ result, update }) => {
      if (result.type === 'error') setFailure(failureMessage());
      else if (result.type === 'failure') setFailure(noticeOf(result.data) ?? failureMessage());
      else if (result.type === 'redirect') await update();
      else await onSuccess?.(result.data, update);
      setSending(false);
    };
  };
}

function noticeOf(data: Data): string | undefined {
  return typeof data?.['notice'] === 'string' ? data['notice'] : undefined;
}
