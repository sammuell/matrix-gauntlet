/** An explanation is plain text: "- " lines become a list, every other line a paragraph, words between "**" bold. */

export interface Span {
  readonly text: string;
  readonly bold: boolean;
}

/** What unfolding an explanation returns: its text and, for a stroke overlay, one small SVG matrix per layer. */
export interface Unfolded {
  readonly text: string;
  readonly layerMatrices: readonly string[];
}

export type ExplanationBlock = { readonly kind: 'paragraph'; readonly spans: readonly Span[] } | { readonly kind: 'list'; readonly items: readonly (readonly Span[])[] };

const LIST_MARK = '- ';
const BOLD_MARK = '**';

/** Every second piece between the marks is bold. */
function spansOf(line: string): Span[] {
  return line.split(BOLD_MARK).map((text, index) => ({ text, bold: index % 2 === 1 })).filter((span) => span.text !== '');
}

export function explanationBlocks(text: string): ExplanationBlock[] {
  const blocks: ExplanationBlock[] = [];
  for (const line of text.split('\n').map((raw) => raw.trim()).filter((raw) => raw !== '')) {
    const last = blocks.at(-1);
    if (!line.startsWith(LIST_MARK)) blocks.push({ kind: 'paragraph', spans: spansOf(line) });
    else if (last?.kind === 'list') blocks[blocks.length - 1] = { kind: 'list', items: [...last.items, spansOf(line.slice(LIST_MARK.length))] };
    else blocks.push({ kind: 'list', items: [spansOf(line.slice(LIST_MARK.length))] });
  }
  return blocks;
}
