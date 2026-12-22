<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ICONS } from '$lib/icons.ts';
  import type { Mark } from '$lib/server/pageParts.ts';

  /** How one puzzle went: ✓ or ✗ in its color, with the words that say the same. */
  let { mark, children }: { mark: Mark; children: Snippet } = $props();
  const correct = $derived(mark === 'correct');
</script>

<span class={correct ? 'verdict-correct' : 'verdict-wrong'}>
  <span class="icon" aria-hidden="true">{@html correct ? ICONS.check : ICONS.x}</span>
  {@render children()}
</span>
