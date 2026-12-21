<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { ICONS } from '$lib/icons.ts';
  import type { ShownOption } from '$lib/server/pageData.ts';

  /**
   * The options of an unanswered puzzle as radio cards: a tap only selects (FR-002–FR-004); the pinned bar's button
   * sends the selected option (FR-005, research 1–2). Nothing is stored before then, so a reload selects nothing.
   */
  let { puzzleId, options, submitLabel }: { puzzleId: number; options: readonly ShownOption[]; submitLabel: string } = $props();
  const FORM_ID = 'answer';
  let selected: number | undefined = $state();
  let sending = $state(false);
</script>

<form
  id={FORM_ID}
  method="POST"
  action="?/answer"
  {@attach fromAction(enhance, () => () => {
    sending = true;
    return async ({ result, update }) => {
      await update();
      // A refused answer keeps its notice; the page data is read again so the page shows where the player is.
      if (result.type === 'failure') await invalidateAll();
      sending = false;
    };
  })}
>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <fieldset>
    <legend class="visually-hidden">Options</legend>
    <ul class="options">
      {#each options as option (option.index)}
        <li>
          <label class={['option', 'selectable', { selected: selected === option.index }]}>
            <input class="visually-hidden" type="radio" name="option" value={option.index} aria-label={option.name} bind:group={selected} disabled={sending} />
            <span class="letter" aria-hidden="true">
              {#if selected === option.index}<span class="icon">{@html ICONS.selected}</span>{/if}
              {option.letter}
            </span>
            <span class="picture">{@html option.svg}</span>
          </label>
        </li>
      {/each}
    </ul>
  </fieldset>
</form>

<div class="submit-bar">
  <button class="button primary" form={FORM_ID} disabled={selected === undefined || sending}>{submitLabel}</button>
</div>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  .selectable {
    cursor: pointer;
    border-color: var(--surface-2);
  }

  /* A neutral frame and a radio symbol: chosen, not judged; distinct from the ✓ and ✗ after the answer (research 3). */
  .selected {
    border-color: var(--text-primary);
  }

  .option:has(input:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .submit-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: var(--gap) var(--page-padding) calc(var(--gap) + env(safe-area-inset-bottom));
    background: var(--surface-1);
    border-top: 1px solid var(--surface-2);
  }

  .submit-bar .button {
    display: flex;
    width: 100%;
    max-width: calc(var(--content-width) - 2 * var(--page-padding));
    margin: 0 auto;
  }

  .submit-bar .button:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
</style>
