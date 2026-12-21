<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { enhance } from '$app/forms';
  import type { DailyPage } from '$lib/server/pageData.ts';

  type RatingPage = Extract<DailyPage, { state: 'rating' }>;
  /** "How hard was it?" before anything about the answer shows; a grade or Skip, either one final (FR-008–FR-010). */
  let { page }: { page: RatingPage } = $props();
  let sending = $state(false);
</script>

<p class="secondary">Puzzle {page.number} of {page.total} · Level {page.level}</p>
<form
  method="POST"
  action="?/rate"
  {@attach fromAction(enhance, () => () => {
    sending = true;
    return async ({ update }) => {
      await update();
      sending = false;
    };
  })}
>
  <input type="hidden" name="puzzle" value={page.puzzleId} />
  <fieldset>
    <legend><h1>How hard was it? <span class="secondary">(1 easy, 5 hard)</span></h1></legend>
    <p class="secondary">{page.purpose}</p>
    <div class="choices">
      {#each page.scale as grade (grade)}
        <button class="button" name="value" value={grade} disabled={sending}>{grade}</button>
      {/each}
      <button class="button skip" formaction="?/skip" disabled={sending}>Skip</button>
    </div>
  </fieldset>
</form>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  legend {
    padding: 0;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gap);
    margin-top: 16px;
  }

  .button:disabled {
    opacity: 0.45;
  }
</style>
