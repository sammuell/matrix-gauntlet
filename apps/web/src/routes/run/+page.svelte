<script lang="ts">
  import EndRun from '$lib/components/EndRun.svelte';
  import RatingStep from '$lib/components/RatingStep.svelte';
  import RunFeedback from '$lib/components/RunFeedback.svelte';
  import RunPuzzle from '$lib/components/RunPuzzle.svelte';
  import RunResult from '$lib/components/RunResult.svelte';
  import StartRun from '$lib/components/StartRun.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
  const notice = $derived(form !== null && form !== undefined && 'notice' in form ? form.notice : undefined);
  const explanation = $derived(form !== null && form !== undefined && 'explanation' in form ? form.explanation : undefined);
</script>

<svelte:head><title>Gauntlet run · Matrix Gauntlet</title></svelte:head>

{#if notice !== undefined && data.state !== 'blocked'}<p class="notice" role="alert">{notice}</p>{/if}

{#if data.state === 'blocked'}
  <p class="notice" role="alert">{data.notice}</p>
  <p><a class="button" href="/run">Back to the run</a></p>
{:else if data.state === 'start'}
  <h1>Gauntlet run</h1>
  <p>{data.intro}</p>
  <p><strong>How to solve:</strong> {data.howToSolve}</p>
  <p><strong>Time almost up?</strong> {data.guessingTip}</p>
  <StartRun label="Start run" />
{:else if data.state === 'unavailable'}
  <h1>Gauntlet run</h1>
  <p>The run isn't available yet.</p>
{:else if data.state === 'puzzle'}
  <RunPuzzle page={data} />
{:else if data.state === 'rating'}
  <RatingStep puzzleId={data.puzzleId} heading={data.heading} scale={data.scale} />
  <EndRun />
{:else if data.state === 'feedback'}
  <RunFeedback page={data} {explanation} />
{:else}
  <RunResult page={data} />
{/if}
