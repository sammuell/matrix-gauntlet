<script lang="ts">
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Privacy · Matrix Gauntlet</title></svelte:head>

<h1>Privacy</h1>
{#each data.sections as section (section.heading)}
  <h2>{section.heading}</h2>
  {#each section.paragraphs as paragraph, index (index)}<p>{paragraph}</p>{/each}
  {#if section.items !== undefined}
    <ul>
      {#each section.items as item (item)}<li>{item}</li>{/each}
    </ul>
  {/if}
{/each}
<p><a href="/">Back to the start page</a></p>

<style>
  h2 {
    font-size: 1rem;
    font-weight: 600;
    margin: 16px 0 4px;
  }
</style>
