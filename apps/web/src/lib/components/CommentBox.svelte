<script lang="ts">
  import { COMMENT_MAX_LENGTH, COMMENT_TEXTS } from '$lib/comment.ts';

  /** Read-only, not disabled, while sending: a disabled box would lose the focus. */
  let { text = $bindable(), sending }: { text: string; sending: boolean } = $props();
</script>

<label>
  {COMMENT_TEXTS.label}
  <textarea name="comment" rows="4" maxlength={COMMENT_MAX_LENGTH} placeholder={COMMENT_TEXTS.placeholder} readonly={sending} bind:value={text}></textarea>
</label>

<style>
  label {
    display: block;
    margin-top: var(--gap);
    font-weight: 600;
  }

  textarea {
    display: block;
    width: 100%;
    margin-top: 4px;
    padding: 8px 12px;
    border: 2px solid var(--border-strong);
    border-radius: 6px;
    background: var(--surface-1);
    color: inherit;
    font: inherit;
    font-weight: 400;
    resize: vertical;
  }

  textarea::placeholder {
    color: var(--text-secondary);
    opacity: 1;
  }
</style>
