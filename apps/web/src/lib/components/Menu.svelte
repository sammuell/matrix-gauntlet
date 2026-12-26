<script lang="ts">
  import { ICONS } from '$lib/icons.ts';

  /**
   * The way to the start page and the privacy page from every page. A native popover: it opens without scripts, lies
   * above the sticky bar and closes on Escape or a tap beside it.
   */
  const MENU_ID = 'menu';
  let menu: HTMLElement | undefined = $state();
  /** Following a link keeps the layout, and with it the open menu. */
  const close = () => menu?.hidePopover();
</script>

<button class="toggle" type="button" popovertarget={MENU_ID} aria-label="Menu"><span class="icon" aria-hidden="true">{@html ICONS.menu}</span></button>
<nav id={MENU_ID} popover="auto" aria-label="Menu" bind:this={menu}>
  <a href="/" onclick={close}>Start page</a>
  <a href="/privacy" onclick={close}>Privacy</a>
</nav>

<style>
  /* Beside the first line of every page, so it takes no height from the puzzle; what follows that line, e.g. the
     grades, keeps the full width. */
  .toggle {
    float: right;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--tap-min);
    height: var(--tap-min);
    margin: 4px -10px -8px var(--gap);
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: none;
    color: inherit;
    font-size: 1.2rem;
    cursor: pointer;
  }

  /* Below its button, at the right edge of the page's content. */
  nav {
    position: absolute;
    inset: calc(var(--tap-min) + 4px) max(var(--page-padding), calc(50% - var(--content-width) / 2 + var(--page-padding))) auto auto;
    margin: 0;
    min-width: 180px;
    padding: 4px 0;
    border: 1px solid var(--border-strong);
    border-radius: 6px;
    background: var(--surface-1);
    color: inherit;
    box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
  }

  nav a {
    display: flex;
    align-items: center;
    min-height: var(--tap-min);
    padding: 0 16px;
    color: inherit;
    font-weight: 600;
    text-decoration: none;
  }

  nav a:hover {
    background: var(--surface-2);
  }

  /* Inside the menu, whose edge would cut off a ring around the link. */
  nav a:focus-visible {
    outline-offset: -3px;
  }
</style>
