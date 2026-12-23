<script lang="ts">
  import type { LivesShown } from '$lib/server/run/runPage.ts';

  /** A heart per life, filled while it is left. */
  let { lives }: { lives: LivesShown } = $props();
  const hearts = $derived('♥'.repeat(lives.left) + '♡'.repeat(lives.total - lives.left));
</script>

<span class="lives" role="img" aria-label="{lives.left} of {lives.total} lives left">{hearts}</span>
