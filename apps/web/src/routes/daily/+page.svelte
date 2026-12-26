<script lang="ts">
  import Feedback from '$lib/components/Feedback.svelte';
  import Matrix from '$lib/components/Matrix.svelte';
  import Options from '$lib/components/Options.svelte';
  import RatingStep from '$lib/components/RatingStep.svelte';
  import Result from '$lib/components/Result.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
  const notice = $derived(form !== null && form !== undefined && 'notice' in form ? form.notice : undefined);
  const explanation = $derived(form !== null && form !== undefined && 'explanation' in form ? form.explanation : undefined);
</script>

<svelte:head><title>Matrix Gauntlet</title></svelte:head>

{#if notice !== undefined && data.state !== 'blocked'}<p class="notice" role="alert">{notice}</p>{/if}

{#if data.state === 'blocked'}
  <p class="notice" role="alert">{data.notice}</p>
  <p><a class="button" href="/daily" data-sveltekit-preload-data="false">Back to the puzzles</a></p>
{:else if data.state === 'puzzle'}
  {#if data.intro.howItWorks !== undefined}<p>{data.intro.howItWorks}</p>{/if}
  <h1>Puzzle {data.intro.number} of {data.intro.total} · Level {data.intro.level}</h1>
  {#if data.intro.hatching !== undefined}<p class="secondary">{data.intro.hatching}</p>{/if}
  <Matrix svg={data.puzzle.matrixSvg} alt={data.puzzle.matrixAlt} />
  <Options puzzleId={data.puzzle.id} options={data.puzzle.options} submitLabel={data.submitLabel} day={data.day} />
{:else if data.state === 'rating'}
  <RatingStep puzzleId={data.puzzleId} heading="Puzzle {data.number} of {data.total} · Level {data.level}" scale={data.scale} purpose={data.purpose} day={data.day} />
{:else if data.state === 'feedback'}
  <Feedback page={data} {explanation} />
{:else}
  <Result page={data} />
{/if}
