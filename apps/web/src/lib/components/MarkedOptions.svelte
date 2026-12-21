<script lang="ts">
  import { ICONS } from '$lib/icons.ts';
  import type { MarkedOption } from '$lib/server/pageData.ts';

  /** The options after the answer: solution and choice marked by color, symbol and label; the rest lighter (FR-035). */
  let { options }: { options: readonly MarkedOption[] } = $props();
</script>

<ul class="options">
  {#each options as option (option.index)}
    <li class="option {option.marking}" aria-label="{option.name}{option.label === null ? '' : `, ${option.label}`}">
      <span class="letter">
        {#if option.marking === 'correct'}<span class="icon" aria-hidden="true">{@html ICONS.check}</span>{/if}
        {#if option.marking === 'wrong'}<span class="icon" aria-hidden="true">{@html ICONS.x}</span>{/if}
        {option.letter}
      </span>
      <span class="picture">{@html option.svg}</span>
      {#if option.label !== null}<span class="label">{option.label}</span>{/if}
    </li>
  {/each}
</ul>

<style>
  .correct {
    border-color: var(--solution);
    color: var(--solution);
  }

  .wrong {
    border-color: var(--wrong);
    color: var(--wrong);
  }

  /* Lighter, yet every element of the picture stays visible (FR-035). */
  .other .picture {
    opacity: 0.55;
  }

  .other {
    color: var(--text-secondary);
  }

  .label {
    display: block;
    font-size: 0.8125rem;
    font-weight: 600;
  }
</style>
