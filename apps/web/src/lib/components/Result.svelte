<script lang="ts">
  import { onMount } from 'svelte';
  import { ICONS } from '$lib/icons.ts';
  import { nextSetLine } from '$lib/nextSetLine.ts';
  import type { DailyPage } from '$lib/server/pageData.ts';

  type ResultPage = Extract<DailyPage, { state: 'result' }>;
  let { page }: { page: ResultPage } = $props();

  /** Without JavaScript the text stays ready to copy; the button only appears where it can work (FR-020). */
  let canShare = $state(false);
  let copied = $state(false);
  /** Only the browser knows the device's time; until then the server's Swiss line stands. */
  let localLine: string | undefined = $state();
  onMount(() => {
    localLine = nextSetLine(page.nextSetAt);
    canShare = typeof navigator.share === 'function' || navigator.clipboard !== undefined;
  });

  async function share(): Promise<void> {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text: page.shareText }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(page.shareText);
    copied = true;
  }
</script>

<h1>{page.correct}/{page.total} in {page.time}</h1>
<ol class="marks">
  {#each page.marks as correct, index (index)}
    <li class={correct ? 'correct' : 'wrong'}>
      <span class="icon" aria-hidden="true">{@html correct ? ICONS.check : ICONS.x}</span>
      Puzzle {index + 1}: {correct ? 'correct' : 'wrong'}
    </li>
  {/each}
</ol>
<pre class="share-text" aria-label="Your result to share">{page.shareText}</pre>
{#if canShare}
  <button class="button primary" onclick={share}>
    <span class="icon" aria-hidden="true">{@html ICONS.share}</span>
    {copied ? 'Copied' : 'Share'}
  </button>
{/if}
<p class="secondary">{localLine ?? page.nextSetLine}</p>

<style>
  .marks {
    list-style: none;
    padding: 0;
  }

  .correct {
    color: var(--solution);
  }

  .wrong {
    color: var(--wrong);
  }

  .share-text {
    font-family: inherit;
    white-space: pre-wrap;
    user-select: all;
    background: var(--surface-2);
    border-radius: 6px;
    padding: 8px 12px;
  }
</style>
