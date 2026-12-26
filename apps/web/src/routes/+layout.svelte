<script lang="ts">
  import '../app.css';
  import Menu from '$lib/components/Menu.svelte';

  let { children } = $props();
</script>

<main>
  <Menu />
  {@render children()}
</main>
