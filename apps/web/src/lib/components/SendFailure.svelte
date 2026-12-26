<script lang="ts">
  import type { Attachment } from 'svelte/attachments';

  /** What went wrong with sending a form; the button that sent it may be far from here, so it scrolls into view. */
  let { message }: { message: string | undefined } = $props();

  const show: Attachment = (element) => element.scrollIntoView({ block: 'nearest' });
</script>

{#if message !== undefined}<p class="notice" role="alert" {@attach show}>{message}</p>{/if}
