<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import type { RunPage } from '$lib/server/run/runPage.ts';
  import { whileSending } from '$lib/whileSending.ts';
  import EndRun from './EndRun.svelte';
  import Explanation from './Explanation.svelte';
  import type { Unfolded } from '$lib/explanationBlocks.ts';
  import Lives from './Lives.svelte';
  import MarkedOptions from './MarkedOptions.svelte';
  import Matrix from './Matrix.svelte';
  import StickyBar from './StickyBar.svelte';

  type FeedbackPage = Extract<RunPage, { state: 'feedback' }>;
  /** Correct or not, the solution and on request its explanation; then the next puzzle, whose clock starts with the tap. */
  let { page, explanation }: { page: FeedbackPage; explanation: Unfolded | undefined } = $props();
  let sending = $state(false);
</script>

<p class="secondary">Puzzle {page.number} · Level {page.level} · <Lives lives={page.lives} /></p>
<h1 class={page.correct ? 'verdict-correct' : 'verdict-wrong'}>{page.headline}</h1>
<Matrix svg={page.solvedMatrixSvg} alt={page.solvedMatrixAlt} />
<MarkedOptions options={page.options} />
<Explanation puzzleId={page.puzzleId} number={page.number} unfolded={explanation} />
<StickyBar>
  {#if page.next === 'puzzle'}
    <form
      method="POST"
      action="?/next"
      {@attach fromAction(enhance, () => whileSending((value) => (sending = value)))}
    >
      <button class="button primary" disabled={sending}>Next puzzle</button>
    </form>
  {:else}
    <a class="button primary" href="/run">See result</a>
  {/if}
</StickyBar>
{#if page.inProgress}<EndRun />{/if}
