<script lang="ts">
  import Fold from './Fold.svelte';

  /** Giving up the run, after a confirmation (FR-018); works without scripts. */
  let fold: Fold | undefined = $state();
</script>

<!-- The focus goes to "Cancel", so pressing Enter twice does not end the run. -->
<div class="end-run">
  <Fold bind:this={fold} label="End run" focusOn=".cancel">
    <p>End this run? You can then start a new one.</p>
    <form class="buttons" method="POST" action="?/end">
      <button class="button">End run</button>
      <button class="link cancel" type="button" onclick={() => fold?.close()}>Cancel</button>
    </form>
  </Fold>
</div>

<style>
  .end-run {
    margin-top: 24px;
  }
</style>
