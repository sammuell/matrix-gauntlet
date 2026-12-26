<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import type { ShownOption } from '$lib/server/pageParts.ts';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { whileSending } from '$lib/whileSending.ts';
  import StickyBar from './StickyBar.svelte';

  /**
   * The options of an unanswered puzzle as radio cards: a tap only selects (FR-002–FR-004); the button below
   * sends the selected option (FR-005, research 1–2). Nothing is stored before then, so a reload selects nothing.
   * Once closed, when the time is up, nothing can be sent.
   */
  let { puzzleId, options, submitLabel, day, closed = false }: { puzzleId: number; options: readonly ShownOption[]; submitLabel: string; day?: string; closed?: boolean } =
    $props();
  const FORM_ID = 'answer';
  let selected: number | undefined = $state();
  let sending = $state(false);
</script>

<form
  id={FORM_ID}
  method="POST"
  action={actionAddress('answer', { day })}
  {@attach fromAction(enhance, () =>
    whileSending((value) => (sending = value), async (outcome) => {
      // A refused answer keeps its notice; the page data is read again so the page shows where the player is.
      if (outcome === 'failure') await invalidateAll();
    }))}
>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <fieldset>
    <legend class="visually-hidden">Options</legend>
    <ul class="options">
      {#each options as option (option.index)}
        <li>
          <label class={['option', 'selectable', { selected: selected === option.index }]}>
            <input type="radio" name="option" value={option.index} aria-label={option.name} bind:group={selected} disabled={sending} />
            <span class="letter" aria-hidden="true">{option.letter}</span>
            <span class="picture">{@html option.svg}</span>
          </label>
        </li>
      {/each}
    </ul>
  </fieldset>
</form>

<StickyBar>
  <button class="button primary" form={FORM_ID} disabled={selected === undefined || sending || closed}>{submitLabel}</button>
</StickyBar>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  .selectable {
    position: relative;
    cursor: pointer;
    border-color: var(--surface-2);
  }

  /* Never seen (FR-003), but as large as its card, so focusing it scrolls the whole card clear of the stuck bar. */
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
  }

  /* A neutral dark frame: chosen, not judged; distinct from the colors and badges after the answer. */
  .selected {
    border-color: var(--text-primary);
  }

  .option:has(input:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
</style>
