<script lang="ts">
  import type { DailyPage } from '$lib/server/pageData.ts';
  import Explanation from './Explanation.svelte';
  import MarkedOptions from './MarkedOptions.svelte';
  import Matrix from './Matrix.svelte';
  import Rating from './Rating.svelte';

  type FeedbackPage = Extract<DailyPage, { state: 'feedback' }>;
  /** The parts in the order the page data gives (FR-017). */
  let { page, explanation }: { page: FeedbackPage; explanation: string | undefined } = $props();
</script>

<p class="secondary">Puzzle {page.number} of {page.total} · Level {page.level}</p>
{#each page.parts as part (part)}
  {#if part === 'headline'}
    <h1 class={page.correct ? 'correct' : 'wrong'}>{page.headline}</h1>
  {:else if part === 'solvedMatrix'}
    <Matrix svg={page.solvedMatrixSvg} alt={page.solvedMatrixAlt} />
  {:else if part === 'options'}
    <MarkedOptions options={page.options} />
  {:else if part === 'explanation'}
    {#if page.explanation.kind === 'none'}
      <p class="secondary">{page.explanation.text}</p>
    {:else}
      <Explanation puzzleId={page.puzzleId} number={page.number} text={explanation} />
    {/if}
  {:else if part === 'rating'}
    <Rating puzzleId={page.puzzleId} number={page.number} value={page.rating} scale={page.ratingScale} />
  {:else if part === 'next'}
    <p><a class="button primary" href="/">{page.next.label}</a></p>
  {/if}
{/each}

<style>
  .correct {
    color: var(--solution);
  }

  .wrong {
    color: var(--wrong);
  }
</style>
