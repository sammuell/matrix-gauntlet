<script lang="ts">
  import type { DailyPage } from '$lib/server/pageData.ts';
  import { actionAddress } from '$lib/dailyAddress.ts';
  import Comment, { COMMENT_FORM_ID } from './Comment.svelte';
  import Explanation from './Explanation.svelte';
  import type { Unfolded } from '$lib/explanationBlocks.ts';
  import MarkedOptions from './MarkedOptions.svelte';
  import Matrix from './Matrix.svelte';
  import StickyBar from './StickyBar.svelte';

  type FeedbackPage = Extract<DailyPage, { state: 'feedback' }>;
  /** The parts in the order the page data gives (FR-013); the rating came before, on the rating step. */
  let { page, explanation }: { page: FeedbackPage; explanation: Unfolded | undefined } = $props();
  let sending = $state(false);
</script>

<p class="secondary">Puzzle {page.number} of {page.total} · Level {page.level}</p>
{#each page.parts as part (part)}
  {#if part === 'headline'}
    <h1 class={page.correct ? 'verdict-correct' : 'verdict-wrong'}>{page.headline}</h1>
  {:else if part === 'solvedMatrix'}
    <Matrix svg={page.solvedMatrixSvg} alt={page.solvedMatrixAlt} />
  {:else if part === 'options'}
    <MarkedOptions options={page.options} />
  {:else if part === 'explanation'}
    <Explanation puzzleId={page.puzzleId} number={page.number} unfolded={explanation} day={page.day} />
  {:else if part === 'comment'}
    {#key page.puzzleId}
      <Comment puzzleId={page.puzzleId} number={page.number} comment={page.comment} day={page.day} bind:sending />
    {/key}
  {:else if part === 'next'}
    <StickyBar>
      <button class="button primary" form={COMMENT_FORM_ID} formaction={actionAddress('next', { day: page.day, position: page.number })} disabled={sending}>
        {page.next.label}
      </button>
    </StickyBar>
  {/if}
{/each}
