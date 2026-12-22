<script lang="ts">
  /** Giving up the run, after a confirmation (FR-018); works without scripts. */
</script>

<details class="end-run">
  <summary>End run</summary>
  <p>End this run? You can then start a new one.</p>
  <form method="POST" action="?/end">
    <button class="button">Yes, end run</button>
  </form>
</details>

<style>
  .end-run {
    margin-top: 24px;
  }

  summary {
    display: flex;
    align-items: center;
    min-height: var(--tap-min);
    color: var(--text-secondary);
    cursor: pointer;
  }
</style>
