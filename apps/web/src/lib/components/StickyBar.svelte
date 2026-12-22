<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isStuck } from '$lib/stuck.ts';

  /**
   * A page's main button, directly below the content before it; while the page scrolls and that place is further
   * down, it holds at the bottom of the screen (FR-004–FR-006).
   */
  let { children }: { children: Snippet } = $props();
  let stuck = $state(false);

  const watchPlace: Attachment = (sentinel) => {
    const observer = new IntersectionObserver((entries) => {
      const latest = entries.at(-1);
      if (latest !== undefined) stuck = isStuck(latest);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  };
</script>

<div class={['sticky-bar', { stuck }]}>{@render children()}</div>
<div class="place" {@attach watchPlace}></div>

<style>
  /* Padding and background stay the same stuck or not, so nothing shifts; the margins keep the page's spacing. */
  .sticky-bar {
    position: sticky;
    bottom: 0;
    margin: calc(-1 * var(--gap)) calc(-1 * var(--page-padding)) 0;
    padding: var(--gap) var(--page-padding) calc(var(--gap) + env(safe-area-inset-bottom));
    background: var(--surface-1);
    border-top: 1px solid transparent;
  }

  .stuck {
    border-top-color: var(--surface-2);
  }

  .sticky-bar :global(.button) {
    display: flex;
    width: 100%;
  }

  /* One pixel to watch, taking no room. */
  .place {
    height: 1px;
    margin-top: -1px;
  }
</style>
