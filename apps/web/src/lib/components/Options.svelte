<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import type { ShownOption } from '$lib/server/pageData.ts';

  /** The options of an unanswered puzzle: one form, one button per option (FR-033, FR-041). */
  let { puzzleId, options }: { puzzleId: number; options: readonly ShownOption[] } = $props();
  let sending = $state(false);
</script>

<form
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
  <ul class="options">
    {#each options as option (option.index)}
      <li>
        <button class="option" name="option" value={option.index} aria-label={option.name} disabled={sending}>
          <span class="picture">{@html option.svg}</span>
          <span class="letter" aria-hidden="true">{option.letter}</span>
        </button>
      </li>
    {/each}
  </ul>
</form>
