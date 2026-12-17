/** Every color the renderer writes, as CSS variables, so the widget follows light and dark mode. */

/** Lines and black fills. */
export const LINE_COLOR = 'var(--text-primary)';
/** White fills: the page background, so a white shape reads as empty. */
export const WHITE = 'var(--surface-1)';
/** Separations, frames and hatching: visible, yet clearly behind the elements. */
export const GUIDE_COLOR = 'var(--border-strong)';
/** Gray reads as gray on both light and dark backgrounds, so it needs no variable. */
export const GRAY = '#888780';

/** The scene's fill names and the colors they are drawn in. */
export const FILL_COLORS: Readonly<Record<string, string>> = { black: LINE_COLOR, white: WHITE, gray: GRAY };
