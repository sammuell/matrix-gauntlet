<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { COMMENT_TEXTS, NOT_SENT } from '$lib/comment.ts';
  import { keepOnFailure } from '$lib/keepOnFailure.ts';
  import CommentBox from './CommentBox.svelte';
  import SendFailure from './SendFailure.svelte';

  /** "How hard was it?" before anything about the answer shows; a grade or Skip, either one final and sending the comment along (FR-008–FR-010). */
  let { puzzleId, heading, scale, purpose, day }: { puzzleId: number; heading: string; scale: readonly number[]; purpose: string; day?: string } =
    $props();
  let sending = $state(false);
  let failure: string | undefined = $state();
  let comment = $state('');
  const easiest = $derived(scale[0]);
  const hardest = $derived(scale.at(-1));
  /** The button's name says what the word above it says. */
  const nameOf = (grade: number) => (grade === easiest ? `${grade}, easy` : grade === hardest ? `${grade}, hard` : undefined);
</script>

<p class="secondary">{heading}</p>
<form
  method="POST"
  action={actionAddress('rate', { day })}
  {@attach fromAction(enhance, () => keepOnFailure({ setSending: (value) => (sending = value), setFailure: (message) => (failure = message), failureMessage: () => NOT_SENT }))}
>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <fieldset>
    <legend><h1>How hard was it?</h1></legend>
    <div class="grades" style:grid-template-columns="repeat({scale.length}, var(--tap-min))">
      <span class="end secondary easy" aria-hidden="true">easy</span>
      <span class="end secondary hard" aria-hidden="true">hard</span>
      {#each scale as grade (grade)}
        <button class="button grade" name="value" value={grade} aria-label={nameOf(grade)} disabled={sending}>{grade}</button>
      {/each}
    </div>
    <button class="button skip" formaction={actionAddress('skip', { day })} disabled={sending}>Skip</button>
    <p class="secondary">{purpose}</p>
  </fieldset>
  <!-- Below the grades, so unfolding it moves none of them (FR-021). -->
  <details>
    <summary class="button">{COMMENT_TEXTS.leave}</summary>
    <CommentBox bind:text={comment} {sending} />
    <p class="secondary">{COMMENT_TEXTS.sentWithRating}</p>
  </details>
  <SendFailure message={failure} />
</form>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  legend {
    padding: 0;
  }

  .grades {
    display: grid;
    column-gap: var(--gap);
    margin-top: 12px;
  }

  .end {
    grid-row: 1;
    justify-self: center;
    font-size: 0.875rem;
  }

  .easy {
    grid-column: 1;
  }

  /* Up to the last line: above the last grade. */
  .hard {
    grid-column: -2;
  }

  .grade {
    grid-row: 2;
    padding: 0;
  }

  .skip {
    margin-top: var(--gap);
  }
</style>
