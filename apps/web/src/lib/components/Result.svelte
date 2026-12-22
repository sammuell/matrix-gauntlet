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
    localLine = nextSetLine(page.nextSetAt);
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
<p class="secondary">{localLine ?? page.nextSetLine}</p>
<p><a href="/">Back to the start page</a></p>
