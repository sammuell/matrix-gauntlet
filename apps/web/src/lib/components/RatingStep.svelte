<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { COMMENT_TEXTS, NOT_SENT } from '$lib/comment.ts';
  import { keepOnFailure } from '$lib/keepOnFailure.ts';
  import CommentFold from './CommentFold.svelte';
  import SendFailure from './SendFailure.svelte';
  import StickyBar from './StickyBar.svelte';

  /**
   * How much thinking the puzzle took, before anything about the answer shows. A tap only selects a grade; the one main
   * button sends grade and comment, either optional, and is final (FR-028–FR-031).
   */
  let { puzzleId, heading, scale, day }: { puzzleId: number; heading: string; scale: readonly number[]; day?: string } = $props();
  const FORM_ID = 'rating';
  const LEAST = 'very little';
  const MOST = 'a lot';
  let selected: number | undefined = $state();
  let comment = $state('');
  let sending = $state(false);
  let failure: string | undefined = $state();
  /** The grade's name says what the words above the grades say. */
  const nameOf = (grade: number) => (grade === scale[0] ? `${grade}, ${LEAST}` : grade === scale.at(-1) ? `${grade}, ${MOST}` : String(grade));
</script>

<p class="secondary">{heading}</p>
<form
  id={FORM_ID}
  method="POST"
  action={actionAddress('rate', { day })}
  {@attach fromAction(enhance, () => keepOnFailure({ setSending: (value) => (sending = value), setFailure: (message) => (failure = message), failureMessage: () => NOT_SENT }))}
>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <fieldset>
    <legend><h1>How much thinking did it take?</h1></legend>
    <div class="ends secondary" aria-hidden="true"><span>{LEAST}</span><span>{MOST}</span></div>
    <div class="grades">
      {#each scale as grade (grade)}
        <label class={['grade', { selected: selected === grade }]}>
          <input type="radio" name="value" value={grade} aria-label={nameOf(grade)} bind:group={selected} disabled={sending} />
          <span aria-hidden="true">{grade}</span>
        </label>
      {/each}
    </div>
  </fieldset>
  <!-- Below the grades, so unfolding it moves none of them (FR-021). -->
  <div class="comment set-apart">
    <CommentFold label={COMMENT_TEXTS.leave} bind:text={comment} {sending} />
  </div>
  <SendFailure message={failure} />
</form>

<StickyBar>
  <button class="button primary" form={FORM_ID} disabled={sending}>See solution</button>
</StickyBar>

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

  .ends {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 0.875rem;
  }

  .grades {
    display: flex;
    gap: var(--gap);
    margin-top: 4px;
  }

  .grade {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: var(--tap-min);
    border: 2px solid var(--border-strong);
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
  }

  /* Never seen, but as large as its grade, as on the options of a puzzle. */
  input[type='radio'] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  /* A dark frame, as on a selected option; the only filled button is the main one (FR-028, FR-031). */
  .selected {
    border-color: var(--text-primary);
    box-shadow: inset 0 0 0 2px var(--text-primary);
  }

  .grade:has(input:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  /* Room before the main button. */
  .comment {
    margin-bottom: 16px;
  }
</style>
