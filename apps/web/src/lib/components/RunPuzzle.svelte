<script lang="ts">
  import type { RunPage } from '$lib/server/run/runPage.ts';
  import Countdown from './Countdown.svelte';
  import EndRun from './EndRun.svelte';
  import Lives from './Lives.svelte';
  import Matrix from './Matrix.svelte';
  import Options from './Options.svelte';

  type PuzzlePage = Extract<RunPage, { state: 'puzzle' }>;
  /** The introduction is only number, level, lives and the hatching sentence (FR-005). */
  let { page }: { page: PuzzlePage } = $props();
  let expired = $state(false);
</script>

<h1>Puzzle {page.number} · Level {page.level} · <Lives lives={page.lives} /></h1>
{#if page.hatching !== undefined}<p class="secondary">{page.hatching}</p>{/if}
{#key page.puzzle.id}
  <Countdown puzzleId={page.puzzle.id} remainingMs={page.remainingMs} bind:expired />
  <Matrix svg={page.puzzle.matrixSvg} alt={page.puzzle.matrixAlt} />
  <Options puzzleId={page.puzzle.id} options={page.puzzle.options} submitLabel={page.submitLabel} closed={expired} />
{/key}
<EndRun />
