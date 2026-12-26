<script lang="ts">
  import { tick, type Snippet } from 'svelte';

  /**
   * Content folded behind a link that goes away while it is open. A native fold, so it opens without scripts too. The
   * link used is gone then, so the focus moves into the content, and back when it closes.
   */
  let { label, name, focusOn, open = $bindable(false), children }: {
    label: string;
    /** For assistive technology, where the label alone says too little. */
    name?: string | undefined;
    /** Selector of the element in the content that takes the focus. */
    focusOn: string;
    open?: boolean;
    children: Snippet;
  } = $props();
  let fold: HTMLDetailsElement | undefined = $state();

  export async function close(): Promise<void> {
    open = false;
    await tick();
    fold?.querySelector('summary')?.focus();
  }

  /** Reads the element: the bound value may follow only after this event. */
  function focusContent({ currentTarget }: { currentTarget: HTMLDetailsElement }): void {
    if (currentTarget.open) currentTarget.querySelector<HTMLElement>(focusOn)?.focus();
  }
</script>

<details bind:this={fold} bind:open ontoggle={focusContent}>
  <summary class="link" aria-label={name}>{label}</summary>
  {@render children()}
</details>

<style>
  details[open] > summary {
    display: none;
  }
</style>
