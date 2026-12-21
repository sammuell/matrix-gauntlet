/**
 * Every color the renderer writes, as CSS variables, so the widget follows light and dark mode; each with a light
 * fallback, so an SVG file opened on its own still shows.
 */

/** Lines and black fills. */
export const LINE_COLOR = 'var(--text-primary, #1f1e1d)';
/** White fills: the page background, so a white shape reads as empty. */
export const WHITE = 'var(--surface-1, #fff)';
/** Separations, frames and hatching: visible, yet clearly behind the elements. */
export const GUIDE_COLOR = 'var(--border-strong, #888)';
/** The solution's marking: the frame of the solved matrix's "?" field, and the website marks the solution option in the same green. */
export const SOLUTION_COLOR = 'var(--solution, #1a7f37)';
/** Gray reads as gray on both light and dark backgrounds, so it needs no variable. */
export const GRAY = '#888780';

/** The scene's fill names and the colors they are drawn in. */
export const FILL_COLORS: Readonly<Record<string, string>> = { black: LINE_COLOR, white: WHITE, gray: GRAY, none: 'none' };
