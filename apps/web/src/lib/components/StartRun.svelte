<script lang="ts">
  /** Starts a run, and with it the clock of its first puzzle. */
  let { label }: { label: string } = $props();
</script>

<form method="POST" action="?/start">
  <button class="button primary">{label}</button>
</form>

<style>
  form {
    margin: var(--gap) 0;
  }
</style>
