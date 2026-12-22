<script lang="ts">
  import { onMount } from 'svelte';
  import { ICONS } from '$lib/icons.ts';

  /**
   * A result's text ready to copy, and a button that shares or copies it. Without JavaScript the text stays; the
   * button only appears where it can work (FR-020).
   */
  let { text }: { text: string } = $props();

  let canShare = $state(false);
  let copied = $state(false);
  onMount(() => {
    canShare = typeof navigator.share === 'function' || navigator.clipboard !== undefined;
  });

  async function share(): Promise<void> {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text);
    copied = true;
  }
</script>

<pre class="share-text" aria-label="Your result to share">{text}</pre>
{#if canShare}
  <button class="button primary" onclick={share}>
    <span class="icon" aria-hidden="true">{@html ICONS.share}</span>
    {copied ? 'Copied' : 'Share'}
  </button>
{/if}

<style>
  .share-text {
    font-family: inherit;
    white-space: pre-wrap;
    user-select: all;
    background: var(--surface-2);
    border-radius: 6px;
    padding: 8px 12px;
  }
</style>
