<script lang="ts" module>
  /** The page's main button belongs to this form too, so going on saves the text (FR-022). */
  export const COMMENT_FORM_ID = 'comment';
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { COMMENT_TEXTS, NOT_SENT, confirmationOf } from '$lib/comment.ts';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { keepOnFailure } from '$lib/keepOnFailure.ts';
  import CommentFold from './CommentFold.svelte';
  import SendFailure from './SendFailure.svelte';

  /** The player's comment on the feedback page: shown as stored, and written or changed in a fold that takes its place. */
  let { puzzleId, number, comment, day, sending = $bindable() }: { puzzleId: number; number: number; comment: string | undefined; day?: string; sending: boolean } =
    $props();
  // From here on the player's: unfolding the explanation reads the page data again and must not undo what is typed.
  let stored = $state(untrack(() => comment ?? ''));
  let text = $state(untrack(() => stored));
  let open = $state(false);
  let confirmation = $state('');
  let failure: string | undefined = $state();
  let fold: CommentFold | undefined = $state();
  const link = $derived(stored === '' ? { label: COMMENT_TEXTS.leave } : { label: COMMENT_TEXTS.edit, name: COMMENT_TEXTS.editName });

  const send = keepOnFailure({
    setSending: (value) => (sending = value),
    setFailure: (message) => {
      failure = message;
      confirmation = '';
    },
    failureMessage: () => (text === stored ? NOT_SENT : COMMENT_TEXTS.notSaved),
    onSuccess: async (data) => {
      const after = String(data?.['comment'] ?? '');
      confirmation = confirmationOf({ before: stored, after });
      stored = after;
      text = after;
      await fold?.close();
    },
  });

  async function cancel(): Promise<void> {
    text = stored;
    failure = undefined;
    await fold?.close();
  }

  // The confirmation is about the last save, not about what is being written now.
  $effect(() => {
    if (open) confirmation = '';
  });
</script>

<form class="set-apart" id={COMMENT_FORM_ID} method="POST" action={actionAddress('comment', { day, position: number })} {@attach fromAction(enhance, () => send)}>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <input type="hidden" name="shown" value={stored} />
  <div class="comment">
    {#if stored !== ''}<p class="label">{COMMENT_TEXTS.label}</p>{/if}
    <div class="fold">
      <CommentFold bind:this={fold} bind:open bind:text {...link} {sending}>
        <div class="buttons">
          <button class="button" disabled={sending}>{COMMENT_TEXTS.save}</button>
          <button class="link cancel" type="button" disabled={sending} onclick={cancel}>{COMMENT_TEXTS.cancel}</button>
        </div>
      </CommentFold>
    </div>
    {#if stored !== ''}<p class="text">{stored}</p>{/if}
  </div>
  <p class="confirmation secondary" role="status">{confirmation}</p>
  <SendFailure message={failure} />
</form>

<style>
  /* Room below, before the main button. */
  form {
    margin-bottom: 16px;
  }

  /* "Your comment" with its link beside it, the text below. */
  .comment {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  .label {
    margin: 0;
    font-weight: 600;
  }

  /* As written: with its line breaks, and a long address wrapped (FR-014, FR-017). */
  .text {
    flex-basis: 100%;
    min-width: 0;
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /* "Edit" is narrower than its tap area; it ends where the page's content ends. */
  .fold :global(summary) {
    justify-content: flex-end;
  }

  /* The open box takes the place of the stored text (FR-002), also without scripts. */
  .fold:has(:global(details[open])) {
    flex-basis: 100%;
  }

  .comment:has(:global(details[open])) :is(.label, .text) {
    display: none;
  }

  .buttons {
    display: flex;
    gap: 16px;
    margin-top: var(--gap);
  }

  /* Closing the box takes a script. */
  @media (scripting: none) {
    .cancel {
      display: none;
    }
  }

  /* Always there, so that a screen reader announces the text that comes; no room while empty. */
  .confirmation:empty {
    margin: 0;
  }
</style>
