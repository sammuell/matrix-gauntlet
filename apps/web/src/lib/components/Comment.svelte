<script lang="ts" module>
  /** The page's main button belongs to this form too, so going on saves the text (FR-022). */
  export const COMMENT_FORM_ID = 'comment';
</script>

<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { COMMENT_TEXTS, NOT_SENT } from '$lib/comment.ts';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { keepOnFailure } from '$lib/keepOnFailure.ts';
  import CommentBox from './CommentBox.svelte';
  import SendFailure from './SendFailure.svelte';

  /** The player's comment on the feedback page: shown as stored, and written or changed in a fold. */
  let { puzzleId, number, comment, day, sending = $bindable() }: { puzzleId: number; number: number; comment: string | undefined; day?: string; sending: boolean } =
    $props();
  // From here on the player's: unfolding the explanation reads the page data again and must not undo what is typed.
  let stored = $state(untrack(() => comment ?? ''));
  let text = $state(untrack(() => stored));
  let open = $state(false);
  let confirmation = $state('');
  let failure: string | undefined = $state();
  let summary: HTMLElement | undefined = $state();

  const send = keepOnFailure({
    setSending: (value) => (sending = value),
    setFailure: (message) => {
      failure = message;
      confirmation = '';
    },
    failureMessage: () => (text === stored ? NOT_SENT : COMMENT_TEXTS.notSaved),
    onSuccess: async (data) => {
      stored = String(data?.['comment'] ?? '');
      text = stored;
      confirmation = stored === '' ? COMMENT_TEXTS.removed : COMMENT_TEXTS.saved;
      open = false;
      // The button just used is folded away; the text drawn above the fold moves it, so focus only then.
      await tick();
      summary?.focus();
    },
  });

  /** The confirmation is about the last save, not about what is being written now. */
  function forgetConfirmation({ currentTarget }: { currentTarget: HTMLDetailsElement }): void {
    if (currentTarget.open) confirmation = '';
  }
</script>

<form id={COMMENT_FORM_ID} method="POST" action={actionAddress('comment', { day, position: number })} {@attach fromAction(enhance, () => send)}>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <input type="hidden" name="shown" value={stored} />
  {#if stored !== ''}
    <div class="stored">
      <p class="label">{COMMENT_TEXTS.label}</p>
      <p class="text">{stored}</p>
    </div>
  {/if}
  <p class="confirmation secondary" role="status">{confirmation}</p>
  <details bind:open ontoggle={forgetConfirmation}>
    <summary class="button" bind:this={summary}>{stored === '' ? COMMENT_TEXTS.leave : COMMENT_TEXTS.edit}</summary>
    <CommentBox bind:text {sending} />
    <button class="button save" disabled={sending}>{COMMENT_TEXTS.save}</button>
  </details>
  <SendFailure message={failure} />
</form>

<style>
  /* Room below: the main button that follows takes its distance from this margin (SC-002). */
  form {
    margin-bottom: var(--gap);
  }

  /* The open box takes the place of the stored text (FR-002). */
  form:has(details[open]) .stored {
    display: none;
  }

  .label {
    margin-bottom: 0;
    font-weight: 600;
  }

  /* As written: with its line breaks, and a long address wrapped (FR-014, FR-017). */
  .text {
    margin-top: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /* Always there, so that a screen reader announces the text that comes; no room while empty. */
  .confirmation:empty {
    margin: 0;
  }

  .save {
    margin-top: var(--gap);
  }
</style>
