/** For `enhance`: a form counts as sending, and its controls stay disabled, until the page shows the outcome. */

import type { ActionResult, SubmitFunction } from '@sveltejs/kit';

/** What an action may return to the page. */
type Data = Record<string, unknown> | undefined;

export function whileSending(setSending: (sending: boolean) => void, then?: (outcome: ActionResult['type']) => Promise<void>): SubmitFunction<Data, Data> {
  return () => {
    setSending(true);
    return async ({ result, update }) => {
      await update();
      await then?.(result.type);
      setSending(false);
    };
  };
}
