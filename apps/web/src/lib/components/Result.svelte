<script lang="ts">
  import { onMount } from 'svelte';
  import { nextSetLine } from '$lib/nextSetLine.ts';
  import type { DailyPage } from '$lib/server/pageData.ts';
  import ShareButton from './ShareButton.svelte';
  import Verdict from './Verdict.svelte';

  type ResultPage = Extract<DailyPage, { state: 'result' }>;
  let { page }: { page: ResultPage } = $props();

  /** Only the browser knows the device's time; until then the server's Swiss line stands. */
  let localLine: string | undefined = $state();
  onMount(() => {
    if (page.nextSet !== undefined) localLine = nextSetLine(page.nextSet.at);
  });
</script>

<h1>{page.correct}/{page.total} in {page.time}</h1>
<ol class="marks">
  {#each page.marks as correct, index (index)}
    <li>
      <Verdict mark={correct ? 'correct' : 'wrong'}>Puzzle {index + 1}: {correct ? 'correct' : 'wrong'}</Verdict>
    </li>
  {/each}
</ol>
<ShareButton text={page.shareText} />
{#if page.nextSet === undefined}
  <!-- Loading that page serves its puzzle and starts the time, so only a tap may do it. -->
  <p><a class="button primary" href="/daily" data-sveltekit-preload-data="false">Today's puzzles</a></p>
{:else}
  <p class="secondary">{localLine ?? page.nextSet.line}</p>
{/if}
<p><a href="/">Back to the start page</a></p>
