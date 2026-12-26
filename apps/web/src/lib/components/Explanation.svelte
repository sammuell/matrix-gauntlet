<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import { NOT_SENT } from '$lib/comment.ts';
  import { explanationBlocks, type Span, type Unfolded } from '$lib/explanationBlocks.ts';
  import { keepOnFailure } from '$lib/keepOnFailure.ts';
  import SendFailure from './SendFailure.svelte';

  /**
   * Folded until tapped (FR-017); unfolding asks the server, which logs the view and returns the text. A failure keeps
   * the page, and with it a comment being written below.
   */
  let { puzzleId, number, unfolded, day }: { puzzleId: number; number: number; unfolded: Unfolded | undefined; day?: string } = $props();
  let sending = $state(false);
  let failure: string | undefined = $state();
  const send = keepOnFailure({
    setSending: (value) => (sending = value),
    setFailure: (message) => (failure = message),
    failureMessage: () => NOT_SENT,
    onSuccess: (_, update) => update(),
  });
</script>

{#snippet words(spans: readonly Span[])}
  {#each spans as span, index (index)}{#if span.bold}<strong>{span.text}</strong>{:else}{span.text}{/if}{/each}
{/snippet}

{#if unfolded === undefined}
  <form method="POST" action={actionAddress('explain', { day, position: number })} {@attach fromAction(enhance, () => send)}>
    <input type="hidden" name="puzzle" value={puzzleId} />
    <button class="button" disabled={sending}>Show explanation</button>
    <SendFailure message={failure} />
  </form>
{:else}
  <section class="explanation" aria-label="Explanation">
    {#each explanationBlocks(unfolded.text) as block, index (index)}
      {#if block.kind === 'paragraph'}
        <p>{@render words(block.spans)}</p>
      {:else}
        <ul>
          {#each block.items as item, itemIndex (itemIndex)}<li>{@render words(item)}</li>{/each}
        </ul>
      {/if}
    {/each}
    {#if unfolded.layerMatrices.length > 0}
      <div class="layers">
        {#each unfolded.layerMatrices as svg, layer (layer)}
          <figure>
            <figcaption>Layer {layer + 1}</figcaption>
            {@html svg}
          </figure>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .explanation {
    background: var(--surface-2);
    border-radius: 6px;
    padding: 4px 16px;
  }

  ul {
    padding-left: 20px;
  }

  .layers {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--gap);
    margin-bottom: 12px;
  }

  figure {
    margin: 0;
    text-align: center;
  }

  /* The unfolded explanation is gray; the matrices keep the ground of every puzzle picture. */
  figure :global(svg) {
    display: block;
    max-width: 100%;
    height: auto;
    background: var(--surface-1);
  }
</style>
