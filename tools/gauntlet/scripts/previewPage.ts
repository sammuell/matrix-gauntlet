// The HTML of a preview page: rendered puzzles at full size, each in the light and the dark theme of the widget, for
// checking by eye. It shows the SVGs as render prints them and checks nothing itself.
import type { RenderedPuzzle } from '../src/render/renderPuzzle.ts';

export interface PreviewCase {
  readonly title: string;
  /** The rendered puzzle, or the message of why it could not be drawn. */
  readonly rendered: RenderedPuzzle | string;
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
  '.panel{padding:12px;border-radius:6px;background:var(--surface-1);color:var(--text-primary)}',
  '.options{display:flex;flex-wrap:wrap;gap:12px;max-width:448px;margin-top:20px}',
  '.option{text-align:center}.option svg{display:block}',
  '.failed{color:#b3261e}',
].join('');

function panel(theme: (typeof THEMES)[number], rendered: RenderedPuzzle): string {
  const variables = Object.entries(theme.variables).map(([name, value]) => `${name}:${value}`).join(';');
  const options = rendered.options.map(({ letter, svg }) => `<div class="option">${svg}<div>${letter}</div></div>`).join('');
  return `<div class="panel" style="${variables}">${rendered.matrix}<div class="options">${options}</div></div>`;
}

function caseHtml({ title, rendered }: PreviewCase): string {
  const body = typeof rendered === 'string'
    ? `<p class="failed">${escape(rendered)}</p>`
    : `<div class="themes">${THEMES.map((theme) => panel(theme, rendered)).join('')}</div>`;
  return `<h3>${escape(title)}</h3>${body}`;
}

export function previewPage(title: string, sections: readonly PreviewSection[]): string {
  const body = sections.map((section) => {
    const note = section.note === undefined ? '' : `<p>${escape(section.note)}</p>`;
    return `<h2>${escape(section.title)}</h2>${note}${section.cases.map(caseHtml).join('')}`;
  }).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>${STYLE}</style></head><body><h1>${escape(title)}</h1>${body}</body></html>\n`;
}
