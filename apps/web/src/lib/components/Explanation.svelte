<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { explanationBlocks } from '$lib/explanationBlocks.ts';

  /** Folded until tapped (FR-017); unfolding asks the server, which logs the view and returns the text. */
  let { puzzleId, number, text }: { puzzleId: number; number: number; text: string | undefined } = $props();
</script>

{#if text === undefined}
  <form method="POST" action="?puzzle={number}&/explain" {@attach fromAction(enhance)}>
    <input type="hidden" name="puzzle" value={puzzleId} />
    <button class="button">Show explanation</button>
  </form>
{:else}
  <section class="explanation" aria-label="Explanation">
    {#each explanationBlocks(text) as block, index (index)}
      {#if block.kind === 'paragraph'}
        <p>{block.text}</p>
      {:else}
        <ul>
          {#each block.items as item, itemIndex (itemIndex)}<li>{item}</li>{/each}
        </ul>
      {/if}
    {/each}
  </section>
{/if}

<style>
  /* Room below, folded or not: the Next button that follows takes its distance from this margin (SC-002). */
  form,
  .explanation {
    margin-bottom: var(--gap);
  }

  .explanation {
    background: var(--surface-2);
    border-radius: 6px;
    padding: 4px 16px;
  }

  ul {
    padding-left: 20px;
  }
</style>
