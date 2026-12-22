<script lang="ts">
  import { ICONS } from '$lib/icons.ts';
  import type { MarkedOption } from '$lib/server/pageParts.ts';

  /** The options after the answer: solution and choice marked by color, badge and label; the rest lighter (FR-035). */
  let { options }: { options: readonly MarkedOption[] } = $props();
</script>

<ul class="options">
  {#each options as option (option.index)}
    <li class="option {option.marking}" aria-label="{option.name}{option.label === null ? '' : `, ${option.label}`}">
      {#if option.marking !== 'other'}
        <span class="badge" aria-hidden="true">{@html option.marking === 'correct' ? ICONS.check : ICONS.x}</span>
      {/if}
      <span class="letter">{option.letter}</span>
      <span class="picture">{@html option.svg}</span>
      {#if option.label !== null}<span class="label">{option.label}</span>{/if}
    </li>
  {/each}
</ul>

<style>
  .option {
    position: relative;
  }

  /* Out of the flow, so the letter stays centered. It overhangs the card's 3 px border by the grid gap, no further. */
  .badge {
    position: absolute;
    top: calc(-1 * var(--gap) - 3px);
    right: calc(-1 * var(--gap) - 3px);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border: 2px solid var(--surface-1);
    border-radius: 50%;
    color: var(--surface-1);
  }

  .badge :global(svg) {
    width: 12px;
    height: 12px;
  }

  .correct .badge {
    background: var(--solution);
  }

  .wrong .badge {
    background: var(--wrong);
  }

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
