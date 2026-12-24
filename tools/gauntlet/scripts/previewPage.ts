// The HTML of a preview page: rendered puzzles at full size, each in the light and the dark theme of the widget, for
// checking by eye. It shows the SVGs as render prints them and checks nothing itself.
import type { RenderedPuzzle } from '../src/render/renderPuzzle.ts';

/** SVGs that are no puzzle, shown side by side as they are. */
export interface Drawings {
  readonly drawings: readonly string[];
}

export interface PreviewCase {
  readonly title: string;
  /** The rendered puzzle, other drawings, or the message of why it could not be drawn. */
  readonly rendered: RenderedPuzzle | Drawings | string;
  /** Shown below the picture, its line breaks kept and words between "**" bold. */
  readonly text?: string;
}

export interface PreviewSection {
  readonly title: string;
  readonly cases: readonly PreviewCase[];
  /** What the section leaves out, and why. */
  readonly note?: string;
}

/** The variables the widget sets; the SVGs fall back to light colors only where none is set. */
export const THEMES = [
  { name: 'light', variables: { '--text-primary': '#1f1e1d', '--surface-1': '#ffffff', '--border-strong': '#888888' } },
  { name: 'dark', variables: { '--text-primary': '#e5e4df', '--surface-1': '#262624', '--border-strong': '#73726c' } },
] as const;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (text: string): string => text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);

const STYLE = [
  'body{font:13px system-ui,sans-serif;margin:16px;background:#f3f2ee;color:#1f1e1d}',
  'h2{margin:28px 0 8px}h3{margin:16px 0 6px;font-size:13px}',
  '.themes{display:flex;flex-wrap:wrap;gap:12px}',
  'iframe{border:0;border-radius:6px}',
  '.failed{color:#b3261e}',
  '.text{white-space:pre-wrap;max-width:70ch;line-height:1.5}',
].join('');

// A panel's size in px: the matrix, then the options in rows of OPTIONS_ACROSS, each with its letter below.
const PANEL_PADDING = 12;
const MATRIX_SIZE = 300;
const OPTIONS_TOP = 20;
const OPTIONS_GAP = 12;
const OPTIONS_ACROSS = 4;
const OPTION_SIZE = 100;
const LETTER_HEIGHT = 18;

const PANEL_STYLE = [
  `body{margin:0;padding:${PANEL_PADDING}px;font:13px/${LETTER_HEIGHT}px system-ui,sans-serif;background:var(--surface-1);color:var(--text-primary)}`,
  `svg{display:block}.options{display:flex;flex-wrap:wrap;gap:${OPTIONS_GAP}px;margin-top:${OPTIONS_TOP}px}`,
  '.option{text-align:center}',
].join('');

function optionsRow(options: RenderedPuzzle['options']): string {
  if (options.length === 0) return '';
  const items = options.map(({ letter, svg }) => `<div class="option">${svg}<div>${letter}</div></div>`).join('');
  return `<div class="options">${items}</div>`;
}

/**
 * One theme panel as a document of its own: a puzzle shown in both themes repeats its ids, and `url(#…)` in the
 * dark panel would otherwise take the filter of the light one, whose colors come from the light theme.
 */
function panel(theme: (typeof THEMES)[number], rendered: RenderedPuzzle): string {
  const variables = Object.entries(theme.variables).map(([name, value]) => `${name}:${value}`).join(';');
  const document = `<!DOCTYPE html><html><head><style>${PANEL_STYLE}</style></head><body style="${variables}">${rendered.matrix}${optionsRow(rendered.options)}</body></html>`;
  const rows = Math.ceil(rendered.options.length / OPTIONS_ACROSS);
  const width = 2 * PANEL_PADDING + OPTIONS_ACROSS * OPTION_SIZE + (OPTIONS_ACROSS - 1) * OPTIONS_GAP;
  const optionsHeight = rows === 0 ? 0 : OPTIONS_TOP + rows * (OPTION_SIZE + LETTER_HEIGHT) + (rows - 1) * OPTIONS_GAP;
  const height = 2 * PANEL_PADDING + MATRIX_SIZE + optionsHeight;
  return `<iframe sandbox="" srcdoc="${escape(document)}" width="${width}" height="${height}" title="${theme.name}"></iframe>`;
}

function bodyHtml(rendered: PreviewCase['rendered']): string {
  if (typeof rendered === 'string') return `<p class="failed">${escape(rendered)}</p>`;
  const shown = 'drawings' in rendered ? rendered.drawings.join('') : THEMES.map((theme) => panel(theme, rendered)).join('');
  return `<div class="themes">${shown}</div>`;
}

function caseHtml({ title, rendered, text }: PreviewCase): string {
  const body = bodyHtml(rendered);
  const below = text === undefined ? '' : `<p class="text">${escape(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`;
  return `<h3>${escape(title)}</h3>${body}${below}`;
}

const sectionId = (index: number): string => `section-${index + 1}`;

function tableOfContents(sections: readonly PreviewSection[]): string {
  const items = sections.map((section, index) => `<li><a href="#${sectionId(index)}">${escape(section.title)}</a></li>`).join('');
  return `<nav><ul>${items}</ul></nav>`;
}

function sectionHtml(section: PreviewSection, index: number): string {
  const note = section.note === undefined ? '' : `<p>${escape(section.note)}</p>`;
  return `<h2 id="${sectionId(index)}">${escape(section.title)}</h2>${note}${section.cases.map(caseHtml).join('')}`;
}

export function previewPage(title: string, sections: readonly PreviewSection[]): string {
  const body = `${tableOfContents(sections)}${sections.map(sectionHtml).join('')}`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>${STYLE}</style></head><body><h1>${escape(title)}</h1>${body}</body></html>\n`;
}
