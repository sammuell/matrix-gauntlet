<script lang="ts">
  import type { RunPage } from '$lib/server/run/runPage.ts';
  import ShareButton from './ShareButton.svelte';
  import StartRun from './StartRun.svelte';
  import Verdict from './Verdict.svelte';

  type ResultPage = Extract<RunPage, { state: 'result' }>;
  let { page }: { page: ResultPage } = $props();
</script>

<h1>{page.headline}</h1>
<p>Time: {page.time}</p>
<ol class="marks">
  {#each page.levels as { level, tries } (level)}
    <li class="level">
      <span class="name">Level {level}</span>
      {#each tries as mark, index (index)}
        <Verdict {mark}>
          {#if mark === 'timeUp'}time up{:else}<span class="visually-hidden">{mark}</span>{/if}
        </Verdict>
      {/each}
    </li>
  {/each}
</ol>
<ShareButton text={page.shareText} />
<StartRun label="New run" />
<p><a href="/">Back to the start page</a></p>

<style>
  .level {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gap);
  }

  /* Wide enough for "Level VIII", so the marks line up. */
  .name {
    min-width: 6em;
  }
</style>
