<script lang="ts">
  import type { Snippet } from 'svelte';
  import CommentBox from './CommentBox.svelte';
  import Fold from './Fold.svelte';

  /** The comment's box, folded behind its link (FR-002, FR-018). */
  let { label, name, text = $bindable(), sending, open = $bindable(false), children }: {
    label: string;
    name?: string;
    text: string;
    sending: boolean;
    open?: boolean;
    children?: Snippet;
  } = $props();
  let fold: Fold | undefined = $state();

  export async function close(): Promise<void> {
    await fold?.close();
  }
</script>

<Fold bind:this={fold} bind:open {label} {name} focusOn="textarea">
  <CommentBox bind:text {sending} />
  {@render children?.()}
</Fold>
