<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';

  /** "How hard was it?" 1 to 5, optional; a later tap replaces the rating, a reload shows it (FR-023). */
  let { puzzleId, number, value, scale }: { puzzleId: number; number: number; value: number | null; scale: readonly number[] } = $props();
</script>

<form method="POST" action="?puzzle={number}&/rate" {@attach fromAction(enhance, () => () => async ({ update }) => update({ reset: false }))}>
  <input type="hidden" name="puzzle" value={puzzleId} />
  <fieldset>
    <legend>How hard was it? <span class="secondary">(1 easy, 5 hard)</span></legend>
    {#each scale as grade (grade)}
      <button class={["button", { chosen: grade === value }]} name="value" value={grade} aria-pressed={grade === value}>{grade}</button>
    {/each}
  </fieldset>
</form>

<style>
  fieldset {
    border: 0;
    margin: 16px 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--gap);
  }

  legend {
    margin-bottom: 8px;
  }

  .chosen {
    background: var(--text-primary);
    color: var(--surface-1);
  }
</style>
