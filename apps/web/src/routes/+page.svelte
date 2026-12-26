<script lang="ts">
  import Lives from '$lib/components/Lives.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Matrix Gauntlet</title></svelte:head>

<h1>Matrix Gauntlet</h1>
<ul class="cards">
  {#each data.cards as card (card.href)}
    <li>
      <!-- Loading the daily puzzles serves one and starts its time, so pointing at the card must not. -->
      <a class="card" href={card.href} data-sveltekit-preload-data="false">
        <h2>{card.title}</h2>
        <p class="secondary">{card.about}</p>
        <p class="state">{card.state}{#if card.lives !== undefined} · <Lives lives={card.lives} />{/if}</p>
      </a>
    </li>
  {/each}
</ul>

<style>
  .cards {
    display: grid;
    gap: var(--gap);
    list-style: none;
    padding: 0;
  }

  .card {
    display: block;
    padding: 0 var(--page-padding);
    border: 1px solid var(--border-strong);
    border-radius: 6px;
    color: inherit;
    text-decoration: none;
  }

  h2 {
    font-size: 1.1rem;
    margin: 12px 0 0;
  }

  .state {
    font-weight: 600;
  }
</style>
