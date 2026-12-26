<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import CommentBox from './CommentBox.svelte';

  /**
   * The comment's box, folded behind a link that goes away while the box is open (FR-002). A native fold, so it opens
   * without scripts too. The link used is gone then, so the focus moves into the box, and back when it closes (FR-018).
   */
  let { label, name, text = $bindable(), sending, open = $bindable(false), children }: {
    label: string;
    /** For assistive technology, where the label alone says too little. */
    name?: string;
    text: string;
    sending: boolean;
    open?: boolean;
    children?: Snippet;
  } = $props();
  let fold: HTMLDetailsElement | undefined = $state();

  export async function close(): Promise<void> {
    open = false;
    await tick();
    fold?.querySelector('summary')?.focus();
  }

  /** Reads the element: the bound value may follow only after this event. */
  function focusBox({ currentTarget }: { currentTarget: HTMLDetailsElement }): void {
    if (currentTarget.open) currentTarget.querySelector('textarea')?.focus();
  }
</script>

<details bind:this={fold} bind:open ontoggle={focusBox}>
  <summary class="link" aria-label={name}>{label}</summary>
  <CommentBox bind:text {sending} />
  {@render children?.()}
</details>

<style>
  details[open] > summary {
    display: none;
  }
</style>
