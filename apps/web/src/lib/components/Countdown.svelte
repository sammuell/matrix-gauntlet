<script lang="ts">
  import { onMount } from 'svelte';
  import { clockText, remainingAfter } from '$lib/countdown.ts';

  /**
   * The time left. At zero it sends the timeout once; the server decides whether the limit has passed. Without
   * scripts it shows the time left when the page loaded.
   */
  let { puzzleId, remainingMs, expired = $bindable(false) }: { puzzleId: number; remainingMs: number; expired?: boolean } = $props();
  const TICK_MS = 250;

  let form: HTMLFormElement;
  let elapsed = $state(0);
  const left = $derived(remainingAfter(remainingMs, elapsed));

  onMount(() => {
    const loaded = performance.now();
    const timer = setInterval(() => {
      elapsed = performance.now() - loaded;
      if (left > 0) return;
      clearInterval(timer);
      expired = true;
      form.requestSubmit();
    }, TICK_MS);
    return () => clearInterval(timer);
  });
</script>

<p class="countdown">Time left: <span role="timer">{clockText(left)}</span></p>
<form bind:this={form} method="POST" action="?/timeout">
  <input type="hidden" name="puzzle" value={puzzleId} />
</form>

<style>
  .countdown {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
</style>
