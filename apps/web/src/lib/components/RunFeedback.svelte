<script lang="ts">
  import type { RunPage } from '$lib/server/run/runPage.ts';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import Comment, { COMMENT_FORM_ID } from './Comment.svelte';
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
{#key page.puzzleId}
  <Comment puzzleId={page.puzzleId} number={page.number} comment={page.comment} bind:sending />
{/key}
<StickyBar>
  <button class="button primary" form={COMMENT_FORM_ID} formaction={actionAddress('next', { position: page.number })} disabled={sending}>
    {page.next === 'puzzle' ? 'Next puzzle' : 'See result'}
  </button>
</StickyBar>
{#if page.inProgress}<EndRun />{/if}
